"""Runbooks (ADR 0041 phase 4): a human-promoted episode, matched strictly."""

from __future__ import annotations

from typing import Any

from kavach.knowledge.runbooks import RUNBOOK_FLOOR, best_runbook


def _rb(rid: int, fp: set[str], active: bool = True) -> dict[str, Any]:
    return {"id": rid, "fingerprint": sorted(fp), "action": "restart_container",
            "params": {"container": "rag_db"}, "service": "db", "active": active,
            "incident_id": f"INC-{rid}"}


DB_DOWN = {"health:unhealthy", "log:OperationalError", "log:dns", "log:http5xx",
           "case:keyword=False"}


def test_the_floor_is_strict() -> None:
    assert RUNBOOK_FLOOR >= 0.8


def test_an_exact_match_is_found() -> None:
    rb, score = best_runbook(DB_DOWN, [_rb(1, DB_DOWN)]) or (None, 0)
    assert rb is not None and rb["id"] == 1 and score == 1.0


def test_a_loose_match_is_not_a_runbook() -> None:
    """U1 vs U3 scored 0.42: a precedent, never a plan."""
    half = {"health:unhealthy", "log:OperationalError", "case:slow", "health:timeout"}
    assert best_runbook(DB_DOWN, [_rb(1, half)]) is None


def test_a_demoted_runbook_never_matches() -> None:
    assert best_runbook(DB_DOWN, [_rb(1, DB_DOWN, active=False)]) is None


def test_the_closest_active_runbook_wins() -> None:
    near = DB_DOWN - {"log:http5xx"}
    rb, _ = best_runbook(DB_DOWN, [_rb(1, near), _rb(2, DB_DOWN)]) or (None, 0)
    assert rb is not None and rb["id"] == 2


# --- promotion and matching through the runner -------------------------------

from types import SimpleNamespace  # noqa: E402

import pytest  # noqa: E402

from kavach.api.runner import LoopRunner  # noqa: E402
from kavach.config import Settings  # noqa: E402

EPISODE = {"incident_id": "INC-U1", "fingerprint": sorted(DB_DOWN), "worked": True,
           "action_taken": "docker start rag_db", "note": ""}


@pytest.fixture
def runner(tmp_path: Any, monkeypatch: pytest.MonkeyPatch) -> tuple[LoopRunner, list[Any]]:
    r = LoopRunner(Settings(kavach_root=str(tmp_path)))
    saved: list[Any] = []
    episodes = {"INC-U1": EPISODE, "INC-BAD": {**EPISODE, "incident_id": "INC-BAD",
                                               "worked": False}}
    monkeypatch.setattr(r.store, "episode", episodes.get)
    def save(rb: dict[str, Any]) -> int:
        saved.append(rb)
        return 7

    monkeypatch.setattr(r.store, "save_runbook", save)
    monkeypatch.setattr(r.store, "runbooks", lambda: [{**saved[0], "id": 7, "active": True}]
                        if saved else [])
    monkeypatch.setattr(r, "manifest", lambda: SimpleNamespace(
        restartable_containers=["rag_db"], allowed_actions=["restart_container"],
        project=SimpleNamespace(compose_project="target_rag-app")))
    monkeypatch.setattr(r, "repair_values", lambda: {})
    return r, saved


def test_a_worked_episode_promotes_to_a_listed_action(runner: Any) -> None:
    r, saved = runner
    rb = r.promote("INC-U1", "restart_container", {"container": "rag_db"}, "db")
    assert rb["id"] == 7 and saved[0]["fingerprint"] == sorted(DB_DOWN)


@pytest.mark.parametrize("iid, action, params, why", [
    ("INC-NONE", "restart_container", {"container": "rag_db"}, LookupError),
    ("INC-BAD", "restart_container", {"container": "rag_db"}, ValueError),   # did not work
    ("INC-U1", "drop_database", {}, ValueError),                             # not registered
    ("INC-U1", "rollback_config", {}, ValueError),                           # not allow-listed
    ("INC-U1", "restart_container", {"container": "kavach-api"}, ValueError),
])
def test_promotion_refuses(runner: Any, iid: str, action: str, params: dict[str, Any],
                           why: type[Exception]) -> None:
    r, saved = runner
    with pytest.raises(why):
        r.promote(iid, action, params, "db")
    assert saved == []


def test_the_matcher_plans_with_fresh_manifest_values(runner: Any) -> None:
    r, _ = runner
    r.promote("INC-U1", "restart_container", {"container": "rag_db"}, "db")
    items = [{"kind": "health", "name": "healthz", "value": "unhealthy", "expected": ""},
             {"kind": "log", "name": "l", "value":
              'psycopg2.OperationalError: could not translate host name "db"', "expected": ""},
             {"kind": "log", "name": "l", "value": '"POST /v1/chat HTTP/1.1" 500', "expected": ""},
             {"kind": "verification", "name": "fast_case_fv-01",
              "value": "FAIL keyword=False non_refusal=True grounded=True 9.0s", "expected": ""}]
    plan = r.runbook_plan(items)
    assert plan is not None and plan["action"] == "restart_container"
    assert plan["target"] == {"container": "rag_db", "compose_project": "target_rag-app",
                              "service": "db", "allowed": ["rag_db"]}
    assert r.runbook_plan(items[:1]) is None, "a loose match is not a plan"


def test_params_a_non_restart_action_would_ignore_are_refused(
    runner: Any, monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Review of PR 9: they were stored and audited, then never used."""
    r, saved = runner
    monkeypatch.setattr(r, "manifest", lambda: SimpleNamespace(
        restartable_containers=[], allowed_actions=["rollback_config"],
        project=SimpleNamespace(compose_project="target_rag-app")))
    with pytest.raises(ValueError, match="takes no runbook parameters"):
        r.promote("INC-U1", "rollback_config", {"rerank_threshold": 0.9}, "backend")
    assert saved == []
    assert r.promote("INC-U1", "rollback_config", {}, "backend")["id"] == 7


@pytest.mark.parametrize("result, error", [(None, RuntimeError), (False, LookupError)])
def test_a_failed_demotion_is_not_reported_as_no_such_runbook(
    runner: Any, monkeypatch: pytest.MonkeyPatch, result: bool | None, error: type,
) -> None:
    """Review of PR 9: a store failure that left the runbook ACTIVE gave the
    same 404 as a missing one, so the operator could not tell it still runs."""
    r, _ = runner
    monkeypatch.setattr(r.store, "demote_runbook", lambda _rid: result)
    with pytest.raises(error):
        r.demote(1)
    assert not any(x["event"] == "runbook_demoted" for x in r.audit.rows())


# --- review of PR 9: a crash between the commit and the audit row -------------


def test_a_retried_promotion_reuses_the_row_and_audits_once(
    runner: Any, monkeypatch: pytest.MonkeyPatch,
) -> None:
    r, saved = runner
    real = r.audit.append
    calls = {"n": 0}

    def crash_once(event: str, **kw: Any) -> Any:
        calls["n"] += 1
        if calls["n"] == 1:
            raise OSError("process died after the commit")
        return real(event, **kw)

    monkeypatch.setattr(r.audit, "append", crash_once)
    with pytest.raises(OSError):
        r.promote("INC-U1", "restart_container", {"container": "rag_db"}, "db")
    assert len(saved) == 1, "the runbook was committed before the crash"

    assert r.promote("INC-U1", "restart_container", {"container": "rag_db"}, "db")["id"] == 7
    assert r.promote("INC-U1", "restart_container", {"container": "rag_db"}, "db")["id"] == 7
    assert len(saved) == 1, "a retry recovers the first row, it does not add one"
    assert [x["event"] for x in r.audit.rows()] == ["runbook_promoted"]


def test_a_retried_demotion_recovers_its_audit_row(
    runner: Any, monkeypatch: pytest.MonkeyPatch,
) -> None:
    r, _ = runner
    monkeypatch.setattr(r.store, "demote_runbook", lambda _rid: False)   # already inactive
    monkeypatch.setattr(r.store, "runbooks", lambda: [{"id": 7, "active": False}])
    r.demote(7)
    r.demote(7)
    assert [x["event"] for x in r.audit.rows()] == ["runbook_demoted"]
    with pytest.raises(LookupError):
        r.demote(8)
