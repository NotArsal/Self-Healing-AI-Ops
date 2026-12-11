/**
 * Small, pure derivations for the Metrics and Traces pages.
 *
 * Nothing here is a new measurement: every figure comes from fields the API
 * already returns (incident timestamps and status, stored loop events).
 * Pure functions, so the arithmetic is tested without a browser.
 */

import type { IncidentSummary, LoopEvent } from "./api";
import { seconds } from "./ascii";

export type StageTiming = {
  stage: string;
  /** Seconds after the run's first event. */
  offsetS: number;
  /** First line of the stage to its last. 0 when it logged one line. */
  tookS: number;
  /** The stage's last status: ok, failed, info or started. */
  status: string;
  /** How many lines the stage logged. With one, its length is not known. */
  lines: number;
};

const at = (e: LoopEvent): number => Date.parse(e.at);

/**
 * One row per stage of one run, in the order the stages began.
 *
 * A stage spans its first line to its last, so `repair`, which logs once
 * before the gate and once after it, includes the gate's time. That is what
 * the events say; it is not split further.
 */
export function stageTimings(events: LoopEvent[]): StageTiming[] {
  const sorted = [...events].filter((e) => Number.isFinite(at(e))).sort((a, b) => at(a) - at(b));
  if (sorted.length === 0) return [];
  const t0 = at(sorted[0]!);
  const first = new Map<string, LoopEvent>();
  const last = new Map<string, LoopEvent>();
  const lines = new Map<string, number>();
  for (const e of sorted) {
    if (!first.has(e.stage)) first.set(e.stage, e);
    last.set(e.stage, e);
    lines.set(e.stage, (lines.get(e.stage) ?? 0) + 1);
  }
  return [...first.entries()].map(([stage, start]) => {
    const end = last.get(stage)!;
    return {
      stage,
      offsetS: (at(start) - t0) / 1000,
      tookS: (at(end) - at(start)) / 1000,
      status: end.status,
      lines: lines.get(stage)!,
    };
  });
}

/** Seconds from a run's first event to its last, or null with no events. */
export function runSeconds(events: LoopEvent[]): number | null {
  const times = events.map(at).filter(Number.isFinite);
  return times.length ? (Math.max(...times) - Math.min(...times)) / 1000 : null;
}

/**
 * A length as people read it: seconds from 1 s up, milliseconds below.
 * Rounding to 0.1 s showed the gate's 16 ms as "0.0s", which reads as
 * "did nothing". The number is the stored one, only the unit changes.
 */
export function duration(s: number): string {
  if (s >= 1) return `${s.toFixed(1)}s`;
  const ms = Math.round(s * 1000);
  return ms < 1 ? "<1 ms" : `${ms} ms`;
}

/**
 * The "Took" cell. A stage that logged one line has no recorded start, so its
 * length is unknown and shows as "—". The gap to the next stage does not
 * measure it: validation, for one, runs before its only line is logged.
 */
export function tookLabel(s: StageTiming): string {
  return s.lines > 1 ? duration(s.tookS) : "—";
}

export type RunSummary = {
  /** From the diagnosis's last line to the safety gate's permit. */
  decisionS: number | null;
  /** RCA: diagnose's first line to its last, evidence collection included.
   *  The stage events cannot isolate the model call itself. */
  llmS: number | null;
  /** Detection plus verification: the time spent asking the app itself. */
  appS: number | null;
};

/** Where the run's time went, from its stored lines only. */
export function runSummary(events: LoopEvent[]): RunSummary {
  const stages = new Map(stageTimings(events).map((t) => [t.stage, t]));
  const lastAt = (stage: string): number | null => {
    const ts = events.filter((e) => e.stage === stage).map(at).filter(Number.isFinite);
    return ts.length ? Math.max(...ts) : null;
  };
  const diag = lastAt("diagnose");
  const gate = lastAt("gate");
  const d = stages.get("diagnose");
  // Detection ends at its FIRST completion: on a runbook match it logs
  // "failed", the diagnosis runs, then "ok", and that diagnosis is not the app.
  const det = events.filter((e) => e.stage === "detect" && Number.isFinite(at(e)))
    .sort((a, b) => at(a) - at(b));
  // ok or failed only: an "info" line is progress (a second read after a
  // 20 s wait), and that wait is the app's time too.
  const detEnd = det.find((e) => e.status === "ok" || e.status === "failed");
  const detectS = det.length > 1 && detEnd && detEnd !== det[0]
    ? (at(detEnd) - at(det[0]!)) / 1000 : null;
  const v = stages.get("verify");
  const app = [detectS, v && v.lines > 1 ? v.tookS : null].filter((x): x is number => x !== null);
  return {
    decisionS: diag !== null && gate !== null && gate >= diag ? (gate - diag) / 1000 : null,
    llmS: d && d.lines > 1 && d.tookS > 0 ? d.tookS : null,
    appS: app.length ? app.reduce((n, t) => n + t, 0) : null,
  };
}

/** The run this one carries out, when it is the second half of an approval. */
export function approvedFrom(events: LoopEvent[]): string | null {
  for (const e of events) {
    const m = e.stage === "run" ? /APPROVED (INC-[0-9-]+)/.exec(e.message) : null;
    if (m) return m[1]!;
  }
  return null;
}

export type ClassRow = {
  faultClass: string;
  incidents: number;
  resolved: number;
  escalated: number;
  /** An approved heal is two rows: this parked plan and the run that fixed
   *  it (counted under `resolved`). Shown so the row adds up. */
  approved: number;
  /** Median over RESOLVED incidents only; null when none resolved. */
  medianMttrS: number | null;
};

export const median = (values: number[]): number | null => {
  if (values.length === 0) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid]! : (s[mid - 1]! + s[mid]!) / 2;
};

/** Incidents per fault class, most frequent first. Rows with no class (no
 *  fault found, or no diagnosis) are grouped under "none". */
export function byFaultClass(incidents: IncidentSummary[]): ClassRow[] {
  const groups = new Map<string, IncidentSummary[]>();
  for (const i of incidents) {
    const key = i.fault_class ?? "none";
    groups.set(key, [...(groups.get(key) ?? []), i]);
  }
  return [...groups.entries()]
    .map(([faultClass, rows]) => ({
      faultClass,
      incidents: rows.length,
      resolved: rows.filter((r) => r.status === "RESOLVED").length,
      escalated: rows.filter((r) => r.status === "ESCALATED").length,
      approved: rows.filter((r) => r.status === "APPROVED").length,
      medianMttrS: median(
        rows
          .filter((r) => r.status === "RESOLVED")
          .map((r) => seconds(r.detected_at, r.resolved_at))
          .filter((s): s is number => s !== null),
      ),
    }))
    .sort((a, b) => b.incidents - a.incidents || a.faultClass.localeCompare(b.faultClass));
}
