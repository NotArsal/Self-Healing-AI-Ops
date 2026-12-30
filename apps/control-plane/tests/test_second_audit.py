"""Control-plane findings of the second system audit (2026-12-30). Nothing live is touched."""

from __future__ import annotations

from pathlib import Path

from kavach.audit.log import AuditLog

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
