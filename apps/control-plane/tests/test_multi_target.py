"""Multi-target app monitoring, concurrency, data isolation, and remediation routing."""

from __future__ import annotations

import asyncio
import json
import threading
import time
from datetime import UTC, datetime, timedelta
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any

import pytest
import yaml
from fastapi.testclient import TestClient

from kavach import loop
from kavach.api import alerts as alert_rules
from kavach.api import routes
from kavach.api.runner import LoopBusyError, LoopRunner
from kavach.apps.registry import (
    AppExistsError,
    AppRegistry,
    RemediationPolicyConfig,
    TargetApp,
)
from kavach.config import Settings
from kavach.executor.base import LOW, ActionRegistry
from kavach.ingestion.logs import IsolatedTelemetryStore, RetrievalRecord
from kavach.main import create_app
from kavach.monitoring import AppHealthSnapshot, MultiAppMonitor
from kavach.safety.engine import ActionRequest, ProjectPolicy, SafetyEngine
from kavach.safety.limits import CircuitBreaker, Limits
from kavach.target import TargetClient


def _make_app(
    app_id: str,
    port: int = 8000,
    *,
    mode: str = "SIMULATION",
    allowed_actions: list[str] | None = None,
    log_source: str = "",
    target_path: str = "",
) -> TargetApp:
    return TargetApp(
        app_id=app_id,
        name=f"Service {app_id}",
        health_endpoint=f"http://127.0.0.1:{port}/healthz",
        log_source=log_source or f"{app_id}_backend",
        target_path=target_path,
        remediation_policy=RemediationPolicyConfig(
            mode=mode,  # type: ignore[arg-type]
            allowed_actions=allowed_actions or [],
            compose_project=f"{app_id}-stack",
            services=["backend"],
        ),
        compose_project=f"{app_id}-stack",
        services=["backend"],
    )


# --- 1. App Registry & Config -----------------------------------------------


def test_registry_loads_multiple_apps_from_yaml_and_json(tmp_path: Path) -> None:
    cfg_file = tmp_path / "apps.yaml"
    cfg_file.write_text(
        yaml.safe_dump({
            "apps": [
                {
                    "app_id": "payments-rag",
                    "name": "Payments RAG",
                    "health_endpoint": "http://127.0.0.1:8011/healthz",
                    "log_source": "payments_backend",
                    "remediation_policy": {
                        "mode": "APPROVAL",
                        "allowed_actions": ["rollback_config"],
                    },
                }
            ]
        }),
        encoding="utf-8",
    )
    apps_json = json.dumps([
        {
            "app_id": "support-bot",
            "name": "Support Bot",
            "health_endpoint": "http://127.0.0.1:8012/healthz",
            "log_source": "support_backend",
            "remediation_policy": {
                "mode": "AUTONOMOUS",
                "allowed_actions": ["switch_llm_endpoint"],
            },
        }
    ])
    settings = Settings(
        kavach_root=str(tmp_path),
        target_path=str(tmp_path / "missing-target"),
        apps_config_path=str(cfg_file),
        apps_json=apps_json,
    )
    reg = AppRegistry.from_settings(settings)
    ids = [a.app_id for a in reg.list_apps()]
    assert "simple-rag" in ids
    assert "payments-rag" in ids
    assert "support-bot" in ids
    assert reg.get("payments-rag").remediation_policy.mode == "APPROVAL"
    assert reg.get("support-bot").resolved_chat_endpoint() == "http://127.0.0.1:8012/v1/chat"
    assert reg.prom_scope_for("payments-rag") == "payments-rag"


def test_registry_defaults_to_simulation_and_forbids_denied_actions() -> None:
    app = _make_app("alpha")
    assert app.remediation_policy.mode == "SIMULATION"
    assert app.remediation_policy.allowed_actions == []
    assert "embed_model_change" in app.remediation_policy.denied_mutations

    with pytest.raises(ValueError, match="permanently denied"):
        RemediationPolicyConfig(allowed_actions=["embed_model_change"])

    reg = AppRegistry([app])
    with pytest.raises(AppExistsError):
        reg.register(app)


# --- 2. Concurrent Monitoring -----------------------------------------------


@pytest.mark.asyncio
async def test_concurrent_monitoring_polls_all_apps_simultaneously(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch,
) -> None:
    app_a = _make_app("app-a", 9101, log_source=str(tmp_path / "a.log"), target_path=str(tmp_path))
    app_b = _make_app("app-b", 9102, log_source=str(tmp_path / "b.log"), target_path=str(tmp_path))
    app_c = _make_app("app-c", 9103, log_source=str(tmp_path / "c.log"), target_path=str(tmp_path))
    (tmp_path / "a.log").write_text("2026-12-10 [INFO] app-a started\n", encoding="utf-8")
    (tmp_path / "b.log").write_text(
        "2026-12-10 [ERROR] app-b Reranked 0 chunks\n", encoding="utf-8"
    )
    (tmp_path / "c.log").write_text("2026-12-10 [INFO] app-c healthy\n", encoding="utf-8")

    reg = AppRegistry([app_a, app_b, app_c])
    store = IsolatedTelemetryStore()
    seen_prom_queries: list[str] = []

    def fake_health(self: TargetClient, timeout: float = 10.0) -> dict[str, Any]:
        time.sleep(0.15)
        if ":9102/" in self.e.health:
            return {"status": "degraded"}
        return {"status": "ok"}

    def fake_promql(_url: str, expr: str) -> float | None:
        seen_prom_queries.append(expr)
        return 0.0

    monkeypatch.setattr(TargetClient, "health", fake_health)
    monitor = MultiAppMonitor(reg, store, "http://prom:9091", promql=fake_promql)

    t0 = time.monotonic()
    snaps = await monitor.poll_all()
    elapsed = time.monotonic() - t0

    assert len(snaps) == 3
    # 3 x 0.15s serial would be >= 0.45s; concurrent should complete well under 0.35s.
    assert elapsed < 0.38, f"polling appeared serial ({elapsed:.2f}s)"
    by_id = {s.app_id: s for s in snaps}
    assert by_id["app-a"].healthy is True
    assert by_id["app-b"].healthy is False
    assert by_id["app-c"].healthy is True
    # Each app ingested its own log chunk concurrently.
    assert [c.app_id for c in store.get_chunks("app-a")] == ["app-a"]
    assert [c.app_id for c in store.get_chunks("app-b")] == ["app-b"]
    assert [c.app_id for c in store.get_chunks("app-c")] == ["app-c"]
    # PromQL queries were scoped per app_id.
    assert any('project="app-a"' in q for q in seen_prom_queries)
    assert any('project="app-b"' in q for q in seen_prom_queries)


# --- 3. Data Isolation (alerts, log chunks, RAG retrievals, incidents) ------


def test_log_chunks_and_rag_retrievals_are_strictly_isolated_by_app_id() -> None:
    store = IsolatedTelemetryStore()
    store.ingest_logs(
        "billing-svc",
        "billing_container",
        [
            "2026-12-10 [ERROR] timeout connecting to stripe gateway",
            "2026-12-10 [INFO] Received chat question: 'secret user prompt'",
        ],
    )
    store.ingest_logs(
        "search-svc",
        "search_container",
        [
            "2026-12-10 [ERROR] vector index timeout on pgvector",
        ],
    )

    billing_chunks = store.get_chunks("billing-svc")
    search_chunks = store.get_chunks("search-svc")
    assert len(billing_chunks) == 1
    assert len(search_chunks) == 1
    assert billing_chunks[0].app_id == "billing-svc"
    assert search_chunks[0].app_id == "search-svc"
    # User content stripped (FR-28).
    assert all("secret user prompt" not in line for line in billing_chunks[0].lines)

    # RAG/log retrieval for billing-svc must NEVER return search-svc's pgvector chunk.
    ret_billing = store.retrieve_chunks("billing-svc", "timeout pgvector stripe")
    assert ret_billing.app_id == "billing-svc"
    assert len(ret_billing.chunks) == 1
    assert all(c["app_id"] == "billing-svc" for c in ret_billing.chunks)
    assert "stripe" in "\n".join(ret_billing.chunks[0]["lines"])

    # Retrieval history is also isolated per app_id.
    store.record_retrieval(
        RetrievalRecord(
            retrieval_id="RET-SEARCH-1",
            app_id="search-svc",
            kind="target_rag",
            query="vector query",
            chunks=[{"text": "search doc", "score": 0.9}],
            sources=["search.pdf"],
        )
    )
    assert [r.app_id for r in store.get_retrievals("billing-svc")] == ["billing-svc"]
    assert [r.app_id for r in store.get_retrievals("search-svc")] == ["search-svc"]


def test_alerts_and_circuit_breaker_are_isolated_by_app_id() -> None:
    breaker = CircuitBreaker(Limits(heals_per_pair=2))
    reg = ActionRegistry()

    class _Dummy:
        incident_id = "INC-1"
        name = "restart_container"
        risk_tier = LOW
        def prepare(self, c: Any) -> None: ...
        def execute(self, c: Any) -> None: ...
        def invert(self, c: Any) -> None: ...
        def verify_applied(self, c: Any) -> tuple[bool, str]: return True, "ok"
        def verify_restored(self, c: Any) -> tuple[bool, str]: return True, "ok"
        def unchanged_elsewhere(self, c: Any) -> tuple[bool, str]: return True, "ok"
        def to_dict(self) -> dict[str, Any]: return {}

    reg.register("restart_container", lambda *_: _Dummy(), LOW, _Dummy)
    eng = SafetyEngine(reg, breaker=breaker)
    for n in range(2):
        eng.record_execution(
            ActionRequest(
                action="restart_container",
                incident_id=f"INC-A-{n}",
                app_id="app-a",
                service="backend",
                fault_class="F01",
            )
        )

    # Breaker is open for app-a, still closed for app-b with identical service/fault_class!
    pol_a = ProjectPolicy(
        name="app-a", compose_project="app-a", services=frozenset({"backend"}),
        allowed_actions=frozenset({"restart_container"}), mode="AUTONOMOUS",
    )
    pol_b = ProjectPolicy(
        name="app-b", compose_project="app-b", services=frozenset({"backend"}),
        allowed_actions=frozenset({"restart_container"}), mode="AUTONOMOUS",
    )
    dec_a = eng.permit(
        ActionRequest(
            action="restart_container", incident_id="INC-A-NEW", app_id="app-a",
            service="backend", fault_class="F01", compose_project="app-a", has_inverse=True,
        ),
        pol_a,
    )
    dec_b = eng.permit(
        ActionRequest(
            action="restart_container", incident_id="INC-B-NEW", app_id="app-b",
            service="backend", fault_class="F01", compose_project="app-b", has_inverse=True,
        ),
        pol_b,
    )
    assert dec_a.denied
    assert dec_b.allowed

    incs = [
        loop.Incident(
            incident_id=f"INC-A-{i}", project="app-a", app_id="app-a",
            status=loop.IncidentStatus.ESCALATED, service="backend", fault_class="F01",
        )
        for i in range(3)
    ] + [
        loop.Incident(
            incident_id="INC-B-1", project="app-b", app_id="app-b",
            status=loop.IncidentStatus.RESOLVED, service="backend", fault_class="F01",
        )
    ]
    snaps = [
        AppHealthSnapshot(
            app_id="app-a", name="App A", health_endpoint="http://a/healthz",
            log_source="a", healthy=True,
        ),
        AppHealthSnapshot(
            app_id="app-b", name="App B", health_endpoint="http://b/healthz",
            log_source="b", healthy=False, error="connection refused",
        ),
    ]
    alerts_a = alert_rules.evaluate(
        eng, incs, [], audit_intact=True, app_id="app-a", app_snapshots=snaps
    )
    alerts_b = alert_rules.evaluate(
        eng, incs, [], audit_intact=True, app_id="app-b", app_snapshots=snaps
    )
    assert all(a.app_id == "app-a" for a in alerts_a)
    assert any("escalation_streak" in a.id for a in alerts_a)
    assert any("circuit_breaker_open" in a.id for a in alerts_a)
    assert all(a.app_id == "app-b" for a in alerts_b)
    assert [a.id for a in alerts_b] == ["app_unhealthy:app-b"]


# --- 4. API Endpoints & Target-Specific Remediation Routing -----------------


def test_api_apps_and_incidents_isolation(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch,
) -> None:
    runner = LoopRunner(Settings(
        kavach_root=str(tmp_path),
        target_path=str(tmp_path / "missing-target"),
    ))
    monkeypatch.setattr(routes, "_runner", runner)
    app = create_app()
    app.dependency_overrides[routes.get_runner] = lambda: runner
    client = TestClient(app)

    # POST /apps registers app-a and app-b
    r1 = client.post("/apps", json={
        "app_id": "app-a",
        "name": "Alpha RAG",
        "health_endpoint": "http://127.0.0.1:9201/healthz",
        "log_source": "alpha_container",
        "admin_token": "super-secret-token",
        "remediation_policy": {
            "mode": "APPROVAL",
            "allowed_actions": ["rollback_config"],
        },
    })
    assert r1.status_code == 201, r1.text
    body1 = r1.json()
    assert body1["app_id"] == "app-a"
    assert body1["has_admin_token"] is True
    assert "admin_token" not in body1
    assert body1["remediation_policy"]["mode"] == "APPROVAL"

    r2 = client.post("/v1/apps", json={
        "app_id": "app-b",
        "name": "Beta RAG",
        "health_endpoint": "http://127.0.0.1:9202/healthz",
        "log_source": "beta_container",
        "remediation_policy": {
            "mode": "SIMULATION",
            "allowed_actions": [],
        },
    })
    assert r2.status_code == 201, r2.text

    # Duplicate app_id -> 409
    dup = client.post("/apps", json={
        "app_id": "app-a",
        "name": "Dup",
        "health_endpoint": "http://127.0.0.1:9201/healthz",
    })
    assert dup.status_code == 409

    # GET /apps returns registered apps
    listed = client.get("/apps")
    assert listed.status_code == 200
    assert {"simple-rag", "app-a", "app-b"} <= {a["app_id"] for a in listed.json()}

    # Incidents tagged with app_id and filtered cleanly via GET /incidents?app_id=...
    runner._remember(loop.Incident(
        incident_id="INC-A1", project="app-a", app_id="app-a",
        detected_at="2026-12-10T10:00:00+00:00", status=loop.IncidentStatus.RESOLVED,
    ))
    runner._remember(loop.Incident(
        incident_id="INC-B1", project="app-b", app_id="app-b",
        detected_at="2026-12-10T10:01:00+00:00", status=loop.IncidentStatus.ESCALATED,
    ))
    inc_a = client.get("/incidents", params={"app_id": "app-a"}).json()
    inc_b = client.get("/v1/incidents", params={"app_id": "app-b"}).json()
    assert [i["incident_id"] for i in inc_a] == ["INC-A1"]
    assert inc_a[0]["app_id"] == "app-a"
    assert [i["incident_id"] for i in inc_b] == ["INC-B1"]
    assert inc_b[0]["app_id"] == "app-b"


class _TargetServerState:
    def __init__(self, rerank: float, llm_base_url: str = "http://primary:11434") -> None:
        self.rerank = rerank
        self.llm_base_url = llm_base_url
        self.puts: list[dict[str, Any]] = []
        self.chats: list[str] = []


def _start_mock_target(state: _TargetServerState) -> tuple[ThreadingHTTPServer, int]:
    class Handler(BaseHTTPRequestHandler):
        def log_message(self, format: str, *args: Any) -> None:  # noqa: A002
            return

        def do_GET(self) -> None:
            if self.path == "/healthz":
                payload: dict[str, Any] = {
                    "status": "ok",
                    "dependencies": {"database": {"ok": True}, "ollama": {"ok": True}},
                }
            elif self.path == "/v1/admin/config":
                payload = {
                    "settings": {
                        "rerank_threshold": state.rerank,
                        "llm_base_url": state.llm_base_url,
                        "max_tokens": 512,
                    },
                    "config_hash": f"hash-{state.rerank}-{state.llm_base_url}",
                    "prompt_version": {"files": {}},
                }
            else:
                self.send_response(404)
                self.end_headers()
                return
            data = json.dumps(payload).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)

        def do_POST(self) -> None:
            length = int(self.headers.get("Content-Length", "0"))
            raw = self.rfile.read(length).decode()
            body = json.loads(raw) if raw else {}
            state.chats.append(str(body.get("question", "")))
            ans = "LSTM ROC-AUC was 0.91 **Sources:** [1662.pdf]"
            if "339" in ans or "clips" in str(body.get("question", "")).lower():
                ans = "PhysioCheck used 339 clips. **Sources:** [919.pdf]"
            elif "arm raise" in str(body.get("question", "")).lower():
                ans = "Stage-2 accuracy for Arm Raise was 91.2%. **Sources:** [919.pdf]"
            data = json.dumps({"answer": ans}).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)

        def do_PUT(self) -> None:
            length = int(self.headers.get("Content-Length", "0"))
            raw = self.rfile.read(length).decode()
            body = json.loads(raw) if raw else {}
            settings = body.get("settings", {})
            state.puts.append(settings)
            if "rerank_threshold" in settings:
                state.rerank = float(settings["rerank_threshold"])
            if "llm_base_url" in settings:
                state.llm_base_url = str(settings["llm_base_url"])
            data = json.dumps({
                "settings": {
                    "rerank_threshold": state.rerank,
                    "llm_base_url": state.llm_base_url,
                },
                "config_hash": "fixed",
            }).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)

    server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    port = int(server.server_address[1])
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server, port


@pytest.mark.asyncio
async def test_target_specific_remediation_routes_to_affected_app_only(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Autonomous remediation for app-b must mutate ONLY app-b and leave app-a untouched."""
    state_a = _TargetServerState(rerank=0.35, llm_base_url="http://primary-a:11434")
    state_b = _TargetServerState(rerank=0.35, llm_base_url="http://broken-b:11434")
    srv_a, port_a = _start_mock_target(state_a)
    srv_b, port_b = _start_mock_target(state_b)
    try:
        fast_set = tmp_path / "fast.yaml"
        fast_set.write_text(
            yaml.safe_dump({
                "budget": {"max_duration_s": 60},
                "cases": [{"id": "fv-01", "question": "What ROC-AUC?", "expected_keyword": "0.91"}],
            }),
            encoding="utf-8",
        )
        target_b = tmp_path / "target_b"
        target_b.mkdir()
        (target_b / "kavach.yaml").write_text(
            yaml.safe_dump({
                "apiVersion": "kavach/v1",
                "project": {
                    "name": "app-b",
                    "compose_file": "docker-compose.yml",
                    "compose_project": "app_b",
                    "git": {"base_branch": "main", "ops_branch": "kavach/ops", "push": False},
                },
                "services": {
                    "backend": {"role": "app", "health": f"http://127.0.0.1:{port_b}/healthz"},
                },
                "llm": {
                    "provider": "ollama",
                    "model": "qwen2.5:3b",
                    "embedding_model": "nomic-embed-text",
                    "paths": {
                        "primary": "http://broken-b:11434",
                        "backup": "http://backup-b:21435",
                    },
                    "control_plane_path": "http://localhost:11434",
                },
                "slo": [
                    {
                        "name": "llm_latency_p95",
                        "expression": (
                            "histogram_quantile(0.95, "
                            "rate(ragapp_llm_duration_seconds_bucket[5m]))"
                        ),
                        "comparator": "<=",
                        "threshold": 4.0,
                        "window_s": 120,
                    },
                ],
                "verification": {
                    "fast": {"set": str(fast_set), "max_duration_s": 60},
                },
                "allowed_actions": ["switch_llm_endpoint"],
                "mode": "AUTONOMOUS",
            }),
            encoding="utf-8",
        )
        baselines = tmp_path / "harness" / "baselines"
        baselines.mkdir(parents=True)
        (baselines / "baseline-app-b-20261210T000000+0000.json").write_text(
            json.dumps({
                "healthy": True,
                "rerank_threshold": 0.35,
                "config_hash": "good-b",
                "settings": {"rerank_threshold": 0.35},
            }),
            encoding="utf-8",
        )

        settings = Settings(
            kavach_root=str(tmp_path),
            target_path=str(tmp_path / "missing-target"),
        )
        runner = LoopRunner(settings)
        runner.register_app(
            _make_app("app-a", port_a, mode="AUTONOMOUS", allowed_actions=["switch_llm_endpoint"])
        )
        app_b = _make_app(
            "app-b", port_b, mode="AUTONOMOUS", allowed_actions=["switch_llm_endpoint"]
        )
        app_b = TargetApp(
            app_id=app_b.app_id,
            name=app_b.name,
            health_endpoint=app_b.health_endpoint,
            chat_endpoint=app_b.chat_endpoint,
            config_endpoint=app_b.config_endpoint,
            log_source=app_b.log_source,
            target_path=str(target_b),
            remediation_policy=app_b.remediation_policy,
        )
        runner.register_app(app_b)

        # Force deterministic F01 outage signals on app-b when run_once queries PromQL.
        def fake_promql(_url: str, expr: str) -> float | None:
            if 'outcome!="ok"' in expr:
                return 1.0
            if "increase(ragapp_llm_requests_total" in expr:
                return 10.0
            if 'outcome="ok"' in expr:
                return 0.0
            return 0.0

        # Ensure loop.run_once receives our fake_promql while testing real TargetClient routing.
        orig_run_once = loop.run_once

        def wrapped_run_once(*args: Any, **kwargs: Any) -> loop.Incident:
            new_args = list(args)
            new_args[3] = fake_promql
            return orig_run_once(*new_args, **kwargs)

        monkeypatch.setattr(loop, "run_once", wrapped_run_once)

        # Make fast.run fail pre-failover on app-b and pass once switched to backup-b.
        from kavach.verification import fast as fast_mod
        orig_fast_run = fast_mod.run

        def fake_fast_run(
            client: TargetClient, path: Any, **kw: Any
        ) -> fast_mod.FastVerificationResult:
            res = orig_fast_run(client, path, **kw)
            if client.settings().get("llm_base_url") != "http://backup-b:21435":
                for c in res.cases:
                    c.error = "http 502"
                    c.keyword_present = False
                    c.sources_block = False
            return res

        monkeypatch.setattr(fast_mod, "run", fake_fast_run)
        from kavach import telemetry as telemetry_mod
        monkeypatch.setattr(telemetry_mod, "record_incident", lambda _inc: None)

        inc = await runner.start(use_rca=False, app_id="app-b")
        for _ in range(500):
            if "app-b" not in runner._running_by_app:
                break
            await asyncio.sleep(0.01)

        finished = runner.find(inc.incident_id)
        assert finished is not None
        assert finished.app_id == "app-b"
        assert finished.status is loop.IncidentStatus.RESOLVED
        # app-b switched to backup-b; app-a was NEVER touched!
        assert state_b.puts == [{"llm_base_url": "http://backup-b:21435"}]
        assert state_b.llm_base_url == "http://backup-b:21435"
        assert state_a.puts == []
        assert state_a.chats == []
    finally:
        srv_a.shutdown()
        srv_b.shutdown()


@pytest.mark.asyncio
async def test_per_app_single_flight_allows_different_apps_concurrently(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch,
) -> None:
    runner = LoopRunner(Settings(
        kavach_root=str(tmp_path),
        target_path=str(tmp_path / "missing-target"),
    ))
    runner.register_app(_make_app("app-a", 9301))
    runner.register_app(_make_app("app-b", 9302))

    gate = threading.Event()

    def slow_run_once(*_: Any, incident_id: str = "", app_id: str = "", **__: Any) -> loop.Incident:
        gate.wait(timeout=2.0)
        return loop.Incident(
            incident_id=incident_id,
            project=app_id,
            app_id=app_id,
            status=loop.IncidentStatus.NO_FAULT,
        )

    monkeypatch.setattr(loop, "run_once", slow_run_once)
    monkeypatch.setattr(runner, "fast_set_path", lambda: tmp_path / "unused.yaml")
    from kavach import telemetry as telemetry_mod
    monkeypatch.setattr(telemetry_mod, "record_incident", lambda _inc: None)

    inc_a = await runner.start(use_rca=False, app_id="app-a")
    # Same app concurrently raises LoopBusyError:
    with pytest.raises(LoopBusyError):
        await runner.start(use_rca=False, app_id="app-a")
    # Different app concurrently succeeds!
    inc_b = await runner.start(use_rca=False, app_id="app-b")
    assert inc_a.app_id == "app-a"
    assert inc_b.app_id == "app-b"
    assert inc_a.incident_id != inc_b.incident_id

    gate.set()
    for _ in range(300):
        if not runner._running_by_app:
            break
        await asyncio.sleep(0.01)


@pytest.mark.asyncio
async def test_multi_app_auto_check_polls_and_dispatches_all_apps(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch,
) -> None:
    runner = LoopRunner(Settings(
        kavach_root=str(tmp_path),
        target_path=str(tmp_path / "missing-target"),
    ))
    runner.register_app(_make_app("app-a", 9401))
    runner.register_app(_make_app("app-b", 9402))
    polled = False

    async def fake_poll_all() -> list[AppHealthSnapshot]:
        nonlocal polled
        polled = True
        return []

    started: list[str] = []

    async def fake_start(
        use_rca: bool = True,
        approved: Any = None,
        started_by: str = "operator",
        app_id: str | None = None,
    ) -> loop.Incident:
        assert app_id is not None
        started.append(app_id)
        return loop.Incident(
            incident_id=f"INC-{app_id}",
            project=app_id,
            app_id=app_id,
        )

    monkeypatch.setattr(runner.monitor, "poll_all", fake_poll_all)
    monkeypatch.setattr(runner, "start", fake_start)
    # Park simple-rag so only app-a and app-b dispatch, proving per-app awaiting isolation.
    runner._awaiting["INC-WAIT"] = {"app_id": "simple-rag"}
    runner.set_auto_check(True)

    summary = await runner.auto_check_tick(datetime(2026, 12, 10, 12, 0, tzinfo=UTC))
    assert polled is True
    assert "simple-rag:skipped(awaiting approval)" in summary
    assert set(started) == {"app-a", "app-b"}
    # Next tick inside interval waits cleanly:
    next_t = datetime(2026, 12, 10, 12, 0, tzinfo=UTC) + timedelta(seconds=10)
    assert await runner.auto_check_tick(next_t) == "waiting"


def test_security_and_isolation_guards(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Verify CodeRabbit security, persistence, and validation guards."""
    from kavach.apps.registry import AppExistsError

    # 1. Credential-bearing non-loopback HTTP endpoint rejected; HTTPS allowed.
    with pytest.raises(ValueError, match="https://"):
        TargetApp(
            app_id="ext-http",
            name="External HTTP",
            health_endpoint="http://example.com/healthz",
            admin_token="secret",
        )
    https_app = TargetApp(
        app_id="ext-https",
        name="External HTTPS",
        health_endpoint="https://example.com/healthz",
        admin_token_env="EXT_ADMIN_TOKEN",
    )
    stored = https_app.to_storage_dict()
    assert "admin_token" not in stored
    assert stored["remediation_policy"]["admin_token_env"] == "EXT_ADMIN_TOKEN"
    monkeypatch.setenv("EXT_ADMIN_TOKEN", "resolved-from-env")
    restored = TargetApp.model_validate(stored)
    assert restored.to_client().e.admin_token == "resolved-from-env"

    # 2. Path traversal and cross-origin HTTP log_source rejected.
    with pytest.raises(ValueError, match="target_path"):
        TargetApp(
            app_id="trav",
            name="Traversal",
            health_endpoint="http://127.0.0.1:8100/healthz",
            log_source="/etc/passwd",
        )
    with pytest.raises(ValueError, match="share origin"):
        TargetApp(
            app_id="ssrf",
            name="SSRF",
            health_endpoint="http://127.0.0.1:8100/healthz",
            log_source="http://169.254.169.254/latest/meta-data",
        )

    # 3. Secondary app never receives default app's fallback_admin_token.
    default_app = _make_app("default-app", 9401)
    secondary = _make_app("secondary-app", 9402)
    reg = AppRegistry([default_app, secondary], default_id="default-app")
    seen_tokens: dict[str, str] = {}

    def fake_health(self: TargetClient, timeout: float = 10.0) -> dict[str, Any]:
        seen_tokens[self.e.health] = self.e.admin_token
        return {"status": "ok"}

    monkeypatch.setattr(TargetClient, "health", fake_health)
    mon = MultiAppMonitor(
        reg,
        IsolatedTelemetryStore(),
        fallback_admin_token="default-secret",
        log_fetcher=lambda _src: [],
    )
    mon.probe_app(default_app)
    mon.probe_app(secondary)
    assert seen_tokens["http://127.0.0.1:9401/healthz"] == "default-secret"
    assert seen_tokens["http://127.0.0.1:9402/healthz"] == ""

    # 4. Alias registration sharing config_endpoint + compose_project is rejected.
    with pytest.raises(AppExistsError, match="aliases"):
        reg.register(
            TargetApp(
                app_id="alias-app",
                name="Alias",
                health_endpoint="http://127.0.0.1:9402/healthz",
                compose_project="secondary-app-stack",
            )
        )

    # 5. Explicit blank app_id on POST /loop/run returns 422.
    runner = LoopRunner(Settings(
        kavach_root=str(tmp_path),
        target_path=str(tmp_path / "missing-target"),
    ))
    app = create_app()
    app.dependency_overrides[routes.get_runner] = lambda: runner
    client = TestClient(app)
    resp = client.post("/loop/run?app_id=")
    assert resp.status_code == 422
