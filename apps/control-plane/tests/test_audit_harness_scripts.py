"""Harness scripts that carried on after something failed (system audit
2026-12-24: M31, M34, M35, M36, M38, M39, finding 18). Nothing live is touched."""

from __future__ import annotations

import random
import re
import subprocess
import sys
from pathlib import Path
from types import SimpleNamespace
from typing import Any

import pytest

ROOT = Path(__file__).resolve().parents[3]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

import harness.ablation_undo as undo  # noqa: E402
import harness.closure_ablation as closure  # noqa: E402
import harness.human_baseline as human  # noqa: E402
import harness.inject as inject  # noqa: E402
import harness.kavach_baseline as kavach_baseline  # noqa: E402
import harness.report as report  # noqa: E402
import harness.runbook_baseline as runbook_baseline  # noqa: E402
import harness.scenario as scenario  # noqa: E402

# --- M31 ---------------------------------------------------------------------


def test_the_closure_ablation_stops_when_a_revert_fails(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    class Stuck:
        def inject(self) -> None: ...

        def revert(self) -> None:
            raise ConnectionError("target is down")

    monkeypatch.setattr(closure, "build", lambda _fc, _c: Stuck())
    monkeypatch.setattr("kavach.verification.fast.run", lambda *_a, **_k: SimpleNamespace(
        passed=False, pass_rate=0.0))
    monkeypatch.setattr("kavach.detection.base.run_all", lambda *_a: SimpleNamespace(
        fault_class=None, reasons=[], verdict="none"))
    monkeypatch.setattr(closure, "detector_drop_note", lambda *_a: "dropped")
    run = closure.Run(at="", model="", shuffled=False)
    client: Any = None
    with pytest.raises(SystemExit, match="STILL BE ACTIVE"):
        closure.one_incident("F08", 1, client, None, {}, [], 1, False, ("A",), run)
    assert any("REVERT FAILED" in d for d in run.dropped), "it is still recorded"


# --- M34 ---------------------------------------------------------------------


class Client:
    def __init__(self) -> None:
        self.written: list[dict[str, Any]] = []

    def settings(self) -> dict[str, Any]:
        return {"llm_base_url": "http://primary"}

    def apply_settings(self, values: dict[str, Any]) -> None:
        self.written.append(values)


class BadRevert:
    def inject(self) -> None: ...

    def revert(self) -> None:
        raise ConnectionError("revert failed")


def test_act_3_brings_the_backup_back_when_the_revert_fails(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    listeners: list[tuple[str, bool]] = []
    monkeypatch.setattr(scenario, "F01EndpointOutage", BadRevert)
    monkeypatch.setattr(scenario, "proxy", lambda n, up: listeners.append((n, up)))
    monkeypatch.setattr(scenario, "set_mode", lambda m: m)
    monkeypatch.setattr(scenario, "drain", lambda _c: (True, 0.0))
    monkeypatch.setattr(scenario, "warm_up_f01", lambda _c: 0.0)
    monkeypatch.setattr(scenario, "api", lambda *_a: (500, "no"))
    client = Client()
    act = scenario.act3_rollback(client)  # type: ignore[arg-type]
    assert listeners[-1] == ("ollama-backup", True)
    assert client.written == [{"llm_base_url": "http://primary"}]
    assert "revert failed" in act.detail
    assert act.passed is False


def test_act_4_has_not_passed_when_the_database_stays_down(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    def docker(cmd: list[str], **_k: Any) -> None:
        if cmd[1] == "start":
            raise RuntimeError("docker start failed")

    monkeypatch.setattr("subprocess.run", docker)
    monkeypatch.setattr("time.sleep", lambda _s: None)
    monkeypatch.setattr(scenario, "set_mode", lambda m: m)
    monkeypatch.setattr(scenario, "drain_clean", lambda _c: None)
    monkeypatch.setattr(scenario, "api", lambda *_a: (202, {"incident_id": "i1"}))
    monkeypatch.setattr(scenario, "wait_terminal", lambda _i: {"status": "ESCALATED"})
    act = scenario.act4_unknown(Client())  # type: ignore[arg-type]
    assert "docker start failed" in act.detail and act.passed is False


class GoodRevert(BadRevert):
    def revert(self) -> None: ...


def test_an_act_that_healed_but_left_the_backup_down_has_not_passed(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    def proxy(name: str, up: bool) -> None:
        if up and name == "ollama-backup":
            raise ConnectionError("toxiproxy refused")

    monkeypatch.setattr(scenario, "F01EndpointOutage", GoodRevert)
    monkeypatch.setattr(scenario, "proxy", proxy)
    monkeypatch.setattr(scenario, "set_mode", lambda m: m)
    monkeypatch.setattr(scenario, "drain", lambda _c: (True, 0.0))
    monkeypatch.setattr(scenario, "warm_up_f01", lambda _c: 0.0)
    monkeypatch.setattr(scenario, "api", lambda *_a: (202, {"incident_id": "i1"}))
    monkeypatch.setattr(scenario, "wait_terminal", lambda _i: {
        "status": "ESCALATED", "unwind": {"clean": True, "attempted": 1, "restored": 1}})
    act = scenario.act3_rollback(Client())  # type: ignore[arg-type]
    assert "toxiproxy refused" in act.detail and act.passed is False


def _main(monkeypatch: pytest.MonkeyPatch, tmp_path: Path, mode: str,
          restored_to: str) -> tuple[int, list[str]]:
    calls: list[str] = []

    def set_mode(m: str) -> str:
        calls.append(m)
        return restored_to

    monkeypatch.setenv("KAVACH_TARGET_ADMIN_TOKEN", "test-token")
    monkeypatch.setattr(sys, "argv", ["scenario.py", "--acts", "1", "--json-out",
                                      str(tmp_path / "out.json")])
    monkeypatch.setattr(scenario, "api", lambda *_a: (200, {"mode": mode}))
    monkeypatch.setattr(scenario, "corpus", lambda: scenario.EXPECTED_CORPUS)
    monkeypatch.setattr("kavach.target.TargetClient.is_healthy", lambda _s: True)
    monkeypatch.setattr("kavach.verification.fast.run",
                        lambda *_a, **_k: SimpleNamespace(passed=True))
    monkeypatch.setattr(scenario, "rca_model", lambda: "m")
    monkeypatch.setattr(scenario, "act1_autonomous",
                        lambda _c: scenario.Act(1, "t", passed=True))
    monkeypatch.setattr(scenario, "set_mode", set_mode)
    return scenario.main(), calls


def test_the_scenario_refuses_an_api_left_in_autonomous(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path,
) -> None:
    code, calls = _main(monkeypatch, tmp_path, "AUTONOMOUS", "AUTONOMOUS")
    assert (code, calls) == (1, [])


@pytest.mark.parametrize("restored_to,code", [("APPROVAL", 0), ("?", 1)])
def test_a_mode_that_was_not_put_back_is_not_a_clean_run(
    restored_to: str, code: int, monkeypatch: pytest.MonkeyPatch, tmp_path: Path,
) -> None:
    assert _main(monkeypatch, tmp_path, "APPROVAL", restored_to) == (code, ["APPROVAL"])


# --- M35 and finding 18 ------------------------------------------------------


class Active:
    def __init__(self, name: str, log: list[str]) -> None:
        self.name, self.log = name, log
        self.record = SimpleNamespace(pre_state={})

    def is_active(self) -> bool:
        return self.name in ("F07", "F08")

    def revert(self) -> None:
        self.log.append(self.name)


def test_revert_all_goes_on_past_f07(
    monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str],
) -> None:
    reverted: list[str] = []
    monkeypatch.setattr(inject, "build", lambda n, _c, _p: Active(n, reverted))
    args: Any = SimpleNamespace(all=True, fault="", admin_token="", prometheus="")
    assert inject.cmd_revert(args) == 1, "F07 is still active, so not a success"
    assert reverted == ["F08"]
    assert "F07  FAILED" in capsys.readouterr().out


def test_inject_reads_the_token_from_dotenv_and_never_prints_it(
    monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str],
) -> None:
    seen: list[str] = []

    def status(args: Any) -> int:
        seen.append(args.admin_token)
        return 0

    monkeypatch.delenv("KAVACH_TARGET_ADMIN_TOKEN", raising=False)
    monkeypatch.setattr("kavach.config.get_settings",
                        lambda: SimpleNamespace(target_admin_token="from-dotenv"))
    monkeypatch.setattr(inject, "cmd_status", status)
    monkeypatch.setattr(sys, "argv", ["inject.py", "status"])
    assert inject.main() == 0
    assert seen == ["from-dotenv"]
    assert "from-dotenv" not in capsys.readouterr().out


# --- M36 ---------------------------------------------------------------------


@pytest.mark.parametrize("with_ran,without_ran,error,valid", [
    (True, True, "", True),
    (False, False, "", False),
    # The dangerous one: nothing ran WITH undo, so its endpoint is untouched
    # and reads as restored, and this printed "SHOWS A DIFFERENCE".
    (False, True, "", False),
    (True, True, "restore failed: x", False),
])
def test_an_undo_ablation_with_an_arm_that_did_not_run_is_invalid(
    with_ran: bool, without_ran: bool, error: str, valid: bool,
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path,
    capsys: pytest.CaptureFixture[str],
) -> None:
    def run_arm(undo_enabled: bool, _client: Any) -> undo.Arm:
        return undo.Arm(undo_enabled, executed=with_ran if undo_enabled else without_ran,
                        restored_to_pre_state=undo_enabled, error=error)

    out = tmp_path / "ablation.json"
    out.write_text("earlier result", encoding="utf-8")
    monkeypatch.setattr(undo, "run_arm", run_arm)
    monkeypatch.setattr(undo, "refuse_unless_simple_rag", lambda _s: None)
    monkeypatch.setattr(undo, "proxy_state", dict)
    monkeypatch.setattr("harness.ablation_undo.time.sleep", lambda _s: None)
    monkeypatch.setattr("kavach.target.TargetClient.settings",
                        lambda _s: {"llm_base_url": "u"})
    monkeypatch.setattr(sys, "argv", ["ablation_undo.py", "--json-out", str(out)])

    assert undo.main() == (0 if valid else 1)
    text = capsys.readouterr().out
    assert ("INVALID" in text) is not valid
    assert ("SHOWS A DIFFERENCE" in text) is valid
    assert (out.read_text("utf-8") == "earlier result") is not valid


# --- M38 ---------------------------------------------------------------------


def test_an_unfinished_kavach_run_is_not_scored_wrong(
    monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str],
) -> None:
    """The operator gives up at once, while Kavach is still working."""
    order: list[str] = []

    class Fault:
        def inject(self) -> None: ...

        def revert(self) -> None:
            order.append("revert")

    def never(_incident_id: str) -> dict[str, Any]:
        order.append("wait")
        raise TimeoutError("still running")

    monkeypatch.setattr(human, "wait_terminal", never, raising=False)
    monkeypatch.setattr(human, "build_catalogue", lambda _c: {"F08": Fault()})
    monkeypatch.setattr(human, "corpus", dict)
    monkeypatch.setattr(human, "ask", lambda _p: "give up")
    monkeypatch.setattr(human, "api", lambda _p, method="GET": (
        (202, {"incident_id": "i1"}) if method == "POST"
        else (200, {"status": "DETECTING", "fault_class": None})))
    client: Any = None
    run = human.one_run(client, "op", random.Random(1))
    assert run.kavach_correct is None
    assert "wrong" not in capsys.readouterr().out
    assert order == ["wait", "revert"], "the fault stays until Kavach is done"


@pytest.mark.parametrize("said,verdict", [("F08", "correct"), ("F06", "wrong"), ("", "wrong")])
def test_a_finished_kavach_run_is_scored_as_before(
    said: str, verdict: str, monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(human, "wait_terminal", lambda _i: {
        "status": "AWAITING_APPROVAL", "fault_class": said})
    run = human.Run("op", "F08", kavach_incident_id="i1")
    human.score_kavach(run)
    assert human.kavach_verdict(run) == verdict


# --- M39 ---------------------------------------------------------------------


def _bash(script: str) -> subprocess.CompletedProcess[str] | None:
    try:
        return subprocess.run(["bash", "-c", script], capture_output=True,
                              text=True, timeout=60)
    except (OSError, subprocess.TimeoutExpired):
        return None


def test_ctrl_c_ends_the_offline_rehearsal_after_one_restore() -> None:
    probe = _bash("echo ok")
    if probe is None or probe.stdout.strip() != "ok":
        pytest.skip("no working bash on PATH")
    source = (ROOT / "harness" / "offline_rehearsal.sh").read_text("utf-8")
    traps = "\n".join(re.findall(r"^trap .*$", source, re.M))
    assert traps
    done = _bash(f"restore() {{ echo restored; }}\n{traps}\nkill -INT $$\necho DEMO RAN")
    assert done is not None
    assert done.stdout.split("\n")[0] == "restored"
    assert "DEMO RAN" not in done.stdout and done.returncode == 130


# --- second audit, 2026-12-30 ------------------------------------------------


@pytest.mark.parametrize("provider_reply,pulled,runs", [
    ("model qwen2.5:7b-instruct via ollama", True, True),
    # /v1/system names the model from the settings, pulled or not.
    ("model qwen2.5:7b-instruct via ollama", False, False),
    ("not reachable", True, False),
    ("model gpt-oss-120b via groq", True, False),
])
def test_the_offline_rehearsal_uses_the_local_model_or_does_not_run(
    provider_reply: str, pulled: bool, runs: bool,
) -> None:
    """Every outside command is a stub. It blanked the cloud keys and left the
    cloud provider selected, so the demo ran with no usable model."""
    script = f"""
      cd "{ROOT.as_posix()}" || exit 9
      docker() {{ case "$*" in *"up -d"*) echo "UP provider=${{KAVACH_LLM_PROVIDER-unset}}\
 model=${{KAVACH_LLM_MODEL-unset}} backup=[${{KAVACH_LLM_BACKUP_PROVIDER-unset}}]" >&3 ;; esac; }}
      curl() {{ case "$*" in
        *api/tags*) echo '{{"models":[{{"name":"{"qwen2.5:7b-instruct" if pulled else "x"}"}}]}}' ;;
        *system*) echo '{{"dependencies":[{{"name":"Ollama, Kavach path",\
"detail":"{provider_reply}"}}]}}' ;; esac; }}
      uv() {{ case "$*" in *scenario.py*) echo "DEMO RAN" ;; *) echo KAVACH_GROQ_API_KEY ;; esac; }}
      sleep() {{ :; }}
      export -f docker curl uv sleep
      exec 3>&1
      bash harness/offline_rehearsal.sh --no-prompt < /dev/null
    """
    done = _bash(script)
    if done is None or not done.stdout or "WSL" in done.stdout:
        pytest.skip("no Git Bash or Linux bash on PATH")
    ups = [x for x in done.stdout.splitlines() if x.startswith("UP ")]
    if not pulled:
        assert ups == [] and "ollama pull" in done.stdout, "refuse before touching the API"
        return
    assert ups[0] == "UP provider=ollama model=qwen2.5:7b-instruct backup=[]", done.stdout
    assert ups[-1] == "UP provider=unset model=unset backup=[unset]", "not put back"
    assert ("DEMO RAN" in done.stdout) is runs, done.stdout


def test_revert_accepts_a_lower_case_name(monkeypatch: pytest.MonkeyPatch) -> None:
    reverted: list[str] = []
    monkeypatch.setattr(inject, "build", lambda n, _c, _p: Active(n.upper(), reverted))
    args: Any = SimpleNamespace(all=False, fault="f08", admin_token="", prometheus="")
    assert inject.cmd_revert(args) == 0
    assert reverted == ["F08"]


@pytest.mark.parametrize("act", ["act1_autonomous", "act3_rollback"])
@pytest.mark.parametrize("reason", ["blast_radius: 5 this hour", "circuit_breaker: open"])
def test_a_rate_limit_is_named_in_every_act(
    act: str, reason: str, monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(scenario, "F01EndpointOutage", GoodRevert)
    monkeypatch.setattr(scenario, "proxy", lambda _n, _up: None)
    monkeypatch.setattr(scenario, "set_mode", lambda m: m)
    monkeypatch.setattr(scenario, "drain", lambda _c: (True, 0.0))
    monkeypatch.setattr(scenario, "warm_up_f01", lambda _c: 0.0)
    monkeypatch.setattr(scenario, "api", lambda *_a: (202, {"incident_id": "i1"}))
    monkeypatch.setattr(scenario, "wait_terminal", lambda _i: {
        "status": "ESCALATED", "escalation_reason": reason})
    result = getattr(scenario, act)(Client())
    assert result.passed is False and result.limiter is True


@pytest.mark.parametrize("start,puts", [
    ("SIMULATION", ["APPROVAL", "SIMULATION"]),
    ("APPROVAL", []),
    # Left at the stricter mode: a bench must not end by loosening it.
    ("AUTONOMOUS", ["APPROVAL"]),
])
def test_the_bench_puts_simulation_back(
    start: str, puts: list[str], monkeypatch: pytest.MonkeyPatch,
) -> None:
    seen: list[str] = []

    def api(_path: str, method: str = "GET", body: Any = None) -> tuple[int, Any]:
        if method == "PUT":
            seen.append(body["mode"])
        return 200, {"mode": start}

    def crash() -> int:
        raise RuntimeError("bench died")

    monkeypatch.setattr(report, "api", api)
    with pytest.raises(RuntimeError, match="bench died"):
        report.in_approval_mode(crash)
    assert seen == puts


@pytest.mark.parametrize("reply,puts", [
    # A 503 can come after the mode has changed, so it is still put back.
    ({"mode": "SIMULATION"}, ["APPROVAL", "SIMULATION"]),
    # A mode that cannot be read could not be put back: change nothing.
    ("unreadable", []),
])
def test_the_bench_does_not_start_when_the_mode_is_not_sure(
    reply: Any, puts: list[str], monkeypatch: pytest.MonkeyPatch,
) -> None:
    seen: list[str] = []

    def api(_path: str, method: str = "GET", body: Any = None) -> tuple[int, Any]:
        if method == "PUT":
            seen.append(body["mode"])
            return 503, "the manifest could not be read"
        return 200, reply

    monkeypatch.setattr(report, "api", api)

    def bench() -> int:
        raise AssertionError("the bench ran in the wrong mode")

    assert report.in_approval_mode(bench) == 1
    assert seen == puts


@pytest.mark.parametrize("module", [kavach_baseline, human, runbook_baseline])
def test_the_baselines_read_the_token_from_dotenv(
    module: Any, monkeypatch: pytest.MonkeyPatch,
) -> None:
    class StopError(Exception):
        pass

    seen: list[str] = []

    def client(endpoints: Any) -> None:
        seen.append(endpoints.admin_token)
        raise StopError

    monkeypatch.delenv("KAVACH_TARGET_ADMIN_TOKEN", raising=False)
    monkeypatch.setattr(module, "get_settings",
                        lambda: SimpleNamespace(target_admin_token="from-dotenv"))
    monkeypatch.setattr(module, "TargetClient", client)
    monkeypatch.setattr(module, "refuse_unless_simple_rag", lambda *_a: None, raising=False)
    monkeypatch.setattr(sys, "argv", ["baseline.py"] + (
        ["--operator", "x"] if module is human else []))
    with pytest.raises(StopError):
        module.main()
    assert seen == ["from-dotenv"]
