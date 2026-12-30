"""Control-plane findings of the second system audit (2026-12-30). Nothing live is touched."""

from __future__ import annotations

from pathlib import Path

from kavach import loop
from kavach.api import alerts
from kavach.api.runner import LoopRunner
from kavach.audit.log import AuditLog
from kavach.config import Settings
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
