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
import time
from collections.abc import Iterator
from datetime import UTC, datetime
from typing import Any

import structlog
from sqlalchemy import create_engine, delete, func, select
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session, sessionmaker

from kavach.db.models import (
    Base,
    Episode,
    Hypothesis,
    Incident,
    LoopEvent,
    RiskDecision,
    Runbook,
)

logger = structlog.get_logger(__name__)

# A failure that repeats is logged once per this many seconds. A refused row is
# retried every few seconds, and an outage used to fill the Logs page.
SAME_FAILURE_S = 600.0


def _as_dt(value: Any) -> datetime | None:
    if not value:
        return None
    try:
        parsed = datetime.fromisoformat(str(value))
    except ValueError:
        return None
    return parsed if parsed.tzinfo else parsed.replace(tzinfo=UTC)


def json_safe(value: Any) -> Any:
    """`value` with every NaN and infinity replaced by None, and NUL removed.

    Postgres JSON has no NaN, and Prometheus answers a 0/0 rate with "NaN",
    which `_promql` turns into float("nan"). One such metric in an incident's
    detection made Postgres refuse the whole row, so the finished result was
    never saved and the store kept the run's first status (DETECTED) for good.
    Found 2026-11-13 from the store's own "write failed" log line. None is
    what the rest of the system already means by "no value". Postgres takes no
    NUL character in text or JSON either, and a log line can hold one.
    """
    if isinstance(value, str):
        return value.replace("\x00", "")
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


def _write_incident(session: Session, record: dict[str, Any]) -> bool:
    """Upsert the incident row inside the caller's transaction. False when the
    record has no id, so there is nothing to write."""
    record = json_safe(record)
    incident_id = str(record.get("incident_id") or "")
    if not incident_id:
        return False
    detected = _as_dt(record.get("detected_at"))
    resolved = _as_dt(record.get("resolved_at"))
    row = session.get(Incident, incident_id)
    if row is None:
        row = Incident(incident_id=incident_id)
        session.add(row)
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
    row.mttr_seconds = (resolved - detected).total_seconds() if detected and resolved else None
    row.payload = record
    return True


class IncidentStore:
    """Incidents, risk decisions and hypotheses. Best-effort by design."""

    def __init__(self, url: str, echo: bool = False, connect_timeout: int = 5) -> None:
        self.url = sync_url(url)
        self.connect_timeout = connect_timeout
        self._engine: Engine | None = None
        self._sessions: sessionmaker[Session] | None = None
        self._echo = echo
        self._reason = "not initialised"
        self._logged = ("", 0.0)        # the last failure logged, and when

    # --- lifecycle ----------------------------------------------------------

    def init(self, create: bool = True) -> bool:
        """Connect and create tables. Returns False instead of raising."""
        try:
            engine = create_engine(
                self.url,
                echo=self._echo,
                pool_pre_ping=True,
                pool_size=5,
                # Bookkeeping must fail FAST. Without this, libpq retries every
                # address the host resolves to with its own long default, and
                # an unreachable database blocked app startup for 135 seconds -
                # the API appearing hung because its audit store was down.
                #
                # The rest is for a connection that dies without a word, which
                # the system defaults notice after hours: about a minute without an
                # answer to a probe, or to data already sent (in ms, Linux).
                # Windows ignores the count, so there it takes about two.
                connect_args={"connect_timeout": self.connect_timeout,
                              "keepalives_idle": 30, "keepalives_interval": 10,
                              "keepalives_count": 3, "tcp_user_timeout": 60_000},
                pool_timeout=self.connect_timeout,
            )
            if create:
                Base.metadata.create_all(engine)
            self._engine = engine
            self._sessions = sessionmaker(engine, expire_on_commit=False)
            self._reason = ""
            return True
        except Exception as exc:
            self._reason = f"{type(exc).__name__}: {exc}"
            logger.warning("incident store unavailable", error=self._reason)
            return False

    def available(self) -> bool:
        return self._sessions is not None

    @property
    def unavailable_reason(self) -> str:
        return self._reason

    def close(self) -> None:
        if self._engine is not None:
            self._engine.dispose()
        self._engine = None
        self._sessions = None

    @contextlib.contextmanager
    def _session(self, committed: list[bool] | None = None) -> Iterator[Session | None]:
        """One transaction. `committed` gains an entry only after the commit: a
        failure is swallowed here, so the caller cannot see it any other way."""
        if self._sessions is None:
            yield None
            return
        session = self._sessions()
        try:
            yield session
            session.commit()
            if committed is not None:
                committed.append(True)
                self._logged = ("", 0.0)    # it recovered: log the next failure
        except Exception as exc:
            # Never raises into the healing path. A read that fails this way
            # falls through to its caller's fallback value, which is why every
            # reader below assigns a result rather than returning inside the
            # `with` - mypy sees the block as always-returning, the runtime
            # does not, and only one of those is right.
            session.rollback()
            self._reason = f"{type(exc).__name__}: {exc}"
            # The first line: the ones after it hold the row's own values.
            failure = self._reason.partition("\n")[0]
            now = time.monotonic()
            if failure != self._logged[0] or now - self._logged[1] > SAME_FAILURE_S:
                self._logged = (failure, now)
                logger.warning("incident store write failed", error=str(exc))
        else:
            self._reason = ""
        finally:
            session.close()

    # --- writing ------------------------------------------------------------

    def save(self, record: dict[str, Any]) -> bool:
        """Upsert one incident from its `to_dict()`. True only once COMMITTED,
        so the caller can keep a refused record and try again (ADR 0046)."""
        wrote, committed = False, list[bool]()
        with self._session(committed) as session:
            wrote = session is not None and _write_incident(session, record)
        return wrote and bool(committed)

    def save_outcome(
        self, record: dict[str, Any], decision: dict[str, Any] | None,
        hypotheses: list[dict[str, Any]],
    ) -> bool:
        """An incident with its risk decision and hypotheses, in ONE transaction.
        True only once committed, as in `save`.

        Three commits used to leave an incident row with no decision behind it
        when the second write failed (audit 2026-10-20, 1.4). Now a failed write
        drops all three together; the earlier RUNNING row and the hash-chained
        audit log still record that the incident happened.
        """
        incident_id = str(record.get("incident_id") or "")
        decision, hypotheses = json_safe(decision), json_safe(hypotheses)
        committed: list[bool] = []
        with self._session(committed) as session:
            if session is None or not _write_incident(session, record):
                return False
            # The parent row first: with no ORM relationship, SQLAlchemy may
            # otherwise insert a Hypothesis before the incident it points to,
            # and the whole outcome rolls back on the foreign key.
            session.flush()
            # Replaced, not added to: a commit whose reply was lost is offered
            # again, and these rows have no key of their own to collide on.
            for table in (RiskDecision, Hypothesis):
                session.execute(delete(table).where(table.incident_id == incident_id))
            if decision:
                session.add(RiskDecision(
                    incident_id=incident_id,
                    action=str(decision.get("action") or ""),
                    verdict=str(decision.get("verdict") or ""),
                    risk_tier=str(decision.get("risk_tier") or ""),
                    mode=str(decision.get("mode") or ""),
                    reasons=list(decision.get("reasons") or []),
                    checks=list(decision.get("checks") or []),
                    typed_decision_frame=dict(
                        decision.get("typed_decision_frame") or {}),
                ))
            for item in hypotheses:
                session.add(Hypothesis(
                    incident_id=incident_id,
                    rank=int(item.get("rank", 0)),
                    description=str(item.get("description") or ""),
                    confidence=float(item.get("confidence") or 0.0),
                    evidence_ids=list(item.get("evidence_ids") or []),
                    tested=bool(item.get("tested")),
                    outcome=str(item.get("outcome") or ""),
                ))
        return bool(committed)

    def save_event(self, event: dict[str, Any]) -> None:
        """One timeline line. Lines with no incident are not kept."""
        event = json_safe(event)
        incident_id = str(event.get("incident_id") or "")
        if not incident_id:
            return
        with self._session() as session:
            if session is None:
                return
            session.add(LoopEvent(
                incident_id=incident_id,
                seq=int(event.get("seq") or 0),
                at=str(event.get("at") or ""),
                stage=str(event.get("stage") or ""),
                status=str(event.get("status") or ""),
                message=str(event.get("message") or ""),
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
                        "stage": r.stage, "status": r.status, "message": r.message}
                       for r in rows]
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

    def save_episode(self, episode: dict[str, Any]) -> bool:
        """Record or replace a human's resolution of one incident.

        True only once the row is COMMITTED: a missing incident (foreign key)
        or a failed commit raises inside the block, `_session` rolls back and
        swallows it, so `ok` stays False and the caller never reports success.
        """
        ok = False
        with self._session() as session:
            if session is None:
                return False
            session.merge(Episode(
                incident_id=str(episode["incident_id"]),
                fingerprint=sorted(episode.get("fingerprint") or []),
                action_taken=str(episode.get("action_taken") or ""),
                worked=bool(episode.get("worked")),
                note=str(episode.get("note") or ""),
                hypothesis=json_safe(dict(episode.get("hypothesis") or {})),
            ))
            session.commit()
            ok = True
        return ok

    def episodes(self) -> list[dict[str, Any]]:
        """Every recorded episode, newest first."""
        out: list[dict[str, Any]] = []
        with self._session() as session:
            if session is not None:
                rows = session.execute(
                    select(Episode).order_by(Episode.at.desc())
                ).scalars().all()
                out = [
                    {"incident_id": r.incident_id, "fingerprint": list(r.fingerprint),
                     "action_taken": r.action_taken, "worked": r.worked,
                     "note": r.note, "hypothesis": dict(r.hypothesis),
                     "at": r.at.isoformat() if r.at else ""}
                    for r in rows
                ]
        return out

    def episode(self, incident_id: str) -> dict[str, Any] | None:
        return next((e for e in self.episodes() if e["incident_id"] == incident_id), None)

    def save_runbook(self, rb: dict[str, Any]) -> int | None:
        """A new active runbook; its id, or None if the store refused it."""
        rid: int | None = None
        with self._session() as session:
            if session is None:
                return None
            row = Runbook(incident_id=str(rb["incident_id"]),
                          fingerprint=sorted(rb.get("fingerprint") or []),
                          action=str(rb["action"]), params=json_safe(dict(rb.get("params") or {})),
                          service=str(rb.get("service") or ""), active=True)
            session.add(row)
            session.commit()        # the id is only reported once it is durable
            rid = row.id
        return rid

    def demote_runbook(self, rid: int) -> bool | None:
        """True once committed; False if there is no active runbook `rid`;
        None if the store failed, so the runbook may STILL be active. The
        caller must not report that as "not found" (review of PR 9)."""
        result: bool | None = None
        with self._session() as session:
            if session is None:
                return None
            row = session.get(Runbook, rid)
            if row is None or not row.active:
                result = False
            else:
                row.active = False
                row.demoted_at = datetime.now(UTC)
                session.commit()    # a demotion that did not commit is not one
                result = True
        return result

    def runbooks(self) -> list[dict[str, Any]]:
        out: list[dict[str, Any]] = []
        with self._session() as session:
            if session is not None:
                rows = session.execute(select(Runbook).order_by(Runbook.id)).scalars().all()
                out = [{"id": r.id, "incident_id": r.incident_id,
                        "fingerprint": list(r.fingerprint), "action": r.action,
                        "params": dict(r.params), "service": r.service, "active": r.active,
                        "at": r.at.isoformat() if r.at else "",
                        "demoted_at": r.demoted_at.isoformat() if r.demoted_at else ""}
                       for r in rows]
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
        # `available()` means "connected once". Kept as the answer to a query
        # that failed, it reported zero incidents from a working database.
        empty: dict[str, Any] = {
            "incidents": 0, "resolved": 0, "escalated": 0, "awaiting": 0,
            "auto_healed": 0, "mttr_seconds": None, "repair_success_rate": None,
            "available": False,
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
