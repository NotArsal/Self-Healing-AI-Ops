"""Episodes: what a human did about an incident, findable by what it looked like.

ADR 0041 phase 2. An episode pairs an incident's FINGERPRINT with the human's
resolution. A later incident whose fingerprint overlaps is shown that episode
as a precedent. Nothing here decides or executes anything: a precedent is
evidence for the model and for the human, and FR-29 is untouched.

THE FINGERPRINT IS A SET OF PLAIN TOKENS, not an embedding. Each token says
one thing that was wrong ("log:dns", "config_drift:max_tokens"), so a match
can be explained by listing the shared tokens, and a test can pin exactly
what each fault produces. ponytail: set overlap only; pgvector is already in
the stack if this proves too coarse.
"""

from __future__ import annotations

import re
from collections.abc import Iterable
from dataclasses import dataclass, field
from typing import Any

from kavach.rca.evidence import EvidenceFrame, EvidenceItem

# Exception class names that appear in tracebacks, e.g. psycopg2.OperationalError.
_EXCEPTION = re.compile(r"\b([A-Z][A-Za-z]*(?:Error|Exception))\b")
# A few failure phrases worth a token of their own; plain substring checks.
_LOG_PHRASES = {
    "log:dns": ("could not translate host name", "name resolution", "name or service not known"),
    "log:timeout": ("timed out", "timeout"),
    "log:conn_refused": ("connection refused",),
}
_HTTP_5XX = re.compile(r'HTTP/1\.\d"\s+5\d\d')
# A fast-set case slower than this failed by waiting, not by refusing quickly.
_SLOW_CASE_S = 60.0
_CASE_LATENCY = re.compile(r"(\d+(?:\.\d+)?)s\s*$")


def fingerprint(evidence: Iterable[dict[str, Any]]) -> set[str]:
    """The tokens describing what was wrong in one evidence frame's items."""
    fp: set[str] = set()
    for item in evidence:
        kind, name = item.get("kind"), str(item.get("name", ""))
        value, expected = item.get("value"), str(item.get("expected") or "")
        text = str(value)
        # The API serialises a missing reading as the string "None" (the
        # incident store keeps a real null); both mean NO DATA.
        if kind == "metric" and (value is None or text == "None"):
            fp.add(f"metric_missing:{name}")
        elif kind == "config" and "DIFFERS" in expected:
            fp.add(f"config_drift:{name}")
        elif kind == "health":
            fp.add("health:ok" if text.startswith("ok") else "health:unhealthy")
            if "timed out" in text or "timeout" in text:
                fp.add("health:timeout")
        elif kind == "verification" and name.startswith("fast_case_") and text.startswith("FAIL"):
            fp.update(f"case:{flag}" for flag in re.findall(r"\w+=False", text))
            m = _CASE_LATENCY.search(text)
            if m and float(m.group(1)) >= _SLOW_CASE_S:
                fp.add("case:slow")
        elif kind == "log":
            fp.update(f"log:{exc}" for exc in _EXCEPTION.findall(text))
            low = text.lower()
            fp.update(tok for tok, phrases in _LOG_PHRASES.items()
                      if any(p in low for p in phrases))
            if _HTTP_5XX.search(text):
                fp.add("log:http5xx")
    return fp


def similarity(a: set[str], b: set[str]) -> float:
    """Jaccard overlap: shared tokens over all tokens. 0 when either is empty."""
    if not a or not b:
        return 0.0
    return len(a & b) / len(a | b)


@dataclass
class Episode:
    """One incident and what a human did about it."""

    incident_id: str
    fingerprint: set[str]
    action_taken: str
    worked: bool
    note: str = ""
    hypothesis: dict[str, Any] = field(default_factory=dict)


# ponytail: 0.4 picked on three incidents (U1-U3, 2026-12-10). Every fault
# shares the generic "all cases failed" tokens, so U1 and U3 still score
# 0.42; the unknown-fault experiment measures this, not these three points.
FLOOR = 0.4


def precedents(
    fp: set[str], past: Iterable[Episode], limit: int = 3, floor: float = FLOOR,
) -> list[tuple[Episode, float]]:
    """The closest past episodes at or above `floor`, best first."""
    scored = [(e, similarity(fp, e.fingerprint)) for e in past]
    scored = [(e, s) for e, s in scored if s >= floor]
    scored.sort(key=lambda es: es[1], reverse=True)
    return scored[:limit]


_PRECEDENT_NOTE = (
    "a PAST incident whose evidence looked similar, and what a human did about it. "
    "It is precedent, not proof: this incident may have a different cause. "
    "Cite it only alongside current evidence that agrees with it")


def add_precedents(frame: EvidenceFrame, stored: Iterable[dict[str, Any]],
                   limit: int = 3, floor: float = FLOOR) -> list[EvidenceItem]:
    """Append the closest stored episodes to `frame` as EV-P01.. items.

    `stored` is `IncidentStore.episodes()`. No episodes, or none close enough,
    leaves the frame exactly as it was.
    """
    fp = fingerprint({"kind": i.kind, "name": i.name, "value": i.value,
                      "expected": i.expected} for i in frame.items)
    past = [Episode(incident_id=str(e["incident_id"]), fingerprint=set(e["fingerprint"]),
                    action_taken=str(e["action_taken"]), worked=bool(e["worked"]),
                    note=str(e.get("note") or "")) for e in stored]
    added: list[EvidenceItem] = []
    for n, (ep, score) in enumerate(precedents(fp, past, limit, floor), start=1):
        shared = sorted(fp & ep.fingerprint)
        added.append(frame.add(
            eid=f"EV-P{n:02d}", kind="precedent", name=ep.incident_id,
            value=(f"{ep.incident_id} (similarity {score:.2f}; shared: {', '.join(shared)}): "
                   f"a human did '{ep.action_taken[:300]}', which "
                   f"{'worked' if ep.worked else 'did NOT work'}"
                   + (f"; note: {ep.note[:300]}" if ep.note else "")),
            note=_PRECEDENT_NOTE))
    return added
