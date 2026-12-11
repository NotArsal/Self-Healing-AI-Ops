/**
 * Unified horizontal telemetry overview & collapsible System details disclosure
 * (Phase 4A — Concept C Kavach Nexus).
 *
 * Replaces the permanent left Live health sidebar column on the Operations
 * dashboard while preserving every probe, configuration, corpus, freshness,
 * and safety-policy readout. Uses `deriveTargetHealth` and `classifyProbe` from
 * `lib/dashboard.ts` so target availability and global fleet metrics stay
 * strictly separate and unfabricated.
 */

"use client";

import { useId, useRef, useState } from "react";

import { Button } from "../ui/controls";
import { Icon, type IconName } from "../ui/Icon";
import { formatSnapshotAge } from "../ui/Page";
import { OkText, StatePill } from "../ui/pills";
import type { FleetMetrics, Incident, System } from "@/lib/api";
import {
  classifyProbe,
  deriveTargetHealth,
  type HealthSeverity,
  type ProbeState,
} from "@/lib/dashboard";

type DependencyHealth = System["dependencies"][number];

const RING_SIZE = 36;
const RING_RADIUS = 14;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const SEVERITY_STYLE: Record<
  HealthSeverity,
  { icon: IconName; fg: string; bg: string }
> = {
  Healthy: {
    icon: "check",
    fg: "var(--k-risk-low)",
    bg: "var(--k-risk-low-bg)",
  },
  Degraded: {
    icon: "shield-alert",
    fg: "var(--k-risk-med)",
    bg: "var(--k-risk-med-bg)",
  },
  Critical: {
    icon: "cross",
    fg: "var(--k-risk-high)",
    bg: "var(--k-risk-high-bg)",
  },
  Stale: {
    icon: "clock",
    fg: "var(--k-risk-med)",
    bg: "var(--k-risk-med-bg)",
  },
  Unavailable: {
    icon: "ban",
    fg: "var(--k-risk-denied)",
    bg: "var(--k-risk-denied-bg)",
  },
};

const formatReceivedTime = (iso: string): string =>
  iso ? `${iso.slice(11, 19)} UTC` : "awaiting poll";

function summarizeProbeStatuses(items: readonly DependencyHealth[]): {
  ok: number;
  unknown: number;
  failing: number;
  summaryText: string;
} {
  let ok = 0;
  let unknown = 0;
  let failing = 0;
  for (const dep of items) {
    const kind = classifyProbe(dep);
    if (kind === "ok") ok += 1;
    else if (kind === "unknown") unknown += 1;
    else failing += 1;
  }
  if (items.length === 0) {
    return { ok: 0, unknown: 0, failing: 0, summaryText: "Unavailable" };
  }
  const parts: string[] = [];
  if (failing > 0) parts.push(`${failing} failing`);
  if (unknown > 0) parts.push(`${unknown} unknown`);
  if (parts.length === 0) parts.push("all probes ok");
  return { ok, unknown, failing, summaryText: parts.join(" · ") };
}

function segmentColor(kind: ProbeState): string {
  if (kind === "ok") return "var(--k-risk-low)";
  if (kind === "unknown") return "var(--k-text-faint)";
  return "var(--k-risk-high)";
}

function ProbeSegments({
  label,
  items,
}: {
  label: string;
  items: readonly DependencyHealth[];
}) {
  const stats = summarizeProbeStatuses(items);
  const ariaSummary =
    items.length === 0
      ? `${label}: unavailable, no probes reported`
      : `${label}: ${stats.ok} of ${items.length} ok (${stats.summaryText}). ${items
          .map((d) => `${d.name}: ${classifyProbe(d)}`)
          .join(", ")}`;

  return (
    <div className="k-telemetry-cell">
      <div className="k-telemetry-head">
        <span className="k-xs k-faint">{label}</span>
        <span className="k-mono-sm k-num" style={{ fontWeight: 600 }}>
          {items.length > 0 ? `${stats.ok}/${items.length}` : "—"}
        </span>
      </div>
      <div
        className="k-probe-segments"
        role="img"
        aria-label={ariaSummary}
        title={ariaSummary}
      >
        {items.length > 0 ? (
          items.map((dep) => {
            const kind = classifyProbe(dep);
            return (
              <span
                key={dep.name}
                className="k-probe-segment"
                data-status={kind}
                style={{ background: segmentColor(kind) }}
                title={`${dep.name}: ${kind}${dep.detail ? ` — ${dep.detail}` : ""}`}
              />
            );
          })
        ) : (
          <span className="k-probe-segment k-probe-segment-empty" />
        )}
      </div>
      <span className="k-xs k-muted k-telemetry-sub" style={{ overflowWrap: "anywhere" }}>
        {stats.summaryText}
      </span>
    </div>
  );
}

function RepairSuccessRing({
  rate,
  available,
  failed,
}: {
  rate: number | null | undefined;
  available: boolean;
  failed: boolean;
}) {
  const hasRate = available && rate !== null && rate !== undefined;
  const clamped = hasRate ? Math.max(0, Math.min(1, rate)) : 0;
  const pct = hasRate ? Math.round(clamped * 100) : null;
  const dashOffset = RING_CIRCUMFERENCE * (1 - clamped);

  return (
    <div className="k-telemetry-cell k-telemetry-ring-cell">
      <svg
        width={RING_SIZE}
        height={RING_SIZE}
        viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}
        aria-hidden="true"
        style={{ flex: "0 0 auto" }}
      >
        <circle
          cx={RING_SIZE / 2}
          cy={RING_SIZE / 2}
          r={RING_RADIUS}
          fill="none"
          stroke="var(--k-border)"
          strokeWidth={3}
        />
        {hasRate && (
          <circle
            cx={RING_SIZE / 2}
            cy={RING_SIZE / 2}
            r={RING_RADIUS}
            fill="none"
            stroke="var(--k-accent-cyan)"
            strokeWidth={3}
            strokeLinecap="round"
            strokeDasharray={RING_CIRCUMFERENCE.toFixed(2)}
            strokeDashoffset={dashOffset.toFixed(2)}
            transform={`rotate(-90 ${RING_SIZE / 2} ${RING_SIZE / 2})`}
          />
        )}
      </svg>
      <div style={{ minWidth: 0 }}>
        <span className="k-xs k-faint" style={{ display: "block" }}>
          Repair success
        </span>
        <span className="k-telemetry-value k-num">
          {pct !== null ? `${pct}%` : "—"}
        </span>
        <span className="k-xs k-faint k-telemetry-sub" style={{ display: "block" }}>
          {pct !== null
            ? "Global fleet"
            : failed
              ? "Unavailable"
              : available
                ? "Unmeasured"
                : "No store"}
        </span>
      </div>
    </div>
  );
}

function DetailDependencyList({
  title,
  items,
}: {
  title: string;
  items: readonly DependencyHealth[];
}) {
  if (items.length === 0) {
    return (
      <div>
        <h3 style={{ marginBottom: "var(--k-space-2)" }}>{title}</h3>
        <p className="k-xs k-faint" style={{ margin: 0 }}>
          Unavailable — no probes reported.
        </p>
      </div>
    );
  }

  const healthy = items.filter((d) => d.ok).length;
  return (
    <div>
      <h3 style={{ marginBottom: "var(--k-space-2)" }}>
        {title}{" "}
        <span className="k-xs k-faint" style={{ fontWeight: 400 }}>
          {healthy}/{items.length} ok
        </span>
      </h3>
      <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
        {items.map((dependency) => {
          const statusKind = classifyProbe(dependency);
          return (
            <li
              key={dependency.name}
              style={{
                padding: "6px 0",
                borderBottom: "1px solid var(--k-border-subtle)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 8,
                }}
              >
                <span className="k-sm" style={{ overflowWrap: "anywhere" }}>
                  {dependency.name}
                </span>
                <span className="k-xs">
                  {statusKind === "unknown" ? (
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 6,
                        color: "var(--k-text-muted)",
                      }}
                    >
                      <Icon name="pending" />
                      unknown
                    </span>
                  ) : (
                    <OkText
                      ok={statusKind === "ok"}
                      okWord="ok"
                      badWord="failing"
                    />
                  )}
                </span>
              </div>
              {dependency.detail && (
                <p
                  className="k-mono-sm k-faint"
                  style={{ margin: "2px 0 0", overflowWrap: "anywhere" }}
                >
                  {dependency.detail}
                </p>
              )}
              {dependency.endpoint && (
                <p
                  className="k-mono-sm k-faint"
                  style={{ margin: "1px 0 0", overflowWrap: "anywhere" }}
                >
                  {dependency.endpoint}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export interface TelemetryOverviewProps {
  system: System | null;
  error: string;
  stale?: boolean;
  lastReceivedAt?: string;
  metrics?: FleetMetrics | null;
  metricsFailed?: boolean;
  incidents?: readonly Pick<Incident, "project" | "status">[];
  viewedAppLabel?: string;
  onRetry?: () => void;
  onRetryMetrics?: () => void;
}

export function TelemetryOverview({
  system,
  error,
  stale = false,
  lastReceivedAt = "",
  metrics = null,
  metricsFailed = false,
  incidents = [],
  viewedAppLabel,
  onRetry,
  onRetryMetrics,
}: TelemetryOverviewProps) {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const detailsPanelId = useId();
  const detailsTriggerRef = useRef<HTMLButtonElement | null>(null);

  if (!system && error) {
    return (
      <section
        aria-labelledby="health-heading"
        className="k-telemetry-wrap"
      >
        <h2 id="health-heading" className="k-sr-only">
          Live health
        </h2>
        <div className="k-panel k-telemetry-bar k-telemetry-unavailable">
          <div style={{ display: "flex", alignItems: "center", gap: "var(--k-space-3)", minWidth: 0 }}>
            <span
              className="k-telemetry-icon-box"
              style={{
                color: SEVERITY_STYLE.Unavailable.fg,
                background: SEVERITY_STYLE.Unavailable.bg,
              }}
              aria-hidden="true"
            >
              <Icon name="ban" size={18} />
            </span>
            <div style={{ minWidth: 0 }}>
              <span className="k-xs k-faint" style={{ display: "block" }}>
                Target health
              </span>
              <span
                className="k-telemetry-value"
                style={{ color: SEVERITY_STYLE.Unavailable.fg }}
              >
                Unavailable
              </span>
              <p
                role="alert"
                className="k-xs"
                style={{
                  margin: "2px 0 0",
                  color: "var(--k-risk-high)",
                  overflowWrap: "anywhere",
                }}
              >
                {error}
              </p>
            </div>
          </div>
          {onRetry && (
            <Button variant="secondary" onClick={onRetry}>
              Retry connection
            </Button>
          )}
        </div>
      </section>
    );
  }

  if (!system) {
    return (
      <section
        aria-labelledby="health-heading"
        className="k-telemetry-wrap"
      >
        <h2 id="health-heading" className="k-sr-only">
          Live health
        </h2>
        <div className="k-panel k-telemetry-bar">
          <div
            aria-hidden="true"
            style={{
              width: "100%",
              height: 54,
              borderRadius: "var(--k-radius-sm)",
              background: "var(--k-surface-raised)",
            }}
          />
          <span className="k-sr-only">Loading system health.</span>
        </div>
      </section>
    );
  }

  const isStale = Boolean(stale || error);
  const summary = deriveTargetHealth(system, error, isStale, incidents);
  const sev = SEVERITY_STYLE[summary.severity];
  const healthyTotal = system.dependencies.filter((d) => d.ok).length;
  const viewingDifferentApp =
    Boolean(viewedAppLabel) &&
    viewedAppLabel !== "All Apps" &&
    viewedAppLabel !== system.project;

  const platformItems =
    summary.targetDeps.length > 0 ? summary.platformDeps : system.dependencies;
  const platformLabel =
    summary.targetDeps.length > 0 ? "Control plane" : "Dependencies";

  const metricsAvailable = Boolean(metrics?.available);
  const mttrText =
    metricsAvailable &&
    metrics?.mttr_seconds !== null &&
    metrics?.mttr_seconds !== undefined
      ? `${metrics.mttr_seconds}s`
      : "—";
  const healedCount = metricsAvailable
    ? (metrics?.resolved ?? metrics?.auto_healed ?? null)
    : null;
  const healedText = healedCount !== null ? String(healedCount) : "—";
  const awaitingCount = metricsAvailable ? (metrics?.awaiting ?? null) : null;
  const awaitingText = awaitingCount !== null ? String(awaitingCount) : "—";

  return (
    <section
      aria-labelledby="health-heading"
      className="k-telemetry-wrap"
    >
      <h2 id="health-heading" className="k-sr-only">
        Live health
      </h2>
      <div className="k-panel k-telemetry-bar">
        <div className="k-telemetry-primary">
          <div className="k-telemetry-health">
            <span
              className="k-telemetry-icon-box"
              style={{
                color: sev.fg,
                background: sev.bg,
                borderColor: `color-mix(in srgb, ${sev.fg} 30%, transparent)`,
              }}
              aria-hidden="true"
            >
              <Icon name={sev.icon} size={18} />
            </span>
            <div style={{ minWidth: 0 }}>
              <h3 className="k-sr-only">{system.project}</h3>
              <span className="k-xs k-faint" style={{ display: "block" }}>
                Target health ·{" "}
                <span className="k-mono-sm" style={{ color: "var(--k-text-muted)" }}>
                  {system.project}
                </span>
              </span>
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <span className="k-telemetry-value" style={{ color: sev.fg }}>
                  {summary.severity}
                </span>
                {summary.lifecycleLabel !== "Idle" && (
                  <>
                    <span className="k-sr-only">Lifecycle</span>
                    {summary.lifecycleLabel === "Healing" ? (
                      <StatePill status="HEALING" />
                    ) : summary.lifecycleLabel === "Awaiting approval" ? (
                      <StatePill status="AWAITING_APPROVAL" />
                    ) : (
                      <StatePill status="RUNNING" />
                    )}
                  </>
                )}
              </div>
              <span
                className="k-xs k-muted k-telemetry-sub"
                style={{ display: "block", overflowWrap: "anywhere" }}
                title={`${summary.reason}${
                  lastReceivedAt ? ` · Last received: ${formatReceivedTime(lastReceivedAt)}` : ""
                }`}
              >
                {summary.severity === "Healthy" && lastReceivedAt
                  ? `Last received ${formatReceivedTime(lastReceivedAt)}`
                  : summary.reason}
              </span>
            </div>
          </div>

          <span className="k-telemetry-divider" aria-hidden="true" />

          {summary.targetDeps.length > 0 && (
            <>
              <ProbeSegments label="Target probes" items={summary.targetDeps} />
              <span className="k-telemetry-divider" aria-hidden="true" />
            </>
          )}

          <ProbeSegments label={platformLabel} items={platformItems} />
        </div>

        <span className="k-telemetry-divider k-telemetry-group-sep" aria-hidden="true" />

        <div className="k-telemetry-fleet">
          <RepairSuccessRing
            rate={metrics?.repair_success_rate}
            available={metricsAvailable}
            failed={metricsFailed}
          />

          <span className="k-telemetry-divider" aria-hidden="true" />

          <div className="k-telemetry-cell">
            <span className="k-xs k-faint">Mean repair time</span>
            <span className="k-telemetry-value k-num">{mttrText}</span>
            <span className="k-xs k-faint k-telemetry-sub">
              {metricsAvailable
                ? metrics?.mttr_seconds === null || metrics?.mttr_seconds === undefined
                  ? "Unmeasured"
                  : "Global MTTR"
                : metricsFailed
                  ? "Unavailable"
                  : "No store"}
            </span>
          </div>

          <span className="k-telemetry-divider" aria-hidden="true" />

          <div className="k-telemetry-cell">
            <span className="k-xs k-faint">Healed</span>
            <span className="k-telemetry-value k-num">{healedText}</span>
            <span className="k-xs k-faint k-telemetry-sub">Global stored</span>
          </div>

          <span className="k-telemetry-divider" aria-hidden="true" />

          <div className="k-telemetry-cell">
            <span className="k-xs k-faint">Awaiting</span>
            <span
              className="k-telemetry-value k-num"
              style={{
                color:
                  awaitingCount !== null && awaitingCount > 0
                    ? "var(--k-risk-med)"
                    : "var(--k-text)",
              }}
            >
              {awaitingText}
            </span>
            <span className="k-xs k-faint k-telemetry-sub">
              {awaitingCount !== null ? "Global queue" : "Unavailable"}
            </span>
          </div>

          <div className="k-telemetry-actions">
            <Button
              ref={detailsTriggerRef}
              variant="trigger"
              data-open={detailsOpen ? "true" : undefined}
              aria-expanded={detailsOpen}
              aria-controls={detailsPanelId}
              onClick={() => setDetailsOpen((open) => !open)}
              title="Inspect probes, configuration hash, corpus, and policy status"
            >
              <span>System details</span>
              <Icon name={detailsOpen ? "chevron-down" : "chevron-right"} size={14} />
            </Button>
          </div>
        </div>
      </div>

      {!system.mode_is_enforced && (
        <div
          role="alert"
          className="k-card k-telemetry-alert"
          style={{
            borderColor: "var(--k-risk-med)",
            background: "var(--k-risk-med-bg)",
          }}
        >
          <p
            className="k-sm"
            style={{
              margin: 0,
              display: "flex",
              alignItems: "center",
              gap: 6,
              fontWeight: 600,
              color: "var(--k-risk-med)",
            }}
          >
            <Icon name="shield-alert" />
            Safety policy warning · {system.project}
          </p>
          <p className="k-xs" style={{ margin: 0, color: "var(--k-text)" }}>
            Target safety policy could not be read, so mode {system.mode} is a
            fallback and all repairs are refused.
          </p>
        </div>
      )}

      {isStale && (
        <div
          role="alert"
          className="k-card k-telemetry-alert"
          style={{
            borderColor: "var(--k-risk-med)",
            background: "var(--k-risk-med-bg)",
            color: "var(--k-risk-med)",
          }}
        >
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "var(--k-space-2)",
            }}
          >
            <p className="k-xs" style={{ margin: 0, overflowWrap: "anywhere" }}>
              Telemetry stale: {error || "could not refresh `/v1/system`."}
              {lastReceivedAt
                ? ` Retained reading captured ${formatSnapshotAge(lastReceivedAt)} · Last received: ${formatReceivedTime(lastReceivedAt)}.`
                : ""}{" "}
              Scope: configured target {system.project} ({system.dependencies.length}{" "}
              probes).
            </p>
            {onRetry && (
              <Button variant="secondary" onClick={onRetry} style={{ minHeight: 34 }}>
                Retry connection
              </Button>
            )}
          </div>
        </div>
      )}

      {(metricsFailed || (metrics && !metrics.available)) && (
        <div className="k-card k-telemetry-alert k-telemetry-note">
          <p className="k-xs k-muted" style={{ margin: 0 }}>
            {metricsFailed && !metrics
              ? "Global fleet metrics unavailable (/v1/metrics could not be loaded). Target health probes above remain independent."
              : "No incident store, so there is nothing to average. MTTR and repair success need persisted history across all stored apps."}
          </p>
          {metricsFailed && onRetryMetrics && (
            <Button variant="secondary" onClick={onRetryMetrics} style={{ minHeight: 34 }}>
              Retry metrics
            </Button>
          )}
        </div>
      )}

      {viewingDifferentApp && (
        <p className="k-xs k-telemetry-note" style={{ margin: 0 }}>
          <span>
            Viewing incidents for{" "}
            <strong style={{ color: "var(--k-text)" }}>{viewedAppLabel}</strong>.{" "}
            Run loop, mode, and live health probes still target{" "}
            <strong style={{ color: "var(--k-text)" }}>{system.project}</strong>;
            global fleet metrics cover all stored apps.
          </span>
        </p>
      )}

      {detailsOpen && (
        <div
          id={detailsPanelId}
          role="region"
          aria-label="System details"
          className="k-panel k-system-details"
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.stopPropagation();
              setDetailsOpen(false);
              detailsTriggerRef.current?.focus();
            }
          }}
        >
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "var(--k-space-2)",
              marginBottom: "var(--k-space-3)",
            }}
          >
            <div>
              <h2 style={{ margin: 0 }}>
                System details ·{" "}
                <span className="k-mono-sm" style={{ color: "var(--k-text-muted)" }}>
                  {system.project}
                </span>
              </h2>
              <p className="k-xs k-faint" style={{ margin: "2px 0 0" }}>
                {healthyTotal}/{system.dependencies.length} total probes ok
                {lastReceivedAt ? ` · Last received ${formatReceivedTime(lastReceivedAt)}` : ""}
              </p>
            </div>
            <Button
              variant="secondary"
              onClick={() => {
                setDetailsOpen(false);
                detailsTriggerRef.current?.focus();
              }}
              style={{ minHeight: 34 }}
            >
              Close details
            </Button>
          </div>

          <div className="k-system-details-grid">
            {summary.targetDeps.length > 0 && (
              <DetailDependencyList
                title={`Target probes · ${system.project}`}
                items={summary.targetDeps}
              />
            )}

            <DetailDependencyList
              title={
                summary.targetDeps.length > 0
                  ? "Control plane & store"
                  : "Dependencies"
              }
              items={platformItems}
            />

            <div>
              <h3 style={{ marginBottom: "var(--k-space-2)" }}>Target configuration</h3>
              <dl
                className="k-mono-sm"
                style={{
                  margin: 0,
                  display: "grid",
                  gridTemplateColumns: "auto minmax(0, 1fr)",
                  gap: "4px var(--k-space-3)",
                }}
              >
                <dt className="k-faint">compose</dt>
                <dd style={{ margin: 0, overflowWrap: "anywhere" }}>
                  {system.compose_project}
                </dd>
                <dt className="k-faint">threshold</dt>
                <dd style={{ margin: 0 }}>
                  {system.rerank_threshold ?? "unavailable"}
                </dd>
                <dt className="k-faint">config</dt>
                <dd style={{ margin: 0, overflowWrap: "anywhere" }}>
                  {system.config_hash || "unavailable"}
                </dd>
                <dt className="k-faint">corpus</dt>
                <dd style={{ margin: 0 }}>
                  {system.corpus
                    ? `${system.corpus.chunks ?? "?"} chunks / ${system.corpus.files ?? "?"} files`
                    : "unavailable"}
                </dd>
                <dt className="k-faint">kavach</dt>
                <dd style={{ margin: 0 }}>{system.kavach_version}</dd>
              </dl>

              <p
                className="k-xs"
                style={{
                  margin: "var(--k-space-3) 0 0",
                  display: "flex",
                  gap: 6,
                  color: "var(--k-text-faint)",
                }}
              >
                <Icon name="info" />
                <span>
                  {system.mode_is_enforced ? (
                    <>
                      Mode {system.mode} is enforced: every repair passes `permit()`
                      before anything is written, and the deny-list is refused in
                      every mode.
                    </>
                  ) : (
                    <>
                      Mode {system.mode} is a fallback, not this project&rsquo;s
                      policy: the target manifest could not be read, so there is
                      nothing to run under and every repair is refused.
                    </>
                  )}
                </span>
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
