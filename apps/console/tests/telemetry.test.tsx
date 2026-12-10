/**
 * Phase 4A regression suite: unified TelemetryOverview, System details disclosure,
 * SVG repair success percentage math, unavailable metrics isolation, unknown probes,
 * stale telemetry, cross-app metric scoping, Healthy+Awaiting coexistence, empty states,
 * queue switcher accessibility, and ApprovalPanel stability across polls and resizes.
 */

import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { GET, PUT, POST } = vi.hoisted(() => ({
  GET: vi.fn(),
  PUT: vi.fn(),
  POST: vi.fn(),
}));

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return { ...actual, api: { GET, PUT, POST } };
});

import OperationsPage from "@/app/page";
import { ActionPlan } from "@/components/incident/ActionPlan";
import { TelemetryOverview } from "@/components/operations/TelemetryOverview";
import type { Incident, IncidentSummary, System } from "@/lib/api";

import * as fx from "./fixtures";
import { lastSocket } from "./setup";

const makeSummary = (
  id: string,
  project: string,
  status: IncidentSummary["status"],
  faultClass = "F06",
): IncidentSummary => ({
  incident_id: id,
  project,
  status,
  detected_at: "2026-10-16T11:00:00+00:00",
  resolved_at:
    status === "RESOLVED" || status === "NO_FAULT" || status === "ESCALATED"
      ? "2026-10-16T11:01:00+00:00"
      : "",
  fault_class: faultClass,
  fault_name: faultClass === "F01" ? "endpoint_outage" : "retrieval_collapse",
  service: "backend",
  diagnosed_by: "llm_rca",
  outcome: `${status.toLowerCase()} outcome`,
});

function stubBaseDashboard({
  incidents = [fx.awaitingIncident],
  system = fx.system,
  metrics = fx.metrics,
  metricsError = undefined as string | undefined,
}: {
  incidents?: Incident[];
  system?: System;
  metrics?: typeof fx.metrics | null;
  metricsError?: string;
} = {}) {
  const summaries = incidents.map((i) =>
    makeSummary(i.incident_id, i.project, i.status, i.fault_class ?? "F06"),
  );
  GET.mockImplementation((path: string, init?: { params?: { path?: { incident_id?: string } } }) => {
    if (path === "/v1/system") return Promise.resolve({ data: system, error: undefined });
    if (path === "/v1/mode") return Promise.resolve({ data: fx.modeState, error: undefined });
    if (path === "/v1/metrics") {
      if (metricsError) return Promise.resolve({ data: undefined, error: { detail: metricsError } });
      return Promise.resolve({ data: metrics ?? undefined, error: undefined });
    }
    if (path === "/v1/auto-check") {
      return Promise.resolve({
        data: { enabled: false, every_s: 300, next_at: null, last_at: null, last_result: "" },
        error: undefined,
      });
    }
    if (path === "/v1/incidents") return Promise.resolve({ data: summaries, error: undefined });
    if (path === "/v1/incidents/{incident_id}") {
      const id = init?.params?.path?.incident_id;
      const found = incidents.find((i) => i.incident_id === id) ?? incidents[0];
      return Promise.resolve({ data: found, error: undefined });
    }
    if (path === "/v1/incidents/{incident_id}/events") {
      return Promise.resolve({ data: [], error: undefined });
    }
    if (path === "/v1/logs") {
      return Promise.resolve({ data: [], error: undefined });
    }
    return Promise.resolve({ data: undefined, error: undefined });
  });
}

describe("TelemetryOverview & Phase 4A operations hierarchy", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.replaceState({}, "", "/");
  });

  it("renders accurate probe counts, tabular units, exact SVG progress fraction, and amber awaiting treatment", () => {
    const { container, rerender } = render(
      <TelemetryOverview
        system={fx.system}
        error=""
        lastReceivedAt="2026-10-16T11:02:33+00:00"
        metrics={fx.metrics}
        incidents={[fx.awaitingIncident]}
      />,
    );

    const telemetry = screen.getByRole("region", { name: "Live health" });
    expect(within(telemetry).getByText("Healthy")).toBeInTheDocument();
    expect(within(telemetry).getByText("3/3")).toBeInTheDocument();
    expect(within(telemetry).getByText("4/4")).toBeInTheDocument();
    expect(within(telemetry).getByText("82%")).toBeInTheDocument();
    expect(within(telemetry).getByText("58.4s")).toBeInTheDocument();
    expect(within(telemetry).getByText("9")).toBeInTheDocument();

    const awaitingVal = within(telemetry).getByText("1");
    expect(awaitingVal).toHaveStyle({ color: "var(--k-risk-med)" });

    // SVG radial ring arc stroke-dashoffset matches (1 - 0.818) * 2π*14
    const svgCircles = container.querySelectorAll("svg circle");
    expect(svgCircles).toHaveLength(2);
    const arcCircle = svgCircles[1]!;
    const circumference = 2 * Math.PI * 14;
    const expectedOffset = circumference * (1 - 0.818);
    expect(Number(arcCircle.getAttribute("stroke-dashoffset"))).toBeCloseTo(expectedOffset, 1);

    // When awaiting is 0, neutral text token is applied
    rerender(
      <TelemetryOverview
        system={fx.system}
        error=""
        metrics={{ ...fx.metrics, awaiting: 0 }}
        incidents={[]}
      />,
    );
    expect(within(telemetry).getByText("0")).toHaveStyle({ color: "var(--k-text)" });
  });

  it("renders em-dashes instead of 0% / 0s when metrics store is unavailable and keeps target Healthy on metrics failure", async () => {
    const retryMetrics = vi.fn();
    const { container, rerender } = render(
      <TelemetryOverview
        system={fx.system}
        error=""
        metrics={fx.emptyMetrics}
        incidents={[]}
      />,
    );

    expect(screen.getByText("Healthy")).toBeInTheDocument();
    expect(screen.queryByText("0%")).not.toBeInTheDocument();
    expect(screen.queryByText("0s")).not.toBeInTheDocument();
    // Only the unfilled track circle renders (no glowing partial arc)
    expect(container.querySelectorAll("svg circle")).toHaveLength(1);
    expect(
      screen.getByText(/No incident store, so there is nothing to average/),
    ).toBeInTheDocument();

    rerender(
      <TelemetryOverview
        system={fx.system}
        error=""
        metrics={null}
        metricsFailed
        onRetryMetrics={retryMetrics}
        incidents={[]}
      />,
    );
    expect(screen.getByText("Healthy")).toBeInTheDocument();
    expect(
      screen.getByText(/Global fleet metrics unavailable/),
    ).toBeInTheDocument();
  });

  it("preserves unknown downstream probe classification when target app is unreachable", async () => {
    const user = userEvent.setup();
    const broken: System = {
      ...fx.system,
      dependencies: fx.system.dependencies.map((d) => {
        if (d.name === "Target application") {
          return { ...d, ok: false, detail: "connection refused" };
        }
        if (d.name === "Target database" || d.name === "Ollama, target path") {
          return { ...d, ok: false, detail: "unknown: the target is unreachable" };
        }
        return d;
      }),
    };

    render(<TelemetryOverview system={broken} error="" metrics={fx.metrics} incidents={[]} />);
    expect(screen.getByText("Critical")).toBeInTheDocument();
    expect(screen.getByText("0/3")).toBeInTheDocument();
    expect(screen.getByText("1 failing · 2 unknown")).toBeInTheDocument();

    const trigger = screen.getByRole("button", { name: /System details/i });
    await user.click(trigger);
    const details = screen.getByRole("region", { name: "System details" });
    expect(within(details).getAllByText("unknown")).toHaveLength(2);
    expect(within(details).getByText("failing")).toBeInTheDocument();
  });

  it("displays Stale badge, snapshot age, scope, and working Retry connection on /v1/system refresh failure", async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    render(
      <TelemetryOverview
        system={fx.system}
        error="HTTP 503 Service Unavailable"
        stale
        lastReceivedAt={new Date(Date.now() - 45_000).toISOString()}
        metrics={fx.metrics}
        onRetry={onRetry}
      />,
    );

    expect(screen.getByText("Stale")).toBeInTheDocument();
    expect(screen.getByText(/Telemetry stale: HTTP 503 Service Unavailable/)).toBeInTheDocument();
    expect(screen.getByText(/Scope: configured target simple-rag/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Retry connection" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("keeps global fleet metrics unchanged and clearly attributed when viewing another app", async () => {
    const user = userEvent.setup();
    const checkoutResolved: Incident = {
      ...fx.resolvedIncident,
      incident_id: "INC-CHECKOUT-1",
      project: "checkout-rag",
      fault_class: "F01",
      fault_name: "endpoint_outage",
      awaiting_approval: false,
    };
    stubBaseDashboard({ incidents: [fx.awaitingIncident, checkoutResolved] });

    render(<OperationsPage />);
    const telemetry = screen.getByRole("region", { name: "Live health" });
    expect(await within(telemetry).findByText("82%")).toBeInTheDocument();

    const appSelect = screen.getByRole("combobox", { name: "Filter incidents by app" });
    await user.selectOptions(appSelect, "checkout-rag");

    expect(
      await within(telemetry).findByText(/Viewing incidents for/),
    ).toHaveTextContent(/global fleet metrics cover all stored apps/i);
    expect(within(telemetry).getByText("82%")).toBeInTheDocument();
    expect(within(telemetry).getByText("9")).toBeInTheDocument();
  });

  it("toggles System details cleanly by keyboard and restores focus to trigger on Escape", async () => {
    const user = userEvent.setup();
    render(<TelemetryOverview system={fx.system} error="" metrics={fx.metrics} />);

    const trigger = screen.getByRole("button", { name: /System details/i });
    expect(trigger).toHaveAttribute("aria-expanded", "false");

    trigger.focus();
    await user.keyboard("{Enter}");
    expect(trigger).toHaveAttribute("aria-expanded", "true");

    const details = screen.getByRole("region", { name: "System details" });
    expect(within(details).getByText("target_rag-app")).toBeInTheDocument();
    expect(within(details).getByText("9f1c2ab4")).toBeInTheDocument();
    expect(within(details).getByText("30 chunks / 2 files")).toBeInTheDocument();

    const closeBtn = within(details).getByRole("button", { name: "Close details" });
    closeBtn.focus();
    await user.keyboard("{Escape}");

    expect(screen.queryByRole("region", { name: "System details" })).not.toBeInTheDocument();
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(document.activeElement).toBe(trigger);
  });

  it("coexists cleanly when configured target is Healthy and an incident is Awaiting approval", async () => {
    stubBaseDashboard({ incidents: [fx.awaitingIncident] });
    render(<OperationsPage />);

    const telemetry = screen.getByRole("region", { name: "Live health" });
    expect(await within(telemetry).findByText("Healthy")).toBeInTheDocument();
    expect(within(telemetry).getByText("Awaiting approval")).toBeInTheDocument();
  });

  it("renders a clear operational empty state when no incidents exist without empty noise or hidden Inspector", async () => {
    stubBaseDashboard({ incidents: [] });
    render(<OperationsPage />);

    expect(await screen.findByRole("heading", { name: "No active incident" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "No incident selected" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Incident investigation" })).toHaveAttribute("data-span", "full");
    expect(screen.queryByRole("complementary", { name: "Inspector" })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Approval required" })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Verification" })).not.toBeInTheDocument();
  });

  it("omits Inspector landmark completely for quiet NO_FAULT runs without leaving hidden controls", async () => {
    const noFault: Incident = {
      ...fx.resolvedIncident,
      incident_id: "INC-NO-FAULT-CLEAN",
      status: "NO_FAULT",
      fault_class: null,
      fault_name: null,
      diagnosed_by: "",
      awaiting_approval: false,
      rca: null,
      decision: null,
      action: null,
      planned_action: null,
      verification: null,
      unwind: null,
      detection: {
        verdict: "NO_FAULT",
        fault_class: null,
        fault_name: null,
        concluded_at: "2026-10-16T11:05:00+00:00",
        service: "backend",
        reasons: ["all probes healthy"],
        evidence: [],
        pre_verification: null,
      },
    };
    stubBaseDashboard({ incidents: [noFault] });
    render(<OperationsPage />);

    expect(await screen.findByText("all probes healthy")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Incident investigation" })).toHaveAttribute("data-span", "full");
    expect(screen.queryByRole("complementary", { name: "Inspector" })).not.toBeInTheDocument();
  });

  it("replaces cross-app idempotency key, hashes, and timestamps cleanly when switching apps (Finding A)", async () => {
    const user = userEvent.setup();
    const simpleRagInc: Incident = {
      ...fx.awaitingIncident,
      incident_id: "INC-110233",
      action: {
        ...fx.awaitingIncident.action!,
        incident_id: "INC-110233",
        idempotency_key: "INC-110233:rollback_config:0.35",
      },
    };
    const checkoutInc: Incident = {
      ...fx.resolvedIncident,
      incident_id: "INC-204018",
      project: "checkout-rag",
      detected_at: "2026-10-04T09:12:10+00:00",
      resolved_at: "2026-10-04T09:12:48+00:00",
      fault_class: "F01",
      fault_name: "endpoint_outage",
      action: {
        incident_id: "INC-204018",
        action: "rollback_config",
        risk_tier: "MEDIUM",
        idempotency_key: "INC-204018:rollback_config:llm",
        requested_settings: { llm_base_url: "http://ollama:11434" },
        inverse_settings: { llm_base_url: "http://ollama-dead:21434" },
        config_hash_before: "aa11cc22",
        config_hash_after: "dd33ee44",
        prompts_dir: "",
        executed: true,
        reverted: false,
        prepared_at: "2026-10-04T09:12:20+00:00",
        executed_at: "2026-10-04T09:12:24+00:00",
        error: "",
      },
    };
    stubBaseDashboard({ incidents: [simpleRagInc, checkoutInc] });

    render(<OperationsPage />);
    const inspector = await screen.findByRole("complementary", { name: "Inspector" });
    expect(await within(inspector).findByText("INC-110233:rollback_config:0.35")).toBeInTheDocument();

    await user.selectOptions(screen.getByRole("combobox", { name: "Filter incidents by app" }), "checkout-rag");
    expect(await within(inspector).findByText("INC-204018:rollback_config:llm")).toBeInTheDocument();
    expect(within(inspector).queryByText("INC-110233:rollback_config:0.35")).not.toBeInTheDocument();
    expect(within(inspector).getByText("2026-10-04T09:12:24+00:00")).toBeInTheDocument();
  });

  it("distinguishes historical decision mode from current mode and surfaces contradictory backend gate fields without rewriting them (Finding B)", () => {
    const contradictoryDecision = {
      ...fx.awaitingIncident.decision!,
      verdict: "ALLOW_AUTO" as const,
      mode: "AUTONOMOUS" as const,
      reasons: ["mode_policy: REQUIRE_APPROVAL under APPROVAL for a MEDIUM-risk action"],
    };

    render(
      <ActionPlan
        action={{ ...fx.awaitingIncident.action!, executed: true, executed_at: "2026-10-04T10:48:10+00:00" }}
        plannedAction="rollback_config"
        decision={contradictoryDecision}
        status="HEALING"
        currentMode="APPROVAL"
      />,
    );

    expect(screen.getByText(/Gate: Allow auto · evaluated under AUTONOMOUS mode/)).toBeInTheDocument();
    expect(
      screen.getByText(/Current operating mode is APPROVAL; this record reflects the AUTONOMOUS policy active at evaluation time\./),
    ).toBeInTheDocument();
    expect(screen.getByRole("note")).toHaveTextContent(/Uncertain gate record:/);
    // Original recorded reason stays preserved untouched
    expect(
      screen.getByText("mode_policy: REQUIRE_APPROVAL under APPROVAL for a MEDIUM-risk action"),
    ).toBeInTheDocument();
  });

  it("keeps legacy stored per-incident events while isolating unscoped WebSocket events away from the selected timeline (Finding D)", async () => {
    const user = userEvent.setup();
    GET.mockImplementation((path: string, init?: { params?: { path?: { incident_id?: string } } }) => {
      if (path === "/v1/system") return Promise.resolve({ data: fx.system, error: undefined });
      if (path === "/v1/mode") return Promise.resolve({ data: fx.modeState, error: undefined });
      if (path === "/v1/metrics") return Promise.resolve({ data: fx.metrics, error: undefined });
      if (path === "/v1/auto-check") {
        return Promise.resolve({
          data: { enabled: false, every_s: 300, next_at: null, last_at: null, last_result: "" },
          error: undefined,
        });
      }
      if (path === "/v1/incidents") {
        return Promise.resolve({
          data: [makeSummary(fx.awaitingIncident.incident_id, "simple-rag", "AWAITING_APPROVAL")],
          error: undefined,
        });
      }
      if (path === "/v1/incidents/{incident_id}") {
        return Promise.resolve({ data: fx.awaitingIncident, error: undefined });
      }
      if (path === "/v1/incidents/{incident_id}/events") {
        const id = init?.params?.path?.incident_id;
        return Promise.resolve({
          data:
            id === fx.awaitingIncident.incident_id
              ? [
                  {
                    seq: 1,
                    at: "2026-10-04T10:45:12.000+00:00",
                    incident_id: "",
                    stage: "detect",
                    status: "ok",
                    message: "legacy stored event without incident_id field",
                  },
                ]
              : [],
          error: undefined,
        });
      }
      if (path === "/v1/logs") return Promise.resolve({ data: [], error: undefined });
      return Promise.resolve({ data: undefined, error: undefined });
    });

    render(<OperationsPage />);
    const timeline = await screen.findByRole("region", { name: "Execution timeline" });
    expect(
      await within(timeline).findByText(/legacy stored event without incident_id field/),
    ).toBeInTheDocument();

    act(() => {
      lastSocket()?.receive({
        seq: 99,
        at: "2026-10-04T10:46:00.000+00:00",
        incident_id: "",
        stage: "run",
        status: "info",
        message: "unscoped socket heartbeat must stay out of INC-110233",
      });
    });

    await waitFor(() =>
      expect(
        screen.getByText(/Unscoped global stream events \(1 kept separate from incident trace\)/),
      ).toBeInTheDocument(),
    );
    expect(
      within(timeline).queryByText(/unscoped socket heartbeat must stay out of INC-110233/),
    ).not.toBeInTheDocument();

    await user.click(
      screen.getByText(/Unscoped global stream events \(1 kept separate from incident trace\)/),
    );
    expect(
      screen.getByText(/unscoped socket heartbeat must stay out of INC-110233/),
    ).toBeInTheDocument();
  });

  it("provides a compact Queue switcher to switch incidents directly and preserves ApprovalPanel draft across polls and resizes", async () => {
    const user = userEvent.setup();
    const secondIncident: Incident = {
      ...fx.resolvedIncident,
      incident_id: "INC-SECOND-F01",
      fault_class: "F01",
      fault_name: "endpoint_outage",
      awaiting_approval: false,
    };
    stubBaseDashboard({ incidents: [fx.awaitingIncident, secondIncident] });

    render(<OperationsPage />);
    const inspector = await screen.findByRole("complementary", { name: "Inspector" });
    const plan = await within(inspector).findByLabelText(/Proposed plan/);
    Object.defineProperty(plan, "clientHeight", { configurable: true, value: 120 });
    Object.defineProperty(plan, "scrollHeight", { configurable: true, value: 120 });
    fireEvent.scroll(plan);

    const approveBtn = within(inspector).getByRole("button", { name: "Approve repair" });
    await waitFor(() => expect(approveBtn).toBeEnabled());

    await user.click(within(inspector).getByRole("button", { name: "Reject" }));
    const reasonBox = within(inspector).getByLabelText(/Why are you refusing/i);
    await user.type(reasonBox, "hold draft across resize and poll");

    // Simulate viewport resize -> panel must keep same mount, draft, and enabled button
    await act(async () => {
      Object.defineProperty(window, "innerWidth", { configurable: true, value: 390 });
      window.dispatchEvent(new Event("resize"));
    });
    expect(within(inspector).getByLabelText(/Why are you refusing/i)).toHaveValue(
      "hold draft across resize and poll",
    );
    await user.click(within(inspector).getByRole("button", { name: "Back" }));
    expect(within(inspector).getByRole("button", { name: "Approve repair" })).toBeEnabled();

    // Open header Queue switcher to switch directly to INC-SECOND-F01 without scrolling down
    const queueBtn = screen.getByRole("button", { name: /Switch incident \(1 active of 2/i });
    await user.click(queueBtn);
    const queuePanel = screen.getByRole("dialog", { name: "Loaded incident queue" });
    await user.click(within(queuePanel).getByRole("button", { name: /INC-SECOND-F01/ }));

    await waitFor(() =>
      expect(screen.getByRole("heading", { level: 1, name: /F01/ })).toBeInTheDocument(),
    );
    expect(
      within(await screen.findByRole("complementary", { name: "Inspector" })).queryByRole(
        "heading",
        { name: "Approval required" },
      ),
    ).not.toBeInTheDocument();
  });
});
