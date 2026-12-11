"""Two verification rules added 2026-12-10 with the owner's approval, after
the first live runbook restart was judged NOT resolved for two reasons that
were not the repair: health probed before the backend settled, and a corpus
count read while the DB was down (0) compared with the real count after."""

from __future__ import annotations

from typing import Any

from kavach.loop import corpus_reference, wait_healthy

BASE = {"corpus_fingerprint": {"chunks": 30.0, "files": 2.0}}


class Health:
    def __init__(self, ok_after: int) -> None:
        self.calls, self.ok_after = 0, ok_after

    def is_healthy(self, timeout: float = 10.0) -> bool:
        self.calls += 1
        return self.calls > self.ok_after


def _clock() -> tuple[Any, Any]:
    t = [0.0]
    return (lambda: t[0]), (lambda s: t.__setitem__(0, t[0] + s))


def test_waits_until_healthy() -> None:
    now, sleep = _clock()
    h = Health(ok_after=3)
    assert wait_healthy(h, 60, now=now, sleep=sleep) is True
    assert h.calls == 4


def test_gives_up_at_the_limit_and_verification_still_runs() -> None:
    now, sleep = _clock()
    assert wait_healthy(Health(ok_after=10**6), 60, now=now, sleep=sleep) is False
    assert now() >= 60


def test_a_normal_before_reading_is_compared_as_before() -> None:
    before = {"chunks": 30.0, "files": 2.0}
    assert corpus_reference(before, BASE) == (before, "before the repair")


def test_a_zero_read_while_down_is_replaced_by_the_baseline() -> None:
    ref, label = corpus_reference({"chunks": 0.0, "files": 0.0}, BASE)
    assert ref == {"chunks": 30.0, "files": 2.0} and "baseline" in label


def test_a_missing_before_reading_also_uses_the_baseline() -> None:
    ref, _ = corpus_reference({"chunks": None, "files": None}, BASE)
    assert ref == {"chunks": 30.0, "files": 2.0}


def test_no_baseline_keeps_the_strict_comparison() -> None:
    before = {"chunks": 0.0, "files": 0.0}
    assert corpus_reference(before, {}) == (before, "before the repair")


def test_a_real_change_still_fails_against_the_baseline() -> None:
    ref, _ = corpus_reference({"chunks": 0.0, "files": 0.0}, BASE)
    assert ref != {"chunks": 12.0, "files": 1.0}


def test_a_real_reading_is_never_replaced_by_the_baseline() -> None:
    """Review of PR 9: chunks missing but files read as 3 used to swap BOTH for
    the baseline, so a file count changing 3 -> 2 passed."""
    before = {"chunks": None, "files": 3.0}
    assert corpus_reference(before, BASE) == (before, "before the repair")
