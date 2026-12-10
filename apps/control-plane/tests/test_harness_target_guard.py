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

# A repository-owned manifest, so CI runs both assertions without the Fabric
# checkout (review of PR 9: the test used to skip there).
MANIFEST = {   # the shape test_manifest.py validates
    "apiVersion": "kavach/v1",
    "project": {"name": "t", "compose_file": "./docker-compose.yml", "compose_project": "t_proj",
                "git": {"base_branch": "dev", "ops_branch": "kavach/ops", "push": False,
                        "protected_branches": ["main"]}},
    "services": {"api": {"role": "application", "health": "http://x/healthz"}},
    "slo": [{"name": "s", "expression": "up", "comparator": "<", "threshold": 1.0,
             "window_s": 60}],
    "verification": {"fast": {"set": "kavach/verification/fast_set.yaml"}},
    "denied_mutations": ["embed_model_change", "data_delete", "database_drop",
                         "scale_to_zero", "migration"],
}
EVIDENCE = {
    "application_service": "api",
    "application_note": "the service that serves /v1/chat",
    "retrieval": False,
    "metrics": {"chat_error_ratio": "< 0.05"},
    "config_keys": ["max_tokens"],
    "fast_case_expected": "PASS",
    "fast_case_note": "no retrieval",
    "health_expected": "ok",
    "log_container": "t_api",
}


def test_refuses_a_target_that_declares_evidence_and_allows_one_that_does_not(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch,
) -> None:
    doc: dict[str, object] = {**MANIFEST, "evidence": EVIDENCE}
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
