"""Control-plane findings of the second system audit (2026-12-30). Nothing live is touched."""

from __future__ import annotations

import sys
import threading
import time
from pathlib import Path
from types import SimpleNamespace
from typing import Any

import pytest
from fastapi import HTTPException
from test_park_race import stub
from test_postmortem import an_incident
from test_restart import LATER, a_runner, audit_at, parked_row
from test_unsaved_results import finished, flaky

from kavach import loop
from kavach.api import alerts, routes, schemas
from kavach.api.runner import LoopRunner
from kavach.audit import postmortem
from kavach.audit.log import AuditLog
from kavach.config import Settings
from kavach.db.store import IncidentStore
from kavach.executor.base import registry
from kavach.safety.engine import SafetyEngine

# --- the audit log -----------------------------------------------------------


def test_a_row_written_after_a_half_written_one_is_not_lost(tmp_path: Path) -> None:
    """The torn fragment had no newline, so the next row joined its line."""
    log = AuditLog(tmp_path / "audit.jsonl")
    log.append("mode_change", mode="AUTONOMOUS")
    with log.path.open("a", encoding="utf-8") as fh:
        fh.write('{"event":"execute_do')
    log.append("mode_change", mode="SIMULATION")
    log.append("execute_start")
    assert [r.get("event") for r in log.rows()] == [
        "mode_change", None, "mode_change", "execute_start"]
    assert log.rows()[2]["mode"] == "SIMULATION"
    assert log.verify().intact is False, "the torn row must still be reported"


# --- a run and a frozen database ---------------------------------------------


@pytest.mark.asyncio
async def test_a_run_announces_its_end_while_the_store_hangs(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch,
) -> None:
    runner, _ = flaky(tmp_path)
    stub(runner, tmp_path, monkeypatch, loop.IncidentStatus.RESOLVED)
    stages: list[str] = []
    monkeypatch.setattr("kavach.api.runner.bus.publish_threadsafe",
                        lambda _loop, stage, *_a, **_k: stages.append(stage))
    with runner._save_lock:                 # another write is stuck in the store
        inc = await runner.start(use_rca=False)
        await finished(runner, inc.incident_id)
        assert "resolve" in stages


def test_a_store_read_that_hangs_does_not_hold_the_run(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch,
) -> None:
    runner, store = flaky(tmp_path)
    monkeypatch.setattr("kavach.api.runner.STORE_READ_S", 0.1)
    release = threading.Event()

    def hangs() -> list[dict[str, Any]]:
        release.wait(5)
        return []

    store.runbooks = hangs  # type: ignore[method-assign]
    began = time.monotonic()
    try:
        assert runner.runbook_plan([]) is None
        assert time.monotonic() - began < 2
    finally:
        release.set()


@pytest.mark.asyncio
@pytest.mark.parametrize("call", ["episode", "promote", "demote"])
async def test_the_runbook_routes_do_not_stop_the_event_loop(
    call: str, tmp_path: Path, monkeypatch: pytest.MonkeyPatch,
) -> None:
    runner, _ = flaky(tmp_path)
    ran_on: list[threading.Thread] = []

    def work(*_a: Any, **_k: Any) -> Any:
        ran_on.append(threading.current_thread())
        raise LookupError("nothing recorded")

    for name in ("record_episode", "promote", "demote"):
        monkeypatch.setattr(runner, name, work)
    with pytest.raises(HTTPException) as caught:
        if call == "episode":
            await routes.record_episode("INC-1", schemas.EpisodeRequest(
                action_taken="restarted it", worked=True), runner)
        elif call == "promote":
            await routes.promote_episode("INC-1", schemas.PromoteRequest(
                action="rollback_config", service="backend"), runner)
        else:
            await routes.demote_runbook(1, runner)
    assert caught.value.status_code == 404
    assert ran_on[0] is not threading.main_thread()


def test_a_store_that_stays_down_does_not_fill_the_log(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    store = IncidentStore("postgresql+psycopg://nobody@127.0.0.1:1/none")

    class Down:
        def get(self, *_a: Any) -> None:
            raise ConnectionError("no route")

        def commit(self) -> None: ...
        def rollback(self) -> None: ...
        def close(self) -> None: ...

    store._sessions = Down  # type: ignore[assignment]
    lines: list[str] = []
    monkeypatch.setattr("kavach.db.store.logger", SimpleNamespace(
        warning=lambda event, **_k: lines.append(event)))
    for _ in range(20):
        assert store.save({"incident_id": "INC-1"}) is False
    assert len(lines) == 1

    class Up(Down):
        def get(self, *_a: Any) -> None: ...
        def add(self, *_a: Any) -> None: ...

    store._sessions = Up  # type: ignore[assignment]
    assert store.save({"incident_id": "INC-1"}) is True
    store._sessions = Down  # type: ignore[assignment]
    store.save({"incident_id": "INC-2"})
    assert len(lines) == 2, "a new outage must be reported"


# --- a plan another run has made unnecessary ---------------------------------


@pytest.mark.asyncio
async def test_a_repair_closes_an_older_plan_for_the_same_repair(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Left waiting, it also kept automatic checks switched off (30 Dec)."""
    runner, store = a_runner(tmp_path, parked_row())
    runner.recover()
    stub(runner, tmp_path, monkeypatch, loop.IncidentStatus.RESOLVED)
    inc = await runner.start(use_rca=False)
    await finished(runner, inc.incident_id)

    assert runner.awaiting() == []
    closed = store.rows["INC-204636"]
    assert closed["status"] == "ESCALATED"
    assert inc.incident_id in closed["escalation_reason"]
    row = next(r for r in runner.audit.rows() if r["event"] == "superseded")
    assert (row["incident_id"], row["resolved_by"]) == ("INC-204636", inc.incident_id)


@pytest.mark.asyncio
async def test_a_repair_that_was_kept_closes_the_same_plan_too(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Review of PR 15: such a run ends ESCALATED, because ANOTHER setting is
    still wrong (ADR 0044). Its own repair worked, so the same plan is not needed."""
    runner, _ = a_runner(tmp_path, parked_row())
    runner.recover()
    stub(runner, tmp_path, monkeypatch, loop.IncidentStatus.ESCALATED)
    plain = loop.run_once

    def kept(*a: Any, **kw: Any) -> loop.Incident:
        inc = plain(*a, **kw)
        inc.verification = {"settings_match_baseline": {"ok": False, "detail": "top_k"}}
        return inc

    monkeypatch.setattr(loop, "run_once", kept)
    inc = await runner.start(use_rca=False)
    await finished(runner, inc.incident_id)
    assert runner.awaiting() == []


def test_a_mode_change_being_recorded_is_already_in_force(tmp_path: Path) -> None:
    """Review of PR 15: between its audit row and the change itself, a run could
    still read the old mode and write."""
    runner = LoopRunner(Settings(kavach_root=str(tmp_path)))
    runner._mode_override = "APPROVAL"
    recorded, go_on = threading.Event(), threading.Event()
    real = runner.audit.append

    def append(*a: Any, **kw: Any) -> dict[str, Any]:
        row: dict[str, Any] = real(*a, **kw)
        recorded.set()
        go_on.wait(5)
        return row

    runner.audit.append = append  # type: ignore[method-assign]
    seen: list[str] = []
    change = threading.Thread(target=runner.set_mode, args=("SIMULATION",))
    change.start()
    assert recorded.wait(5)
    read = threading.Thread(target=lambda: seen.append(runner.mode_now()))
    read.start()
    read.join(0.2)
    go_on.set()
    change.join(5)
    read.join(5)
    assert seen == ["SIMULATION"]


@pytest.mark.asyncio
async def test_a_hung_store_does_not_put_the_closing_off(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Done after the store answered, it could close a plan parked meanwhile
    for the same fault come back, which nobody had repaired."""
    runner, _ = a_runner(tmp_path, parked_row())
    runner.recover()
    stub(runner, tmp_path, monkeypatch, loop.IncidentStatus.RESOLVED)
    with runner._save_lock:                 # another write is stuck in the store
        inc = await runner.start(use_rca=False)
        await finished(runner, inc.incident_id)
        assert runner.awaiting() == []
        assert runner.audit.rows()[-1]["event"] == "superseded"


@pytest.mark.asyncio
async def test_a_store_that_raises_does_not_undo_a_finished_run(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch,
) -> None:
    runner, store = a_runner(tmp_path, parked_row())
    runner.recover()
    stub(runner, tmp_path, monkeypatch, loop.IncidentStatus.RESOLVED)

    def raises(record: dict[str, Any]) -> bool:
        raise RuntimeError("rollback failed")

    store.save = raises  # type: ignore[method-assign]
    inc = await runner.start(use_rca=False)
    await finished(runner, inc.incident_id)
    done = runner.incident(inc.incident_id)
    assert done is not None and done.status is loop.IncidentStatus.RESOLVED
    assert set(runner._unsaved) == {inc.incident_id, "INC-204636"}, "both are owed"


@pytest.mark.asyncio
@pytest.mark.parametrize("change,status", [
    ({"requested_settings": {"max_tokens": 512}}, loop.IncidentStatus.RESOLVED),
    ({}, loop.IncidentStatus.ESCALATED),
    ({}, loop.IncidentStatus.NO_FAULT),
])
async def test_any_other_plan_goes_on_waiting(
    change: dict[str, Any], status: loop.IncidentStatus, tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    parked = parked_row()
    parked["action"].update(change)
    runner, _ = a_runner(tmp_path, parked)
    runner.recover()
    stub(runner, tmp_path, monkeypatch, status)
    inc = await runner.start(use_rca=False)
    await finished(runner, inc.incident_id)
    assert runner.awaiting() == ["INC-204636"]


def test_a_closed_plan_the_store_never_saw_is_not_brought_back(tmp_path: Path) -> None:
    runner, store = a_runner(tmp_path, parked_row())
    audit_at(runner, LATER, "superseded", incident_id="INC-204636", resolved_by="INC-NEW")
    runner.recover()
    assert runner.awaiting() == []
    assert store.rows["INC-204636"]["status"] == "ESCALATED"
    assert "INC-NEW" in store.rows["INC-204636"]["escalation_reason"]


def test_a_cancelled_start_is_not_a_started_repair_after_a_restart(tmp_path: Path) -> None:
    row = {**parked_row(), "status": "DETECTED"}
    runner, store = a_runner(tmp_path, row)
    for event in ("execute_start", "execute_cancelled"):
        audit_at(runner, LATER, event, incident_id="INC-204636")
    runner.recover()
    assert "nothing was written" in store.rows["INC-204636"]["outcome"]
    said = next(r for r in runner.audit.rows() if r["event"] == "run_not_finished")
    assert said["repair_started"] is False


# --- the alert that named old incidents --------------------------------------


def _inc(n: int, status: loop.IncidentStatus, outcome: str = "") -> loop.Incident:
    return loop.Incident(incident_id=f"INC-{n}", project="p", status=status,
                         detected_at=f"2026-12-{n:02d}T00:00:00+00:00",
                         outcome=outcome)


def test_an_old_incident_closed_today_is_not_the_newest(tmp_path: Path) -> None:
    runner = LoopRunner(Settings(kavach_root=str(tmp_path)))
    for n in (30, 10, 24):
        runner._remember(_inc(n, loop.IncidentStatus.ESCALATED), persist=False)
    assert [i.incident_id for i in runner.incidents()] == ["INC-30", "INC-24", "INC-10"]


def test_plans_a_person_refused_are_not_an_escalation_streak() -> None:
    def ids(outcome: str) -> list[str]:
        rows = [_inc(n, loop.IncidentStatus.ESCALATED, outcome) for n in (30, 24, 10)]
        return [a.id for a in alerts.evaluate(SafetyEngine(registry), rows, [], audit_intact=True)]

    assert "escalation_streak" not in ids("not executed; the operator refused the plan")
    assert "escalation_streak" in ids("escalated; nothing was written")


# --- the postmortem ----------------------------------------------------------


@pytest.mark.parametrize("after", [{}, None])
def test_a_corpus_read_only_once_is_not_called_changed(after: Any) -> None:
    md = postmortem.render(an_incident(corpus_after=after))
    assert "Corpus unchanged" not in md and "not measured" in md


def _run_postmortem(monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str],
                    audit: dict[str, Any]) -> tuple[str, list[str]]:
    import io
    import json
    asked: list[str] = []

    def urlopen(url: str, timeout: float = 0) -> io.BytesIO:
        asked.append(url)
        return io.BytesIO(json.dumps(audit if "/audit" in url else an_incident()).encode())

    monkeypatch.setattr("urllib.request.urlopen", urlopen)
    monkeypatch.setattr(sys, "argv", ["postmortem", "INC-1"])
    assert postmortem._main() == 0
    return capsys.readouterr().out, asked


@pytest.mark.parametrize("intact,says", [(True, "Hash chain intact: **yes**"),
                                         (False, "Hash chain intact: **NO**")])
def test_make_postmortem_reads_the_whole_log_and_reports_the_chain(
    intact: bool, says: str, monkeypatch: pytest.MonkeyPatch,
    capsys: pytest.CaptureFixture[str],
) -> None:
    out, asked = _run_postmortem(monkeypatch, capsys, {
        "rows": [{"incident_id": "INC-1", "event": "execute_done", "at": "t"}],
        "chain_intact": intact, "broken_at": None if intact else 7,
        "detail": "" if intact else "hash mismatch"})
    assert says in out and "not claimed" not in out
    assert ("row 7: hash mismatch" in out) is not intact
    assert "execute_done" in out
    assert any(u.endswith("/audit?limit=0") for u in asked), asked


# --- addresses ---------------------------------------------------------------


def test_default_addresses_do_not_wait_for_ipv6() -> None:
    """`localhost` is tried as ::1 first; every port listens on 127.0.0.1 only,
    so each new connection from Windows lost two seconds (ADR 0045)."""
    fields = Settings.model_fields
    for name in ("database_url", "prometheus_url", "target_health_url", "target_chat_url",
                 "target_config_url"):
        assert "localhost" not in str(fields[name].default), name


