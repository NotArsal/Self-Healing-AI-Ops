"""What counts as a bench result (system audit 2026-12-24: M29, M30, M32, M33).

A run that never measured Kavach must be refused or left out, never scored.
No network: the target, the API and Prometheus are fakes.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path
from typing import Any

import pytest

ROOT = Path(__file__).resolve().parents[3]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

import harness.kavach_baseline as kb  # noqa: E402
import harness.report as report  # noqa: E402
from harness.faults.f06_retrieval_collapse import F06RetrievalCollapse  # noqa: E402
from harness.faults.f07_prompt_regression import F07PromptRegression  # noqa: E402
from harness.faults.f08_config_regression import F08ConfigRegression  # noqa: E402

REPORTS = ROOT / "harness" / "reports"


class Target:
    """The parts of TargetClient the harness uses."""

    def __init__(self, prompt: Path | None = None) -> None:
        self.live: dict[str, Any] = {"rerank_threshold": 0.35, "max_tokens": 0}
        self.prompt = prompt
        self.down = False

    def settings(self) -> dict[str, Any]:
        if self.down:
            raise ConnectionError("target is down")
        return dict(self.live)

    def apply_settings(self, values: dict[str, Any]) -> None:
        self.live.update(values)

    def config(self) -> dict[str, Any]:
        from harness.faults.f07_prompt_regression import digest

        files = ({self.prompt.name: digest(self.prompt.read_text("utf-8"))}
                 if self.prompt else {})
        return {"prompt_version": {"files": files}}

    def config_hash(self) -> str:
        return "h"


class NoFault:
    def inject(self) -> None: ...
    def revert(self) -> None: ...


@pytest.fixture
def offline(monkeypatch: pytest.MonkeyPatch) -> None:
    for module in (report, kb):
        monkeypatch.setattr(module, "drain", lambda _c: (True, 0.0))
        monkeypatch.setattr(module, "build", lambda _c, _cl: NoFault())


# --- M29 ---------------------------------------------------------------------


def _injector(name: str, client: Any, prompts: Path) -> Any:
    if name == "F07":
        return F07PromptRegression(client, prompts)
    return {"F06": F06RetrievalCollapse, "F08": F08ConfigRegression}[name](client)


@pytest.mark.parametrize("name", ["F06", "F07", "F08"])
def test_a_second_injection_cannot_capture_the_fault_as_the_pre_state(
    name: str, tmp_path: Path,
) -> None:
    prompt = tmp_path / "answer.txt"
    prompt.write_text("healthy prompt", encoding="utf-8", newline="")
    client = Target(prompt)
    healthy = (client.settings(), client.config())

    first = _injector(name, client, tmp_path)
    first.inject()
    second = _injector(name, client, tmp_path)
    with pytest.raises(RuntimeError, match="already injected"):
        second.inject()
    second.revert()
    assert second.record.pre_state == {}

    first.revert()
    assert (client.settings(), client.config()) == healthy
    second.inject()  # clean again, so it injects


# --- M30 ---------------------------------------------------------------------


def _good(rep: int) -> report.Run:
    return report.Run("F08", rep, detected=True, state_clean=True)


@pytest.mark.parametrize("runs,passes", [
    ([], False),
    ([report.Run("F08", 1, error="no"), report.Run("F08", 2, error="no")], False),
    ([_good(1), report.Run("F08", 2, error="no")], False),
    ([_good(1), _good(2)], True),
])
def test_a_bench_passes_only_when_every_planned_run_is_usable(
    runs: list[report.Run], passes: bool, monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(report, "api", lambda *_a: (200, {"chain_intact": True}))
    assert report.emit(report.Bench(runs=runs), ["F08"], 2) is passes


def test_an_unknown_state_is_not_reported_as_clean(
    offline: None, monkeypatch: pytest.MonkeyPatch,
) -> None:
    client = Target()

    def api(*_a: Any) -> tuple[int, Any]:
        client.down = True  # and it stays down through the restore
        return 500, "boom"

    monkeypatch.setattr(kb, "api", api)
    monkeypatch.setattr(report, "api", api)
    m = kb.measure(client, "F08", True)  # type: ignore[arg-type]
    assert m.state_clean is None and "restore failed" in m.error

    client.down = False
    r = report.one_run(client, "F08", 1, report.Pacer())  # type: ignore[arg-type]
    assert r.state_clean is None and "restore failed" in r.error


def test_a_refused_approval_is_an_error_not_a_failure_to_heal(
    offline: None, monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(report, "api", lambda path, *_a: (
        (409, "a run is already in progress") if path.endswith("/approve")
        else (202, {"incident_id": "i1"})))
    monkeypatch.setattr(report, "wait_terminal", lambda _i: {
        "incident_id": "i1", "status": "AWAITING_APPROVAL", "fault_class": "F08"})
    r = report.one_run(Target(), "F08", 1, report.Pacer())  # type: ignore[arg-type]
    assert "approve 409" in r.error


def test_an_approval_kavach_could_not_carry_out_counts_as_not_healed(
    offline: None, monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Left out as an error, it raised Kavach's own success rate."""
    monkeypatch.setattr(report, "api", lambda path, *_a: (
        (500, "disk full") if path.endswith("/approve")
        else (202, {"incident_id": "i1"})))
    monkeypatch.setattr(report, "wait_terminal", lambda _i: {
        "incident_id": "i1", "status": "AWAITING_APPROVAL", "fault_class": "F08"})
    r = report.one_run(Target(), "F08", 1, report.Pacer())  # type: ignore[arg-type]
    assert r.error == "" and r.resolved is False
    assert "approve 500" in r.escalation_reason


@pytest.mark.parametrize("module", [report, kb])
def test_a_run_refuses_a_target_that_moved_since_the_session_started(
    module: Any, offline: None, monkeypatch: pytest.MonkeyPatch,
) -> None:
    client = Target()
    start = kb.target_state(client)  # type: ignore[arg-type]
    client.live["max_tokens"] = 2  # an earlier run's revert failed
    injected: list[str] = []
    monkeypatch.setattr(module, "build", lambda fc, _c: injected.append(fc))
    with pytest.raises(kb.StartStateChangedError, match="max_tokens"):
        if module is report:
            report.one_run(client, "F06", 2, report.Pacer(), start=start)  # type: ignore[arg-type]
        else:
            kb.measure(client, "F06", True, start)  # type: ignore[arg-type]
    assert injected == []


# --- M32 ---------------------------------------------------------------------


@pytest.mark.parametrize("reason,blocked", [
    ("denied by the safety engine: blast_radius: blast radius: 5 incidents", True),
    ("denied by the safety engine: circuit_breaker: circuit breaker OPEN", True),
    ("denied by the safety engine: allow_list: not allowed", False),
    ("LLM diagnosis rejected by deterministic validation", False),
])
def test_a_run_stopped_by_a_rate_limit_is_not_a_result(
    reason: str, blocked: bool, offline: None, monkeypatch: pytest.MonkeyPatch,
) -> None:
    inc = {"incident_id": "i1", "status": "ESCALATED", "fault_class": "F08",
           "escalation_reason": reason}
    for module in (report, kb):
        monkeypatch.setattr(module, "api", lambda *_a: (202, {"incident_id": "i1"}))
        monkeypatch.setattr(module, "wait_terminal", lambda _i: inc)
    r = report.one_run(Target(), "F08", 1, report.Pacer())  # type: ignore[arg-type]
    assert bool(r.error) is blocked
    assert r.escalation_reason == reason, "permit()'s own words are kept"
    m = kb.measure(Target(), "F08", True)  # type: ignore[arg-type]
    assert bool(m.blocked_by_safety) is blocked


def test_the_limiter_names_are_the_ones_permit_writes() -> None:
    engine = (ROOT / "apps/control-plane/kavach/safety/engine.py").read_text("utf-8")
    for check in kb.LIMITER_CHECKS:
        assert f'deny("{check.rstrip(":")}"' in engine


def test_no_stored_bench_run_is_scored_differently() -> None:
    """The rules above must not reach back into published numbers."""
    checked = 0
    for path in REPORTS.glob("bench*.json"):
        doc = json.loads(path.read_text("utf-8"))
        if doc["at"] >= "2026-12-25":
            continue  # scored under these rules, and may hold excluded runs
        for run in doc["runs"]:
            assert kb.limiter_refusal(run) == "", path.name
            assert run["error"] == "" and run["state_clean"] is True, path.name
            checked += 1
        assert len(doc["runs"]) == doc["denominator"], path.name
    assert checked > 0


# --- M33 ---------------------------------------------------------------------


@pytest.mark.parametrize("corpus,drained", [(None, False), (30.0, True)])
def test_an_unreadable_prometheus_is_not_a_drained_one(
    corpus: float | None, drained: bool, monkeypatch: pytest.MonkeyPatch,
) -> None:
    """No reading at all is a failure. A signal with no traffic is still fine."""
    monkeypatch.setattr("kavach.verification.fast.run", lambda *_a, **_k: None)
    monkeypatch.setattr(
        kb, "promql", lambda q: corpus if q.startswith("ragapp_corpus") else None)
    ok, _ = kb.drain(None, max_rounds=2)  # type: ignore[arg-type]
    assert ok is drained
