"""The step-0 probe scores answers as production does (review of PR 9)."""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

import pytest
import yaml

ROOT = Path(__file__).resolve().parents[3]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from harness.probe_fast_cases import positive, score  # noqa: E402
from kavach.verification.fast import SOURCES_MARKER, load_markers  # noqa: E402


@pytest.mark.parametrize("bar", ["0", "-1"])
def test_a_pass_bar_below_one_is_refused(bar: str) -> None:
    """A bar of 0 lets a case that fails every run qualify."""
    with pytest.raises(argparse.ArgumentTypeError):
        positive(bar)


def test_a_set_that_declares_no_marker_gets_production_s(tmp_path: Path) -> None:
    path = tmp_path / "c.yaml"
    path.write_text(yaml.safe_dump({"cases": []}), encoding="utf-8")
    markers, sources = load_markers(path)
    assert sources == SOURCES_MARKER
    case: dict[str, object] = {"expected_keyword": "Velmora"}
    assert not score("Velmora closed.", case, markers, sources)["passed"], (
        "an answer without sources is rejected, as fast.py rejects it")
    assert score("Velmora closed.\n**Sources:** a.md", case, markers, sources)["passed"]


def test_agent_zero_candidates_opt_out_explicitly() -> None:
    """Agent Zero has no retrieval, so its cases say so rather than relying on
    the probe skipping the check when no marker is declared."""
    doc = yaml.safe_load((ROOT / "harness/agent_zero_candidates.yaml").read_text(encoding="utf-8"))
    assert doc["cases"] and all(c.get("require_sources") is False for c in doc["cases"])
