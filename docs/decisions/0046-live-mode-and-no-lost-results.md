# ADR 0046: The mode is read again before a write, and a result is never lost

**Date:** 2026-12-24
**Status:** **Accepted and built** (branch `fix/audit-2026-12-24`). The owner approved fixing these on
2026-12-24.

## Context

The system audit of 2026-12-24 found three faults in the healing loop. Each has a test that failed
on the old code.

1. **SIMULATION did not stop a run in progress.** The mode was read once, when the run started. A run
   takes minutes, so an operator could press SIMULATION and still see a write.
2. **An error after the write skipped the undo.** A check that raised (a dropped connection, a body
   that is not JSON, a full disk under the audit log) left the loop by the crash path. The change
   stayed on the target, was not undone, and the record did not mention it. A write that timed out
   after the target applied it was reported as "left as found".
3. **A result the database refused was gone.** `save()` swallowed the failure and nothing tried again.
   After a restart the incident was closed as "never saved", even when the audit log knew the result.

## Decision

1. **The mode is read again at the gate and once more just before the write,** inside the writer lock.
   The stricter of the two applies, so a change during a run can stop it and never loosen it. A mode
   that cannot be read counts as SIMULATION.
2. **An undo still runs after a switch to SIMULATION.** This is the one write that can follow the
   switch. The change was made before it, and leaving a failed repair on the target is worse than
   putting the captured state back.
3. **A check that raises has failed.** After a write, every check that cannot run counts as not passed,
   so the undo runs and the incident is escalated with the reason.
4. **After a failed write the target is asked.** If it still has its earlier settings, the outcome is
   "left as found". If not, or if it cannot be read, it is treated as a partial write: audited,
   counted against the limits, and undone.
5. **An audit row that cannot be written after the fact does not change what happened.** The incident
   carries the failure in its own text. Before a write the rule is unchanged: no `execute_start` row,
   no write. Mode, automatic-check, approve and reject changes are audited first and do not happen if
   the row cannot be written.
6. **A result the store refuses is kept in memory and offered again every five seconds.** After a
   restart, the outcome is taken from the last stage the audit log recorded. The status stays
   ESCALATED, because the audit log alone does not hold the verification.
7. **If the manifest cannot be read at startup** and the last mode a person set was SIMULATION or
   APPROVAL, the mode is SIMULATION until a person sets it again.
8. **A parked plan of another project is left alone at startup.** Its approval would be for a target it
   was never shown.

## Rejected

- **Cancel the run when the mode changes.** Stopping a thread in the middle of a write leaves a state
  nobody can describe. Checking before the write gives the same protection.
- **Store unsaved results in a file.** The audit log is already on disk and already says how far the
  repair got.
- **Move a lost run to RESOLVED at startup** when the audit log has a `resolved` row. The state
  machine (ADR 0030) does not allow it, and a person should look once.

## Consequences

- **A small gap remains** between the last mode check and the write itself, about one HTTP request.
- **Editing the manifest to a stricter mode while an operator's mode is set has no effect until the
  operator's mode is cleared by a restart.** This was already so.
- **An unreadable target after a failed write costs one of the five hourly heals,** even if nothing
  landed.
- **Unsaved results are lost if the API stops before the database returns.** The audit log then gives
  the outcome, without the diagnosis or evidence.
- Not run against the live target. The tests use fakes for the target, the store and Docker.
