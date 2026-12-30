"""Live project ownership for `permit()` step 1 (ARCHITECTURE.md §6.3, FR-26).

WHY THIS EXISTS
Before this module, step 1 compared the plan's compose project with the
manifest's, and the loop filled the plan's value FROM the manifest. The check
could not fail: a tautology (RESEARCH_NOTES.md §18). The real label checks ran
later, in `restart_container.prepare()` and the Docker adapter, where a refusal
writes no gate decision to the audit chain.

Here the gate reads the container's labels from Docker itself, at decision
time, through a lookup wired in once when the engine is built. The caller's
copy of the project name is not trusted for anything.

FAIL CLOSED. A plan that names a container is denied when no lookup is wired,
when Docker cannot be read, or when the container does not exist. An ownership
check that is skipped when it cannot run is not a check.

This module never imports the Docker SDK: `executor/adapters/docker.py` is the
only module allowed to (§6.3). The lookup it is given is that adapter's
`target_container_state`, or a fake in tests.
"""

from __future__ import annotations

from collections.abc import Callable, Mapping

# name -> {"project": ..., "service": ..., ...}; raises on any Docker failure.
ContainerLookup = Callable[[str], Mapping[str, str]]


def live_ownership_problem(
    container: str,
    compose_project: str,
    services: frozenset[str],
    plan_service: str,
    lookup: ContainerLookup | None,
) -> str:
    """Why `container` may not be touched, or "" when its LIVE labels say it may.

    Checks, in §6.3's order: the compose-project label is the target's (1),
    the compose-service label is a declared service (2) and is the plan's
    service (2), and the container exists now, resolved by name at this call
    rather than cached (4).
    """
    if lookup is None:
        return (f"no live Docker lookup is wired into the gate, so the ownership of "
                f"{container!r} cannot be verified; refusing rather than trusting the plan")
    try:
        live = lookup(container)
    except Exception as exc:  # any failure to read is a refusal
        return f"cannot read {container!r} from Docker to verify ownership: {exc}"

    project = str(live.get("project") or "")
    if project != compose_project:
        return (f"{container!r} is labelled compose project {project or '(none)'!r} in "
                f"Docker, not {compose_project!r}. Kavach does not touch what it was "
                f"not onboarded against")
    service = str(live.get("service") or "")
    if service not in services:  # an empty declaration permits none
        return (f"{container!r} runs compose service {service or '(none)'!r}, which is "
                f"not a declared service: {sorted(services)}")
    if plan_service and service != plan_service:
        return (f"{container!r} runs compose service {service or '(none)'!r}, not the "
                f"plan's {plan_service!r}")
    return ""
