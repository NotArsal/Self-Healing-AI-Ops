"""The commands around the harness (system audit 2026-12-24: findings 17, 24, 28)."""

from __future__ import annotations

import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

import pytest
import yaml

ROOT = Path(__file__).resolve().parents[3]


# --- 17 ----------------------------------------------------------------------


@pytest.mark.skipif(sys.platform != "win32", reason="make.ps1 is the Windows shim")
@pytest.mark.parametrize("failing,passes", [("ruff", False), ("mypy", False),
                                            ("pytest", False), ("uv-missing", False),
                                            ("nothing", True)])
def test_make_ps1_check_fails_when_a_step_fails(
    failing: str, passes: bool, tmp_path: Path,
) -> None:
    """Every tool is a stub, so this runs the script's own control flow only."""
    shutil.copy(ROOT / "make.ps1", tmp_path)
    (tmp_path / "apps" / "console").mkdir(parents=True)
    bin_dir = tmp_path / "bin"
    bin_dir.mkdir()
    (bin_dir / "pnpm.cmd").write_text("@exit /b 0\r\n")
    if failing != "uv-missing":
        (bin_dir / "uv.cmd").write_text(
            f'@echo %* | findstr /C:"run {failing}" >nul && exit /b 1\r\n@exit /b 0\r\n')
    system = Path(os.environ["SYSTEMROOT"]) / "System32"
    done = subprocess.run(
        [str(system / "WindowsPowerShell" / "v1.0" / "powershell.exe"), "-NoProfile",
         "-ExecutionPolicy", "Bypass", "-File", str(tmp_path / "make.ps1"), "check"],
        capture_output=True, text=True, timeout=120,
        env={**os.environ, "PATH": f"{bin_dir}{os.pathsep}{system}"})
    assert (done.returncode == 0) is passes, done.stdout
    assert ("check: OK" in done.stdout) is passes


# --- 24 ----------------------------------------------------------------------


def test_prometheus_scrapes_the_active_target_once_and_does_not_misname_it() -> None:
    jobs = yaml.safe_load(
        (ROOT / "infra" / "prometheus.yml").read_text("utf-8"))["scrape_configs"]
    target_jobs = [j for j in jobs
                   if any("host.docker.internal" in t
                          for c in j["static_configs"] for t in c["targets"])]
    assert len(target_jobs) == 1, "one active target, on one port (ADR 0039)"
    config = target_jobs[0]["static_configs"][0]
    assert config["targets"] == ["host.docker.internal:8000"]
    assert "project" not in config["labels"]


# --- 28 ----------------------------------------------------------------------


def test_every_phony_target_has_a_recipe() -> None:
    """A name in .PHONY with no recipe exits 0, which reads as a pass."""
    text = (ROOT / "Makefile").read_text("utf-8")
    phony = re.search(r"^\.PHONY:((?:.*\\\n)*.*)$", text, re.M)
    assert phony
    names = phony.group(1).replace("\\", " ").split()
    missing = [n for n in names if not re.search(rf"^{re.escape(n)}:", text, re.M)]
    assert names and not missing


def test_target_up_is_a_working_command() -> None:
    """Four documents give it as the way to start the target."""
    text = (ROOT / "Makefile").read_text("utf-8")
    recipe = re.search(r"^target-up:\n((?:\t.*\n)+)", text, re.M)
    assert recipe
    assert "docker compose up -d" in recipe.group(1) and "exit 1" not in recipe.group(1)


# --- second audit, 2026-12-30 ------------------------------------------------


@pytest.mark.skipif(sys.platform != "win32", reason="make.ps1 is the Windows shim")
def test_make_ps1_up_generates_the_client_first(tmp_path: Path) -> None:
    """The console image needs it; without it a fresh clone does not build."""
    shutil.copy(ROOT / "make.ps1", tmp_path)
    (tmp_path / "apps" / "console").mkdir(parents=True)
    for tool in ("pnpm", "uv", "docker"):
        (tmp_path / f"{tool}.cmd").write_text(f"@echo RAN {tool} %*\r\n@exit /b 0\r\n")
    system = Path(os.environ["SYSTEMROOT"]) / "System32"

    def run(target: str) -> subprocess.CompletedProcess[str]:
        return subprocess.run(
            [str(system / "WindowsPowerShell" / "v1.0" / "powershell.exe"), "-NoProfile",
             "-ExecutionPolicy", "Bypass", "-File", str(tmp_path / "make.ps1"), target],
            capture_output=True, text=True, timeout=120,
            env={**os.environ, "PATH": f"{tmp_path}{os.pathsep}{system}"})

    out = run("up").stdout
    assert -1 < out.find("gen:client") < out.find("RAN docker"), out
    bench = run("bench")
    assert bench.returncode == 1 and "make bench" in bench.stdout
    assert "Not implemented" not in bench.stdout


def test_the_readme_gives_a_fault_to_make_inject() -> None:
    """Without ARGS the command is a usage error."""
    lines = [x for x in (ROOT / "README.md").read_text("utf-8").splitlines()
             if x.startswith("make inject")]
    assert lines and all("ARGS=" in x for x in lines)


def test_no_script_waits_two_seconds_for_ipv6() -> None:
    """Kavach's and the target's ports listen on 127.0.0.1 only (ADR 0045)."""
    slow = [f"{p.name}:{n}" for p in (ROOT / "harness").rglob("*.py")
            for n, line in enumerate(p.read_text("utf-8").splitlines(), 1)
            if re.search(r"http://localhost:(8000|8080|9091)", line)]
    assert slow == []
