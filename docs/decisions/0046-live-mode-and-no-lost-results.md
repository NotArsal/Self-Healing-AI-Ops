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
   counted against the limits, and undone. Nothing is undone when nothing can have landed: the write
   was never tried, or the target answered it with a 4xx. A difference is then somebody else's change.
5. **An audit row that cannot be written after the fact does not change what happened.** The incident
   carries the failure in its own text. If the row for the repair itself (`execute_done`) cannot be
   written, the repair is still verified, and undone if it did not work. If it did work it is kept, and
   the incident ends ESCALATED, not RESOLVED, because the log does not record the change. Before a write the rule is unchanged: no `execute_start` row,
   no write. Mode, automatic-check, approve and reject changes are audited first and do not happen if
   the row cannot be written.
6. **A result the store refuses is kept in memory and offered again every five seconds,** up to 500 of
   them. A refused one goes to the end of the queue, so one bad row does not hold up the rest. After a
   restart, the outcome is taken from the last stage the audit log recorded. The status stays
   ESCALATED, because the audit log alone does not hold the verification.
7. **If the manifest cannot be read at startup** and the last mode a person set was SIMULATION or
   APPROVAL, the mode is SIMULATION until a person sets it again.
8. **A parked plan of another project is left alone at startup.** Its approval would be for a target it
   was never shown. The same applies when the manifest cannot be read, because the target is then
   unknown. The plan is offered again at the next start that can read it.
9. **Choosing the mode the manifest already sets, with no operator mode in force, changes nothing.**
   It would hide a later edit of the manifest without showing that it does.

## Rejected

- **Cancel the run when the mode changes.** Stopping a thread in the middle of a write leaves a state
  nobody can describe. Checking before the write gives the same protection.
- **Store unsaved results in a file.** The audit log is already on disk and already says how far the
  repair got.
- **Move a lost run to RESOLVED at startup** when the audit log has a `resolved` row. The state
  machine (ADR 0030) does not allow it, and a person should look once.

## Consequences

- **A small gap remains** between the last mode check and the write itself. A request already sent
  cannot be called back.
- **Editing the manifest to a stricter mode while an operator's mode is set has no effect until the
  operator's mode is cleared by a restart.** This was already so.
- **An unreadable target after a failed write costs one of the five hourly heals,** even if nothing
  landed.
- **Unsaved results are lost if the API stops before the database returns.** The audit log then gives
  the outcome, without the diagnosis or evidence.
- Not run against the live target. The tests use fakes for the target, the store and Docker.

## Amendment 2026-12-30: the mode after the audit row, and other people's changes

The review of PR 15 found two gaps. Both were reproduced, and each has a test that failed first.

1. **The last look at the mode came before the `execute_start` row.** SIMULATION set while that row
   was written did not stop the write. The mode is now read once more after the row. If that stops the
   run, an `execute_cancelled` row says nothing was written. A mode change and its own audit row are
   made under one lock, so no run reads the old mode after the log shows the new one.
2. **An undo wrote over whatever was there.** If a person changed the same setting while a reply was
   lost, or while the repair was being checked, the undo put the faulty value back over theirs and
   reported a clean restore. An undo now runs only when the target holds the earlier value or the one
   Kavach wrote. Anything else is somebody else's change: it is left alone, and the incident is
   escalated with that reason. This holds for settings, prompt files and patches. While a prompt
   write has not finished, a file that holds the start of Kavach's own text is that write, cut short,
   and is undone. A patch is compared with the file it produced on the clone, so a patch applied on top
   of a person's edit elsewhere in the same file is left for a person too.

Limits: a target that cannot be read is still undone, as in point 4 above. A change made between that
look and the undo's own write is not seen, because the target has no conditional write. A target that
stores a different value from the one it was sent now goes to a person instead of being undone.
