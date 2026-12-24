# ADR 0043: `permit()` reads container ownership from Docker, not from the plan

**Date:** 2026-12-12
**Status:** **Accepted and built** (branch `feat/ownership-gate`). Owner approved the change to
`safety/` on 2026-12-12 ("lets do both the main experiment and safety gate").

## Context

`ARCHITECTURE.md` §6.3 requires the gate to verify, live, that a container it is asked to touch
belongs to the target's compose project and to a declared service. Review of PR 9 found that it did
not (`RESEARCH_NOTES.md` §18): the loop filled the request's `compose_project` from the policy, and
`permit()` step 1 compared it with the same policy field. The check could not fail. The loop also
never set `request.container`, so the container branch of step 1 never ran.

The real label checks ran later, in `restart_container.prepare()` and the Docker adapter. They work,
but a refusal there writes no gate decision to the audit chain, and §6.3 forbids the adapter being
the only thing between a typo and a wrong container.

## Decision

1. **New `safety/ownership.py`.** `live_ownership_problem()` reads the container by name through a
   lookup and returns why it may not be touched, or nothing. It denies, in §6.3's order:
   - a compose-project label other than the target's (step 1);
   - a compose-service label that is not declared, or is not the plan's service (step 2). A manifest
     that declares no services permits no container;
   - a container that cannot be read now (step 4: re-resolved at decision time, not cached).
2. **Fail closed.** A plan that names a container is denied when no lookup is wired, and when Docker
   cannot be read. A check skipped when it cannot run is not a check.
3. **The gate still never imports Docker.** `SafetyEngine` takes the lookup once, at construction.
   The runner wires `executor/adapters/docker.target_container_state`, so the adapter stays the only
   module that imports the Docker SDK.
4. **The loop passes the action's container** to `permit()` (`request.container`). Empty for actions
   that touch no container, which keep the existing manifest checks.
5. **The later checks stay**, as a second layer: `prepare()` re-checks the labels and the adapter pins
   the container instance between prepare and restart.

## Tests

Seven deny-and-pass cases in `tests/test_safety.py`. The important one gives the gate a request
carrying the manifest's own project, exactly as the loop fills it, and a lookup that reports another
project. The old step 1 allowed it; the new one denies it. That is the test the tautology passed:
one that supplies state the caller does not control.

## Consequences

- **The gate's check is not the first one to run.** `build_restart()` calls `prepare()` while the
  action is built, before `permit()`, and `prepare()` already refuses wrong labels. So a wrong
  container is usually refused there, as an escalation without a `permit` audit row, exactly as
  before. The gate's check matters when `prepare()` passes but the gate's own read disagrees (a
  container replaced or relabelled in between, or a future action that skips `prepare()`), and it is
  the check §6.3 requires. Moving `permit()` ahead of `prepare()` would need the loop reordered; not
  done here.
- Every container action now costs one extra Docker read at the gate.
- The paper may now say the gate verifies container ownership live. It may not say every refusal of
  a wrong container is audited by the gate.
