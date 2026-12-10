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
# A line that names a credential is replaced whole, with every line of the
# expression it starts, so a default password in the target's code never
# reaches a cloud model.
_SECRET_LINE = re.compile(r"(?i)\b\w*(password|passwd|secret|api_?key|admin_token)\w*\b")
_LITERAL = re.compile(r"(\"[^\"]*\"|'[^']*')")
_TRIPLE_SPAN = re.compile(r"(\"\"\"|''').*?\1")
# "postgres://kavach:hunter2@db" names no credential, and is one.
_URL_PASSWORD = re.compile(r"(\b[a-zA-Z][\w+.-]*://[^\s/:@]*:)[^\s/@]+@")
_REDACTED = "<redacted>"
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


# `:` `|` `>` for a YAML value on the next lines, `+` for a joined string.
_CONTINUES = ("=", "(", "[", "{", ",", "\\", ":", "|", ">", "+")


def _code_part(line: str) -> tuple[str, str]:
    """`line` without its string literals, and the triple quote it leaves open."""
    s = _TRIPLE_SPAN.sub("", line)
    opened = min(((s.find(q), q) for q in ('"""', "'''") if q in s), default=(-1, ""))
    if opened[1]:
        s = s[:opened[0]]
    return _LITERAL.sub("", s), opened[1]


def _redact_all(lines: list[str]) -> list[str]:
    """Replace every line of a credential expression, continuations included.

    A line naming a credential starts the expression and is replaced whole.
    Blanking only its string literals left an unquoted value (`password: x`)
    and a triple-quoted one (`PASSWORD = '''x`) in place (review of PR 9).
    The expression continues while a bracket opened in it is still open,
    while a triple-quoted string opened in it is still open, or while a line
    ends in a continuation character. Redacting too much is the safe failure.
    """
    out: list[str] = []
    depth, cont, quote = 0, False, ""
    for line in lines:
        if quote:
            out.append(_REDACTED)
            if quote not in line:
                continue
            bare, quote = _code_part(line.split(quote, 1)[1])
        elif _SECRET_LINE.search(line) or depth > 0 or cont:
            out.append(line[:len(line) - len(line.lstrip())] + _REDACTED)
            bare, quote = _code_part(line)
        else:
            out.append(_URL_PASSWORD.sub(rf"\1{_REDACTED}@", line))
            continue
        depth = max(0, depth + sum(bare.count(c) for c in "([{")
                    - sum(bare.count(c) for c in ")]}"))
        cont = bare.rstrip().endswith(_CONTINUES)
    return out


_CLIPPED = " ...[clipped]"


def _clip(text: str, limit: int) -> str:
    """At most `limit` characters, the marker included (review of PR 9)."""
    return text if len(text) <= limit else text[:limit - len(_CLIPPED)] + _CLIPPED


def _sources(root: Path, files: list[str],
             problems: list[str] | None = None) -> dict[str, list[str]]:
    """Each declared, readable file, already redacted. One that cannot be
    checked or read is skipped and recorded in `problems`, never fatal: code
    evidence is optional to a diagnosis (review of PR 9)."""
    out: dict[str, list[str]] = {}
    for rel in files:
        try:
            p = _declared(root, rel)
            if p is None:
                continue
            out[rel] = _redact_all(p.read_text(encoding="utf-8", errors="replace").splitlines())
        except OSError as exc:
            if problems is not None:
                problems.append(f"could not read declared source {rel}: {exc}")
    return out


def code_excerpts(
    evidence: Iterable[dict[str, Any]], root: Path, files: list[str],
    max_excerpts: int = MAX_EXCERPTS, context: int = CONTEXT,
    problems: list[str] | None = None,
) -> list[dict[str, Any]]:
    """The first declared line naming each term, +-`context` lines, no overlaps."""
    sources = _sources(root, files, problems)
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
            for n, e in enumerate(code_excerpts(items, root, files,
                                                problems=frame.problems), start=1)]
