"""restart_container: restart ONE target container (ADR 0042).

The only action registered IRREVERSIBLE. A restart has no inverse, so
`permit()` lets it run only on a human approval, never automatically, in any
mode. It reaches the system only through `adapters/docker.py`, which refuses
any container whose compose label is not the target's project, and this
module refuses any container not in the manifest's `restartable_containers`.

`invert` does nothing and `verify_restored` says so: an unwind after a failed
verification is reported as NOT clean, never as a restoration.

The PRD lists `restart_container` as LOW for F03/F05 (neither built). It is
MEDIUM here by the owner's decision: MEDIUM is what lets an APPROVED restart
run at all, since an approved HIGH action only goes to the sandbox.
"""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Any

from kavach.executor.adapters import docker as adapter
from kavach.executor.base import MEDIUM, ActionError
from kavach.executor.config_rollback import idempotency_key
from kavach.target import TargetClient

ACTION_NAME = "restart_container"


class RestartContainer:
    def __init__(self, incident_id: str, container: str, compose_project: str) -> None:
        self.incident_id = incident_id
        self.name = ACTION_NAME
        self.risk_tier = MEDIUM
        self.container = container
        self.compose_project = compose_project
        self.target_settings: dict[str, Any] = {"container": container}
        self.idem_key = idempotency_key(incident_id, ACTION_NAME, self.target_settings)
        # Empty on purpose: the loop reads "no inverse" from this, and that is
        # what sends the plan to a human.
        self.inverse_settings: dict[str, Any] = {}
        # The loop waits up to this long for the target to report healthy
        # before verifying: a restarted DB takes seconds to accept connections.
        self.settle_timeout_s = 60
        self.pre_state: dict[str, str] = {}
        self.post_state: dict[str, str] = {}
        self.executed = False
        self.reverted = False
        self.prepared_at = ""
        self.executed_at = ""
        self.error = ""

    def prepare(self, client: TargetClient) -> None:  # noqa: ARG002
        self.pre_state = adapter.target_container_state(self.container)
        self.prepared_at = datetime.now(UTC).isoformat()

    def execute(self, client: TargetClient) -> None:  # noqa: ARG002
        if not self.pre_state:
            raise ActionError("restart_container executed before prepare()")
        try:
            adapter.restart_target_container(self.container, self.compose_project)
        except adapter.DockerAdapterError as exc:
            self.error = str(exc)
            raise ActionError(str(exc)) from exc
        self.executed = True
        self.executed_at = datetime.now(UTC).isoformat()
        self.post_state = adapter.target_container_state(self.container)

    def invert(self, client: TargetClient) -> None:  # noqa: ARG002
        """No inverse exists. Recorded, not faked."""
        self.reverted = False

    def _live(self) -> dict[str, str]:
        """Read now, not the snapshot from execute(): verification must see the
        container as it is when it is checked."""
        self.post_state = adapter.target_container_state(self.container)
        return self.post_state

    def verify_applied(self, client: TargetClient) -> tuple[bool, str]:  # noqa: ARG002
        s = self._live()
        if s.get("status") != "running":
            return False, f"{self.container} is {s.get('status') or 'unknown'} after restart"
        if s.get("started_at") == self.pre_state.get("started_at"):
            return False, f"{self.container} reports the same start time; it did not restart"
        return True, f"{self.container} running, restarted at {s.get('started_at')}"

    def verify_restored(self, client: TargetClient) -> tuple[bool, str]:  # noqa: ARG002
        return False, (f"a restart cannot be undone; {self.container} stays restarted "
                       f"(ADR 0042)")

    def unchanged_elsewhere(self, client: TargetClient) -> tuple[bool, str]:  # noqa: ARG002
        if self._live().get("image") != self.pre_state.get("image"):
            return False, f"{self.container}'s image changed across the restart"
        return True, f"{self.container}: same image, only the process restarted"

    def to_dict(self) -> dict[str, Any]:
        return {
            "incident_id": self.incident_id, "action": self.name,
            "risk_tier": self.risk_tier, "irreversible": True,
            "idempotency_key": self.idem_key,
            "requested_settings": self.target_settings,
            "inverse_settings": self.inverse_settings,
            "pre_state": self.pre_state, "post_state": self.post_state,
            "executed": self.executed, "reverted": self.reverted,
            "prepared_at": self.prepared_at, "executed_at": self.executed_at,
            "error": self.error,
        }


def build_restart(incident_id: str, client: TargetClient, target: Any) -> RestartContainer:
    """`target` is {"container", "compose_project", "allowed"}, from the runner.

    `allowed` is the manifest's `restartable_containers`, read when the plan is
    made, so a container removed from the manifest is refused even if an old
    runbook still names it.
    """
    if not isinstance(target, dict) or not target.get("container"):
        raise ActionError("restart_container needs a container, a compose project "
                          "and the manifest's restartable_containers")
    name = str(target["container"])
    if name not in list(target.get("allowed") or []):
        raise ActionError(f"{name!r} is not in the manifest's restartable_containers: "
                          f"{sorted(target.get('allowed') or [])}")
    action = RestartContainer(incident_id, name, str(target.get("compose_project") or ""))
    action.prepare(client)
    return action
