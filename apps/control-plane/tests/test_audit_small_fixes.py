"""Smaller faults found by the system audit of 2026-12-24, one test each."""

from __future__ import annotations

import asyncio
import threading
from types import SimpleNamespace
from typing import Any

import pytest

from kavach import loop
from kavach.api import routes
from kavach.api.events import EventBus
from kavach.db.store import IncidentStore
from kavach.executor.adapters import docker as docker_adapter
from kavach.llm import providers
from kavach.llm.client import LlmError, LlmResponse
from kavach.rca import evidence


def test_a_failed_question_never_leaves_the_target(monkeypatch: pytest.MonkeyPatch) -> None:
    """The target logs the question again when answering it fails. That line
    matches the "Failed" signal, so it went to the cloud model as evidence. A
    question with a line break in it kept its second line."""
    raw = ("2026-11-17 13:51:05,300 [ERROR] main: Failed to answer question "
           "'I need help.\nWhat is my diagnosis?': Cannot connect\n"
           "Traceback (most recent call last):\n"
           "RuntimeError: Cannot connect to LLM endpoint\n"
           "2026-11-17 13:51:06,000 [INFO] main: Received chat question: 'My\n"
           "Error is private'\n"
           "INFO:     172.18.0.1:50 - \"POST /v1/chat HTTP/1.1\" 500 Internal Server Error")
    monkeypatch.setattr(docker_adapter, "container_logs", lambda *_a, **_k: raw)
    want = ["Traceback (most recent call last):",
            "RuntimeError: Cannot connect to LLM endpoint",
            'INFO:     172.18.0.1:50 - "POST /v1/chat HTTP/1.1" 500 Internal Server Error']
    assert evidence._recent_logs("rag_backend") == want
    assert evidence.target_log_lines() == want[::-1]


def read_log(monkeypatch: pytest.MonkeyPatch, raw: str) -> list[str]:
    monkeypatch.setattr(docker_adapter, "container_logs",
                        lambda _c, tail=60: "\n".join(raw.splitlines()[-tail:]))
    return evidence._recent_logs("rag_backend")


def test_a_traceback_that_shows_the_question_variable_keeps_its_error(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """The source line has `question=question`, a name and not a question. The
    whole rest of the traceback was dropped, and with it the only error text."""
    kept = read_log(monkeypatch, (
        "2026-11-17 13:51:05,300 [ERROR] main: Failed to answer question 'private\n"
        "Error private': bad format\n"
        "Traceback (most recent call last):\n"
        '  File "/app/rag.py", line 260, in answer\n'
        '    prompt = render("answer", context=context, question=question)\n'
        "ValueError: Single '}' encountered in format string\n"
        'INFO:     172.18.0.1:50 - "GET /healthz HTTP/1.1" 200 OK'))
    assert kept == ["Traceback (most recent call last):",
                    "ValueError: Single '}' encountered in format string"]


@pytest.mark.parametrize("pasted", ["ERROR: patient private", "[1] Error private"])
def test_a_question_with_a_pasted_log_line_is_dropped_whole(
    pasted: str, monkeypatch: pytest.MonkeyPatch,
) -> None:
    assert read_log(monkeypatch, (
        "2026-11-17 13:51:06,000 [INFO] main: Received chat question: 'Why?\n"
        f"{pasted}'\n"
        "ERROR:    Exception in ASGI application")) == [
            "ERROR:    Exception in ASGI application"]


PASTED = ("Traceback (most recent call last):\n"
          '  File "private.py", line 1\n'
          "Error: patient private")
REAL = ("Traceback (most recent call last):\n"
        "RuntimeError: Cannot connect to LLM endpoint\n")
ACCESS = 'INFO:     172.18.0.1:50 - "GET /healthz HTTP/1.1" 200 OK\n'
RECEIVED = "2026-11-17 13:51:06,000 [INFO] main: Received chat question: "
FAILED = "2026-11-17 13:51:07,000 [ERROR] main: Failed to answer question "


@pytest.mark.parametrize(("raw", "real_error"), [
    (f"{RECEIVED}'Why?\n{PASTED}'\n{ACCESS}", False),
    (f"{FAILED}'Why?\n{PASTED}': Cannot connect\n{REAL}{ACCESS}", True),
    # The question quotes the failure line itself, whole or in part.
    (f"{RECEIVED}'Why?\nFailed to answer question \n{PASTED}'\n{ACCESS}", False),
    (f"{RECEIVED}'Failed to answer question \n{PASTED}'\n{ACCESS}", False),
    (f"{FAILED}'Why?\n{PASTED}\nReceived chat question\n{PASTED}': no\n{REAL}{ACCESS}", True),
    # Still being written: the last traceback so far may be the pasted one.
    (f"{FAILED}'Why?\n{PASTED}': Cannot connect\n", False),
], ids=["received", "failed", "names_failure", "names_failure_first_line", "both", "unfinished"])
def test_a_pasted_traceback_stays_out_and_the_real_one_stays_in(
    raw: str, real_error: bool, monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Review of PR 15: a pasted traceback ended the dropping, and the rest of
    the question went to the model and the log page. The target writes its own
    traceback after the question, so only the last one is the target's."""
    want = REAL.splitlines() if real_error else []
    assert read_log(monkeypatch, raw) == want
    shown = "\n".join(evidence.target_log_lines())
    assert "private" not in shown and ("Cannot connect to LLM" in shown) is real_error


def test_the_cause_of_a_chained_error_is_kept(monkeypatch: pytest.MonkeyPatch) -> None:
    """Python writes one traceback for each error in a chain, the cause first."""
    chain = "\nDuring handling of the above exception, another exception occurred:\n\n"
    second = "Traceback (most recent call last):\nKeyError: 'ranker'\n"
    raw = f"{FAILED}'Why?\n{PASTED}\n{chain}{PASTED}': no\n{REAL}{chain}{second}{ACCESS}"
    assert read_log(monkeypatch, raw) == (REAL + second).splitlines()


def test_a_window_that_starts_inside_a_question_or_a_traceback(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """The line that says what the first lines are has scrolled out of the
    window: a question must not pass, and an error must not be lost."""
    fill = 'INFO:     172.18.0.1:50 - "POST /v1/chat HTTP/1.1" 200 OK\n'
    asked = "2026-11-17 13:51:06,000 [INFO] main: Received chat question: 'x\n"
    assert read_log(monkeypatch, asked + "Error private\n" + fill * 59) == []
    assert read_log(monkeypatch, asked + "Error private\n" * 400 + fill * 5) == []
    assert read_log(monkeypatch, asked + (PASTED + "\n") * 800 + fill * 5) == []
    # A long paste is still inside the window, and so is the real error after it.
    assert read_log(monkeypatch, asked + "ERROR: private Error\n" * 600 + fill * 5) == []
    long = f"{FAILED}'x\n" + "private Error\n" * 300 + f"': no\n{REAL}{ACCESS}"
    assert read_log(monkeypatch, long) == REAL.splitlines()
    trace = "Traceback (most recent call last):\n" + "  frame\n" * 70
    assert read_log(monkeypatch, fill * 300 + trace + "RuntimeError: real") == [
        "RuntimeError: real"]


def test_a_dead_database_connection_is_noticed_within_a_minute(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Review of PR 15: a read on a connection that died without a word held the
    one reader thread for as long as the system defaults allow, about two hours."""
    from kavach.db import store as store_module

    seen: dict[str, Any] = {}

    def engine(_url: str, **kw: Any) -> None:
        seen.update(kw["connect_args"])
        raise RuntimeError("not needed")

    monkeypatch.setattr(store_module, "create_engine", engine)
    assert IncidentStore("postgresql://x/y").init() is False
    waiting = seen["keepalives_idle"] + seen["keepalives_interval"] * seen["keepalives_count"]
    assert 0 < waiting <= 60                        # it waits for an answer
    assert 0 < seen["tcp_user_timeout"] <= 60_000   # it has sent something, in ms


def test_a_nul_in_a_log_line_does_not_lose_the_incident() -> None:
    """Postgres refuses NUL in text and JSON, so the whole row was refused."""
    from kavach.db.store import json_safe
    assert json_safe({"items": ["a\x00b"]}) == {"items": ["ab"]}


def test_a_nul_in_a_hypothesis_or_a_timeline_line_is_removed(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """The incident was cleaned and its hypotheses were not, so Postgres still
    refused all of it, on every retry."""
    from contextlib import contextmanager

    from kavach.db.store import IncidentStore

    added: list[Any] = []
    session = SimpleNamespace(add=added.append, flush=lambda: None,
                              execute=lambda _s: None, get=lambda *_a: None)

    @contextmanager
    def fake(committed: list[bool] | None = None) -> Any:
        yield session
        if committed is not None:
            committed.append(True)

    store = IncidentStore("postgresql+psycopg://nobody@127.0.0.1:1/none")
    monkeypatch.setattr(store, "_session", fake)
    assert store.save_outcome({"incident_id": "INC-1"}, {"action": "a\x00"},
                              [{"rank": 1, "description": "F0\x006",
                                "evidence_ids": ["E\x001"]}])
    store.save_event({"incident_id": "INC-1", "message": "m\x00"})
    text = [v for row in added for v in vars(row).values() if isinstance(v, (str, list))]
    assert text and not any("\x00" in str(v) or "\\x00" in str(v) for v in text)


@pytest.mark.parametrize("raw", ["", '{"fault_class": "F0'])
def test_an_unusable_reply_from_the_primary_asks_the_backup(raw: str) -> None:
    class Model:
        def __init__(self, name: str, reply: str) -> None:
            self.model, self.reply = name, reply

        def available(self) -> bool:
            return True

        def structured(self, system: str, user: str, schema: dict[str, Any],
                       temperature: float = 0.0) -> LlmResponse:
            return LlmResponse(raw=self.reply, model=self.model, latency_s=0.1,
                               provider=self.model)

    good = Model("backup", '{"fault_class": "F06"}')
    r = providers.BackupClient(Model("primary", raw), good).structured("s", "u", {})
    assert r.provider == "backup"
    with pytest.raises(LlmError, match=r"primary failed.*backup failed"):
        providers.BackupClient(Model("primary", raw), Model("b", raw)).structured("s", "u", {})


def test_publishing_to_a_closed_event_loop_is_not_an_error() -> None:
    """At shutdown the error overwrote a finished run's stored result."""
    closed = asyncio.new_event_loop()
    closed.close()
    EventBus().publish_threadsafe(closed, "resolve", "ok", "done")


@pytest.mark.asyncio
async def test_an_event_published_during_the_replay_is_not_lost() -> None:
    bus = EventBus()
    bus.publish("detect", "ok", "first")
    bus.publish("detect", "ok", "second")
    stream = bus.subscribe(replay=True)
    got = [(await anext(stream))["message"]]
    bus.publish("resolve", "ok", "during")      # the socket is still sending
    got += [(await anext(stream))["message"], (await anext(stream))["message"]]
    assert got == ["first", "second", "during"]
    await stream.aclose()
    assert bus.subscriber_count == 0


def test_a_docker_timeout_is_a_docker_failure(monkeypatch: pytest.MonkeyPatch) -> None:
    """The SDK lets the HTTP library's own timeout through. It is not a
    DockerException, so a restart that may have stopped the container was
    recorded as a run that never got there."""
    from requests.exceptions import ReadTimeout

    class Container:
        id, status = "c1", "running"
        labels = {"com.docker.compose.project": "target_rag-app",  # noqa: RUF012
                  "com.docker.compose.service": "db"}

        def restart(self, timeout: int) -> None:
            raise ReadTimeout("read timed out")

    def client(get: Any) -> Any:
        return SimpleNamespace(containers=SimpleNamespace(get=get), close=lambda: None)

    def slow(_name: str) -> Any:
        raise ReadTimeout("read timed out")

    def restart() -> None:
        docker_adapter.restart_target_container("rag_db", "target_rag-app", "db", "c1")

    monkeypatch.setattr("docker.from_env", lambda: client(lambda _n: Container()))
    with pytest.raises(docker_adapter.PartialRestartError, match="timed out"):
        restart()
    monkeypatch.setattr("docker.from_env", lambda: client(slow))
    with pytest.raises(docker_adapter.DockerAdapterError, match="timed out"):
        docker_adapter.target_container_state("rag_db")

    def no_docker() -> Any:
        raise ReadTimeout("read timed out")

    monkeypatch.setattr("docker.from_env", no_docker)
    with pytest.raises(docker_adapter.DockerAdapterError) as refused:
        restart()
    assert not isinstance(refused.value, docker_adapter.PartialRestartError)


@pytest.mark.asyncio
async def test_the_log_page_reads_the_active_targets_container(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    asked: list[str] = []

    def logs(container: str, tail: int = 60) -> str:
        asked.append(container)
        return ""

    monkeypatch.setattr(docker_adapter, "container_logs", logs)

    def runner(manifest: Any) -> Any:
        return SimpleNamespace(manifest=manifest)

    def unreadable() -> Any:
        raise OSError("no manifest")

    spec = SimpleNamespace(evidence=SimpleNamespace(log_container="lightrag"))
    await routes.target_logs(runner(lambda: spec))
    await routes.target_logs(runner(lambda: SimpleNamespace(evidence=None)))
    await routes.target_logs(runner(unreadable))
    assert asked == ["lightrag", "rag_backend", "rag_backend"]


def test_an_old_action_record_without_every_field_still_opens() -> None:
    """INC-20261210-105616 answered 500: its row predates `idempotency_key`."""
    inc = loop.Incident(incident_id="INC-1", project="simple-rag", action={
        "incident_id": "INC-1", "action": "restart_container", "risk_tier": "MEDIUM",
        "requested_settings": {}, "inverse_settings": {}})
    out = routes.incident_out(inc)
    assert out.action is not None and out.action.idempotency_key == ""


@pytest.mark.asyncio
async def test_a_slow_database_does_not_stop_the_event_loop() -> None:
    """These reads ran on the event loop, so a hung Postgres froze /healthz,
    the live feed and the automatic checks with them."""
    threads: list[int] = []

    def slow(result: Any) -> Any:
        def read(*_a: Any, **_k: Any) -> Any:
            threads.append(threading.get_ident())
            return result
        return read

    runner: Any = SimpleNamespace(
        history=slow([]), find=slow(loop.Incident(incident_id="INC-1", project="p")),
        awaiting=lambda: [], store=SimpleNamespace(events=slow([]), runbooks=slow([])))
    await routes.list_incidents(runner)
    await routes.get_incident("INC-1", runner)
    await routes.incident_events("INC-1", runner)
    await routes.list_runbooks(runner)
    await routes.llm_calls(runner)
    assert len(threads) == 5 and threading.get_ident() not in threads


def test_a_database_that_stopped_answering_is_not_zero_incidents() -> None:
    store = IncidentStore("postgresql+psycopg://nobody@127.0.0.1:1/none", connect_timeout=1)
    assert store.init(create=False) is True      # connects lazily, so this "worked"
    assert store.fleet_metrics()["available"] is False
    assert store.unavailable_reason, "and says why"
