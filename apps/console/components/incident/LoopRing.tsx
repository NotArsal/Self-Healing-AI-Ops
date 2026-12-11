/**
 * The Loop Ring — DESIGN_SYSTEM.md §7.1.
 *
 * Seven ticks: collect · diagnose · plan · gate · execute · verify · learn.
 * A tick lights only when that stage genuinely started, which is why this takes
 * a reached-set rather than a stage index: the implemented loop validates
 * (gate) before it plans, so an index would light a stage that had not run.
 *
 * The rotating gradient is the only non-user-triggered motion in the product,
 * it runs only while a stage is in flight, and `prefers-reduced-motion` stops
 * it while stage advancement still renders.
 */

import { LOOP_STAGES, type LoopStage } from "@/lib/tokens";
import type { PipelineStageStatus } from "@/lib/healingPipeline";

/** Backend event stages map onto the ring's canonical seven. */
const STAGE_MAP: Record<string, LoopStage> = {
  run: "collect",
  detect: "collect",
  evidence: "collect",
  diagnose: "diagnose",
  validate: "gate",
  gate: "gate",
  plan: "plan",
  repair: "execute",
  verify: "verify",
  resolve: "learn",
};

export const ringStage = (eventStage: string): LoopStage | null =>
  STAGE_MAP[eventStage] ?? null;

const SEGMENT_COLORS: Record<PipelineStageStatus, string> = {
  completed: "var(--k-risk-low)",
  running: "var(--k-accent-cyan)",
  awaiting_approval: "var(--k-state-awaiting)",
  failed: "var(--k-risk-high)",
  rolled_back: "var(--k-state-rolledback)",
  skipped: "var(--k-border)",
  unavailable: "var(--k-border)",
  pending: "var(--k-border)",
};

export function LoopRing({
  reached,
  failed,
  inFlight,
  size = 96,
  segments,
  paused = false,
  centerLabel,
  ariaLabel,
}: {
  reached: ReadonlySet<LoopStage>;
  failed?: ReadonlySet<LoopStage>;
  inFlight: boolean;
  size?: number;
  segments?: readonly { id: string; status: PipelineStageStatus }[];
  paused?: boolean;
  centerLabel?: string;
  ariaLabel?: string;
}) {
  const stroke = size > 40 ? 3.5 : 2;
  const radius = (size - stroke * 2 - 4) / 2;
  const centre = size / 2;
  const gradientId = `k-ring-${size}`;
  const circumference = 2 * Math.PI * radius;

  if (segments && segments.length > 0) {
    const gap = 4.2;
    const step = circumference / segments.length;
    const dashLen = Math.max(4, step - gap);
    const activeRotation = inFlight && !paused;
    return (
      <div
        className="k-ring-wrap"
        style={{ width: size, height: size, position: "relative", flex: "0 0 auto" }}
      >
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          role="img"
          aria-label={
            ariaLabel ??
            `Loop progress: ${
              centerLabel ?? `${segments.filter((s) => s.status === "completed").length} of ${segments.length}`
            } stages`
          }
          style={{ display: "block" }}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#22d3ee" />
              <stop offset="100%" stopColor="#7c7cf5" />
            </linearGradient>
          </defs>
          {segments.map((seg, index) => {
            const isHighlighted =
              seg.status === "awaiting_approval" || seg.status === "running";
            return (
              <circle
                key={seg.id}
                cx={centre}
                cy={centre}
                r={radius}
                fill="none"
                stroke={SEGMENT_COLORS[seg.status]}
                strokeWidth={isHighlighted ? stroke + 0.6 : stroke}
                strokeDasharray={`${dashLen} ${circumference}`}
                strokeDashoffset={-index * step}
                strokeLinecap="round"
                transform={`rotate(-90 ${centre} ${centre})`}
                style={{
                  transition: "stroke var(--k-dur-slow) var(--k-ease)",
                }}
              />
            );
          })}
          {activeRotation && (
            <circle
              className="k-loop-spin-arc"
              cx={centre}
              cy={centre}
              r={radius}
              fill="none"
              stroke={`url(#${gradientId})`}
              strokeWidth={stroke}
              strokeDasharray={`${step * 1.4} ${circumference}`}
              strokeLinecap="round"
              style={{
                transformOrigin: `${centre}px ${centre}px`,
                animation: "k-spin 2.6s linear infinite",
              }}
            />
          )}
        </svg>
        {centerLabel && (
          <span
            aria-hidden="true"
            className="k-mono-sm k-num"
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 11,
              fontWeight: 600,
              color: paused
                ? "var(--k-state-awaiting)"
                : activeRotation
                  ? "var(--k-accent-cyan)"
                  : "var(--k-text)",
            }}
          >
            {centerLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={`Loop progress: ${reached.size} of ${LOOP_STAGES.length} stages reached`}
      style={{
        animation: inFlight && !paused ? "k-spin 3s linear infinite" : undefined,
        flex: "0 0 auto",
      }}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#22d3ee" />
          <stop offset="100%" stopColor="#7c7cf5" />
        </linearGradient>
      </defs>

      <circle
        cx={centre}
        cy={centre}
        r={radius}
        fill="none"
        stroke="var(--k-border)"
        strokeWidth={stroke}
      />

      {LOOP_STAGES.map((stage, index) => {
        // Start at twelve o'clock and run clockwise, so the sequence reads the
        // way the operator reads the timeline beside it.
        const angle = (index / LOOP_STAGES.length) * 2 * Math.PI - Math.PI / 2;
        const tickRadius = size > 40 ? 3.5 : 2;
        const isFailed = failed?.has(stage) ?? false;
        const isReached = reached.has(stage);
        return (
          <circle
            key={stage}
            cx={centre + radius * Math.cos(angle)}
            cy={centre + radius * Math.sin(angle)}
            r={tickRadius}
            fill={
              isFailed
                ? "var(--k-risk-high)"
                : isReached
                  ? `url(#${gradientId})`
                  : "var(--k-border-strong)"
            }
          />
        );
      })}

      {reached.size > 0 && (
        <circle
          cx={centre}
          cy={centre}
          r={radius}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${(reached.size / LOOP_STAGES.length) * circumference} ${circumference}`}
          transform={`rotate(-90 ${centre} ${centre})`}
        />
      )}
    </svg>
  );
}
