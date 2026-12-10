"""Persisted state — incidents, risk decisions and hypotheses.

Three tables, each earning its place:

`incidents`     an approval must survive a control-plane restart, and MTTR
                over a series needs a series. In-memory history gave neither.
`risk_decisions` every `permit()` call, including the Laya-shaped typed frame,
                so the fine-tuning corpus accrues from the first decision long
                before any shadow engine reads it (`PRD.md` §7.1).
`hypotheses`    the unknown-failure flow ranks candidates and records which
                were tested and what happened. Without the table the flow has
                nowhere to put its work (`PRD.md` §8.4).

WHY THE PAYLOADS ARE JSON
The loop's records are already dataclasses with `to_dict()`, and their shape is
still moving. Normalising them into columns now would mean a migration for
every field the diagnosis gains. The columns that are queried — status, fault
class, service, timestamps — are real columns; the rest is a document. That is
a deliberate trade and the queries that matter stay indexable.

THE AUDIT LOG IS NOT HERE
It stays a hash-chained file (`audit/log.py`). A chain whose rows can be
updated by anything holding a database session is a weaker claim than one in an
append-only file, and the file's guarantee is already the honest one.
"""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Any

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Index, Integer, String, Text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


def _now() -> datetime:
    return datetime.now(UTC)


class Base(DeclarativeBase):
    pass


class Incident(Base):
    __tablename__ = "incidents"

    incident_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    app_id: Mapped[str] = mapped_column(String(128), index=True, default="")
    project: Mapped[str] = mapped_column(String(128), index=True)
    status: Mapped[str] = mapped_column(String(32), index=True)

    detected_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    resolved_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_now, onupdate=_now
    )

    fault_class: Mapped[str | None] = mapped_column(String(32), index=True)
    fault_name: Mapped[str | None] = mapped_column(String(128))
    service: Mapped[str | None] = mapped_column(String(128), index=True)
    diagnosed_by: Mapped[str] = mapped_column(String(32), default="")
    planned_action: Mapped[str | None] = mapped_column(String(64))
    outcome: Mapped[str] = mapped_column(Text, default="")
    escalation_reason: Mapped[str] = mapped_column(Text, default="")

    # Seconds from detection to resolution. Stored rather than computed so a
    # dashboard can average it without reading every record.
    mttr_seconds: Mapped[float | None] = mapped_column(Float)

    # The full record. Shapes still move; the queried fields are columns above.
    payload: Mapped[dict[str, Any]] = mapped_column(JSONB, default=dict)

    __table_args__ = (
        Index("ix_incidents_project_detected", "project", "detected_at"),
        Index("ix_incidents_app_id_detected", "app_id", "detected_at"),
    )


class RiskDecision(Base):
    __tablename__ = "risk_decisions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    incident_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("incidents.incident_id", ondelete="CASCADE"), index=True
    )
    at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)

    action: Mapped[str] = mapped_column(String(64))
    verdict: Mapped[str] = mapped_column(String(32), index=True)
    risk_tier: Mapped[str] = mapped_column(String(16))
    mode: Mapped[str] = mapped_column(String(16))
    reasons: Mapped[list[str]] = mapped_column(JSONB, default=list)
    checks: Mapped[list[dict[str, Any]]] = mapped_column(JSONB, default=list)

    # The Laya-format compression. Populated from the first decision.
    typed_decision_frame: Mapped[dict[str, Any]] = mapped_column(JSONB, default=dict)

    # Filled when a shadow engine runs. Never read by permit() (PRD §7.1).
    shadow_engine: Mapped[str | None] = mapped_column(String(32))
    shadow_verdict: Mapped[str | None] = mapped_column(String(32))
    shadow_agreed: Mapped[bool | None] = mapped_column()


class Hypothesis(Base):
    """A candidate explanation for an unknown failure (`PRD.md` §8.4).

    Ranked, and marked as tested with an outcome. Nothing here executes: the
    unknown flow always ends at human escalation, and these rows are what the
    human reads.
    """

    __tablename__ = "hypotheses"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    incident_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("incidents.incident_id", ondelete="CASCADE"), index=True
    )
    rank: Mapped[int] = mapped_column(Integer)
    description: Mapped[str] = mapped_column(Text)
    confidence: Mapped[float] = mapped_column(Float, default=0.0)
    evidence_ids: Mapped[list[str]] = mapped_column(JSONB, default=list)
    tested: Mapped[bool] = mapped_column(default=False)
    outcome: Mapped[str] = mapped_column(Text, default="")
    at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)


class LoopEvent(Base):
    """One timeline line, exactly as the console received it.

    Added 2026-11-13: events lived only in the API's memory, so every restart
    emptied the timeline of every past incident. `at` is kept as the string
    that was sent, because the console identifies an event by `seq` + `at`
    and a stored copy must match the live one.

    No foreign key: a run's first event is published before its incident row
    is written.
    """

    __tablename__ = "loop_events"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    incident_id: Mapped[str] = mapped_column(String(64), index=True)
    app_id: Mapped[str] = mapped_column(String(128), index=True, default="")
    seq: Mapped[int] = mapped_column(Integer)
    at: Mapped[str] = mapped_column(String(40))
    stage: Mapped[str] = mapped_column(String(32))
    status: Mapped[str] = mapped_column(String(16))
    message: Mapped[str] = mapped_column(Text, default="")


class TargetAppRecord(Base):
    """Registered target applications so API registrations survive restarts."""

    __tablename__ = "target_apps"

    app_id: Mapped[str] = mapped_column(String(128), primary_key=True)
    name: Mapped[str] = mapped_column(String(200))
    health_endpoint: Mapped[str] = mapped_column(Text)
    log_source: Mapped[str] = mapped_column(String(256), default="")
    enabled: Mapped[bool] = mapped_column(Boolean, default=True)
    remediation_policy: Mapped[dict[str, Any]] = mapped_column(JSONB, default=dict)
    config: Mapped[dict[str, Any]] = mapped_column(JSONB, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_now, onupdate=_now
    )


class LogChunkRecord(Base):
    """Ingested target log chunks, isolated by `app_id`."""

    __tablename__ = "log_chunks"

    chunk_id: Mapped[str] = mapped_column(String(160), primary_key=True)
    app_id: Mapped[str] = mapped_column(String(128), index=True)
    source: Mapped[str] = mapped_column(String(256), default="")
    digest: Mapped[str] = mapped_column(String(64), index=True)
    ingested_at: Mapped[str] = mapped_column(String(40), index=True)
    lines: Mapped[list[str]] = mapped_column(JSONB, default=list)

    __table_args__ = (
        Index("ix_log_chunks_app_ingested", "app_id", "ingested_at"),
    )


class RagRetrievalRecord(Base):
    """RAG and log-chunk retrieval records, isolated by `app_id`."""

    __tablename__ = "rag_retrievals"

    retrieval_id: Mapped[str] = mapped_column(String(160), primary_key=True)
    app_id: Mapped[str] = mapped_column(String(128), index=True)
    kind: Mapped[str] = mapped_column(String(64), default="log_rag")
    query: Mapped[str] = mapped_column(Text, default="")
    chunks: Mapped[list[dict[str, Any]]] = mapped_column(JSONB, default=list)
    sources: Mapped[list[str]] = mapped_column(JSONB, default=list)
    retrieved_at: Mapped[str] = mapped_column(String(40), index=True)

    __table_args__ = (
        Index("ix_rag_retrievals_app_retrieved", "app_id", "retrieved_at"),
    )
