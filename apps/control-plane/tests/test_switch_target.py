"""`make target` rewrites exactly the three keys that differ between targets."""

from __future__ import annotations

import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[3]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from harness.switch_target import rewrite  # noqa: E402

ENV = """KAVACH_TARGET_ADMIN_TOKEN=keep-me
KAVACH_TARGET_PATH="D:/x/Target_RAG-App"
TARGET_REPO=../../Target_RAG-App
OTHER=1
"""


def test_switching_sets_the_three_keys_and_leaves_the_rest() -> None:
    out = rewrite(ENV, "lightrag", Path("D:/x"))
    assert 'KAVACH_TARGET_PATH="D:/x/targets/lightrag"' in out
    assert "TARGET_REPO=../../targets/lightrag" in out
    assert "TARGET_PROMPTS=kavach/prompts" in out          # added when missing
    assert "KAVACH_TARGET_ADMIN_TOKEN=keep-me" in out and "OTHER=1" in out
    assert out.count("TARGET_REPO=") == 1


def test_switching_back_is_the_same_file() -> None:
    there = rewrite(ENV, "fabric", Path("D:/x"))
    back = rewrite(there, "simple-rag", Path("D:/x"))
    assert back == rewrite(ENV, "simple-rag", Path("D:/x"))
    assert "TARGET_PROMPTS=prompts" in back


def test_a_malformed_manifest_leaves_env_untouched(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Review of PR 9: .env was rewritten before the manifest was parsed."""
    import harness.switch_target as st

    name, (folder, *_) = next(iter(st.TARGETS.items()))
    repo = tmp_path / "repo"
    repo.mkdir()
    (tmp_path / folder).mkdir(parents=True)
    (tmp_path / folder / "kavach.yaml").write_text("project: [unclosed", encoding="utf-8")
    (repo / ".env").write_text("KEEP=1\n", encoding="utf-8")
    monkeypatch.setattr(st, "ROOT", repo)
    monkeypatch.setattr(sys, "argv", ["switch_target.py", name])
    assert st.main() == 1
    assert (repo / ".env").read_text(encoding="utf-8") == "KEEP=1\n"
