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
import time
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
MAX_HTTP_LOG_BYTES = 512 * 1024
MAX_FILE_LOG_BYTES = 256 * 1024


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


class _OriginCheckedRedirectHandler(urllib.request.HTTPRedirectHandler):
    """Authorize redirect targets against `allowed_origins` before following."""

    def __init__(self, allowed_origins: set[str]) -> None:
        self._allowed_origins = allowed_origins

    def redirect_request(
        self,
        req: urllib.request.Request,
        fp: Any,
        code: int,
        msg: str,
        headers: Any,
        newurl: str,
    ) -> urllib.request.Request | None:
        parsed = urlparse(newurl)
        origin = f"{parsed.scheme.lower()}://{parsed.netloc.lower()}"
        if origin not in self._allowed_origins:
            raise ValueError(f"redirect to unauthorized log origin {origin!r}")
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def _read_bounded_http_body(
    req: urllib.request.Request,
    *,
    timeout: float,
    max_bytes: int,
    allowed_origins: set[str] | None,
) -> str:
    opener = (
        urllib.request.build_opener(_OriginCheckedRedirectHandler(allowed_origins))
        if allowed_origins is not None
        else urllib.request.build_opener()
    )
    deadline = time.monotonic() + max(0.1, timeout)
    chunks: list[bytes] = []
    total = 0
    remaining = deadline - time.monotonic()
    if remaining <= 0:
        raise TimeoutError("log HTTP request exceeded total deadline")
    with opener.open(req, timeout=remaining) as resp:
        reader = getattr(resp, "read1", resp.read)
        while True:
            remaining = deadline - time.monotonic()
            if remaining <= 0:
                raise TimeoutError("log HTTP response exceeded total deadline")
            part = reader(8192)
            if not part:
                break
            total += len(part)
            if total > max_bytes:
                raise ValueError(f"log HTTP response exceeded {max_bytes} bytes")
            chunks.append(part)
    return b"".join(chunks).decode("utf-8", errors="replace")


def _read_bounded_file_tail(path: Path, max_bytes: int = MAX_FILE_LOG_BYTES) -> str:
    with path.open("rb") as fh:
        fh.seek(0, 2)
        size = fh.tell()
        offset = max(0, size - max_bytes)
        fh.seek(offset)
        raw = fh.read(max_bytes).decode("utf-8", errors="replace")
    if offset > 0 and "\n" in raw:
        raw = raw.split("\n", 1)[1]
    return raw


def _is_path_allowed(candidate: Path, allowed_dirs: tuple[Path, ...]) -> bool:
    if not allowed_dirs:
        return False
    try:
        resolved = candidate.resolve(strict=True)
    except OSError:
        return False
    for root in allowed_dirs:
        try:
            if resolved.is_relative_to(root.resolve()):
                return True
        except OSError:
            continue
    return False


def fetch_log_lines(
    log_source: str,
    tail: int = 200,
    timeout: float = 5.0,
    *,
    allowed_origins: set[str] | None = None,
    allowed_dirs: tuple[Path, ...] = (),
) -> list[str]:
    """Read cleaned log lines from a container, HTTP endpoint, or approved file path.

    Best-effort and read-only: failures and unauthorized destinations degrade to
    `[]` rather than breaking concurrent monitoring of other applications.
    """
    source = log_source.strip()
    if not source:
        return []

    parsed = urlparse(source)
    if parsed.scheme.lower() in ("http", "https"):
        origin = f"{parsed.scheme.lower()}://{parsed.netloc.lower()}"
        if allowed_origins is not None and origin not in allowed_origins:
            return []
        try:
            req = urllib.request.Request(source, method="GET")
            body = _read_bounded_http_body(
                req,
                timeout=timeout,
                max_bytes=MAX_HTTP_LOG_BYTES,
                allowed_origins=allowed_origins,
            )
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
            if file_path.is_file() and _is_path_allowed(file_path, allowed_dirs):
                return clean_log_lines(_read_bounded_file_tail(file_path), limit=tail)
        except Exception:
            return []
        return []

    candidate = Path(source)
    if "/" in source or "\\" in source:
        try:
            if candidate.is_file() and _is_path_allowed(candidate, allowed_dirs):
                return clean_log_lines(_read_bounded_file_tail(candidate), limit=tail)
        except Exception:
            return []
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
