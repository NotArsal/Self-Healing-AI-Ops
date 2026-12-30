"""Baseline logic tests.

The parts that decide whether an artifact is usable. A baseline wrongly marked
healthy is the worst outcome in this module: every later comparison would
inherit the fault as normal, so the guards get the tests.
"""

from pathlib import Path
from typing import Any

import pytest

from kavach.onboarding import baseline as module
from kavach.onboarding.baseline import Baseline, CaseMeasurement, compare


def _case(cid: str = "fv-01", *, kw: bool = True, nonref: bool = True,
          src: bool = True, lat: float = 6.0) -> CaseMeasurement:
    return CaseMeasurement(
        case_id=cid, question="q", expected_keyword="0.91",
        keyword_present=kw, non_refusal=nonref, sources_block=src, latency_s=lat,
    )


def test_case_passes_only_when_all_three_checks_hold() -> None:
    assert _case().passed
    assert not _case(kw=False).passed
    assert not _case(nonref=False).passed
    # The grounding check is the one that makes the probe detect retrieval
    # failure; a case passing without it would report healthy with retrieval
    # destroyed.
    assert not _case(src=False).passed


def test_ungrounded_case_is_not_a_pass() -> None:
    """A keyword-matching, non-refusing answer with no Sources block came from
    model parameters, not the corpus. It must not count."""
    c = _case(kw=True, nonref=True, src=False)
    assert c.keyword_present and c.non_refusal
    assert not c.passed


def test_compare_detects_config_drift() -> None:
    old = Baseline(captured_at="t0", project="p", healthy=True, config_hash="aaa")
    new = Baseline(captured_at="t1", project="p", healthy=True, config_hash="bbb")
    assert any("config_hash" in d for d in compare(old, new))


def test_compare_detects_prompt_change() -> None:
    old = Baseline(captured_at="t0", project="p", healthy=True,
                   prompt_version={"files": {"answer.txt": "aaa"}})
    new = Baseline(captured_at="t1", project="p", healthy=True,
                   prompt_version={"files": {"answer.txt": "zzz"}})
    assert any("prompt" in d for d in compare(old, new))


def test_compare_detects_corpus_change() -> None:
    old = Baseline(captured_at="t0", project="p", healthy=True,
                   corpus_fingerprint={"chunks": 30.0, "files": 2.0})
    new = Baseline(captured_at="t1", project="p", healthy=True,
                   corpus_fingerprint={"chunks": 12.0, "files": 1.0})
    assert any("corpus" in d for d in compare(old, new))


def test_compare_detects_threshold_change() -> None:
    old = Baseline(captured_at="t0", project="p", healthy=True, rerank_threshold=0.35)
    new = Baseline(captured_at="t1", project="p", healthy=True, rerank_threshold=0.9)
    assert any("rerank_threshold" in d for d in compare(old, new))


def test_compare_flags_large_latency_shift_only() -> None:
    old = Baseline(captured_at="t0", project="p", healthy=True, cases=[_case(lat=6.0)])
    same = Baseline(captured_at="t1", project="p", healthy=True, cases=[_case(lat=6.5)])
    slow = Baseline(captured_at="t1", project="p", healthy=True, cases=[_case(lat=20.0)])
    assert not any("latency" in d for d in compare(old, same))
    assert any("latency" in d for d in compare(old, slow))


def test_identical_captures_show_no_drift() -> None:
    a = Baseline(captured_at="t0", project="p", healthy=True, config_hash="h",
                 rerank_threshold=0.35, cases=[_case()],
                 corpus_fingerprint={"chunks": 30.0},
                 prompt_version={"files": {"answer.txt": "d"}})
    b = Baseline(captured_at="t1", project="p", healthy=True, config_hash="h",
                 rerank_threshold=0.35, cases=[_case()],
                 corpus_fingerprint={"chunks": 30.0},
                 prompt_version={"files": {"answer.txt": "d"}})
    assert compare(a, b) == []


def test_render_marks_an_unhealthy_baseline_unusable() -> None:
    bl = Baseline(captured_at="t", project="p", healthy=False,
                  cases=[_case(kw=False)], problems=["something broke"])
    text = bl.render()
    assert "NOT USABLE AS A BASELINE" in text
    assert "something broke" in text


def test_round_trips_to_dict() -> None:
    bl = Baseline(captured_at="t", project="p", healthy=True, cases=[_case()])
    d = bl.to_dict()
    assert d["project"] == "p"
    assert d["cases"][0]["case_id"] == "fv-01"


def test_an_unmeasured_system_is_not_saved_as_healthy() -> None:
    """Prometheus down: a corpus count that never arrived must not pass as a
    match (code review finding 7, 2026-12-08)."""
    from kavach.onboarding.baseline import _healthy

    corpus = {"chunks": 120, "files": 4}
    assert _healthy(True, {"p95": True}, corpus, dict(corpus))
    # A missing SLO is recorded, not blocking: real healthy captures have them.
    assert _healthy(True, {"p95": None}, corpus, dict(corpus))
    blind = {"chunks": None, "files": None}
    assert not _healthy(True, {"p95": True}, blind, dict(blind))
    assert not _healthy(True, {"p95": False}, corpus, dict(corpus))


def test_baseline_scores_with_the_sets_own_markers(tmp_path: Path) -> None:
    """LightRAG cites with "### References" and refuses with "does not
    contain". Scored with simple-rag's constants, a healthy LightRAG answer
    was ungrounded and a refusal passed (ADR 0039)."""
    from kavach.onboarding.baseline import _score
    from kavach.verification.fast import load_markers

    s = tmp_path / "fast_set.yaml"
    s.write_text('refusal_markers: ["does not contain"]\n'
                 'sources_marker: "### References"\n', encoding="utf-8")
    markers = load_markers(s)
    case = {"id": "fv-01", "question": "q", "expected_keyword": "ALLOW_AUTO"}

    ok = _score(case, "It returns ALLOW_AUTO.\n\n### References\n- [1] x", 1.0, markers)
    assert ok.passed

    refusal = _score(case, "The context does not contain ALLOW_AUTO.\n### References", 1.0, markers)
    assert not refusal.non_refusal and not refusal.passed


@pytest.mark.parametrize(("reply", "healthy"), [
    ({"settings": {"max_tokens": 0}}, True), ({}, False), ({"settings": None}, False),
    (OSError("timed out"), False),
])
def test_a_capture_without_the_settings_is_not_healthy(
    reply: Any, healthy: bool, tmp_path: Path, monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Every later repair is compared with these settings (ADR 0044). A newer
    capture without them would be chosen first and switch that check off."""
    from test_p5b import MANIFEST

    from kavach.onboarding.manifest import Manifest

    def config(*_a: Any) -> Any:
        if isinstance(reply, Exception):
            raise reply
        return reply

    monkeypatch.setattr(module, "load", lambda _p: Manifest.model_validate(MANIFEST))
    monkeypatch.setattr(module, "_get_json", config)
    monkeypatch.setattr(module, "_post_json", lambda *_a: {"answer": ""})
    monkeypatch.setattr(module, "_score", lambda *_a: _case())
    monkeypatch.setattr(module, "_promql", lambda *_a, **_k: 0.0)
    monkeypatch.setattr(module, "_corpus_fingerprint", lambda *_a: {"chunks": 1, "files": 1})
    root = Path(__file__).parents[1]
    bl = module.capture(tmp_path, "http://prom", root)
    assert bl.healthy is healthy
    assert healthy or any("settings" in p or "config" in p for p in bl.problems)
