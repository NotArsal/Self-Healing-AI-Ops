"""App-isolated log ingestion, chunking, and RAG retrieval.

Every log chunk and retrieval record is tagged with `app_id` and partitioned by
`app_id` so log streams, retrieval hits, and diagnostic context never leak
across monitored applications.
"""

from __future__ import annotations

import hashlib
import json
import re
import threading
import urllib.request
import uuid
from collections import deque
from collections.abc import Callable
from dataclasses import asdict, dataclass, field
from datetime import UTC, datetime
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

from kavach.executor.adapters import docker as docker_adapter
from kavach.rca.evidence import LOG_NOISE, USER_CONTENT

_ANSI = re.compile(r"\x1b\[[0-9;]*[A-Za-z]|\r")
_WORD_RE = re.compile(r"[a-z0-9_.-]+")

CHUNKS_MAX_PER_APP = 200
RETRIEVALS_MAX_PER_APP = 200


@dataclass(frozen=True)
class LogChunk:
    """A bounded slice of cleaned log lines belonging strictly to one app."""

    chunk_id: str
    app_id: str
    source: str
    lines: list[str]
    ingested_at: str
    digest: str

    @property
    def line_count(self) -> int:
        return len(self.lines)

    def to_dict(self) -> dict[str, Any]:
        return {
            "chunk_id": self.chunk_id,
            "app_id": self.app_id,
            "source": self.source,
            "lines": list(self.lines),
            "line_count": len(self.lines),
            "ingested_at": self.ingested_at,
            "digest": self.digest,
        }


@dataclass(frozen=True)
class RetrievalRecord:
    """A RAG or log-chunk retrieval event tagged with `app_id`."""

    retrieval_id: str
    app_id: str
    kind: str
    query: str
    chunks: list[dict[str, Any]] = field(default_factory=list)
    sources: list[str] = field(default_factory=list)
    retrieved_at: str = field(
        default_factory=lambda: datetime.now(UTC).isoformat(timespec="seconds")
    )

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


def clean_log_lines(raw: str, *, limit: int = 300) -> list[str]:
    """Strip ANSI codes, user content (FR-28), and health/scrape noise."""
    if not raw:
        return []
    out: list[str] = []
    for line in raw.splitlines():
        cleaned = _ANSI.sub("", line).strip()
        if not cleaned or USER_CONTENT.search(cleaned) or LOG_NOISE.search(cleaned):
            continue
        out.append(cleaned[:300])
    return out[-limit:] if limit > 0 else out


def fetch_log_lines(log_source: str, tail: int = 200, timeout: float = 5.0) -> list[str]:
    """Read cleaned log lines from a container, HTTP endpoint, or file path.

    Best-effort and read-only: failures degrade to `[]` rather than breaking
    concurrent monitoring of other applications.
    """
    source = log_source.strip()
    if not source:
        return []

    parsed = urlparse(source)
    if parsed.scheme in ("http", "https"):
        try:
            req = urllib.request.Request(source, method="GET")
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                body = resp.read().decode("utf-8", errors="replace")
            try:
                payload = json.loads(body)
                if isinstance(payload, list):
                    raw = "\n".join(str(x) for x in payload)
                elif isinstance(payload, dict) and isinstance(payload.get("lines"), list):
                    raw = "\n".join(str(x) for x in payload["lines"])
                else:
                    raw = body
            except json.JSONDecodeError:
                raw = body
            return clean_log_lines(raw, limit=tail)
        except Exception:
            return []

    if parsed.scheme == "file":
        file_path = Path(parsed.path)
        try:
            if file_path.is_file():
                return clean_log_lines(
                    file_path.read_text(encoding="utf-8", errors="replace"),
                    limit=tail,
                )
        except Exception:
            return []
        return []

    candidate = Path(source)
    if ("/" in source or "\\" in source) and candidate.is_file():
        try:
            return clean_log_lines(
                candidate.read_text(encoding="utf-8", errors="replace"),
                limit=tail,
            )
        except Exception:
            return []

    raw = docker_adapter.container_logs(source, tail=tail)
    return clean_log_lines(raw, limit=tail)


def chunk_lines(
    app_id: str,
    source: str,
    lines: list[str],
    *,
    chunk_size: int = 20,
    ingested_at: str | None = None,
) -> list[LogChunk]:
    """Partition cleaned lines into `app_id`-tagged LogChunk objects."""
    if not lines:
        return []
    stamp = ingested_at or datetime.now(UTC).isoformat(timespec="seconds")
    step = max(1, chunk_size)
    chunks: list[LogChunk] = []
    for idx in range(0, len(lines), step):
        batch = lines[idx : idx + step]
        payload = "\n".join(batch)
        digest = hashlib.sha256(f"{app_id}:{source}:{payload}".encode()).hexdigest()[:16]
        chunks.append(
            LogChunk(
                chunk_id=f"CHK-{app_id}-{uuid.uuid4().hex[:8]}",
                app_id=app_id,
                source=source,
                lines=list(batch),
                ingested_at=stamp,
                digest=digest,
            )
        )
    return chunks


def _tokens(text: str) -> set[str]:
    return set(_WORD_RE.findall(text.lower()))


class IsolatedTelemetryStore:
    """In-memory, `app_id`-partitioned store for log chunks and RAG retrievals."""

    def __init__(
        self,
        *,
        max_chunks_per_app: int = CHUNKS_MAX_PER_APP,
        max_retrievals_per_app: int = RETRIEVALS_MAX_PER_APP,
        chunk_sink: Callable[[dict[str, Any]], None] | None = None,
        retrieval_sink: Callable[[dict[str, Any]], None] | None = None,
    ) -> None:
        self._lock = threading.RLock()
        self._max_chunks = max_chunks_per_app
        self._max_retrievals = max_retrievals_per_app
        self._chunks: dict[str, deque[LogChunk]] = {}
        self._last_digests: dict[str, set[str]] = {}
        self._retrievals: dict[str, deque[RetrievalRecord]] = {}
        self.chunk_sink = chunk_sink
        self.retrieval_sink = retrieval_sink

    def ingest_logs(
        self,
        app_id: str,
        source: str,
        lines: list[str],
        *,
        chunk_size: int = 20,
    ) -> list[LogChunk]:
        """Chunk and store log lines under `app_id`, skipping duplicate digests."""
        cleaned = clean_log_lines("\n".join(lines), limit=0)
        candidates = chunk_lines(app_id, source, cleaned, chunk_size=chunk_size)
        if not candidates:
            return []
        added: list[LogChunk] = []
        with self._lock:
            bucket = self._chunks.setdefault(app_id, deque(maxlen=self._max_chunks))
            seen = self._last_digests.setdefault(app_id, set())
            for chunk in candidates:
                if chunk.digest in seen:
                    continue
                bucket.append(chunk)
                seen.add(chunk.digest)
                if len(seen) > self._max_chunks * 2:
                    seen.clear()
                    seen.update(c.digest for c in bucket)
                added.append(chunk)
        if self.chunk_sink is not None:
            for chunk in added:
                self.chunk_sink(chunk.to_dict())
        return added

    def get_chunks(
        self,
        app_id: str | None = None,
        *,
        limit: int = 100,
    ) -> list[LogChunk]:
        """Return newest-first chunks, strictly filtered when `app_id` is set."""
        with self._lock:
            if app_id is not None:
                items = list(self._chunks.get(app_id, ()))
                items.reverse()
                return items[:limit]
            all_items: list[LogChunk] = []
            for bucket in self._chunks.values():
                all_items.extend(bucket)
            all_items.sort(key=lambda c: c.ingested_at, reverse=True)
            return all_items[:limit]

    def recent_lines(self, app_id: str, *, limit: int = 300) -> list[str]:
        """Recent ingested lines for `app_id`, newest first."""
        lines: list[str] = []
        with self._lock:
            for chunk in reversed(self._chunks.get(app_id, ())):
                for line in reversed(chunk.lines):
                    lines.append(line)
                    if len(lines) >= limit:
                        return lines
        return lines

    def chunk_count(self, app_id: str) -> int:
        with self._lock:
            return len(self._chunks.get(app_id, ()))

    def record_retrieval(self, record: RetrievalRecord) -> RetrievalRecord:
        with self._lock:
            bucket = self._retrievals.setdefault(
                record.app_id, deque(maxlen=self._max_retrievals)
            )
            bucket.append(record)
        if self.retrieval_sink is not None:
            self.retrieval_sink(record.to_dict())
        return record

    def retrieve_chunks(
        self,
        app_id: str,
        query: str,
        *,
        top_k: int = 5,
    ) -> RetrievalRecord:
        """Retrieve relevant log chunks strictly from `app_id`'s partition."""
        q_tokens = _tokens(query)
        q_lower = query.strip().lower()
        scored: list[tuple[float, LogChunk]] = []
        with self._lock:
            candidates = list(self._chunks.get(app_id, ()))
        for chunk in candidates:
            text = "\n".join(chunk.lines)
            c_tokens = _tokens(text)
            overlap = len(q_tokens & c_tokens) if q_tokens else 0
            exact_bonus = 1.0 if q_lower and q_lower in text.lower() else 0.0
            denom = max(1, len(q_tokens))
            score = (overlap / denom) + exact_bonus
            if score > 0 or not q_lower:
                scored.append((round(score, 4), chunk))
        scored.sort(key=lambda item: (item[0], item[1].ingested_at), reverse=True)
        top = scored[:top_k]
        hits = [
            {
                "chunk_id": chunk.chunk_id,
                "app_id": chunk.app_id,
                "source": chunk.source,
                "score": score,
                "lines": list(chunk.lines),
                "ingested_at": chunk.ingested_at,
            }
            for score, chunk in top
        ]
        sources = list(dict.fromkeys(chunk.source for _, chunk in top))
        record = RetrievalRecord(
            retrieval_id=f"RET-{app_id}-{uuid.uuid4().hex[:8]}",
            app_id=app_id,
            kind="log_rag",
            query=query,
            chunks=hits,
            sources=sources,
        )
        return self.record_retrieval(record)

    def get_retrievals(
        self,
        app_id: str | None = None,
        *,
        limit: int = 50,
    ) -> list[RetrievalRecord]:
        with self._lock:
            if app_id is not None:
                items = list(self._retrievals.get(app_id, ()))
                items.reverse()
                return items[:limit]
            all_items: list[RetrievalRecord] = []
            for bucket in self._retrievals.values():
                all_items.extend(bucket)
            all_items.sort(key=lambda r: r.retrieved_at, reverse=True)
            return all_items[:limit]
