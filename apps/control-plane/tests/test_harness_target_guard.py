"""The simple-rag-only experiment scripts refuse a target with its own evidence.

Audit 2026-12-09: the replay tool sent simple-rag's service enum to a LightRAG
frame and every correct answer came back as a schema rejection. Seven older
scripts build simple-rag's whole frame, so they get a guard, not a patch.
"""

from __future__ import annotations

import sys
from pathlib import Path

import pytest
import yaml

from kavach.config import get_settings

ROOT = Path(__file__).resolve().parents[3]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from harness.inject import refuse_unless_simple_rag  # noqa: E402

FABRIC = ROOT.parent / "targets" / "fabric" / "kavach.yaml"


def test_refuses_a_target_that_declares_evidence_and_allows_one_that_does_not(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch,
) -> None:
    if not FABRIC.is_file():
        pytest.skip("Fabric checkout not beside this repository")
    doc = yaml.safe_load(FABRIC.read_text(encoding="utf-8"))
    monkeypatch.setenv("KAVACH_TARGET_PATH", str(tmp_path))
    get_settings.cache_clear()
    try:
        (tmp_path / "kavach.yaml").write_text(yaml.safe_dump(doc), encoding="utf-8")
        with pytest.raises(SystemExit, match="simple-rag only"):
            refuse_unless_simple_rag("x.py")

        del doc["evidence"]
        (tmp_path / "kavach.yaml").write_text(yaml.safe_dump(doc), encoding="utf-8")
        refuse_unless_simple_rag("x.py")
    finally:
        get_settings.cache_clear()
