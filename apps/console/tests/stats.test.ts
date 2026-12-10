/**
 * The arithmetic behind the Metrics and Traces pages.
 */

import { describe, expect, it } from "vitest";

import type { IncidentSummary, LoopEvent } from "@/lib/api";
import {
  approvedFrom,
  byFaultClass,
  duration,
  runSeconds,
  runSummary,
  stageTimings,
  tookLabel,
} from "@/lib/stats";

const ev = (stage: string, status: string, at: string, seq = 1): LoopEvent => ({
  seq,
  at: `2026-11-13T05:44:${at}+00:00`,
  incident_id: "INC-1",
  stage,
  status,
  message: stage,
});

describe("stage timings", () => {
  const run = [
    ev("run", "started", "00.000"),
    ev("detect", "started", "01.000"),
    ev("detect", "ok", "13.000"),
    ev("repair", "started", "14.000"),
    ev("gate", "ok", "14.500"),
    ev("repair", "ok", "15.000"),
    ev("resolve", "ok", "32.000"),
  ];

  it("gives each stage its start, its length and how it ended, in order", () => {
    expect(stageTimings(run)).toEqual([
      { stage: "run", offsetS: 0, tookS: 0, status: "started", lines: 1 },
      { stage: "detect", offsetS: 1, tookS: 12, status: "ok", lines: 2 },
      { stage: "repair", offsetS: 14, tookS: 1, status: "ok", lines: 2 },
      { stage: "gate", offsetS: 14.5, tookS: 0, status: "ok", lines: 1 },
      { stage: "resolve", offsetS: 32, tookS: 0, status: "ok", lines: 1 },
    ]);
  });

  it("does not depend on the order the events arrive in", () => {
    expect(stageTimings([...run].reverse())).toEqual(stageTimings(run));
  });

  it("measures the run from its first line to its last", () => {
    expect(runSeconds(run)).toBe(32);
  });

  it("has nothing to say about a run with no stored events", () => {
    expect(stageTimings([])).toEqual([]);
    expect(runSeconds([])).toBeNull();
  });
});

describe("how a stage's length is shown", () => {
  it("uses milliseconds below a second, so the gate's 16 ms is not 0.0s", () => {
    expect(duration(13.5)).toBe("13.5s");
    expect(duration(0.016)).toBe("16 ms");
    expect(duration(0.0004)).toBe("<1 ms");
  });

  it("never invents a length for a stage that logged one line", () => {
    const one = { stage: "plan", offsetS: 16.8, tookS: 0, status: "ok", lines: 1 };
    expect(tookLabel(one)).toBe("—");
    expect(tookLabel({ ...one, tookS: 0.044, lines: 2 })).toBe("44 ms");
  });
});

describe("where a run's time went", () => {
  // The approval run INC-20261210-064130, as stored.
  const ms = (t: string): string => `2026-12-10T06:41:${t}+00:00`;
  const e = (stage: string, status: string, t: string, message = stage): LoopEvent => ({
    seq: 1, at: ms(t), incident_id: "INC-2", stage, status, message,
  });
  const run = [
    e("run", "started", "30.819"),
    e("detect", "started", "30.871"),
    e("detect", "ok", "44.506"),
    e("diagnose", "started", "44.506"),
    e("evidence", "ok", "44.548"),
    e("diagnose", "ok", "47.623"),
    e("validate", "ok", "47.631"),
    e("plan", "ok", "47.631"),
    e("repair", "started", "47.631"),
    e("gate", "ok", "47.657"),
    e("resolve", "info", "47.662"),
  ];

  it("splits it into the decision, the LLM call and asking the app", () => {
    const s = runSummary(run);
    expect(s.decisionS).toBeCloseTo(0.034, 3);
    expect(s.llmS).toBeCloseTo(3.117, 3);
    expect(s.appS).toBeCloseTo(13.635, 3);
  });

  it("leaves a runbook match's diagnosis out of the app's time", () => {
    const rb = [
      e("detect", "started", "30.000"),
      e("detect", "failed", "32.000"),
      e("diagnose", "started", "32.000"),
      e("diagnose", "ok", "40.000"),
      e("detect", "ok", "40.000"),
    ];
    expect(runSummary(rb).appS).toBeCloseTo(2, 3);
  });

  it("counts a second read's wait as the app's time", () => {
    const second = [
      e("detect", "started", "30.000"),
      e("detect", "info", "31.000"),
      e("detect", "ok", "52.000"),
    ];
    expect(runSummary(second).appS).toBeCloseTo(22, 3);
  });

  it("reports nothing it cannot measure", () => {
    expect(runSummary([])).toEqual({ decisionS: null, llmS: null, appS: null });
  });

  it("links an approved run back to the run that made the diagnosis", () => {
    const second = [e("run", "started", "49.909", "operator APPROVED INC-20261210-064130; re-detecting")];
    expect(approvedFrom(second)).toBe("INC-20261210-064130");
    expect(approvedFrom(run)).toBeNull();
  });
});

const inc = (
  fault_class: string | null,
  status: string,
  took?: number,
): IncidentSummary => ({
  incident_id: `INC-${Math.random()}`,
  project: "simple-rag",
  status,
  detected_at: "2026-11-13T05:00:00+00:00",
  resolved_at:
    took === undefined ? "" : new Date(Date.parse("2026-11-13T05:00:00Z") + took * 1000).toISOString(),
  fault_class,
  fault_name: null,
  service: "backend",
  diagnosed_by: "llm_rca",
  outcome: "",
});

describe("per fault class", () => {
  it("counts, and takes the median MTTR over resolved incidents only", () => {
    const rows = byFaultClass([
      inc("F08", "RESOLVED", 40),
      inc("F08", "RESOLVED", 60),
      inc("F08", "RESOLVED", 50),
      inc("F08", "APPROVED"),
      inc("F07", "ESCALATED"),
      inc(null, "NO_FAULT"),
    ]);
    expect(rows[0]).toEqual({
      faultClass: "F08",
      incidents: 4,
      resolved: 3,
      escalated: 0,
      approved: 1,
      medianMttrS: 50,
    });
    expect(rows.find((r) => r.faultClass === "F07")).toMatchObject({
      escalated: 1,
      medianMttrS: null,
    });
    expect(rows.find((r) => r.faultClass === "none")?.incidents).toBe(1);
  });
});
