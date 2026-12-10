"""Runbooks (ADR 0041 phase 4): an episode a human promoted to a plan.

A runbook maps an episode's fingerprint to ONE action from the existing
catalogue, with its parameters. A later unknown fault whose fingerprint
matches closely enough is PROPOSED that action, as `RUNBOOK:<id>`. It never
runs without a human approving it (owner's choice, 2026-12-10, enforced in
`permit()`), and it passes every other gate like any repair.
"""

from __future__ import annotations

from collections.abc import Iterable
from typing import Any

from kavach.knowledge.episodes import similarity

# ponytail: strict by design, unmeasured. A precedent is a hint at 0.4; a plan
# needs near-identity. U1-U2 (both DB faults) scored 0.50, so neither would
# be proposed the other's runbook. Measure before lowering.
RUNBOOK_FLOOR = 0.8


def best_runbook(fp: set[str], runbooks: Iterable[dict[str, Any]],
                 floor: float = RUNBOOK_FLOOR) -> tuple[dict[str, Any], float] | None:
    """The closest ACTIVE runbook at or above `floor`, or None."""
    scored = [(rb, similarity(fp, set(rb["fingerprint"])))
              for rb in runbooks if rb.get("active")]
    scored = [(rb, s) for rb, s in scored if s >= floor]
    return max(scored, key=lambda x: x[1]) if scored else None
