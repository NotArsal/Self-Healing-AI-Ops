/**
 * Phase 6 regression suite: History explorer filtering & window disclosures,
 * Logs search/severity/copy actions, Metrics chart math & null/zero guards,
 * Traces execution waterfall geometry & single-timestamp fallback, and
 * Preflight pending disclosures & duplicate-request protection.
 */

import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { GET } = vi.hoisted(() => ({ GET: vi.fn() }));

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return { ...actual, api: { GET, PUT: vi.fn(), POST: vi.fn() } };
});

import HistoryPage from "@/app/history/page";
import LogsPage from "@/app/logs/page";
import MetricsPage from "@/app/metrics/page";
import PreflightPage from "@/app/preflight/page";
import TracesPage from "@/app/traces/page";
import { TelemetryOverview } from "@/components/operations/TelemetryOverview";
import type { IncidentSummary, LlmCall, LoopEvent, Preflight } from "@/lib/api";
import {
  buildExecutionWaterfall,
  computeFleetBreakdown,
  computeLatencyComparisons,
  computeValidatorStats,
} from "@/lib/metricsView";
import { byFaultClass, runSeconds, stageTimings } from "@/lib/stats";

import * as fx from "./fixtures";

beforeEach(() => {
  GET.mockReset().mockResolvedValue({ data: undefined, error: undefined });
});

describe("metricsView calculation guards & execution waterfall math", () => {
  it("never coerces unavailable or null rates into zeros and avoids NaN or Infinity", () => {
    const unavailable = computeFleetBreakdown(fx.emptyMetrics);
    expect(unavailable.available).toBe(false);
    expect(unavailable.repairSuccessPct).toBeNull();
    expect(unavailable.segments).toEqual([]);

    const zeroIncidents = computeFleetBreakdown({
      ...fx.metrics,
      incidents: 0,
      resolved: 0,
      escalated: 0,
      awaiting: 0,
      repair_success_rate: null,
      mttr_seconds: null,
    });
    expect(zeroIncidents.available).toBe(true);
    expect(zeroIncidents.repairSuccessPct).toBeNull();
    expect(zeroIncidents.segments).toEqual([]);

    const valid = computeFleetBreakdown(fx.metrics);
    expect(valid.repairSuccessPct).toBe(82);
    expect(valid.segments.map((s) => `${s.key}:${s.count}`)).toEqual([
      "resolved:9",
      "awaiting:1",
      "escalated:2",
    ]);
    for (const seg of valid.segments) {
      expect(Number.isFinite(seg.pct)).toBe(true);
    }

    const emptyValidator = computeValidatorStats([]);
    expect(emptyValidator.acceptPct).toBeNull();
    expect(emptyValidator.refusePct).toBeNull();
    expect(emptyValidator.medianLatencyS).toBeNull();

    const latencies = computeLatencyComparisons(fx.emptyMetrics, [], emptyValidator);
    expect(latencies.every((l) => l.seconds === null)).toBe(true);
  });

  it("computes validator splits cleanly across accepted, refused, errored, and token totals", () => {
    const calls: LlmCall[] = [
      {
        incident_id: "INC-1",
        at: "2026-10-04T10:00:00Z",
        model: "llama3.2",
        provider: "ollama",
        latency_s: 2.0,
        prompt_tokens: 1000,
        completion_tokens: 150,
        fault_class: "F06",
        confidence: 0.9,
        confidence_is_calibrated: false,
        approved: true,
        approved_action: "rollback_config",
        rejection_reasons: [],
        error: "",
      },
      {
        incident_id: "INC-2",
        at: "2026-10-04T10:05:00Z",
        model: "llama3.2",
        provider: "ollama",
        latency_s: 4.0,
        prompt_tokens: 1200,
        completion_tokens: 200,
        fault_class: "F01",
        confidence: 0.85,
        confidence_is_calibrated: false,
        approved: false,
        approved_action: null,
        rejection_reasons: ["deterministic mismatch"],
        error: "",
      },
      {
        incident_id: "INC-3",
        at: "2026-10-04T10:10:00Z",
        model: "llama3.2",
        provider: "ollama",
        latency_s: 3.0,
        prompt_tokens: 500,
        completion_tokens: 0,
        fault_class: null,
        confidence: null,
        confidence_is_calibrated: false,
        approved: false,
        approved_action: null,
        rejection_reasons: [],
        error: "timeout",
      },
    ];

    const stats = computeValidatorStats(calls);
    expect(stats.total).toBe(3);
    expect(stats.accepted).toBe(1);
    expect(stats.refused).toBe(2);
    expect(stats.rejectedByValidator).toBe(1);
    expect(stats.errored).toBe(1);
    expect(stats.medianLatencyS).toBe(3.0);
    expect(stats.totalTokens).toBe(3050);

    const classes = byFaultClass(fx.summaries);
    const compared = computeLatencyComparisons(fx.metrics, classes, stats);
    expect(compared.find((c) => c.key === "fleet-mttr")?.seconds).toBe(58.4);
    expect(compared.find((c) => c.key === "ai-median")?.seconds).toBe(3.0);
  });

  it("derives proportional waterfall offsets, overlaps, point events, and single-timestamp fallback", () => {
    const events: LoopEvent[] = [
      { seq: 1, at: "2026-11-13T05:44:00.000Z", incident_id: "INC-W1", stage: "run", status: "started", message: "start" },
      { seq: 2, at: "2026-11-13T05:44:02.000Z", incident_id: "INC-W1", stage: "detect", status: "started", message: "probing" },
      { seq: 3, at: "2026-11-13T05:44:06.000Z", incident_id: "INC-W1", stage: "detect", status: "ok", message: "F06 detected" },
      { seq: 4, at: "2026-11-13T05:44:10.000Z", incident_id: "INC-W1", stage: "run", status: "ok", message: "done" },
      { seq: 5, at: "2026-11-13T05:44:10.000Z", incident_id: "INC-W1", stage: "notify", status: "info", message: "logged" },
    ];
    const timings = stageTimings(events);
    const total = runSeconds(events);
    const wf = buildExecutionWaterfall(timings, events, total);

    expect(wf.canDrawTimeline).toBe(true);
    expect(wf.totalS).toBe(10);
    expect(wf.hasOverlap).toBe(true);
    const detectRow = wf.rows.find((r) => r.stage === "detect")!;
    expect(detectRow.leftPct).toBeCloseTo(20, 4);
    expect(detectRow.widthPct).toBeCloseTo(40, 4);
    expect(detectRow.overlapsPrevious).toBe(true);
    const notifyRow = wf.rows.find((r) => r.stage === "notify")!;
    expect(notifyRow.isPointEvent).toBe(true);

    const sameTimestamp: LoopEvent[] = [
      { seq: 1, at: "2026-11-13T05:44:00.000Z", incident_id: "INC-ONE", stage: "detect", status: "ok", message: "single point" },
    ];
    const singleWf = buildExecutionWaterfall(stageTimings(sameTimestamp), sameTimestamp, runSeconds(sameTimestamp));
    expect(singleWf.canDrawTimeline).toBe(false);
    expect(singleWf.insufficientReason).toMatch(/single timestamp/i);
  });
});

describe("HistoryPage Explorer filtering and window attribution", () => {
  const rows: IncidentSummary[] = [
    {
      ...fx.summaries[0]!,
      incident_id: "INC-HIST-A1",
      project: "simple-rag",
      status: "RESOLVED",
      fault_class: "F06",
      service: "backend",
    },
    {
      ...fx.summaries[0]!,
      incident_id: "INC-HIST-B2",
      project: "checkout-rag",
      status: "AWAITING_APPROVAL",
      fault_class: "F01",
      fault_name: "endpoint_outage",
      service: "gateway",
    },
    {
      ...fx.summaries[0]!,
      incident_id: "INC-HIST-NONE",
      project: "",
      status: "ESCALATED",
      fault_class: null,
      fault_name: null,
      service: "worker",
    },
  ];

  it("filters by search, app selector, status selector, discloses window scope, and resets via Clear filters", async () => {
    const user = userEvent.setup();
    GET.mockImplementation((path: string) => {
      if (path === "/v1/system") return Promise.resolve({ data: fx.system, error: undefined });
      if (path === "/v1/incidents") return Promise.resolve({ data: rows, error: undefined });
      return Promise.resolve({ data: undefined, error: undefined });
    });

    render(<HistoryPage />);
    expect(await screen.findByText(/Client-side filter over the newest 1,000 records/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "INC-HIST-A1" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "INC-HIST-B2" })).toBeInTheDocument();

    // App filter isolates checkout-rag and handles unassigned fallback cleanly
    const appSelect = screen.getByLabelText("App");
    await user.selectOptions(appSelect, "checkout-rag");
    expect(screen.queryByRole("link", { name: "INC-HIST-A1" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "INC-HIST-B2" })).toBeInTheDocument();
    expect(screen.getByText(/1 matching incident/i)).toBeInTheDocument();

    // Unassigned fallback row is selectable too
    await user.selectOptions(appSelect, "__unassigned__");
    expect(screen.getByRole("link", { name: "INC-HIST-NONE" })).toBeInTheDocument();

    // Status + non-matching search shows honest empty filtered view + Clear filters
    await user.type(screen.getByPlaceholderText(/Search ID, fault/i), "nonexistent-needle");
    expect(screen.getByText(/No matching incidents in the loaded 3-record window/i)).toBeInTheDocument();

    await user.click(screen.getAllByRole("button", { name: "Clear filters" })[0]!);
    expect(screen.getByRole("link", { name: "INC-HIST-A1" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "INC-HIST-B2" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "INC-HIST-NONE" })).toBeInTheDocument();
  });
});

describe("LogsPage search, severity filters, clipboard copy, and scope attribution", () => {
  it("filters control-plane & target logs cleanly, discloses scopes, and copies exact entries", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    const cpLogs = [
      {
        at: "2026-11-13T05:44:29.000Z",
        level: "error",
        event: "ollama probe failed",
        detail: "connection refused on port 11434",
        incident_id: "INC-LOG-1",
        exception: "TimeoutError: timed out",
        logger: "kavach.loop",
      },
      {
        at: "2026-11-13T05:44:30.000Z",
        level: "info",
        event: "poll cycle idle",
        detail: "no drift detected",
        incident_id: "",
        exception: "",
        logger: "kavach.scheduler",
      },
    ];
    GET.mockImplementation((path: string) => {
      if (path === "/v1/system") {
        return Promise.resolve({ data: { ...fx.system, project: "checkout-rag" }, error: undefined });
      }
      if (path === "/v1/logs") return Promise.resolve({ data: cpLogs, error: undefined });
      if (path === "/v1/target-logs") {
        return Promise.resolve({
          data: ["[ERROR] rag: retrieval threshold 0.999 empty", "[INFO] rag: health check 200"],
          error: undefined,
        });
      }
      return Promise.resolve({ data: undefined, error: undefined });
    });

    render(<LogsPage />);
    expect(await screen.findByText(/Scope: Global control plane/)).toBeInTheDocument();
    expect(screen.getByText(/Source: rag_backend container \(\/v1\/target-logs\)/)).toBeInTheDocument();
    expect(screen.queryByText(/Target: checkout-rag/)).not.toBeInTheDocument();

    const cpList = screen.getByRole("list", { name: "Control-plane log lines, newest first" });
    expect(within(cpList).getByText("poll cycle idle")).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText("Severity"), "errors");
    expect(within(cpList).queryByText("poll cycle idle")).not.toBeInTheDocument();
    expect(within(cpList).getByText("ollama probe failed")).toBeInTheDocument();

    // Copy log line without focus theft
    const copyBtn = within(cpList).getByRole("button", { name: /Copy log entry ollama probe failed/i });
    await user.click(copyBtn);
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText.mock.calls[0]?.[0]).toContain("TimeoutError: timed out");
  });
});

describe("MetricsPage SVG visualizations and TracesPage waterfall", () => {
  it("renders accessible SVG visualizations on /metrics and handles single-timestamp fallback on /traces", async () => {
    const user = userEvent.setup();
    const twoRuns: IncidentSummary[] = [
      { ...fx.summaries[0]!, incident_id: "INC-WF-MULTI" },
      { ...fx.summaries[0]!, incident_id: "INC-WF-SINGLE", status: "ESCALATED" },
    ];
    const multiEvents: LoopEvent[] = [
      { seq: 1, at: "2026-11-13T05:44:00.000Z", incident_id: "INC-WF-MULTI", stage: "run", status: "started", message: "run start" },
      { seq: 2, at: "2026-11-13T05:44:02.000Z", incident_id: "INC-WF-MULTI", stage: "detect", status: "started", message: "detecting" },
      { seq: 3, at: "2026-11-13T05:44:08.000Z", incident_id: "INC-WF-MULTI", stage: "detect", status: "ok", message: "detected" },
      { seq: 4, at: "2026-11-13T05:44:10.000Z", incident_id: "INC-WF-MULTI", stage: "run", status: "ok", message: "finished" },
    ];
    const singleEvents: LoopEvent[] = [
      { seq: 1, at: "2026-11-13T05:44:00.000Z", incident_id: "INC-WF-SINGLE", stage: "detect", status: "failed", message: "single event" },
    ];

    GET.mockImplementation((path: string, init?: { params?: { path?: { incident_id?: string } } }) => {
      if (path === "/v1/system") return Promise.resolve({ data: fx.system, error: undefined });
      if (path === "/v1/metrics") return Promise.resolve({ data: fx.metrics, error: undefined });
      if (path === "/v1/incidents") return Promise.resolve({ data: twoRuns, error: undefined });
      if (path === "/v1/alerts") return Promise.resolve({ data: [], error: undefined });
      if (path === "/v1/llm-calls") return Promise.resolve({ data: [], error: undefined });
      if (path === "/v1/incidents/{incident_id}/events") {
        const incId = init?.params?.path?.incident_id;
        return Promise.resolve({
          data: incId === "INC-WF-SINGLE" ? singleEvents : multiEvents,
          error: undefined,
        });
      }
      return Promise.resolve({ data: undefined, error: undefined });
    });

    const mView = render(<MetricsPage />);
    expect(
      await screen.findByRole("img", { name: /Repair success rate 82 percent/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: /Repair outcome distribution: Healed: 9/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: /Measured latency comparison/ }),
    ).toBeInTheDocument();
    mView.unmount();

    const divergingRatePayload = {
      ...fx.metrics,
      resolved: 11,
      auto_healed: 10,
    };
    render(
      <TelemetryOverview
        system={fx.system}
        error=""
        metrics={divergingRatePayload}
        incidents={[]}
        lastReceivedAt="2026-10-16T11:00:00Z"
        stale={false}
        onRetry={() => {}}
      />,
    );
    expect(screen.getByText("11")).toBeInTheDocument();

    render(<TracesPage />);
    const waterfall = await screen.findByRole("region", { name: "Stage execution waterfall" });
    expect(
      within(waterfall).getByRole("img", { name: /detect: starts at \+2\.0s, duration 6\.0s/ }),
    ).toBeInTheDocument();

    // Raw recorded events remain inspectable
    await user.click(screen.getByText(/Raw recorded timeline events \(4\)/));
    expect(screen.getByText(/detecting/)).toBeInTheDocument();

    // Switch to single-timestamp run -> renders honest textual fallback instead of fake bars
    await user.click(screen.getByRole("button", { name: /INC-WF-SINGLE/ }));
    expect(await screen.findByText(/single timestamp/i)).toBeInTheDocument();
  });

  it("keeps selected-run summary aligned with out-of-window approved parent on /traces without falling back to newest run", async () => {
    const user = userEvent.setup();
    const newestChild: IncidentSummary = {
      ...fx.summaries[0]!,
      incident_id: "INC-20261113-054500",
      project: "checkout-rag",
      status: "RESOLVED",
    };
    const childEvents: LoopEvent[] = [
      {
        seq: 1,
        at: "2026-11-13T05:45:00.000Z",
        incident_id: "INC-20261113-054500",
        stage: "run",
        status: "started",
        message: "executing decision APPROVED INC-20261112-010000 carried diagnosis",
      },
      {
        seq: 2,
        at: "2026-11-13T05:45:05.000Z",
        incident_id: "INC-20261113-054500",
        stage: "resolve",
        status: "ok",
        message: "done",
      },
    ];
    const parentEvents: LoopEvent[] = [
      { seq: 1, at: "2026-11-12T01:00:00.000Z", incident_id: "INC-20261112-010000", stage: "detect", status: "started", message: "probing" },
      { seq: 2, at: "2026-11-12T01:00:04.000Z", incident_id: "INC-20261112-010000", stage: "detect", status: "ok", message: "detected" },
      { seq: 3, at: "2026-11-12T01:00:06.000Z", incident_id: "INC-20261112-010000", stage: "gate", status: "info", message: "paused" },
    ];

    let returnParentDetail = false;
    GET.mockImplementation((path: string, init?: { params?: { path?: { incident_id?: string } } }) => {
      if (path === "/v1/system") return Promise.resolve({ data: fx.system, error: undefined });
      if (path === "/v1/incidents") return Promise.resolve({ data: [newestChild], error: undefined });
      if (path === "/v1/incidents/{incident_id}/events") {
        const incId = init?.params?.path?.incident_id;
        return Promise.resolve({
          data: incId === "INC-20261112-010000" ? parentEvents : childEvents,
          error: undefined,
        });
      }
      if (path === "/v1/incidents/{incident_id}" && returnParentDetail) {
        return Promise.resolve({
          data: {
            ...fx.awaitingIncident,
            incident_id: "INC-20261112-010000",
            project: "simple-rag",
            status: "APPROVED",
          },
          error: undefined,
        });
      }
      return Promise.resolve({ data: undefined, error: undefined });
    });

    const firstView = render(<TracesPage />);
    const parentBtn = await screen.findByRole("button", { name: "INC-20261112-010000" });
    await user.click(parentBtn);

    const summaryStrip = await screen.findByText("Selected incident").then((el) => el.closest(".k-trace-summary-strip"));
    expect(summaryStrip).toBeInstanceOf(HTMLElement);
    const stripEl = summaryStrip as HTMLElement;
    // Parent ID and stage count match, and newestChild's checkout-rag/RESOLVED metadata does NOT leak
    expect(stripEl).toHaveTextContent("INC-20261112-010000");
    expect(stripEl).toHaveTextContent("2 stages");
    expect(stripEl).toHaveTextContent(/Metadata outside loaded 100-run window/);
    expect(stripEl).not.toHaveTextContent("INC-20261113-054500");
    expect(stripEl).not.toHaveTextContent("checkout-rag");
    expect(stripEl).not.toHaveTextContent("Resolved");
    firstView.unmount();

    // When /v1/incidents/{id} DOES return parent details, summary displays exact parent project & status
    returnParentDetail = true;
    render(<TracesPage />);
    await user.click(await screen.findByRole("button", { name: "INC-20261112-010000" }));
    await waitFor(() => {
      const strip = screen.getByText("Selected incident").closest(".k-trace-summary-strip") as HTMLElement;
      expect(strip).toHaveTextContent("INC-20261112-010000");
      expect(strip).toHaveTextContent("simple-rag");
      expect(strip).toHaveTextContent("Approved");
      expect(strip).toHaveTextContent("2 stages");
    });
  });

  it("uses API repair_success_rate (3 resolved, 1 post-write failure, 1 pre-execution escalation -> 75% and 2 escalations) with aligned label and caption", async () => {
    const storeAlignedMetrics = {
      ...fx.metrics,
      available: true,
      incidents: 5,
      resolved: 3,
      escalated: 2,
      awaiting: 0,
      auto_healed: 3,
      // store.py: attempts = resolved (3) + failed_after_write (1) = 4 -> 3 / 4 = 0.75 (not 3 / 5 = 60%)
      repair_success_rate: 0.75,
    };

    const fiveIncidents: IncidentSummary[] = [
      { ...fx.summaries[0]!, incident_id: "INC-R1", status: "RESOLVED" },
      { ...fx.summaries[0]!, incident_id: "INC-R2", status: "RESOLVED" },
      { ...fx.summaries[0]!, incident_id: "INC-R3", status: "RESOLVED" },
      { ...fx.summaries[0]!, incident_id: "INC-E-POST", status: "ESCALATED" },
      { ...fx.summaries[0]!, incident_id: "INC-E-PRE", status: "ESCALATED" },
    ];

    GET.mockImplementation((path: string) => {
      if (path === "/v1/system") return Promise.resolve({ data: fx.system, error: undefined });
      if (path === "/v1/metrics") return Promise.resolve({ data: storeAlignedMetrics, error: undefined });
      if (path === "/v1/incidents") return Promise.resolve({ data: fiveIncidents, error: undefined });
      if (path === "/v1/alerts") return Promise.resolve({ data: [], error: undefined });
      if (path === "/v1/llm-calls") return Promise.resolve({ data: [], error: undefined });
      return Promise.resolve({ data: undefined, error: undefined });
    });

    const breakdown = computeFleetBreakdown(storeAlignedMetrics);
    expect(breakdown.repairSuccessPct).toBe(75);

    render(<MetricsPage />);

    const ringPanel = await screen.findByRole("img", {
      name: /Repair success rate 75 percent/i,
    });
    expect(ringPanel.getAttribute("aria-label")).toMatch(
      /3 resolved out of resolved repairs and repairs that failed after a write.*Fleet count:\s*2 total escalations/i,
    );
    expect(ringPanel.getAttribute("aria-label")).not.toMatch(/3 resolved,\s*2 escalated/i);

    const ringSection = ringPanel.closest(".k-metrics-ring-panel");
    expect(ringSection).toBeInstanceOf(HTMLElement);
    const ringEl = ringSection as HTMLElement;
    expect(within(ringEl).getByText("75% of executed repairs resolved")).toBeInTheDocument();
    expect(within(ringEl).queryByText(/60%/)).not.toBeInTheDocument();
    expect(
      within(ringEl).getByText(
        "Denominator includes resolved repairs (3) and repairs that failed after a write.",
      ),
    ).toBeInTheDocument();

    const fleetEscalationsLine = within(ringEl).getByText(
      /Total escalations \(fleet count, including unexecuted\):/i,
    );
    expect(fleetEscalationsLine).toHaveTextContent("2");

    // OutcomeDistributionBar reflects 3/5 (60%) of stored incidents, while Repair success KPI stays at API rate 75% and Escalated KPI is 2
    expect(
      screen.getByRole("img", { name: /Repair outcome distribution: Healed: 3 \(60%\), Escalated: 2 \(40%\)/ }),
    ).toBeInTheDocument();
    const kpiEscalatedLabel = screen.getByText("Escalated", { selector: ".k-metrics-kpi-cell .k-xs" });
    expect(kpiEscalatedLabel.closest(".k-metrics-kpi-cell")).toHaveTextContent("2");
    const kpiRateLabel = screen.getByText("Repair success", { selector: ".k-metrics-kpi-cell .k-xs" });
    expect(kpiRateLabel.closest(".k-metrics-kpi-cell")).toHaveTextContent("75%");
  });
});

describe("PreflightPage pending disclosure and duplicate-request prevention", () => {
  it("prevents duplicate requests while in-flight, discloses pending stale report, and summarizes check counts", async () => {
    const user = userEvent.setup();
    let resolveSecond: ((v: { data: Preflight; error: undefined }) => void) | null = null;
    let calls = 0;

    GET.mockImplementation((path: string) => {
      if (path === "/v1/system") return Promise.resolve({ data: fx.system, error: undefined });
      if (path === "/v1/preflight") {
        calls += 1;
        if (calls === 1) return Promise.resolve({ data: fx.preflight, error: undefined });
        return new Promise((resolve) => {
          resolveSecond = resolve as (v: { data: Preflight; error: undefined }) => void;
        });
      }
      return Promise.resolve({ data: undefined, error: undefined });
    });

    render(<PreflightPage />);
    expect(await screen.findByText(/Preflight blocked · 1 of 3 checks/)).toBeInTheDocument();
    expect(screen.getByText("Skipped (blocking)")).toBeInTheDocument();
    await user.click(screen.getByText(/Expandable technical details \(3 checks\)/));
    expect(screen.getByText(/"name": "ollama reachable"/)).toBeInTheDocument();

    const runBtn = screen.getByRole("button", { name: "Run preflight" });
    await user.click(runBtn);
    await user.click(screen.getByRole("button", { name: "Running" }));
    expect(calls).toBe(2);
    expect(screen.getByRole("status")).toHaveTextContent(
      /Re-running read-only preflight checks for simple-rag/,
    );

    resolveSecond!({
      data: {
        ...fx.preflight,
        passed: true,
        blocking_count: 0,
        checks: fx.preflight.checks.map((c) => ({ ...c, passed: true, skipped: false, status: "PASS" })),
      },
      error: undefined,
    });
    await waitFor(() => {
      expect(screen.getByText(/Preflight passed · 3 checks/)).toBeInTheDocument();
    });
  });
});
