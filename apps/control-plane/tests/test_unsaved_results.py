"""A result the database refused is kept and written later (ADR 0046).

Before, a failed write was logged and forgotten. The row kept the run's first
status, so the next restart reported a finished heal as "result unknown", and
a parked plan nobody had approved yet was lost.
"""

from __future__ import annotations

import asyncio
import threading
import time
from pathlib import Path
from types import SimpleNamespace
from typing import Any

import pytest
from test_park_race import stub
from test_restart import LATER, FakeStore, a_manifest_runner, a_runner, audit_at, row

from kavach import loop
from kavach.api.runner import LoopRunner, NotAwaitingError
from kavach.db.store import IncidentStore


class FlakyStore(FakeStore):
    """Accepts writes only while `up`, as Postgres does across a restart."""

    def __init__(self, *records: dict[str, Any]) -> None:
        super().__init__(*records)
        self.up = True
        self.decisions: dict[str, Any] = {}

    def save(self, record: dict[str, Any]) -> bool:
        return self.up and super().save(record)

    def save_outcome(self, record: dict[str, Any], decision: dict[str, Any] | None,
                     hypotheses: list[dict[str, Any]]) -> bool:
        if self.save(record):
            self.decisions[record["incident_id"]] = decision
            return True
        return False


def flaky(tmp_path: Path) -> tuple[LoopRunner, FlakyStore]:
    runner, _ = a_runner(tmp_path)
    store = FlakyStore()
    runner.store = store
    return runner, store


async def finished(runner: LoopRunner, incident_id: str) -> None:
    for _ in range(500):
        inc = runner.incident(incident_id)
        if inc and inc.status is not loop.IncidentStatus.RUNNING and not runner.busy:
            break
        await asyncio.sleep(0.01)
    await asyncio.sleep(0.05)       # the worker's own store write follows


def test_the_store_says_whether_it_saved() -> None:
    down = IncidentStore("postgresql+psycopg://nobody@127.0.0.1:1/none")
    assert down.save({"incident_id": "INC-1"}) is False
    assert down.save_outcome({"incident_id": "INC-1"}, {}, []) is False


@pytest.mark.asyncio
async def test_a_refused_result_is_written_when_the_store_returns(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch,
) -> None:
    runner, store = flaky(tmp_path)
    stub(runner, tmp_path, monkeypatch, loop.IncidentStatus.AWAITING)
    real = loop.run_once

    def goes_down_meanwhile(*a: Any, **kw: Any) -> loop.Incident:
        store.up = False
        return real(*a, **kw)

    monkeypatch.setattr(loop, "run_once", goes_down_meanwhile)
    inc = await runner.start(use_rca=False)
    await finished(runner, inc.incident_id)
    runner.retry_unsaved()
    assert store.rows.get(inc.incident_id, {}).get("status") != "AWAITING_APPROVAL"

    store.up = True
    runner.retry_unsaved()
    assert store.rows[inc.incident_id]["status"] == "AWAITING_APPROVAL"
    assert inc.incident_id in store.decisions, "the decision row was dropped"
    store.rows.clear()
    runner.retry_unsaved()
    assert store.rows == {}, "a saved result must not be written for ever"


def test_the_retry_writes_the_newest_status(tmp_path: Path) -> None:
    """The plan was refused by a person while the store was down."""
    runner, store = flaky(tmp_path)
    store.up = False
    inc = loop.Incident(incident_id="INC-1", project="simple-rag")
    inc.status = loop.IncidentStatus.AWAITING
    runner._remember(inc)
    runner._awaiting["INC-1"] = {}
    runner.reject("INC-1", "not now")
    store.up = True
    runner.retry_unsaved()
    assert store.rows["INC-1"]["status"] == "ESCALATED"


def test_a_retry_never_puts_an_older_record_back(tmp_path: Path) -> None:
    """The run's result was stored while the retry was waiting its turn."""
    runner, store = flaky(tmp_path)
    store.up = False
    first = loop.Incident(incident_id="INC-1", project="simple-rag")
    runner._remember(first)
    done = loop.Incident(incident_id="INC-1", project="simple-rag")
    done.status = loop.IncidentStatus.RESOLVED
    store.up = True

    class Between(dict[str, Any]):
        """Iterating it is the moment the retry picks its work."""
        def __iter__(self) -> Any:
            ids = list(super().__iter__())
            runner._unsaved = dict(self)
            runner._persist(done)
            return iter(ids)

    runner._unsaved = Between(runner._unsaved)
    runner.retry_unsaved()
    assert store.rows["INC-1"]["status"] == "RESOLVED"


def test_a_row_the_store_never_takes_does_not_hold_up_the_rest(tmp_path: Path) -> None:
    runner, store = flaky(tmp_path)
    store.up = False
    for name in ("INC-BAD", "INC-GOOD"):
        runner._remember(loop.Incident(incident_id=name, project="simple-rag"))
    store.up = True
    real = store.save

    def picky(record: dict[str, Any]) -> bool:
        return record["incident_id"] != "INC-BAD" and real(record)

    store.save = picky  # type: ignore[method-assign]
    runner.retry_unsaved()
    runner.retry_unsaved()
    assert "INC-GOOD" in store.rows and list(runner._unsaved) == ["INC-BAD"]


@pytest.mark.asyncio
async def test_a_write_that_hangs_does_not_stop_the_event_loop(tmp_path: Path) -> None:
    """`_remember` runs on the event loop. Behind a hung write it froze every
    request, SIMULATION included. The incident is queued instead."""
    runner, store = flaky(tmp_path)
    inc = loop.Incident(incident_id="INC-1", project="simple-rag")
    with runner._save_lock:                 # another write is in the store now
        runner._remember(inc)               # would wait here for ever
        assert store.rows == {} and "INC-1" in runner._unsaved
    runner._writer.shutdown()
    assert "INC-1" in store.rows


@pytest.mark.asyncio
async def test_a_hung_store_does_not_stop_the_event_loop(tmp_path: Path) -> None:
    """Skipping the lock was not enough: with no other write under way, the
    write itself ran on the event loop, and so did a restored plan's read."""
    runner, store = flaky(tmp_path)
    release, real = threading.Event(), store.save

    def hangs(record: dict[str, Any]) -> bool:
        release.wait(5)
        return real(record)

    def no_read(incident_id: str) -> dict[str, Any] | None:
        raise AssertionError("read the store on the event loop")

    store.save = hangs  # type: ignore[method-assign]
    store.get = no_read  # type: ignore[method-assign]
    inc = loop.Incident(incident_id="INC-1", project="simple-rag")
    inc.status = loop.IncidentStatus.AWAITING
    runner._awaiting["INC-1"] = {"incident": inc}
    began = time.monotonic()
    runner.reject("INC-1", "not now")
    assert time.monotonic() - began < 1
    release.set()
    runner._writer.shutdown()
    assert store.rows["INC-1"]["status"] == "ESCALATED"


def test_what_waits_for_the_store_is_limited(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch,
) -> None:
    runner, store = flaky(tmp_path)
    store.up = False
    monkeypatch.setattr("kavach.api.runner.UNSAVED_MAX", 3)
    for n in range(6):
        inc = loop.Incident(incident_id=f"INC-{n}", project="simple-rag")
        inc.status = (loop.IncidentStatus.RESOLVED if n == 0
                      else loop.IncidentStatus.NO_FAULT)
        runner._remember(inc)
    assert next(iter(runner._unsaved)) == "INC-0", "a healed run was dropped before an idle check"
    assert len(runner._unsaved) == 3


def test_a_restored_plan_refused_while_the_store_is_down_is_closed_later(
    tmp_path: Path,
) -> None:
    runner, store = flaky(tmp_path)
    inc = loop.Incident(incident_id="INC-1", project="simple-rag")
    inc.status = loop.IncidentStatus.AWAITING
    runner._awaiting["INC-1"] = {"incident": inc}
    store.up = False
    runner.reject("INC-1", "not now")
    store.up = True
    runner.retry_unsaved()
    assert store.rows["INC-1"]["status"] == "ESCALATED"


# --- what the audit log knows -----------------------------------------------


@pytest.mark.parametrize(("event", "fields", "says"), [
    ("resolved", {}, "resolved"),
    ("unwind", {"clean": True}, "undone"),
    ("unwind", {"clean": False}, "NOT fully undone"),
    ("not_resolved", {}, "was kept"),
    ("execute_partial", {}, "check the target"),
    ("execute_done", {}, "check the target"),
])
def test_a_restart_reports_what_the_audit_log_recorded(
    event: str, fields: dict[str, Any], says: str, tmp_path: Path,
) -> None:
    runner, store = a_runner(tmp_path, row("RUNNING"))
    audit_at(runner, LATER, "execute_start", incident_id="INC-204636")
    audit_at(runner, LATER, event, incident_id="INC-204636", **fields)
    runner.recover()
    saved = store.rows["INC-204636"]
    # Never moved to RESOLVED: the lifecycle has no such move (ADR 0030).
    assert saved["status"] == "ESCALATED" and says in saved["outcome"]


def test_one_bad_row_does_not_stop_the_others_being_settled(tmp_path: Path) -> None:
    runner, store = a_runner(tmp_path, row("RUNNING", "INC-BAD"), row("RUNNING", "INC-OK"))
    real = store.save

    def save(record: dict[str, Any]) -> bool:
        if record["incident_id"] == "INC-BAD":
            raise ValueError("boom")
        return real(record)

    store.save = save  # type: ignore[method-assign]
    runner.recover()
    assert store.rows["INC-OK"]["status"] == "ESCALATED"


def test_a_plan_parked_for_another_target_is_not_parked_here(tmp_path: Path) -> None:
    """`make target` points Kavach at another app; the old app's plan must not
    be offered for approval against the new one."""
    other = {**row("AWAITING_APPROVAL"), "project": "lightrag", "fault_class": "F08",
             "service": "backend", "planned_action": "rollback_config",
             "action": {"requested_settings": {"max_tokens": 0}}}
    runner, store = a_runner(tmp_path, other)
    runner.recover()
    assert runner.awaiting() == []
    assert store.rows["INC-204636"]["status"] == "AWAITING_APPROVAL", "it waits for its target"


@pytest.mark.asyncio
async def test_a_crash_after_the_write_says_the_target_may_have_changed(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch,
) -> None:
    runner, _ = flaky(tmp_path)
    stub(runner, tmp_path, monkeypatch, loop.IncidentStatus.NO_FAULT)

    def crash(*_: Any, incident_id: str = "", **__: Any) -> loop.Incident:
        runner.audit.append("execute_start", incident_id=incident_id)
        raise RuntimeError("boom")

    monkeypatch.setattr(loop, "run_once", crash)
    inc = await runner.start(use_rca=False)
    await finished(runner, inc.incident_id)
    assert inc.status is loop.IncidentStatus.ESCALATED
    assert "check the target" in inc.outcome


# --- the audit row comes before the change it records -----------------------


@pytest.mark.asyncio
async def test_a_plan_survives_an_audit_write_that_fails(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch,
) -> None:
    """The plan was removed first, so afterwards every Approve and Reject
    answered "not awaiting approval" until a restart."""
    runner, _ = flaky(tmp_path)
    runner._awaiting["INC-1"] = {"plan": loop.ApprovedPlan("INC-1", "F06", "backend",
                                                           "rollback_config", {}, {}, "")}
    real = runner.audit.append

    def full(*_a: Any, **_k: Any) -> dict[str, Any]:
        raise OSError("disk full")

    monkeypatch.setattr(runner.audit, "append", full)
    with pytest.raises(OSError, match="disk full"):
        runner.reject("INC-1", "no")
    assert runner.awaiting() == ["INC-1"]
    with pytest.raises(OSError, match="disk full"):
        await runner.approve("INC-1")
    assert runner.awaiting() == ["INC-1"]

    monkeypatch.setattr(runner.audit, "append", real)
    runner.reject("INC-1", "no")
    with pytest.raises(NotAwaitingError):
        runner.reject("INC-1", "no")


def test_an_unaudited_mode_or_auto_check_change_does_not_happen(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch,
) -> None:
    runner = a_manifest_runner(tmp_path, monkeypatch)
    monkeypatch.setattr(runner, "policy", lambda: SimpleNamespace(mode="APPROVAL"))
    auto = runner.auto_check_state()["enabled"]

    def full(*_a: Any, **_k: Any) -> dict[str, Any]:
        raise OSError("disk full")

    monkeypatch.setattr(runner.audit, "append", full)
    with pytest.raises(OSError, match="disk full"):
        runner.set_mode("AUTONOMOUS")
    assert runner._mode_override is None
    with pytest.raises(OSError, match="disk full"):
        runner.set_auto_check(not auto)
    assert runner.auto_check_state()["enabled"] is auto


def test_simulation_can_be_set_while_the_manifest_cannot_be_read(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch,
) -> None:
    runner = a_manifest_runner(tmp_path, monkeypatch)
    runner._mode_override = "APPROVAL"

    def unreadable() -> Any:
        raise OSError("kavach.yaml: half-saved")

    monkeypatch.setattr(runner, "manifest", unreadable)
    runner.set_mode("SIMULATION")
    assert runner.mode_now() == "SIMULATION"


def test_choosing_the_mode_the_file_already_sets_hides_no_later_edit(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch,
) -> None:
    runner = a_manifest_runner(tmp_path, monkeypatch)
    runner.set_mode("APPROVAL")
    assert runner._mode_override is None
    assert not [r for r in runner.audit.rows() if r["event"] == "mode_change"]


def test_a_crash_with_an_unreadable_audit_log_is_still_recorded(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch,
) -> None:
    runner, store = flaky(tmp_path)
    stub(runner, tmp_path, monkeypatch, loop.IncidentStatus.AWAITING)

    def crash(*_a: Any, **_k: Any) -> loop.Incident:
        raise RuntimeError("boom")

    def garbled() -> Any:
        raise UnicodeDecodeError("utf-8", b"\xff", 0, 1, "bad byte")

    monkeypatch.setattr(loop, "run_once", crash)
    monkeypatch.setattr(runner.audit, "rows", garbled)

    async def go() -> str:
        inc = await runner.start(use_rca=False)
        await finished(runner, inc.incident_id)
        return inc.incident_id

    saved = store.rows[asyncio.run(go())]
    assert saved["status"] == "ESCALATED" and "check the target" in saved["outcome"]


def test_no_plan_is_offered_while_its_target_is_unknown(tmp_path: Path) -> None:
    runner, _ = a_runner(tmp_path)

    def unreadable() -> Any:
        raise OSError("kavach.yaml: locked")

    runner.manifest = unreadable  # type: ignore[method-assign]
    assert runner.project == "simple-rag", "the default name proves nothing"
    assert runner._is_our_target("simple-rag") is False


@pytest.mark.parametrize(("last", "want"), [
    ("SIMULATION", "SIMULATION"), ("APPROVAL", "SIMULATION"), ("AUTONOMOUS", None),
])
def test_an_unreadable_manifest_at_startup_never_loosens_the_mode(
    last: str, want: str | None, tmp_path: Path, monkeypatch: pytest.MonkeyPatch,
) -> None:
    """The restore was skipped, so once the file was readable again its looser
    mode applied over the operator's SIMULATION."""
    runner, _ = a_runner(tmp_path)

    def unreadable() -> Any:
        raise OSError("kavach.yaml: locked")

    monkeypatch.setattr(runner, "manifest", unreadable)
    runner.audit.append("mode_change", actor="operator", previous="APPROVAL", mode=last)
    runner.recover()
    assert runner._mode_override == want


def test_a_run_in_progress_reads_the_mode_as_it_is_now(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch,
) -> None:
    runner = a_manifest_runner(tmp_path, monkeypatch)
    assert runner.mode_now() == "APPROVAL"
    runner._mode_override = "SIMULATION"
    assert runner.mode_now() == "SIMULATION"
    runner._mode_override = None

    def unreadable() -> Any:
        raise OSError("kavach.yaml: locked")

    monkeypatch.setattr(runner, "manifest", unreadable)
    assert runner.mode_now() == "SIMULATION", "unknown must mean no writes"


@pytest.mark.asyncio
async def test_the_runner_hands_the_loop_its_live_mode(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch,
) -> None:
    runner, _ = flaky(tmp_path)
    stub(runner, tmp_path, monkeypatch, loop.IncidentStatus.NO_FAULT)
    seen: dict[str, Any] = {}
    real = loop.run_once

    def spy(*a: Any, **kw: Any) -> loop.Incident:
        seen.update(kw)
        return real(*a, **kw)

    monkeypatch.setattr(loop, "run_once", spy)
    inc = await runner.start(use_rca=False)
    await finished(runner, inc.incident_id)
    assert seen["current_mode"] == runner.mode_now



