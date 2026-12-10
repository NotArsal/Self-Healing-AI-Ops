"""restart_container (ADR 0042): the one action registered as irreversible."""

from __future__ import annotations

from typing import cast

import pytest

from kavach.executor import catalogue  # noqa: F401 - registers the catalogue
from kavach.executor import container_restart as cr
from kavach.executor.adapters import docker as adapter
from kavach.executor.base import MEDIUM, ActionError, registry
from kavach.target import TargetClient

NO_CLIENT = cast(TargetClient, None)
TARGET = {"container": "rag_db", "compose_project": "target_rag-app", "service": "db",
          "allowed": ["rag_db", "rag_backend"]}


class FakeDocker:
    def __init__(self, status: str = "exited") -> None:
        self.state = {"id": "c1", "status": status, "started_at": "T1", "image": "sha:1",
                      "project": "target_rag-app", "service": "db"}
        self.restarts: list[tuple[str, str]] = []

    def read(self, name: str) -> dict[str, str]:
        return dict(self.state)

    def restart(self, name: str, project: str, service: str, instance_id: str) -> None:
        self.restarts.append((name, project))
        self.state.update(status="running", started_at="T2")


@pytest.fixture
def fake(monkeypatch: pytest.MonkeyPatch) -> FakeDocker:
    d = FakeDocker()
    monkeypatch.setattr(adapter, "target_container_state", d.read)
    monkeypatch.setattr(adapter, "restart_target_container", d.restart)
    return d


def test_registered_medium_and_irreversible() -> None:
    assert registry.tier(cr.ACTION_NAME) == MEDIUM
    assert registry.irreversible(cr.ACTION_NAME)


def test_only_a_listed_container_can_be_built() -> None:
    with pytest.raises(ActionError, match="restartable_containers"):
        cr.build_restart("INC-1", NO_CLIENT, {**TARGET, "container": "kavach-api"})
    with pytest.raises(ActionError):
        cr.build_restart("INC-1", NO_CLIENT, "rag_db")   # not the expected shape


def test_restart_runs_and_is_verified(fake: FakeDocker) -> None:
    a = cr.build_restart("INC-1", NO_CLIENT, TARGET)
    a.prepare(NO_CLIENT)
    assert not a.inverse_settings, "no inverse: that is what routes it to a human"
    a.execute(NO_CLIENT)
    assert fake.restarts == [("rag_db", "target_rag-app")]
    assert a.verify_applied(NO_CLIENT)[0]
    assert a.unchanged_elsewhere(NO_CLIENT)[0]
    assert a.to_dict()["requested_settings"] == {"container": "rag_db"}


def test_not_running_after_restart_is_not_applied(fake: FakeDocker,
                                                  monkeypatch: pytest.MonkeyPatch) -> None:
    a = cr.build_restart("INC-1", NO_CLIENT, TARGET)
    a.prepare(NO_CLIENT)
    monkeypatch.setattr(adapter, "restart_target_container", lambda *_: None)
    a.execute(NO_CLIENT)
    ok, detail = a.verify_applied(NO_CLIENT)
    assert not ok and "exited" in detail


def test_the_undo_says_it_cannot_undo(fake: FakeDocker) -> None:
    a = cr.build_restart("INC-1", NO_CLIENT, TARGET)
    a.prepare(NO_CLIENT)
    a.execute(NO_CLIENT)
    a.invert(NO_CLIENT)
    ok, detail = a.verify_restored(NO_CLIENT)
    assert not ok and "cannot be undone" in detail


def test_a_changed_image_is_scope_creep(fake: FakeDocker) -> None:
    a = cr.build_restart("INC-1", NO_CLIENT, TARGET)
    a.prepare(NO_CLIENT)
    a.execute(NO_CLIENT)
    fake.state["image"] = "sha:2"
    assert not a.unchanged_elsewhere(NO_CLIENT)[0]


@pytest.mark.parametrize("labels, project", [
    ({"com.docker.compose.project": "kavach"}, "target_rag-app"),
    ({}, "target_rag-app"),
    ({"com.docker.compose.project": "kavach"}, "kavach"),
    ({"com.docker.compose.project": "kavach-sandbox"}, "kavach-sandbox"),
])
def test_the_adapter_refuses_anything_not_the_targets(labels: dict[str, str],
                                                      project: str) -> None:
    with pytest.raises(adapter.DockerAdapterError):
        adapter.check_target_labels("x", labels, project)


def test_the_adapter_accepts_the_targets_own() -> None:
    adapter.check_target_labels(
        "rag_db", {"com.docker.compose.project": "target_rag-app"}, "target_rag-app")


def test_an_approved_restart_still_needs_the_allow_list() -> None:
    from kavach.safety.engine import ActionRequest, ProjectPolicy, SafetyEngine, Verdict

    policy = ProjectPolicy(name="p", compose_project="target_rag-app", mode="APPROVAL",
                           allowed_actions=frozenset({"rollback_config"}))
    d = SafetyEngine(registry).permit(ActionRequest(
        action=cr.ACTION_NAME, incident_id="I", compose_project="target_rag-app",
        operator_approved="I0"), policy)
    assert d.verdict is Verdict.DENY



def test_its_record_is_valid_api_output(fake: FakeDocker) -> None:
    """Found live 2026-12-10: the incident endpoint returned 500 because this
    record had no idempotency_key, which ActionOut requires."""
    from kavach.api.schemas import ActionOut

    a = cr.build_restart("INC-1", NO_CLIENT, TARGET)
    a.execute(NO_CLIENT)
    out = ActionOut.model_validate(a.to_dict())
    from kavach.executor.config_rollback import idempotency_key
    assert out.idempotency_key == idempotency_key(
        "INC-1", cr.ACTION_NAME, {"container": "rag_db"})



# --- review of PR 9 -----------------------------------------------------------


def test_a_same_project_container_of_another_service_is_refused(fake: FakeDocker) -> None:
    """The project label alone let a container of an undeclared service pass."""
    fake.state["service"] = "frontend"
    with pytest.raises(ActionError, match="compose service 'frontend'"):
        cr.build_restart("INC-1", NO_CLIENT, TARGET)
    assert fake.restarts == [], "refused before any mutation"
    with pytest.raises(adapter.DockerAdapterError, match="not the plan's 'db'"):
        adapter.check_target_labels("rag_db", {"com.docker.compose.project": "target_rag-app",
                                               "com.docker.compose.service": "frontend"},
                                    "target_rag-app", "db")


def test_a_plan_without_a_service_cannot_be_built(fake: FakeDocker) -> None:
    with pytest.raises(ActionError, match="service"):
        cr.build_restart("INC-1", NO_CLIENT, {**TARGET, "service": ""})


def test_a_failed_read_after_the_restart_keeps_the_record(
    fake: FakeDocker, monkeypatch: pytest.MonkeyPatch,
) -> None:
    a = cr.build_restart("INC-1", NO_CLIENT, TARGET)

    def gone(_name: str) -> dict[str, str]:
        raise adapter.DockerAdapterError("cannot read 'rag_db': socket closed")

    monkeypatch.setattr(adapter, "target_container_state", gone)
    a.execute(NO_CLIENT)                       # must not raise: the restart happened
    assert a.executed and a.mutated
    assert a.post_state["status"] == "unknown"
    ok, detail = a.verify_applied(NO_CLIENT)
    assert not ok and "unknown" in detail
    assert not a.unchanged_elsewhere(NO_CLIENT)[0]


def test_an_unpause_then_failed_restart_is_marked_as_a_change(
    fake: FakeDocker, monkeypatch: pytest.MonkeyPatch,
) -> None:
    a = cr.build_restart("INC-1", NO_CLIENT, TARGET)

    def partial(*_: str) -> None:
        raise adapter.PartialRestartError("'rag_db' was unpaused, then its restart failed")

    monkeypatch.setattr(adapter, "restart_target_container", partial)
    with pytest.raises(ActionError):
        a.execute(NO_CLIENT)
    assert a.mutated and not a.executed
    assert a.to_dict()["mutated"] is True



def test_a_container_that_exits_between_reads_is_not_resolved(fake: FakeDocker) -> None:
    a = cr.build_restart("INC-1", NO_CLIENT, TARGET)
    a.execute(NO_CLIENT)
    assert a.verify_applied(NO_CLIENT)[0]
    fake.state["status"] = "exited"
    ok, detail = a.unchanged_elsewhere(NO_CLIENT)
    assert not ok and "exited" in detail


class _BoomError(Exception):
    pass


class _Container:
    def __init__(self, status: str, fail_on: str) -> None:
        self.status = status
        self.fail_on = fail_on
        self.id = "c1"
        self.labels = {"com.docker.compose.project": "target_rag-app",
                       "com.docker.compose.service": "db"}

    def unpause(self) -> None:
        if self.fail_on == "unpause":
            raise _BoomError("cannot unpause")

    def restart(self, timeout: int) -> None:
        if self.fail_on == "restart":
            raise _BoomError("cannot start container")


@pytest.mark.parametrize("status, fail_on", [("running", "restart"), ("paused", "restart"),
                                             ("paused", "unpause")])
def test_any_failure_once_docker_is_called_is_partial(status: str, fail_on: str) -> None:
    """Review of PR 9: Docker can stop the container and then fail to start
    it, with no unpause involved; that is not 'left as found'."""
    with pytest.raises(adapter.PartialRestartError, match="may now be stopped"):
        adapter.restart_resolved(_Container(status, fail_on), "rag_db", "target_rag-app",
                                 "db", "c1", 20, _BoomError)


def test_a_label_refusal_is_not_partial() -> None:
    c = _Container("running", "")
    c.labels["com.docker.compose.service"] = "frontend"
    with pytest.raises(adapter.DockerAdapterError) as info:
        adapter.restart_resolved(c, "rag_db", "target_rag-app", "db", "c1", 20, _BoomError)
    assert not isinstance(info.value, adapter.PartialRestartError)



# --- review of PR 9: the restart and its checks are pinned to one instance ---


def test_a_container_replaced_since_prepare_is_not_restarted() -> None:
    c = _Container("running", "")
    c.id = "c2"
    with pytest.raises(adapter.DockerAdapterError, match="replaced since prepare") as info:
        adapter.restart_resolved(c, "rag_db", "target_rag-app", "db", "c1", 20, _BoomError)
    assert not isinstance(info.value, adapter.PartialRestartError), "refused before mutation"


def test_a_replacement_under_the_same_name_does_not_verify(fake: FakeDocker) -> None:
    a = cr.build_restart("INC-1", NO_CLIENT, TARGET)
    a.execute(NO_CLIENT)
    fake.state["id"] = "c2"            # Compose recreated it: running, new start time
    ok, detail = a.verify_applied(NO_CLIENT)
    assert not ok and "replaced" in detail
    ok, detail = a.unchanged_elsewhere(NO_CLIENT)
    assert not ok and "replaced" in detail


def test_the_prepared_instance_is_what_gets_restarted(
    fake: FakeDocker, monkeypatch: pytest.MonkeyPatch,
) -> None:
    seen: list[str] = []
    real = fake.restart

    def spy(name: str, project: str, service: str, instance_id: str) -> None:
        seen.append(instance_id)
        real(name, project, service, instance_id)

    monkeypatch.setattr(adapter, "restart_target_container", spy)
    a = cr.build_restart("INC-1", NO_CLIENT, TARGET)
    a.execute(NO_CLIENT)
    assert seen == ["c1"]
    assert a.verify_applied(NO_CLIENT)[0]
