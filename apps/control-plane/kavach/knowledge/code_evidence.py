"""Code evidence: the declared source lines an incident's evidence points at.

ADR 0041 phase 3. From the evidence already collected, take the names a fault
touches (a drifted setting, an error message, an exception class) and find
where they appear in the target's DECLARED source files (`source_files:` in
`kavach.yaml`). Nothing outside that list is read, nothing is written, and the
search is plain substring matching, never model-chosen.

An excerpt shows where a name appears, not that the code is broken; the
validator does not count it toward a diagnosis's minimum evidence.
"""

from __future__ import annotations

import re
from collections.abc import Iterable
from pathlib import Path
from typing import Any

from kavach.knowledge.episodes import _EXCEPTION
from kavach.rca.evidence import EvidenceFrame, EvidenceItem

# Owner's choice, 2026-12-10: 3 excerpts of +-8 lines, which keeps the frame
# inside Groq's free-tier 8K tokens per minute.
MAX_EXCERPTS = 3
CONTEXT = 8
# "2026-12-10 09:09:28 [ERROR] db: Failed to get connection from pool: {e}"
_ERROR_MESSAGE = re.compile(r"\[(?:ERROR|CRITICAL)\]\s+[\w.]+:\s+([^:{]{8,}?)\s*(?::|$)")
# A line that names a credential has every string literal on it blanked, so a
# default password in the target's code never reaches a cloud model.
_SECRET_LINE = re.compile(r"(?i)\b\w*(password|passwd|secret|api_?key|admin_token)\w*\b")
_LITERAL = re.compile(r"(\"[^\"]*\"|'[^']*')")
_NOTE = ("read-only excerpt from the target's declared source: where this name "
         "appears, not proof that this code is broken")


def search_terms(evidence: Iterable[dict[str, Any]]) -> list[str]:
    """Drifted setting names, then error messages, then exception classes."""
    drift: list[str] = []
    messages: list[str] = []
    exceptions: list[str] = []
    for item in evidence:
        kind, text = item.get("kind"), str(item.get("value"))
        if kind == "config" and "DIFFERS" in str(item.get("expected") or ""):
            drift.append(str(item.get("name")))
        elif kind == "log":
            messages += [m.strip() for m in _ERROR_MESSAGE.findall(text)]
            exceptions += _EXCEPTION.findall(text)
    return list(dict.fromkeys(drift + messages + exceptions))


def _declared(root: Path, rel: str) -> Path | None:
    """`rel` under `root`, or None if it could leave it or does not exist."""
    if not rel or rel.startswith(("/", "\\")) or ":" in rel or "\\" in rel:
        return None
    if any(part in ("", ".", "..") for part in rel.split("/")):
        return None
    base = root.resolve()
    path = (base / rel).resolve()
    return path if path.is_relative_to(base) and path.is_file() else None


def _redact(line: str) -> str:
    return _LITERAL.sub('"<redacted>"', line) if _SECRET_LINE.search(line) else line


def code_excerpts(
    evidence: Iterable[dict[str, Any]], root: Path, files: list[str],
    max_excerpts: int = MAX_EXCERPTS, context: int = CONTEXT,
) -> list[dict[str, Any]]:
    """The first declared line naming each term, +-`context` lines, no overlaps."""
    sources = {rel: p.read_text(encoding="utf-8", errors="replace").splitlines()
               for rel in files if (p := _declared(root, rel)) is not None}
    out: list[dict[str, Any]] = []
    for term in search_terms(evidence):
        if len(out) >= max_excerpts:
            break
        hit = next(((rel, n) for rel, lines in sources.items()
                    for n, line in enumerate(lines, start=1) if term in line), None)
        if hit is None:
            continue
        rel, n = hit
        if any(e["file"] == rel and abs(e["line"] - n) <= 2 * context for e in out):
            continue   # its window would overlap an excerpt already taken
        lines = sources[rel]
        lo, hi = max(1, n - context), min(len(lines), n + context)
        text = "\n".join(f"{i}: {_redact(lines[i - 1])}" for i in range(lo, hi + 1))
        out.append({"file": rel, "line": n, "term": term, "text": text})
    return out


def add_code_evidence(frame: EvidenceFrame, root: Path, files: list[str]) -> list[EvidenceItem]:
    """Append the excerpts to `frame` as EV-K01.. items; none leaves it untouched."""
    if not files:
        return []
    items = [{"kind": i.kind, "name": i.name, "value": i.value, "expected": i.expected}
             for i in frame.items]
    return [frame.add(eid=f"EV-K{n:02d}", kind="code", name=f"{e['file']}:{e['line']}",
                      value=f"(matches {e['term']!r})\n{e['text']}", note=_NOTE)
            for n, e in enumerate(code_excerpts(items, root, files), start=1)]
