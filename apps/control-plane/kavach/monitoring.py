"""Concurrent multi-target health monitoring and log ingestion.

Polls health endpoints, scoped Prometheus metrics, and log sources for every
registered target app simultaneously (`asyncio.gather`) instead of polling a
single hardcoded application. One unreachable or slow app never blocks the
monitoring pass of any other registered app.
"""

from __future__ import annotations

import asyncio
import threading
import time
from collections.abc import Callable
from dataclasses import asdict, dataclass, field
from datetime import UTC, datetime
from typing import Any

import structlog

from kavach.apps.registry import AppRegistry, TargetApp
from kavach.ingestion.logs import IsolatedTelemetryStore, fetch_log_lines
from kavach.onboarding.baseline import _promql
from kavach.promscope import scope
from kavach.target import TargetError

logger = structlog.get_logger(__name__)

# Lightweight health metrics polled per app during concurrent monitoring.
MONITOR_METRIC_QUERIES: dict[str, str] = {
    "llm_error_ratio": (
        '(sum(rate(ragapp_llm_requests_total{outcome!="ok"}[2m])) or vector(0)) '
        "/ clamp_min(sum(rate(ragapp_llm_requests_total[2m])), 1e-9)"
    ),
    "retrieval_empty_context_ratio": (
        "(sum(rate(ragapp_retrieval_empty_context_total[1m])) or vector(0)) "
        "/ clamp_min(sum(rate(ragapp_retrieval_kept_chunks_count[1m])), 1e-9)"
    ),
    "corpus_chunks": "ragapp_corpus_chunks",
    "db_pool_in_use": "max(ragapp_db_pool_in_use)",
}


@dataclass(frozen=True)
class AppHealthSnapshot:
    """Latest health, metric, and log-ingestion reading for one target app."""

    app_id: str
    name: str
    health_endpoint: str
    log_source: str
    healthy: bool
    status_detail: str = ""
    latency_ms: float | None = None
    metrics: dict[str, float | None] = field(default_factory=dict)
    log_chunks_ingested: int = 0
    checked_at: str = field(
        default_factory=lambda: datetime.now(UTC).isoformat(timespec="seconds")
    )
    error: str = ""

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


PromQLFn = Callable[[str, str], float | None]
LogFetcherFn = Callable[[str], list[str]]


class MultiAppMonitor:
    """Concurrently monitors health, metrics, and logs across registered apps."""

    def __init__(
        self,
        registry: AppRegistry,
        telemetry_store: IsolatedTelemetryStore,
        prometheus_url: str = "",
        *,
        fallback_admin_token: str = "",
        promql: PromQLFn | None = None,
        log_fetcher: LogFetcherFn | None = None,
    ) -> None:
        self.registry = registry
        self.telemetry_store = telemetry_store
        self.prometheus_url = prometheus_url
        self.fallback_admin_token = fallback_admin_token
        self._promql: PromQLFn = promql or _promql
        self._log_fetcher: LogFetcherFn = log_fetcher or fetch_log_lines
        self._lock = threading.RLock()
        self._snapshots: dict[str, AppHealthSnapshot] = {}

    def probe_app(self, app: TargetApp) -> AppHealthSnapshot:
        """Synchronously check one app's health, scoped metrics, and logs."""
        checked_at = datetime.now(UTC).isoformat(timespec="seconds")
        client = app.to_client(fallback_token=self.fallback_admin_token)

        healthy = False
        status_detail = ""
        error = ""
        t0 = time.monotonic()
        try:
            payload = client.health(timeout=5.0)
            latency_ms: float | None = round((time.monotonic() - t0) * 1000.0, 2)
            healthy = payload.get("status") == "ok"
            status_detail = str(payload.get("status") or ("ok" if healthy else "unhealthy"))
            if not healthy:
                error = f"health returned status {status_detail!r}"
        except TargetError as exc:
            latency_ms = round((time.monotonic() - t0) * 1000.0, 2)
            error = str(exc)[:200]
            status_detail = "unreachable"
        except Exception as exc:
            latency_ms = round((time.monotonic() - t0) * 1000.0, 2)
            error = f"{type(exc).__name__}: {exc}"[:200]
            status_detail = "error"

        metrics: dict[str, float | None] = {}
        if self.prometheus_url:
            prom_project = self.registry.prom_scope_for(app.app_id)
            for name, expr in MONITOR_METRIC_QUERIES.items():
                try:
                    val = self._promql(self.prometheus_url, scope(prom_project, expr))
                    if val is not None and val == val:  # drop NaN
                        metrics[name] = round(float(val), 4)
                    else:
                        metrics[name] = None
                except Exception:
                    metrics[name] = None

        source = app.resolved_log_source()
        ingested_count = 0
        try:
            lines = self._log_fetcher(source)
            if lines:
                added = self.telemetry_store.ingest_logs(app.app_id, source, lines)
                ingested_count = len(added)
        except Exception as exc:
            logger.debug(
                "log ingestion failed for app",
                app_id=app.app_id,
                error=str(exc),
            )

        snapshot = AppHealthSnapshot(
            app_id=app.app_id,
            name=app.name,
            health_endpoint=app.health_endpoint,
            log_source=source,
            healthy=healthy,
            status_detail=status_detail,
            latency_ms=latency_ms,
            metrics=metrics,
            log_chunks_ingested=ingested_count,
            checked_at=checked_at,
            error=error,
        )
        with self._lock:
            self._snapshots[app.app_id] = snapshot
        return snapshot

    async def poll_app(self, app_id: str) -> AppHealthSnapshot:
        app = self.registry.get(app_id)
        return await asyncio.to_thread(self.probe_app, app)

    async def poll_all(self) -> list[AppHealthSnapshot]:
        """Poll every enabled registered app simultaneously."""
        apps = self.registry.list_apps(enabled_only=True)
        if not apps:
            return []
        tasks = [asyncio.to_thread(self.probe_app, app) for app in apps]
        results = await asyncio.gather(*tasks, return_exceptions=True)
        out: list[AppHealthSnapshot] = []
        for app, res in zip(apps, results, strict=True):
            if isinstance(res, BaseException):
                snap = AppHealthSnapshot(
                    app_id=app.app_id,
                    name=app.name,
                    health_endpoint=app.health_endpoint,
                    log_source=app.resolved_log_source(),
                    healthy=False,
                    status_detail="error",
                    error=f"{type(res).__name__}: {res}"[:200],
                )
                with self._lock:
                    self._snapshots[app.app_id] = snap
                out.append(snap)
            else:
                out.append(res)
        return out

    def snapshot(self, app_id: str) -> AppHealthSnapshot | None:
        with self._lock:
            return self._snapshots.get(app_id)

    def snapshots(self) -> dict[str, AppHealthSnapshot]:
        with self._lock:
            return dict(self._snapshots)
