/**
 * Proportional SVG/CSS execution waterfall for `/traces`.
 *
 * Uses strictly recorded start offsets and stage spans from `stageTimings`.
 * Point events (`tookS === 0`), overlapping stages, and insufficient single-
 * timestamp spans render honest markers and textual fallbacks rather than
 * synthetic bars.
 */

"use client";

import { Icon, type IconName } from "../ui/Icon";
import { sentence } from "../ui/pills";
import { buildExecutionWaterfall } from "@/lib/metricsView";
import type { LoopEvent } from "@/lib/api";
import { duration, type StageTiming } from "@/lib/stats";

const RESULT_LOOK: Record<string, { icon: IconName; color: string }> = {
  ok: { icon: "check", color: "var(--k-risk-low)" },
  failed: { icon: "cross", color: "var(--k-risk-high)" },
  info: { icon: "info", color: "var(--k-text-muted)" },
  started: { icon: "pending", color: "var(--k-accent-cyan)" },
};

export function ExecutionWaterfall({
  stages,
  events,
  totalS,
}: {
  stages: readonly StageTiming[];
  events: readonly LoopEvent[];
  totalS: number | null;
}) {
  const model = buildExecutionWaterfall(stages, events, totalS);
  if (model.rows.length === 0) return null;

  return (
    <div
      className="k-card k-waterfall-card"
      role="region"
      aria-label="Stage execution waterfall"
    >
      <div className="k-metrics-card-head">
        <div style={{ minWidth: 0 }}>
          <h3 className="k-sm" style={{ margin: 0, fontWeight: 600 }}>
            Execution waterfall
          </h3>
          <p className="k-xs k-muted" style={{ margin: "2px 0 0" }}>
            Relative start offsets and durations measured from stored timeline events.
          </p>
        </div>
        <span className="k-mono-sm k-num k-faint">
          {model.totalS !== null ? `0.0s → ${model.totalS.toFixed(1)}s` : "No span"}
        </span>
      </div>

      {!model.canDrawTimeline ? (
        <p className="k-xs k-sunken" style={{ margin: 0, padding: "var(--k-space-2) var(--k-space-3)" }}>
          {model.insufficientReason}
        </p>
      ) : (
        <>
          <div className="k-waterfall-axis" aria-hidden="true">
            <span className="k-mono-sm k-faint k-num">0.0s</span>
            <span className="k-mono-sm k-faint k-num">
              +{(model.totalS! / 2).toFixed(1)}s
            </span>
            <span className="k-mono-sm k-faint k-num">
              +{model.totalS!.toFixed(1)}s
            </span>
          </div>

          <div className="k-waterfall-rows">
            {model.rows.map((row) => {
              const look = RESULT_LOOK[row.status] ?? RESULT_LOOK.info!;
              return (
                <div
                  key={row.stage}
                  className="k-waterfall-row"
                  data-point-event={row.isPointEvent ? "true" : undefined}
                  data-overlapping={row.overlapsPrevious ? "true" : undefined}
                >
                  <div className="k-waterfall-stage">
                    <span className="k-sm" style={{ fontWeight: 600 }}>
                      {sentence(row.stage)}
                    </span>
                    <span className="k-xs" style={{ color: look.color, display: "inline-flex", alignItems: "center", gap: 4 }}>
                      <Icon name={look.icon} size={12} />
                      <span>{row.status}</span>
                    </span>
                  </div>

                  <div
                    className="k-waterfall-lane"
                    role="img"
                    aria-label={`${row.stage}: starts at +${row.offsetS.toFixed(1)}s, duration ${row.tookS.toFixed(1)}s, result ${row.status}${row.overlapsPrevious ? ", overlaps earlier stage" : ""}`}
                  >
                    <span className="k-waterfall-gridline" style={{ left: "50%" }} aria-hidden="true" />
                    {row.isPointEvent ? (
                      <span
                        className="k-waterfall-point"
                        style={{
                          left: `${row.leftPct}%`,
                          borderColor: look.color,
                          background: "var(--k-surface)",
                        }}
                        title={`${row.stage} single-event marker at +${row.offsetS.toFixed(1)}s`}
                      />
                    ) : (
                      <span
                        className="k-waterfall-bar"
                        style={{
                          left: `${row.leftPct}%`,
                          width: `${Math.max(row.widthPct, 1.2)}%`,
                          background: look.color,
                        }}
                      />
                    )}
                  </div>

                  <div className="k-waterfall-timing k-mono-sm k-num">
                    <span>{row.lines > 1 ? duration(row.tookS) : "—"}</span>
                    <span className="k-faint">@{row.offsetS.toFixed(1)}s</span>
                  </div>
                </div>
              );
            })}
          </div>

          {model.hasOverlap && (
            <p className="k-xs k-faint" style={{ margin: 0 }}>
              Note: stages such as parent wrappers overlap subsequent child stages sequentially in clock time.
            </p>
          )}
        </>
      )}
    </div>
  );
}
