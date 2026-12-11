/**
 * Pure analytics and execution-waterfall derivations for `/metrics` and `/traces`.
 *
 * Every percentage, ratio, and bar geometry is guarded against zero denominators,
 * null backend values, and non-finite timings so unavailable telemetry stays
 * unmeasured rather than masquerading as 0 or NaN.
 */

import type { FleetMetrics, LlmCall, LoopEvent } from "./api";
import { faultName } from "./faults";
import { median, type ClassRow, type StageTiming } from "./stats";

export interface OutcomeSegment {
  key: "resolved" | "escalated" | "awaiting" | "other";
  label: string;
  count: number;
  pct: number;
  color: string;
}

export interface FleetOutcomeBreakdown {
  available: boolean;
  total: number;
  repairSuccessPct: number | null;
  segments: OutcomeSegment[];
}

export interface ValidatorBreakdown {
  total: number;
  accepted: number;
  refused: number;
  /** Subset of non-approved calls that ended with an error rather than validator refusal. */
  errored: number;
  rejectedByValidator: number;
  acceptPct: number | null;
  refusePct: number | null;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  promptSharePct: number | null;
  medianLatencyS: number | null;
  meanLatencyS: number | null;
  maxLatencyS: number | null;
}

export interface LatencyEntry {
  key: string;
  label: string;
  seconds: number | null;
  color: string;
  detail: string;
}

export interface WaterfallRow extends StageTiming {
  endS: number;
  leftPct: number;
  widthPct: number;
  isPointEvent: boolean;
  overlapsPrevious: boolean;
  eventCount: number;
  messages: string[];
}

export interface WaterfallModel {
  rows: WaterfallRow[];
  totalS: number | null;
  canDrawTimeline: boolean;
  hasOverlap: boolean;
  insufficientReason: string;
}

export function clampPct(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, value));
}

export function safePct(numerator: number, denominator: number): number | null {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator <= 0) {
    return null;
  }
  return clampPct((numerator / denominator) * 100);
}

/**
 * Derives fleet repair-outcome segments and guarded success percentage.
 * Missing/null rates stay `null` instead of falling back to `0`.
 */
export function computeFleetBreakdown(fleet: FleetMetrics | null): FleetOutcomeBreakdown {
  if (!fleet || !fleet.available) {
    return {
      available: false,
      total: 0,
      repairSuccessPct: null,
      segments: [],
    };
  }

  const total = Math.max(0, fleet.incidents);
  const resolved = Math.max(0, fleet.resolved);
  const escalated = Math.max(0, fleet.escalated);
  const awaiting = Math.max(0, fleet.awaiting);
  const trackedSum = resolved + escalated + awaiting;
  const other = Math.max(0, total - trackedSum);

  const rawRate = fleet.repair_success_rate;
  const repairSuccessPct =
    rawRate !== null && rawRate !== undefined && Number.isFinite(rawRate)
      ? Math.round(clampPct(rawRate * 100))
      : null;

  if (total === 0) {
    return {
      available: true,
      total: 0,
      repairSuccessPct,
      segments: [],
    };
  }

  const denominator = Math.max(total, trackedSum);
  const candidates: Array<{
    key: OutcomeSegment["key"];
    label: string;
    count: number;
    color: string;
  }> = [
    { key: "resolved", label: "Healed", count: resolved, color: "var(--k-risk-low)" },
    { key: "awaiting", label: "Awaiting approval", count: awaiting, color: "var(--k-state-awaiting)" },
    { key: "escalated", label: "Escalated", count: escalated, color: "var(--k-state-escalated)" },
    { key: "other", label: "Other (no-fault / queued)", count: other, color: "var(--k-text-faint)" },
  ];

  const segments: OutcomeSegment[] = candidates
    .filter((item) => item.count > 0)
    .map((item) => ({
      ...item,
      pct: clampPct((item.count / denominator) * 100),
    }));

  return {
    available: true,
    total,
    repairSuccessPct,
    segments,
  };
}

/** Computes AI call validator acceptance, refusal, error, latency, and token totals. */
export function computeValidatorStats(calls: readonly LlmCall[]): ValidatorBreakdown {
  const total = calls.length;
  const accepted = calls.filter((c) => c.approved).length;
  const refused = total - accepted;
  const errored = calls.filter((c) => !c.approved && Boolean(c.error?.trim())).length;
  const rejectedByValidator = Math.max(0, refused - errored);

  const latencies = calls
    .map((c) => c.latency_s)
    .filter((s) => typeof s === "number" && Number.isFinite(s) && s > 0);
  const medianLatencyS = median(latencies);
  const meanLatencyS =
    latencies.length > 0
      ? latencies.reduce((sum, s) => sum + s, 0) / latencies.length
      : null;
  const maxLatencyS = latencies.length > 0 ? Math.max(...latencies) : null;

  const promptTokens = calls.reduce(
    (sum, c) => sum + (Number.isFinite(c.prompt_tokens) && c.prompt_tokens > 0 ? c.prompt_tokens : 0),
    0,
  );
  const completionTokens = calls.reduce(
    (sum, c) =>
      sum +
      (Number.isFinite(c.completion_tokens) && c.completion_tokens > 0
        ? c.completion_tokens
        : 0),
    0,
  );
  const totalTokens = promptTokens + completionTokens;

  return {
    total,
    accepted,
    refused,
    errored,
    rejectedByValidator,
    acceptPct: safePct(accepted, total),
    refusePct: safePct(refused, total),
    promptTokens,
    completionTokens,
    totalTokens,
    promptSharePct: safePct(promptTokens, totalTokens),
    medianLatencyS,
    meanLatencyS,
    maxLatencyS,
  };
}

/** Collects genuinely recorded fleet, diagnosis, and per-fault latency readings. */
export function computeLatencyComparisons(
  fleet: FleetMetrics | null,
  classes: readonly ClassRow[],
  validator: ValidatorBreakdown,
): LatencyEntry[] {
  const entries: LatencyEntry[] = [
    {
      key: "fleet-mttr",
      label: "Fleet mean MTTR",
      seconds:
        fleet?.available &&
        fleet.mttr_seconds !== null &&
        fleet.mttr_seconds !== undefined &&
        Number.isFinite(fleet.mttr_seconds)
          ? fleet.mttr_seconds
          : null,
      color: "var(--k-accent-cyan)",
      detail: fleet?.available ? "Mean over resolved incidents" : "Fleet store unavailable",
    },
    {
      key: "ai-median",
      label: "AI diagnosis median",
      seconds: validator.medianLatencyS,
      color: "var(--k-accent-indigo)",
      detail:
        validator.total > 0
          ? `Median across ${validator.total} RCA call${validator.total === 1 ? "" : "s"}`
          : "No RCA calls recorded",
    },
  ];

  for (const row of classes) {
    if (row.faultClass === "none" && row.medianMttrS === null) continue;
    entries.push({
      key: `class-${row.faultClass}`,
      label: `${row.faultClass} median MTTR`,
      seconds: row.medianMttrS,
      color: "var(--k-risk-low)",
      detail:
        row.faultClass === "none"
          ? "Unclassified incidents"
          : `${faultName(row.faultClass)} (${row.resolved} healed)`,
    });
  }

  return entries;
}

/**
 * Builds proportional horizontal waterfall rows from stored run events without
 * synthesizing start offsets or widths when timestamps are missing or single-point.
 */
export function buildExecutionWaterfall(
  stages: readonly StageTiming[],
  events: readonly LoopEvent[],
  totalS: number | null,
): WaterfallModel {
  if (stages.length === 0) {
    return {
      rows: [],
      totalS,
      canDrawTimeline: false,
      hasOverlap: false,
      insufficientReason: "No recorded stage events for this run.",
    };
  }

  const eventsByStage = new Map<string, LoopEvent[]>();
  for (const ev of events) {
    const bucket = eventsByStage.get(ev.stage) ?? [];
    bucket.push(ev);
    eventsByStage.set(ev.stage, bucket);
  }

  const canDrawTimeline =
    totalS !== null && Number.isFinite(totalS) && totalS > 0;
  let maxEndSoFar = -1;
  let hasOverlap = false;

  const rows: WaterfallRow[] = stages.map((stage, index) => {
    const startS = Number.isFinite(stage.offsetS) && stage.offsetS >= 0 ? stage.offsetS : 0;
    const tookS = Number.isFinite(stage.tookS) && stage.tookS >= 0 ? stage.tookS : 0;
    const endS = startS + tookS;

    // A stage starting strictly before an earlier stage finished overlaps chronologically.
    const overlapsPrevious = index > 0 && startS + 1e-6 < maxEndSoFar;
    if (overlapsPrevious) hasOverlap = true;
    maxEndSoFar = Math.max(maxEndSoFar, endS);

    const leftPct = canDrawTimeline ? clampPct((startS / totalS) * 100) : 0;
    const rawWidth = canDrawTimeline ? (tookS / totalS) * 100 : 0;
    const widthPct = canDrawTimeline && tookS > 0 ? clampPct(rawWidth) : 0;
    const stageEvents = eventsByStage.get(stage.stage) ?? [];

    return {
      ...stage,
      endS,
      leftPct,
      widthPct,
      isPointEvent: tookS === 0,
      overlapsPrevious,
      eventCount: stageEvents.length,
      messages: stageEvents.map((e) => e.message).filter(Boolean),
    };
  });

  const insufficientReason = canDrawTimeline
    ? ""
    : "Recorded events share a single timestamp (0.0s total span), so proportional timeline bars cannot be drawn. Showing recorded stage order and statuses below.";

  return {
    rows,
    totalS,
    canDrawTimeline,
    hasOverlap,
    insufficientReason,
  };
}
