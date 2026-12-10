"""Session handling and the incident store.

DEGRADES, NEVER BLOCKS
Persistence is how an approval survives a restart and how MTTR gets a series.
It is not how the loop heals. If Postgres is down, `available()` is False, the
store no-ops, and detection, diagnosis, repair and verification all still run —
the console's history empties and MTTR is unavailable, and that is the right
trade. A control plane that refuses to fix a broken service because its own
bookkeeping database is unreachable has the priorities backwards.

Every method therefore swallows and logs rather than raising into the healing
path. The one exception is `init()`, which a caller may legitimately want to
fail loudly at startup.
"""

from __future__ import annotations

import contextlib
import math
from collections.abc import Iterator
from datetime import UTC, datetime
from enum import StrEnum
from typing import Any

import structlog
from sqlalchemy import and_, create_engine, func, inspect, or_, select, text
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session, sessionmaker

from kavach.db.models import (
    Base,
    Hypothesis,
    Incident,
    LogChunkRecord,
    LoopEvent,
    RagRetrievalRecord,
    RiskDecision,
    TargetAppRecord,
)

logger = structlog.get_logger(__name__)


def _as_dt(value: Any) -> datetime | None:
    if not value:
        return None
    try:
        parsed = datetime.fromisoformat(str(value))
    except ValueError:
        return None
    return parsed if parsed.tzinfo else parsed.replace(tzinfo=UTC)


def json_safe(value: Any) -> Any:
    """`value` with every NaN and infinity replaced by None.

    Postgres JSON has no NaN, and Prometheus answers a 0/0 rate with "NaN",
    which `_promql` turns into float("nan"). One such metric in an incident's
    detection made Postgres refuse the whole row, so the finished result was
    never saved and the store kept the run's first status (DETECTED) for good.
    Found 2026-11-13 from the store's own "write failed" log line. None is
    what the rest of the system already means by "no value".
    """
    if isinstance(value, float) and not math.isfinite(value):
        return None
    if isinstance(value, dict):
        return {k: json_safe(v) for k, v in value.items()}
    if isinstance(value, (list, tuple)):
        return [json_safe(v) for v in value]
    return value


def sync_url(url: str) -> str:
    """Normalise a configured URL to the sync psycopg driver.

    `KAVACH_DATABASE_URL` is declared with `+asyncpg` from Phase 0, and compose
    still supplies it. The loop is synchronous, so rather than ask every
    deployment to change its environment, the driver is corrected here.
    """
    for wrong, right in (
        ("postgresql+asyncpg://", "postgresql+psycopg://"),
        ("postgres://", "postgresql+psycopg://"),
    ):
        if url.startswith(wrong):
            return right + url[len(wrong):]
    if url.startswith("postgresql://"):
        return "postgresql+psycopg://" + url[len("postgresql://"):]
    return url


class StoreStatus(StrEnum):
    """Explicit lifecycle state of the SQL incident store."""

    UNINITIALIZED = "UNINITIALIZED"
    CONNECTED = "CONNECTED"
    UNAVAILABLE = "UNAVAILABLE"


class IncidentStore:
    """Incidents, risk decisions and hypotheses. Best-effort by design."""

    def __init__(self, url: str, echo: bool = False, connect_timeout: int = 5) -> None:
        self.url = sync_url(url)
        self.connect_timeout = connect_timeout
        self._engine: Engine | None = None
        self._sessions: sessionmaker[Session] | None = None
        self._echo = echo
        self._status = StoreStatus.UNINITIALIZED
        self._reason = "not initialised"

    # --- lifecycle ----------------------------------------------------------

    def init(self, create: bool = True) -> bool:
        """Connect and create tables. Returns False instead of raising."""
        try:
            if self.url.startswith("sqlite"):
                engine = create_engine(
                    self.url,
                    echo=self._echo,
                    connect_args={
                        "timeout": self.connect_timeout,
                        "check_same_thread": False,
                    },
                )
            else:
                engine = create_engine(
                    self.url,
                    echo=self._echo,
                    pool_pre_ping=True,
                    pool_size=5,
                    # Bookkeeping must fail FAST. Without this, libpq retries every
                    # address the host resolves to with its own long default, and
                    # an unreachable database blocked app startup for 135 seconds -
                    # the API appearing hung because its audit store was down.
                    connect_args={"connect_timeout": self.connect_timeout},
                    pool_timeout=self.connect_timeout,
                )
            if create:
                Base.metadata.create_all(engine)
                self._ensure_app_id_columns(engine)
            self._engine = engine
            self._sessions = sessionmaker(engine, expire_on_commit=False)
            self._status = StoreStatus.CONNECTED
            self._reason = ""
            return True
        except Exception as exc:
            self._status = StoreStatus.UNAVAILABLE
            self._reason = f"{type(exc).__name__}: {exc}"
            logger.warning("incident store unavailable", error=self._reason)
            return False

    @staticmethod
    def _ensure_app_id_columns(engine: Engine) -> None:
        """Add `app_id` column to pre-existing tables created without migrations."""
        inspector = inspect(engine)
        for table in ("incidents", "loop_events"):
            if not inspector.has_table(table):
                continue
            cols = {c["name"] for c in inspector.get_columns(table)}
            if "app_id" not in cols:
                with engine.begin() as conn:
                    conn.execute(
                        text(
                            f"ALTER TABLE {table} "
                            "ADD COLUMN app_id VARCHAR(128) DEFAULT ''"
                        )
                    )

    @property
    def status(self) -> StoreStatus:
        return self._status

    def available(self) -> bool:
        return self._status is StoreStatus.CONNECTED and self._sessions is not None

    @property
    def unavailable_reason(self) -> str:
        return self._reason

    def close(self) -> None:
        if self._engine is not None:
            self._engine.dispose()
        self._engine = None
        self._sessions = None
        self._status = StoreStatus.UNINITIALIZED

    @contextlib.contextmanager
    def _session(self) -> Iterator[Session | None]:
        if self._sessions is None:
            yield None
            return
        session = self._sessions()
        try:
            yield session
            session.commit()
        except Exception as exc:
            # Never raises into the healing path. A read that fails this way
            # falls through to its caller's fallback value, which is why every
            # reader below assigns a result rather than returning inside the
            # `with` - mypy sees the block as always-returning, the runtime
            # does not, and only one of those is right.
            session.rollback()
            logger.warning("incident store write failed", error=str(exc))
        finally:
            session.close()

    # --- writing ------------------------------------------------------------

    def save(self, record: dict[str, Any]) -> None:
        """Upsert one incident from its `to_dict()`."""
        incident_id = str(record.get("incident_id") or "")
        if not incident_id:
            return
        detected = _as_dt(record.get("detected_at"))
        resolved = _as_dt(record.get("resolved_at"))
        mttr = (resolved - detected).total_seconds() if detected and resolved else None

        with self._session() as session:
            if session is None:
                return
            row = session.get(Incident, incident_id)
            if row is None:
                row = Incident(incident_id=incident_id)
                session.add(row)
            row.app_id = str(record.get("app_id") or record.get("project") or "")
            row.project = str(record.get("project") or "")
            row.status = str(record.get("status") or "")
            row.detected_at = detected
            row.resolved_at = resolved
            row.fault_class = record.get("fault_class")
            row.fault_name = record.get("fault_name")
            row.service = record.get("service")
            row.diagnosed_by = str(record.get("diagnosed_by") or "")
            row.planned_action = record.get("planned_action")
            row.outcome = str(record.get("outcome") or "")
            row.escalation_reason = str(record.get("escalation_reason") or "")
            row.mttr_seconds = mttr
            row.payload = json_safe(record)

    def save_decision(self, incident_id: str, decision: dict[str, Any]) -> None:
        with self._session() as session:
            if session is None:
                return
            session.add(RiskDecision(
                incident_id=incident_id,
                action=str(decision.get("action") or ""),
                verdict=str(decision.get("verdict") or ""),
                risk_tier=str(decision.get("risk_tier") or ""),
                mode=str(decision.get("mode") or ""),
                reasons=json_safe(list(decision.get("reasons") or [])),
                checks=json_safe(list(decision.get("checks") or [])),
                typed_decision_frame=json_safe(
                    dict(decision.get("typed_decision_frame") or {})),
            ))

    def save_hypotheses(self, incident_id: str, items: list[dict[str, Any]]) -> None:
        with self._session() as session:
            if session is None:
                return
            for item in items:
                session.add(Hypothesis(
                    incident_id=incident_id,
                    rank=int(item.get("rank", 0)),
                    description=str(item.get("description") or ""),
                    confidence=float(item.get("confidence") or 0.0),
                    evidence_ids=list(item.get("evidence_ids") or []),
                    tested=bool(item.get("tested")),
                    outcome=str(item.get("outcome") or ""),
                ))

    def save_event(self, event: dict[str, Any]) -> None:
        """One timeline line. Lines with no incident are not kept."""
        incident_id = str(event.get("incident_id") or "")
        if not incident_id:
            return
        with self._session() as session:
            if session is None:
                return
            session.add(LoopEvent(
                incident_id=incident_id,
                app_id=str(event.get("app_id") or ""),
                seq=int(event.get("seq") or 0),
                at=str(event.get("at") or ""),
                stage=str(event.get("stage") or ""),
                status=str(event.get("status") or ""),
                message=str(event.get("message") or ""),
            ))

    def save_app(self, app_data: dict[str, Any]) -> None:
        app_id = str(app_data.get("app_id") or "")
        if not app_id:
            return
        with self._session() as session:
            if session is None:
                return
            row = session.get(TargetAppRecord, app_id)
            if row is None:
                row = TargetAppRecord(app_id=app_id)
                session.add(row)
            row.name = str(app_data.get("name") or app_id)
            row.health_endpoint = str(app_data.get("health_endpoint") or "")
            row.log_source = str(app_data.get("log_source") or "")
            row.enabled = bool(app_data.get("enabled", True))
            row.remediation_policy = json_safe(
                dict(app_data.get("remediation_policy") or {})
            )
            row.config = json_safe(dict(app_data))

    def save_log_chunk(self, chunk: dict[str, Any]) -> None:
        chunk_id = str(chunk.get("chunk_id") or "")
        app_id = str(chunk.get("app_id") or "")
        if not chunk_id or not app_id:
            return
        with self._session() as session:
            if session is None:
                return
            if session.get(LogChunkRecord, chunk_id) is None:
                session.add(LogChunkRecord(
                    chunk_id=chunk_id,
                    app_id=app_id,
                    source=str(chunk.get("source") or ""),
                    digest=str(chunk.get("digest") or ""),
                    ingested_at=str(chunk.get("ingested_at") or ""),
                    lines=list(chunk.get("lines") or []),
                ))

    def save_retrieval(self, retrieval: dict[str, Any]) -> None:
        retrieval_id = str(retrieval.get("retrieval_id") or "")
        app_id = str(retrieval.get("app_id") or "")
        if not retrieval_id or not app_id:
            return
        with self._session() as session:
            if session is None:
                return
            if session.get(RagRetrievalRecord, retrieval_id) is None:
                session.add(RagRetrievalRecord(
                    retrieval_id=retrieval_id,
                    app_id=app_id,
                    kind=str(retrieval.get("kind") or "log_rag"),
                    query=str(retrieval.get("query") or ""),
                    chunks=json_safe(list(retrieval.get("chunks") or [])),
                    sources=list(retrieval.get("sources") or []),
                    retrieved_at=str(retrieval.get("retrieved_at") or ""),
                ))

    # --- reading ------------------------------------------------------------

    def events(self, incident_id: str) -> list[dict[str, Any]]:
        """One incident's timeline, in the order the console draws it."""
        out: list[dict[str, Any]] = []
        with self._session() as session:
            if session is not None:
                rows = session.execute(
                    select(LoopEvent)
                    .where(LoopEvent.incident_id == incident_id)
                    .order_by(LoopEvent.at, LoopEvent.seq)
                ).scalars().all()
                out = [{"seq": r.seq, "at": r.at, "incident_id": r.incident_id,
                        "app_id": r.app_id, "stage": r.stage, "status": r.status,
                        "message": r.message}
                       for r in rows]
        return out

    def list_apps(self) -> list[dict[str, Any]]:
        out: list[dict[str, Any]] = []
        with self._session() as session:
            if session is not None:
                rows = session.execute(
                    select(TargetAppRecord).order_by(TargetAppRecord.created_at)
                ).scalars().all()
                out = [dict(r.config) for r in rows]
        return out

    def log_chunks(
        self, app_id: str | None = None, limit: int = 100
    ) -> list[dict[str, Any]]:
        out: list[dict[str, Any]] = []
        with self._session() as session:
            if session is not None:
                stmt = select(LogChunkRecord)
                if app_id is not None:
                    stmt = stmt.where(LogChunkRecord.app_id == app_id)
                rows = session.execute(
                    stmt.order_by(LogChunkRecord.ingested_at.desc()).limit(limit)
                ).scalars().all()
                out = [
                    {
                        "chunk_id": r.chunk_id,
                        "app_id": r.app_id,
                        "source": r.source,
                        "lines": list(r.lines),
                        "line_count": len(r.lines),
                        "ingested_at": r.ingested_at,
                        "digest": r.digest,
                    }
                    for r in rows
                ]
        return out

    def retrievals(
        self, app_id: str | None = None, limit: int = 50
    ) -> list[dict[str, Any]]:
        out: list[dict[str, Any]] = []
        with self._session() as session:
            if session is not None:
                stmt = select(RagRetrievalRecord)
                if app_id is not None:
                    stmt = stmt.where(RagRetrievalRecord.app_id == app_id)
                rows = session.execute(
                    stmt.order_by(RagRetrievalRecord.retrieved_at.desc()).limit(limit)
                ).scalars().all()
                out = [
                    {
                        "retrieval_id": r.retrieval_id,
                        "app_id": r.app_id,
                        "kind": r.kind,
                        "query": r.query,
                        "chunks": list(r.chunks),
                        "sources": list(r.sources),
                        "retrieved_at": r.retrieved_at,
                    }
                    for r in rows
                ]
        return out

    def get(self, incident_id: str) -> dict[str, Any] | None:
        found: dict[str, Any] | None = None
        with self._session() as session:
            if session is not None:
                row = session.get(Incident, incident_id)
                found = dict(row.payload) if row else None
        return found

    def recent(self, limit: int = 50) -> list[dict[str, Any]]:
        """Newest first."""
        out: list[dict[str, Any]] = []
        with self._session() as session:
            if session is not None:
                rows = session.execute(
                    select(Incident)
                    .order_by(Incident.detected_at.desc().nullslast())
                    .limit(limit)
                ).scalars().all()
                out = [dict(r.payload) for r in rows]
        return out

    def recent_for_app(self, app_id: str, limit: int = 50) -> list[dict[str, Any]]:
        """Newest first, strictly isolated to `app_id`."""
        out: list[dict[str, Any]] = []
        with self._session() as session:
            if session is not None:
                rows = session.execute(
                    select(Incident)
                    .where(
                        or_(
                            Incident.app_id == app_id,
                            and_(Incident.app_id == "", Incident.project == app_id),
                        )
                    )
                    .order_by(Incident.detected_at.desc().nullslast())
                    .limit(limit)
                ).scalars().all()
                out = [dict(r.payload) for r in rows]
        return out

    def with_status(self, *statuses: str) -> list[dict[str, Any]]:
        """Every incident in one of these states, whatever its age."""
        out: list[dict[str, Any]] = []
        with self._session() as session:
            if session is not None:
                rows = session.execute(
                    select(Incident).where(Incident.status.in_(statuses))
                ).scalars().all()
                out = [dict(r.payload) for r in rows]
        return out

    def hypotheses(self, incident_id: str) -> list[dict[str, Any]]:
        out: list[dict[str, Any]] = []
        with self._session() as session:
            if session is not None:
                rows = session.execute(
                    select(Hypothesis)
                    .where(Hypothesis.incident_id == incident_id)
                    .order_by(Hypothesis.rank)
                ).scalars().all()
                out = [
                    {"rank": r.rank, "description": r.description,
                     "confidence": r.confidence, "evidence_ids": r.evidence_ids,
                     "tested": r.tested, "outcome": r.outcome}
                    for r in rows
                ]
        return out

    def fleet_metrics(self) -> dict[str, Any]:
        """The aggregates the console cannot compute from memory.

        Returned as `None` where there is nothing to measure rather than `0`.
        A zero MTTR reads as "instant", which is the opposite of "no data", and
        the console must be able to tell them apart.
        """
        empty: dict[str, Any] = {
            "incidents": 0, "resolved": 0, "escalated": 0, "awaiting": 0,
            "auto_healed": 0, "mttr_seconds": None, "repair_success_rate": None,
            "available": self.available(),
        }
        metrics = empty
        with self._session() as session:
            if session is None:
                return metrics
            counts = dict(session.execute(
                select(Incident.status, func.count()).group_by(Incident.status)
            ).all())
            resolved = int(counts.get("RESOLVED", 0))
            escalated = int(counts.get("ESCALATED", 0))
            awaiting = int(counts.get("AWAITING_APPROVAL", 0))
            total = sum(int(v) for v in counts.values())

            mttr = session.execute(
                select(func.avg(Incident.mttr_seconds))
                .where(Incident.mttr_seconds.is_not(None))
            ).scalar()

            # Success over repairs that actually RAN. It was resolved over
            # resolved + escalated, which counted every escalation as a failed
            # repair - a DNS failure, a refused diagnosis, a rejected plan - when
            # most never touched the target. Measured 2026-11-13: 175 vs 135
            # attempts, 72% vs 93%. An escalation after a write (verification
            # failed, rolled back) is still a failure and still counted.
            failed_after_write = int(session.execute(
                select(func.count()).select_from(Incident).where(
                    Incident.status == "ESCALATED",
                    Incident.payload["action"]["executed"].astext == "true",
                )
            ).scalar() or 0)
            attempts = resolved + failed_after_write
            metrics = {
                "incidents": total,
                "resolved": resolved,
                "escalated": escalated,
                "awaiting": awaiting,
                "auto_healed": resolved,
                "mttr_seconds": round(float(mttr), 1) if mttr is not None else None,
                "repair_success_rate": (
                    round(resolved / attempts, 3) if attempts else None
                ),
                "available": True,
            }
        return metrics
