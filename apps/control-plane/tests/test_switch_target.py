"""`make target` rewrites exactly the three keys that differ between targets."""

from __future__ import annotations

import sys
from pathlib import Path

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
