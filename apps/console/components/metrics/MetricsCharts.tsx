/**
 * Lightweight Concept C SVG data visualizations for the Metrics analytics dashboard.
 *
 * Every chart pairs inline SVG graphics with explicit numeric readouts, semantic
 * icons/labels, and full zero/null safety (`DESIGN_SYSTEM.md` §10, non-fabrication).
 */

"use client";

import type { ClassRow } from "@/lib/stats";
import { faultName } from "@/lib/faults";
import {
  clampPct,
  type FleetOutcomeBreakdown,
  type LatencyEntry,
  type ValidatorBreakdown,
} from "@/lib/metricsView";

const RING_SIZE = 92;
const RING_RADIUS = 36;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function RepairSuccessRing({
  breakdown,
  resolvedCount,
  escalatedCount,
}: {
  breakdown: FleetOutcomeBreakdown;
  resolvedCount: number;
  escalatedCount: number;
}) {
  const pct = breakdown.repairSuccessPct;
  const hasRate = pct !== null && Number.isFinite(pct);
  const strokeOffset = hasRate
    ? RING_CIRCUMFERENCE * (1 - clampPct(pct) / 100)
    : RING_CIRCUMFERENCE;

  const ariaLabel = hasRate
    ? `Repair success rate ${pct} percent across executed repairs (${resolvedCount} resolved out of resolved repairs and repairs that failed after a write). Fleet count: ${escalatedCount} total escalations.`
    : breakdown.available
      ? `Repair success rate unmeasured (no resolved repairs or repairs failed after a write yet). Fleet count: ${escalatedCount} total escalations.`
      : "Repair success rate unavailable";

  return (
    <div className="k-metrics-ring-panel">
      <div className="k-metrics-ring-wrap">
        <svg
          width={RING_SIZE}
          height={RING_SIZE}
          viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}
          role="img"
          aria-label={ariaLabel}
          className="k-metrics-ring-svg"
        >
          <circle
            cx={RING_SIZE / 2}
            cy={RING_SIZE / 2}
            r={RING_RADIUS}
            fill="none"
            stroke="var(--k-surface-sunken)"
            strokeWidth={8}
          />
          {hasRate && (
            <circle
              cx={RING_SIZE / 2}
              cy={RING_SIZE / 2}
              r={RING_RADIUS}
              fill="none"
              stroke="var(--k-accent-cyan)"
              strokeWidth={8}
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={strokeOffset}
              transform={`rotate(-90 ${RING_SIZE / 2} ${RING_SIZE / 2})`}
              className="k-svg-bar"
            />
          )}
        </svg>
        <div className="k-metrics-ring-center" aria-hidden="true">
          <span className="k-mono k-num k-metrics-ring-val">
            {hasRate ? (
              <>
                <span>{pct}</span>
                <span className="k-xs k-muted">%</span>
              </>
            ) : (
              "—"
            )}
          </span>
        </div>
      </div>

      <div style={{ minWidth: 0, flex: "1 1 200px" }}>
        <p className="k-xs k-faint" style={{ margin: 0, textTransform: "uppercase", letterSpacing: "0.04em" }}>
          Repair success rate
        </p>
        <p className="k-sm" style={{ margin: "2px 0 0", fontWeight: 600 }}>
          {hasRate ? `${pct}% of executed repairs resolved` : "Not measured yet"}
        </p>
        <p className="k-xs k-muted" style={{ margin: "4px 0 0", overflowWrap: "anywhere" }}>
          {hasRate
            ? `Denominator includes resolved repairs (${resolvedCount}) and repairs that failed after a write.`
            : "Denominator includes resolved repairs and repairs that failed after a write."}
        </p>
        {breakdown.available && (
          <p className="k-xs k-faint" style={{ margin: "2px 0 0", overflowWrap: "anywhere" }}>
            Total escalations (fleet count, including unexecuted):{" "}
            <span className="k-mono-sm k-num">{escalatedCount}</span>
          </p>
        )}
      </div>
    </div>
  );
}

export function OutcomeDistributionBar({
  breakdown,
}: {
  breakdown: FleetOutcomeBreakdown;
}) {
  if (!breakdown.available || breakdown.total === 0 || breakdown.segments.length === 0) {
    return (
      <div className="k-sunken" style={{ padding: "var(--k-space-3)" }}>
        <p className="k-xs k-muted" style={{ margin: 0 }}>
          Outcome distribution bar is hidden until at least one stored incident exists.
        </p>
      </div>
    );
  }

  let cursor = 0;
  const rects = breakdown.segments.map((seg) => {
    const x = cursor;
    cursor += seg.pct;
    return { ...seg, x };
  });

  const summary = breakdown.segments
    .map((seg) => `${seg.label}: ${seg.count} (${Math.round(seg.pct)}%)`)
    .join(", ");

  return (
    <div className="k-metrics-dist-wrap">
      <div className="k-metrics-card-head">
        <span className="k-xs k-faint" style={{ textTransform: "uppercase", letterSpacing: "0.04em" }}>
          Outcome distribution ({breakdown.total} stored)
        </span>
      </div>

      <svg
        width="100%"
        height={18}
        viewBox="0 0 1000 18"
        preserveAspectRatio="none"
        role="img"
        aria-label={`Repair outcome distribution: ${summary}`}
        className="k-metrics-stack-svg"
      >
        <rect x={0} y={2} width={1000} height={14} rx={7} fill="var(--k-surface-sunken)" />
        {rects.map((seg) => (
          <rect
            key={seg.key}
            x={Math.max(0, seg.x * 10)}
            y={2}
            width={Math.max(2, seg.pct * 10)}
            height={14}
            fill={seg.color}
            className="k-svg-bar"
          />
        ))}
      </svg>

      <ul className="k-metrics-legend">
        {breakdown.segments.map((seg) => (
          <li key={seg.key} className="k-metrics-legend-item">
            <span
              aria-hidden="true"
              className="k-metrics-swatch"
              style={{ background: seg.color }}
            />
            <span className="k-xs k-muted">{seg.label}</span>
            <span className="k-mono-sm k-num" style={{ fontWeight: 600 }}>
              {seg.count}
            </span>
            <span className="k-xs k-faint k-num">
              ({Math.round(seg.pct)}%)
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function FaultClassBarChart({
  classes,
}: {
  classes: readonly ClassRow[];
}) {
  const maxIncidents = Math.max(0, ...classes.map((c) => c.incidents));
  if (classes.length === 0 || maxIncidents <= 0) {
    return null;
  }

  return (
    <div
      className="k-card k-metrics-chart-card"
      role="region"
      aria-label="Fault-class volume comparison chart"
    >
      <div className="k-metrics-card-head">
        <h3 className="k-sm" style={{ margin: 0, fontWeight: 600 }}>
          Incident volume &amp; outcomes by fault class
        </h3>
        <span className="k-xs k-faint">Peak class: {maxIncidents}</span>
      </div>

      <div className="k-metrics-bars">
        {classes.map((row) => {
          const other = Math.max(
            0,
            row.incidents - (row.resolved + row.approved + row.escalated),
          );
          const segments = [
            { key: "resolved", count: row.resolved, color: "var(--k-risk-low)" },
            { key: "approved", count: row.approved, color: "var(--k-accent-cyan)" },
            { key: "escalated", count: row.escalated, color: "var(--k-state-escalated)" },
            { key: "other", count: other, color: "var(--k-text-faint)" },
          ];
          const label =
            row.faultClass === "none" ? "No fault class" : faultName(row.faultClass);

          let cursorPct = 0;
          const svgRects = segments
            .filter((s) => s.count > 0)
            .map((s) => {
              const widthPct = clampPct((s.count / maxIncidents) * 100);
              const xPct = cursorPct;
              cursorPct += widthPct;
              return { ...s, xPct, widthPct };
            });

          return (
            <div key={row.faultClass} className="k-metrics-bar-row">
              <div className="k-metrics-bar-label">
                <span className="k-mono-sm" style={{ fontWeight: 600 }}>
                  {row.faultClass}
                </span>
                <span className="k-xs k-muted" style={{ overflowWrap: "anywhere" }}>
                  {label}
                </span>
              </div>

              <div className="k-metrics-bar-track">
                <svg
                  width="100%"
                  height={12}
                  viewBox="0 0 1000 12"
                  preserveAspectRatio="none"
                  role="img"
                  aria-label={`${row.faultClass} ${label}: ${row.incidents} incidents (${row.resolved} healed, ${row.approved} approved, ${row.escalated} escalated)`}
                  className="k-metrics-stack-svg"
                >
                  <rect x={0} y={1} width={1000} height={10} rx={5} fill="var(--k-surface-sunken)" />
                  {svgRects.map((seg) => (
                    <rect
                      key={seg.key}
                      x={seg.xPct * 10}
                      y={1}
                      width={Math.max(4, seg.widthPct * 10)}
                      height={10}
                      fill={seg.color}
                      className="k-svg-bar"
                    />
                  ))}
                </svg>
              </div>

              <div className="k-metrics-bar-val k-mono-sm k-num">
                <strong>{row.incidents}</strong>
                <span className="k-faint">
                  {row.medianMttrS !== null ? ` · ${row.medianMttrS.toFixed(1)}s` : ""}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <ul className="k-metrics-legend">
        <li className="k-metrics-legend-item">
          <span aria-hidden="true" className="k-metrics-swatch" style={{ background: "var(--k-risk-low)" }} />
          <span className="k-xs k-muted">Healed</span>
        </li>
        <li className="k-metrics-legend-item">
          <span aria-hidden="true" className="k-metrics-swatch" style={{ background: "var(--k-accent-cyan)" }} />
          <span className="k-xs k-muted">Approved</span>
        </li>
        <li className="k-metrics-legend-item">
          <span aria-hidden="true" className="k-metrics-swatch" style={{ background: "var(--k-state-escalated)" }} />
          <span className="k-xs k-muted">Escalated</span>
        </li>
        <li className="k-metrics-legend-item">
          <span aria-hidden="true" className="k-metrics-swatch" style={{ background: "var(--k-text-faint)" }} />
          <span className="k-xs k-muted">No-fault / open</span>
        </li>
      </ul>
    </div>
  );
}

export function ValidatorSplitChart({
  stats,
}: {
  stats: ValidatorBreakdown;
}) {
  if (stats.total === 0) return null;

  const acceptW = clampPct((stats.accepted / stats.total) * 100);
  const rejectW = clampPct((stats.rejectedByValidator / stats.total) * 100);
  const errW = clampPct((stats.errored / stats.total) * 100);

  return (
    <div
      className="k-card k-metrics-split-card"
      role="region"
      aria-label="Deterministic validator acceptance and refusal breakdown"
    >
      <div className="k-metrics-split-col">
        <div className="k-metrics-card-head">
          <span className="k-xs k-faint" style={{ textTransform: "uppercase", letterSpacing: "0.04em" }}>
            Validator accept vs refuse ({stats.total} calls)
          </span>
          <span className="k-mono-sm k-num">
            {stats.acceptPct !== null ? `${Math.round(stats.acceptPct)}% accepted` : "—"}
          </span>
        </div>

        <svg
          width="100%"
          height={14}
          viewBox="0 0 1000 14"
          preserveAspectRatio="none"
          role="img"
          aria-label={`Validator decisions: ${stats.accepted} accepted, ${stats.rejectedByValidator} refused by validator, ${stats.errored} errored out of ${stats.total}`}
          className="k-metrics-stack-svg"
        >
          <rect x={0} y={1} width={1000} height={12} rx={6} fill="var(--k-surface-sunken)" />
          {stats.accepted > 0 && (
            <rect
              x={0}
              y={1}
              width={Math.max(4, acceptW * 10)}
              height={12}
              fill="var(--k-state-resolved)"
              className="k-svg-bar"
            />
          )}
          {stats.rejectedByValidator > 0 && (
            <rect
              x={acceptW * 10}
              y={1}
              width={Math.max(4, rejectW * 10)}
              height={12}
              fill="var(--k-risk-med)"
              className="k-svg-bar"
            />
          )}
          {stats.errored > 0 && (
            <rect
              x={(acceptW + rejectW) * 10}
              y={1}
              width={Math.max(4, errW * 10)}
              height={12}
              fill="var(--k-state-escalated)"
              className="k-svg-bar"
            />
          )}
        </svg>

        <ul className="k-metrics-legend">
          <li className="k-metrics-legend-item">
            <span aria-hidden="true" className="k-metrics-swatch" style={{ background: "var(--k-state-resolved)" }} />
            <span className="k-xs k-muted">Accepted</span>
            <span className="k-mono-sm k-num">{stats.accepted}</span>
          </li>
          <li className="k-metrics-legend-item">
            <span aria-hidden="true" className="k-metrics-swatch" style={{ background: "var(--k-risk-med)" }} />
            <span className="k-xs k-muted">Refused</span>
            <span className="k-mono-sm k-num">{stats.rejectedByValidator}</span>
          </li>
          {stats.errored > 0 && (
            <li className="k-metrics-legend-item">
              <span aria-hidden="true" className="k-metrics-swatch" style={{ background: "var(--k-state-escalated)" }} />
              <span className="k-xs k-muted">Errored</span>
              <span className="k-mono-sm k-num">{stats.errored}</span>
            </li>
          )}
        </ul>
      </div>

      <div className="k-metrics-split-col">
        <div className="k-metrics-card-head">
          <span className="k-xs k-faint" style={{ textTransform: "uppercase", letterSpacing: "0.04em" }}>
            Token utilization (in vs out)
          </span>
          <span className="k-mono-sm k-num">
            {stats.totalTokens.toLocaleString("en-GB")} total
          </span>
        </div>

        <svg
          width="100%"
          height={14}
          viewBox="0 0 1000 14"
          preserveAspectRatio="none"
          role="img"
          aria-label={`Tokens used: ${stats.promptTokens} prompt input, ${stats.completionTokens} completion output`}
          className="k-metrics-stack-svg"
        >
          <rect x={0} y={1} width={1000} height={12} rx={6} fill="var(--k-surface-sunken)" />
          {stats.totalTokens > 0 && stats.promptSharePct !== null && (
            <>
              <rect
                x={0}
                y={1}
                width={Math.max(4, stats.promptSharePct * 10)}
                height={12}
                fill="var(--k-accent-indigo)"
                className="k-svg-bar"
              />
              {stats.completionTokens > 0 && (
                <rect
                  x={stats.promptSharePct * 10}
                  y={1}
                  width={Math.max(4, (100 - stats.promptSharePct) * 10)}
                  height={12}
                  fill="var(--k-accent-cyan)"
                  className="k-svg-bar"
                />
              )}
            </>
          )}
        </svg>

        <ul className="k-metrics-legend">
          <li className="k-metrics-legend-item">
            <span aria-hidden="true" className="k-metrics-swatch" style={{ background: "var(--k-accent-indigo)" }} />
            <span className="k-xs k-muted">Prompt in</span>
            <span className="k-mono-sm k-num">{stats.promptTokens.toLocaleString("en-GB")}</span>
          </li>
          <li className="k-metrics-legend-item">
            <span aria-hidden="true" className="k-metrics-swatch" style={{ background: "var(--k-accent-cyan)" }} />
            <span className="k-xs k-muted">Completion out</span>
            <span className="k-mono-sm k-num">{stats.completionTokens.toLocaleString("en-GB")}</span>
          </li>
        </ul>
      </div>
    </div>
  );
}

export function LatencyComparisonChart({
  entries,
}: {
  entries: readonly LatencyEntry[];
}) {
  const measured = entries.filter(
    (e): e is LatencyEntry & { seconds: number } =>
      e.seconds !== null && Number.isFinite(e.seconds) && e.seconds >= 0,
  );
  const maxS = Math.max(0, ...measured.map((e) => e.seconds));

  return (
    <div
      className="k-card k-metrics-chart-card"
      role="region"
      aria-label="Measured latency comparison across repair MTTR and AI diagnosis"
    >
      <div className="k-metrics-card-head">
        <h3 className="k-sm" style={{ margin: 0, fontWeight: 600 }}>
          Recorded timing comparison
        </h3>
        <span className="k-xs k-faint">
          {maxS > 0 ? `Scale: 0s – ${maxS.toFixed(1)}s` : "No positive durations measured"}
        </span>
      </div>

      <div className="k-metrics-bars">
        {entries.map((entry) => {
          const numText =
            entry.seconds === null || !Number.isFinite(entry.seconds)
              ? null
              : entry.seconds.toFixed(1);
          const valueText = numText === null ? "—" : `${numText}s`;
          const widthPct =
            entry.seconds !== null && entry.seconds > 0 && maxS > 0
              ? Math.max(2, clampPct((entry.seconds / maxS) * 100))
              : 0;

          return (
            <div key={entry.key} className="k-metrics-bar-row">
              <div className="k-metrics-bar-label">
                <span className="k-sm" style={{ fontWeight: 500 }}>
                  {entry.label}
                </span>
                <span className="k-xs k-faint" style={{ overflowWrap: "anywhere" }}>
                  {entry.detail}
                </span>
              </div>

              <div className="k-metrics-bar-track">
                {entry.seconds === null ? (
                  <span className="k-xs k-faint">Not measured</span>
                ) : (
                  <svg
                    width="100%"
                    height={12}
                    viewBox="0 0 1000 12"
                    preserveAspectRatio="none"
                    role="img"
                    aria-label={`${entry.label}: ${valueText}`}
                  >
                    <rect x={0} y={1} width={1000} height={10} rx={5} fill="var(--k-surface-sunken)" />
                    {widthPct > 0 && (
                      <rect
                        x={0}
                        y={1}
                        width={widthPct * 10}
                        height={10}
                        rx={5}
                        fill={entry.color}
                        className="k-svg-bar"
                      />
                    )}
                  </svg>
                )}
              </div>

              <div className="k-metrics-bar-val k-mono-sm k-num">
                {numText === null ? (
                  <strong>—</strong>
                ) : (
                  <strong>
                    <span>{numText}</span>
                    <span className="k-muted">s</span>
                  </strong>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
