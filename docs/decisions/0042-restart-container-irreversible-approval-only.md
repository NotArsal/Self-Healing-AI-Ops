# ADR 0042: `restart_container`, the one action that cannot be undone, runs only on a human approval

**Date:** 2026-12-10
**Status:** **Accepted and built** on branch `unknown-fault-flow` (commits 23a209e, 9c5b58f, 298fbfd;
not merged, not pushed). One live run, below. Depends on ADR 0041 (runbooks are its only caller).

## Context

ADR 0041 phase 4 lets a human promote a resolved unknown-fault episode to a runbook: one action from
the existing catalogue. The three unknown faults the owner chose (U1 DB stopped, U2 DB paused, U3
backend CPU-starved) are all infrastructure faults, and the catalogue had no action that touches
infrastructure: `rollback_config`, `switch_llm_endpoint`, `rollback_prompt` and `apply_patch` all write
configuration, prompts or code. A runbook for U1 would have had nothing to point at.

The owner chose to add a container restart (2026-12-10, "Add restart"). Building it hit a rule that
was not anticipated: `permit()` check 5 denies **any** action without a recorded inverse
(`ARCHITECTURE.md` §6.0), approved or not, and a restart has no inverse. A restarted process cannot be
un-restarted.

## Decision (owner's choice: "Approval-only exception")

1. **A narrow exception, not a removal.** An action may be registered `irreversible=True`. Such an
   action passes check 5 and is then forced to `REQUIRE_APPROVAL` unless a human approved it, **in
   every mode**, AUTONOMOUS included. An action without an inverse that is *not* registered
   irreversible is still denied, approved or not, exactly as before. `restart_container` is the only
   action registered irreversible.
2. **MEDIUM, not HIGH, and not the PRD's LOW.** The owner first chose HIGH. HIGH turned out to be
   useless: an approved HIGH action is only ever sent to the sandbox, so a HIGH restart could never
   restart anything. MEDIUM is the lowest tier at which the forced approval is meaningful and the
   action can still run once approved. `PRD.md` lists `restart_container` as LOW for F03/F05, neither
   of which was ever built; this ADR overrides that for the only use that exists.
3. **Never proposed by the model.** It is in `NOT_MODEL_PROPOSABLE`, next to `apply_patch`. The only
   route to it is a runbook a human promoted (ADR 0041), and a runbook plan is itself always sent to a
   human (`RUNBOOK:<id>` in `permit()`).
4. **Only listed containers.** The target's `kavach.yaml` gains `restartable_containers:` (simple-rag:
   `rag_db`, `rag_backend`; not the frontend) and `restart_container` in `allowed_actions`. The list is
   read when the plan is built, not from the stored runbook, so removing a container from the manifest
   stops an old runbook at once.
5. **The adapter refuses anything not the target's.** `executor/adapters/docker.py` (the only module
   allowed the Docker SDK, rule 14) refuses a container whose compose-project label is not the
   target's, and refuses Kavach's own project and the sandbox project outright. The existing
   sandbox-only guard on the other adapter functions is unchanged.
6. **Honest unwind.** `invert()` does nothing and `verify_restored()` returns *False* with "a restart
   cannot be undone". If verification fails after a restart, the incident is reported "prior state NOT
   fully restored", never as a clean rollback.

### Two verification rules found by the first live run (owner-approved 2026-12-10)

The first live restart (INC-20261210-105848) restarted `rag_db`, passed 3/3 fast-set cases, and was
still judged NOT resolved, for two reasons that were not the repair:

- **Health probed too early.** The backend's `/healthz` answered 503 while it reconnected. An action
  may now declare `settle_timeout_s` (restart: 60 s); the loop polls health up to that long and then
  verifies exactly as before. The wait decides nothing: health must still be OK when verification runs.
- **A down DB reads as an empty corpus.** The corpus fingerprint was read as 0 chunks / 0 files while
  the DB was down, then 30 / 2 after. When the before-reading is 0 or missing **and** a baseline
  capture exists, the after-reading must equal the baseline corpus instead. Any other difference still
  fails; with no baseline the strict before/after comparison stays.

Both are in `loop.py` (`wait_healthy`, `corpus_reference`) with their own tests.

## Consequences

- The slide and README line "every action can be undone" is no longer true. It becomes **"every
  action can be undone except a container restart, which always needs a human."**
- This is the first action that mutates a target **container** rather than its configuration, prompts
  or code. It is also the first thing in the catalogue a manifest has to opt into container by container.
- A restart fixes only faults a restart fixes. Expected, not yet measured: U1 (DB stopped) and U2 (DB
  paused: the adapter unpauses before restarting) yes; U3 (CPU limit) no, because a restart keeps the
  container's CPU limit.

## Evidence

| Run | What happened |
|---|---|
| INC-20261210-105752 → 105848 | Runbook 1 matched (similarity 1.00), parked, approved, restarted `rag_db`; **NOT resolved** (the two verification issues above) |
| INC-20261210-110556 → 110645 | Same, after the two rules: health OK after the wait, 3/3 cases, corpus 30/2; **RESOLVED** |

`make check` at 298fbfd: 1010 Python passed, 2 skipped; 197 vitest. One live success is a demonstration
of the mechanism, not a measured rate; the experiment in ADR 0041 is what would measure it.

## Amendment 2026-12-10: three gaps found in review (PR 9), closed with the owner's approval

1. **Service identity.** The adapter checked only the compose *project* label, so a same-project
   container running an undeclared service would pass. The plan's service (the one `permit()` checked
   against the manifest) now travels in the action's target, and the container's live
   `com.docker.compose.service` label must equal it: checked read-only in `prepare()`, and again on the
   container re-resolved by name at the moment of mutation. Live check: `rag_db` reports service `db`;
   runbook 1 names `db`, so it still matches.
2. **A failed read after the restart.** The restart succeeded but a failed state read raised past the
   loop and lost the record. Reads now fail as `DockerAdapterError`; after the restart a failed read is
   recorded as status `unknown`, and verification fails on it rather than raising.
3. **A partial restart.** If the container was unpaused and the restart then failed, the loop said
   "target left as found". The adapter now raises `PartialRestartError`; the action is marked
   `mutated`, its record is kept, `execute_partial` is audited, and the outcome names the container and
   its dependents for inspection.
4. **The instance, not the name** (follow-up review, owner-approved). Compose can replace a container
   under the same name, and a running replacement would have passed both verification reads. The
   container's ID is read in `prepare()`; the restart refuses, before any mutation, a container that is
   no longer that instance; and both verification reads fail if the live ID differs. Live check:
   `rag_db` reports its ID through `target_container_state`.
