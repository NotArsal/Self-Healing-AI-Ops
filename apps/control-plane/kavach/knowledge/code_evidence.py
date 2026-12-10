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
# Size caps, not only line counts (review of PR 9): one minified or generated
# line would otherwise carry any amount of text to the model.
MAX_LINE_CHARS = 240
MAX_TOTAL_CHARS = 6000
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


_CONTINUES = ("=", "(", "[", "{", ",", "\\")


def _redact_all(lines: list[str]) -> list[str]:
    """Blank every string literal in a credential expression, continuations included.

    A line naming a credential starts the expression. It continues while a
    bracket opened in it is still open, or while a line ends in `=`, `(`, `[`,
    `{`, `,` or a backslash, so `password = (` with the value on the next line
    is redacted too (review of PR 9).
    """
    out: list[str] = []
    depth, cont = 0, False
    for line in lines:
        if _SECRET_LINE.search(line) or depth > 0 or cont:
            out.append(_LITERAL.sub('"<redacted>"', line))
            bare = _LITERAL.sub("", line)
            depth = max(0, depth + sum(bare.count(c) for c in "([{")
                        - sum(bare.count(c) for c in ")]}"))
            cont = bare.rstrip().endswith(_CONTINUES)
        else:
            out.append(line)
    return out


_CLIPPED = " ...[clipped]"


def _clip(text: str, limit: int) -> str:
    """At most `limit` characters, the marker included (review of PR 9)."""
    return text if len(text) <= limit else text[:limit - len(_CLIPPED)] + _CLIPPED


def _sources(root: Path, files: list[str]) -> dict[str, list[str]]:
    """Each declared, readable file, already redacted. An unreadable one is
    skipped, never fatal: code evidence is optional to a diagnosis."""
    out: dict[str, list[str]] = {}
    for rel in files:
        p = _declared(root, rel)
        if p is None:
            continue
        try:
            out[rel] = _redact_all(p.read_text(encoding="utf-8", errors="replace").splitlines())
        except OSError:
            continue
    return out


def code_excerpts(
    evidence: Iterable[dict[str, Any]], root: Path, files: list[str],
    max_excerpts: int = MAX_EXCERPTS, context: int = CONTEXT,
) -> list[dict[str, Any]]:
    """The first declared line naming each term, +-`context` lines, no overlaps."""
    sources = _sources(root, files)
    out: list[dict[str, Any]] = []
    total = 0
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
        text = "\n".join(f"{i}: {_clip(lines[i - 1], MAX_LINE_CHARS)}"
                         for i in range(lo, hi + 1))
        term = _clip(term, MAX_LINE_CHARS)
        if total + len(text) + len(term) > MAX_TOTAL_CHARS:
            break
        total += len(text) + len(term)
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
