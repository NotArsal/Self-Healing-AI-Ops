"""Episode fingerprints and precedent search (ADR 0041 phase 2).

The evidence below is trimmed from the three unknown-fault incidents of
2026-12-10 (`harness/reports/unknown-faults-smoke-20261210.json`).
"""

from __future__ import annotations

from typing import Any, cast

from kavach.knowledge.episodes import Episode, fingerprint, precedents, similarity


def _item(kind: str, name: str, value: Any, expected: str = "") -> dict[str, Any]:
    return {"eid": "", "kind": kind, "name": name, "value": value, "expected": expected}


_FAIL_FAST = "FAIL keyword=False non_refusal=False grounded=False 9.9s"
_FAIL_SLOW = "FAIL keyword=False non_refusal=False grounded=False 240.0s"

U1_DB_STOPPED = [
    _item("metric", "retrieval_top_similarity_p50", None),
    _item("metric", "llm_error_ratio", 0.0),
    _item("config", "rerank_threshold", 0.35, "baseline 0.35"),
    _item("verification", "fast_case_fv-01", _FAIL_FAST),
    _item("health", "healthz", "unhealthy (GET http://x/healthz -> HTTP 503)"),
    _item("log", "backend_log",
          'psycopg2.OperationalError: could not translate host name "db" to address'),
    _item("log", "backend_log", '"POST /v1/chat HTTP/1.1" 500 Internal Server Error'),
]
U2_DB_PAUSED = [
    _item("metric", "retrieval_top_similarity_p50", None),
    _item("metric", "llm_error_ratio", None),
    _item("verification", "fast_case_fv-01", _FAIL_SLOW),
    _item("health", "healthz", "unhealthy (GET http://x/healthz -> timed out)"),
    _item("log", "backend_log",
          'psycopg2.OperationalError: connection to server at "db" failed: timeout'),
]
U3_CPU_STARVED = [
    _item("metric", "retrieval_top_similarity_p50", 0.65),
    _item("metric", "llm_error_ratio", 0.0),
    _item("config", "rerank_threshold", 0.35, "baseline 0.35"),
    _item("verification", "fast_case_fv-01", _FAIL_SLOW),
    _item("health", "healthz", "ok (database=ok, ollama=ok)"),
    _item("log", "backend_log", "[INFO] rag: Generated 3 expansion queries"),
]


def test_fingerprint_names_what_was_wrong() -> None:
    fp = fingerprint(U1_DB_STOPPED)
    assert {"health:unhealthy", "log:OperationalError", "log:dns", "log:http5xx",
            "metric_missing:retrieval_top_similarity_p50", "case:keyword=False"} <= fp
    assert "case:slow" not in fp


def test_fingerprint_ignores_what_was_normal() -> None:
    fp = fingerprint(U3_CPU_STARVED)
    assert "health:ok" in fp and "case:slow" in fp
    assert not any(t.startswith(("log:", "config_drift:", "metric_missing:llm")) for t in fp)


def test_a_drifted_setting_is_part_of_the_fingerprint() -> None:
    fp = fingerprint([_item("config", "max_tokens", 2, "baseline 0  <-- DIFFERS")])
    assert fp == {"config_drift:max_tokens"}


def test_similar_faults_score_closer_than_different_ones() -> None:
    u1, u2, u3 = (fingerprint(e) for e in (U1_DB_STOPPED, U2_DB_PAUSED, U3_CPU_STARVED))
    assert similarity(u1, u1) == 1.0
    assert similarity(u1, u2) > similarity(u1, u3)
    assert similarity(set(), u1) == 0.0


def _ep(incident_id: str, evidence: list[dict[str, Any]], worked: bool = True) -> Episode:
    return Episode(incident_id=incident_id, fingerprint=fingerprint(evidence),
                   action_taken="restarted the database container", worked=worked)


def test_precedents_are_the_closest_few_above_a_floor() -> None:
    past = [_ep("INC-U3", U3_CPU_STARVED), _ep("INC-U1", U1_DB_STOPPED),
            _ep("INC-U2", U2_DB_PAUSED)]
    # 0.3 is below FLOOR on purpose: this pins the ordering, not the floor.
    found = precedents(fingerprint(U1_DB_STOPPED), past, limit=2, floor=0.3)
    assert [e.incident_id for e, _ in found] == ["INC-U1", "INC-U2"]
    assert all(score >= 0.3 for _, score in found)
    assert precedents(fingerprint(U1_DB_STOPPED), past, floor=1.01) == []


def test_a_missing_reading_counts_whether_null_or_the_apis_string() -> None:
    missing = {"metric_missing:corpus_chunks"}
    assert fingerprint([_item("metric", "corpus_chunks", None)]) == missing
    assert fingerprint([_item("metric", "corpus_chunks", "None")]) == missing
    assert fingerprint([_item("metric", "corpus_chunks", 0.0)]) == set()


# --- recording an episode through the runner --------------------------------

import pytest  # noqa: E402

from kavach import loop  # noqa: E402
from kavach.api.runner import LoopRunner  # noqa: E402
from kavach.config import Settings  # noqa: E402


def _runner(tmp_path: Any, monkeypatch: pytest.MonkeyPatch,
            inc: loop.Incident | None) -> tuple[LoopRunner, list[dict[str, Any]]]:
    runner = LoopRunner(Settings(kavach_root=str(tmp_path)))
    saved: list[dict[str, Any]] = []
    monkeypatch.setattr(runner, "find", lambda _id: inc)
    def save(e: dict[str, Any]) -> bool:
        saved.append(e)
        return True

    monkeypatch.setattr(runner.store, "save_episode", save)
    return runner, saved


def _escalated(evidence: Any) -> loop.Incident:
    return loop.Incident(
        incident_id="INC-U1", project="p", status=loop.IncidentStatus.ESCALATED,
        rca={"evidence": evidence, "diagnosis": {"fault_class": "UNKNOWN"}})


def test_an_escalated_incident_becomes_an_episode(tmp_path: Any,
                                                  monkeypatch: pytest.MonkeyPatch) -> None:
    runner, saved = _runner(tmp_path, monkeypatch, _escalated({"items": U1_DB_STOPPED}))
    ep = runner.record_episode("INC-U1", "started rag_db again", worked=True, note="")
    assert saved == [ep]
    assert "log:dns" in ep["fingerprint"] and ep["worked"] is True
    assert ep["hypothesis"] == {"fault_class": "UNKNOWN"}


def test_the_apis_flat_evidence_list_works_too(tmp_path: Any,
                                               monkeypatch: pytest.MonkeyPatch) -> None:
    runner, _ = _runner(tmp_path, monkeypatch, _escalated(U1_DB_STOPPED))
    assert "log:dns" in runner.record_episode("INC-U1", "restarted db", True, "")["fingerprint"]


@pytest.mark.parametrize("inc, error", [
    (None, LookupError),
    (loop.Incident(incident_id="INC-R", project="p", status=loop.IncidentStatus.RESOLVED,
                   rca={"evidence": {"items": U1_DB_STOPPED}}), ValueError),
    (loop.Incident(incident_id="INC-E", project="p", status=loop.IncidentStatus.ESCALATED),
     ValueError),
])
def test_only_an_escalated_incident_with_evidence_is_recorded(
    tmp_path: Any, monkeypatch: pytest.MonkeyPatch, inc: Any, error: type[Exception],
) -> None:
    runner, saved = _runner(tmp_path, monkeypatch, inc)
    with pytest.raises(error):
        runner.record_episode("INC-X", "did a thing", True, "")
    assert saved == []


def test_an_episode_cannot_be_called_a_failure_while_its_runbook_is_active(
    tmp_path: Any, monkeypatch: pytest.MonkeyPatch,
) -> None:
    runner, saved = _runner(tmp_path, monkeypatch, _escalated({"items": U1_DB_STOPPED}))
    rb = {"id": 7, "incident_id": "INC-U1", "active": True}
    monkeypatch.setattr(runner.store, "runbooks", lambda: [rb])
    with pytest.raises(ValueError, match="runbook 7"):
        runner.record_episode("INC-U1", "restarted db", worked=False, note="")
    assert saved == []
    runner.record_episode("INC-U1", "restarted db", worked=True, note="")
    rb["active"] = False
    runner.record_episode("INC-U1", "restarted db", worked=False, note="")
    assert [e["worked"] for e in saved] == [True, False]


# --- the route maps each refusal to its own status ---------------------------

from fastapi import HTTPException  # noqa: E402

from kavach.api import routes  # noqa: E402
from kavach.api import schemas as s  # noqa: E402


@pytest.mark.asyncio
@pytest.mark.parametrize("raised, status", [
    (LookupError("gone"), 404), (ValueError("not escalated"), 409),
    (RuntimeError("no db"), 503),
])
async def test_the_route_reports_why_it_refused(
    tmp_path: Any, monkeypatch: pytest.MonkeyPatch, raised: Exception, status: int,
) -> None:
    runner, _ = _runner(tmp_path, monkeypatch, None)

    def refuse(*_: Any) -> dict[str, Any]:
        raise raised

    monkeypatch.setattr(runner, "record_episode", refuse)
    body = s.EpisodeRequest(action_taken="restarted db", worked=True)
    with pytest.raises(HTTPException) as err:
        await routes.record_episode("INC-X", body, runner)
    assert err.value.status_code == status


@pytest.mark.asyncio
async def test_the_route_returns_the_episode(tmp_path: Any,
                                             monkeypatch: pytest.MonkeyPatch) -> None:
    runner, saved = _runner(tmp_path, monkeypatch, _escalated(U1_DB_STOPPED))
    out = await routes.record_episode(
        "INC-U1", s.EpisodeRequest(action_taken="docker start rag_db", worked=True), runner)
    assert out.incident_id == "INC-U1" and "log:dns" in out.fingerprint
    assert len(saved) == 1


# --- precedents enter the evidence frame as EV-P items -----------------------

from kavach.knowledge.episodes import add_precedents  # noqa: E402
from kavach.rca.evidence import EvidenceFrame  # noqa: E402


def _frame(items: list[dict[str, Any]]) -> EvidenceFrame:
    frame = EvidenceFrame()
    for n, i in enumerate(items):
        frame.add(eid=f"EV-X{n:02d}", kind=i["kind"], name=i["name"],
                  value=i["value"], expected=i["expected"])
    return frame


def _stored(incident_id: str, evidence: list[dict[str, Any]], action: str,
            worked: bool = True) -> dict[str, Any]:
    return {"incident_id": incident_id, "fingerprint": sorted(fingerprint(evidence)),
            "action_taken": action, "worked": worked, "note": ""}


def test_the_closest_past_episodes_become_citable_evidence() -> None:
    frame = _frame(U2_DB_PAUSED)
    added = add_precedents(frame, [_stored("INC-U3", U3_CPU_STARVED, "raised cpu"),
                                   _stored("INC-U1", U1_DB_STOPPED, "started rag_db",
                                           worked=True)])
    assert [i.eid for i in added] == ["EV-P01"]
    p = frame.by_id("EV-P01")
    assert p is not None and p.kind == "precedent"
    assert "INC-U1" in str(p.value) and "started rag_db" in str(p.value)
    assert "not proof" in p.note


def test_no_episodes_leaves_the_frame_exactly_as_it_was() -> None:
    frame = _frame(U1_DB_STOPPED)
    before = frame.render()
    assert add_precedents(frame, []) == []
    assert frame.render() == before


def test_the_rca_stage_shows_the_model_its_precedents(
    tmp_path: Any, monkeypatch: pytest.MonkeyPatch,
) -> None:
    from types import SimpleNamespace

    from kavach.api import runner as runner_mod
    from kavach.rca import evidence as ev_mod

    runner, _ = _runner(tmp_path, monkeypatch, None)
    monkeypatch.setattr(runner, "manifest", lambda: SimpleNamespace(
        evidence=None, services=[], baseline=None, source_files=[],
        confidence_threshold=0.75))
    monkeypatch.setattr(runner, "baseline", lambda: (0.35, "test"))
    monkeypatch.setattr(runner, "baseline_doc", lambda: {})
    monkeypatch.setattr(runner.store, "episodes", lambda: [
        _stored("INC-U1", U1_DB_STOPPED, "started rag_db")])
    monkeypatch.setattr(ev_mod, "collect", lambda *a, **k: _frame(U2_DB_PAUSED))
    seen: list[EvidenceFrame] = []
    monkeypatch.setattr(runner_mod, "diagnose", lambda frame, *a, **k: seen.append(frame))
    events: list[str] = []

    stage = runner._rca_stage(cast(Any, None), lambda _s, _st, msg: events.append(msg))
    stage(cast(Any, None), cast(Any, None), None)

    assert seen[0].by_id("EV-P01") is not None
    assert any("1 precedent" in e for e in events)
