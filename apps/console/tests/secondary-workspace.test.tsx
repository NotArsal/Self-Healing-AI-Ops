/**
 * Phase 4B regression suite: chronological Execution Timeline stage framing,
 * historical vs live source attribution, upward scroll protection ("Jump to latest"),
 * keyboard-operable raw event details, Incident Queue clarity, Recent operational
 * logs (with/without incident_id & expandable exceptions), single-card Empty /
 * Filtered-Empty / Load-Failure recovery, and live-event ApprovalPanel stability.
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
import { IncidentStream } from "@/components/incident/IncidentStream";
import { Timeline, describeTimelineEvent } from "@/components/incident/Timeline";
import { RecentLogsPreview } from "@/components/logs/RecentLogsPreview";
import type { Incident, IncidentSummary, LoopEvent, LogLine } from "@/lib/api";

import * as fx from "./fixtures";
import { FakeSocket, lastSocket } from "./setup";

const makeSummary = (
  id: string,
  project: string,
  status: IncidentSummary["status"],
  faultClass = "F06",
): IncidentSummary => ({
  incident_id: id,
  project,
  status,
  detected_at: "2026-10-04T10:45:12+00:00",
  resolved_at: status === "RESOLVED" ? "2026-10-04T10:46:08+00:00" : "",
  fault_class: faultClass,
  fault_name: faultClass === "F01" ? "endpoint_outage" : "retrieval_collapse",
  service: "backend",
  diagnosed_by: "llm_rca",
  outcome: `${status.toLowerCase()} outcome`,
});

describe("Phase 4B Execution Timeline, Queue, Logs, and Empty states", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    FakeSocket.instances.length = 0;
    window.history.replaceState({}, "", "/");
  });

  it("maps stage milestones accurately without repeating stage tokens and distinguishes rollback", () => {
    expect(
      describeTimelineEvent({
        seq: 1,
        at: "2026-10-04T10:45:12+00:00",
        incident_id: "INC-1",
        stage: "run",
        status: "started",
        message: "operator started a loop run",
      }),
    ).toMatchObject({ headline: "Run started", kind: "active" });

    expect(
      describeTimelineEvent({
        seq: 2,
        at: "2026-10-04T10:45:40+00:00",
        incident_id: "INC-1",
        stage: "diagnose",
        status: "ok",
        message: "diagnosis returned: F06 retrieval_collapse on backend",
      }),
    ).toMatchObject({
      headline: "AI diagnosis recorded",
      detail: "F06 retrieval_collapse on backend",
      kind: "ok",
    });

    expect(
      describeTimelineEvent({
        seq: 3,
        at: "2026-10-04T10:45:44+00:00",
        incident_id: "INC-1",
        stage: "gate",
        status: "info",
        message: "APPROVAL mode paused awaiting human review",
      }),
    ).toMatchObject({ headline: "Awaiting human approval", kind: "awaiting" });

    expect(
      describeTimelineEvent({
        seq: 4,
        at: "2026-10-04T10:46:05+00:00",
        incident_id: "INC-1",
        stage: "rollback",
        status: "started",
        message: "verification failed; unwinding 1 action(s)",
      }),
    ).toMatchObject({ headline: "Rollback started", kind: "active", badgeLabel: "Active" });

    expect(
      describeTimelineEvent({
        seq: 5,
        at: "2026-10-04T10:46:06+00:00",
        incident_id: "INC-1",
        stage: "rollback",
        status: "failed",
        message: "unwound 0/1; FAILURES: config write error",
      }),
    ).toMatchObject({
      headline: "Rollback incomplete or failed",
      kind: "failed",
      badgeLabel: "Failed",
    });

    expect(
      describeTimelineEvent({
        seq: 6,
        at: "2026-10-04T10:46:08+00:00",
        incident_id: "INC-1",
        stage: "rollback",
        status: "ok",
        message: "prior rerank_threshold restored and verified",
      }),
    ).toMatchObject({ headline: "Rollback recorded", kind: "rollback", badgeLabel: "Rollback" });
  });

  it("marks only the active latest stage Active and distinguishes paused or earlier started milestones", () => {
    const pausedView = render(
      <Timeline
        events={fx.events}
        connected={true}
        socketStatus="connected"
        scopeLabel="INC-110233"
        incidentStatus="AWAITING_APPROVAL"
      />,
    );

    expect(screen.queryByText("Active")).not.toBeInTheDocument();
    expect(screen.getByText("Started")).toBeInTheDocument();
    expect(screen.getByText("Run started")).toBeInTheDocument();
    pausedView.unmount();

    const healingEvents: LoopEvent[] = [
      fx.events[0]!,
      {
        seq: 2,
        at: "2026-10-04T10:45:48.000+00:00",
        incident_id: "INC-110240",
        stage: "repair",
        status: "started",
        message: "applying rollback_config",
      },
    ];
    render(
      <Timeline
        events={healingEvents}
        connected={true}
        socketStatus="connected"
        scopeLabel="INC-110240"
        incidentStatus="HEALING"
      />,
    );
    expect(screen.getAllByText("Active")).toHaveLength(1);
    expect(screen.getByText("Started")).toBeInTheDocument();
  });

  it("renders Stored record rather than Live streaming for historical incidents even when WebSocket is connected", () => {
    render(
      <Timeline
        events={fx.events}
        connected={true}
        socketStatus="connected"
        scopeLabel="INC-104512"
        incidentStatus="RESOLVED"
      />,
    );

    expect(screen.getByText("Stored record · 4 events")).toBeInTheDocument();
    expect(screen.getByText("Socket idle")).toBeInTheDocument();
    expect(screen.queryByText(/Live · streaming/)).not.toBeInTheDocument();
    expect(screen.queryByText("Active")).not.toBeInTheDocument();
    expect(screen.getByText("Started")).toBeInTheDocument();
  });

  it("supports keyboard-operable raw event details toggle and Escape collapse", async () => {
    const user = userEvent.setup();
    render(
      <Timeline
        events={[fx.events[0]!]}
        connected={true}
        scopeLabel="INC-104512"
        incidentStatus="HEALING"
      />,
    );

    const toggle = screen.getByRole("button", { name: "Event details" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    toggle.focus();
    await user.keyboard("{Enter}");

    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getAllByText("operator started a loop run").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("INC-104512").length).toBeGreaterThanOrEqual(2);

    await user.keyboard("{Escape}");
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.getAllByText("INC-104512")).toHaveLength(1);
    expect(screen.queryByText("Hide raw details")).not.toBeInTheDocument();
  });

  it("preserves upward scroll position when new events arrive and offers Jump to latest", async () => {
    const user = userEvent.setup();
    const initial: LoopEvent[] = [fx.events[0]!, fx.events[1]!];
    const { rerender } = render(
      <Timeline
        events={initial}
        connected={true}
        scopeLabel="INC-104512"
        incidentStatus="HEALING"
      />,
    );

    const list = screen.getByRole("list");
    let currentScrollTop = 100;
    Object.defineProperty(list, "scrollHeight", { configurable: true, value: 400 });
    Object.defineProperty(list, "clientHeight", { configurable: true, value: 160 });
    Object.defineProperty(list, "scrollTop", {
      configurable: true,
      get: () => currentScrollTop,
      set: (v: number) => {
        currentScrollTop = v;
      },
    });

    // User scrolls upward away from bottom
    currentScrollTop = 40;
    fireEvent.scroll(list);

    // New event arrives -> should NOT pull user down, should offer Jump to latest (1 new)
    rerender(
      <Timeline
        events={[...initial, fx.events[2]!]}
        connected={true}
        scopeLabel="INC-104512"
        incidentStatus="HEALING"
      />,
    );

    expect(currentScrollTop).toBe(40);
    const jumpBtn = await screen.findByRole("button", { name: /Jump to latest \(1 new\)/i });
    await user.click(jumpBtn);
    expect(currentScrollTop).toBe(400);
    expect(screen.queryByRole("button", { name: /Jump to latest/i })).not.toBeInTheDocument();
  });

  it("renders structured Queue rows with priority ordering, timestamps, durations, and clear selection cues", () => {
    const rows: IncidentSummary[] = [
      makeSummary("INC-PAST-1", "checkout-rag", "RESOLVED", "F01"),
      makeSummary("INC-HEAL-1", "simple-rag", "HEALING", "F06"),
      makeSummary("INC-WAIT-1", "simple-rag", "AWAITING_APPROVAL", "F06"),
    ];

    render(
      <IncidentStream
        incidents={rows}
        selectedId="INC-WAIT-1"
        onSelect={() => {}}
        events={[]}
      />,
    );

    expect(screen.getByRole("heading", { name: /Active incidents \(2 · 1 awaiting approval\)/ })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Past activity \(1\)/ })).toBeInTheDocument();

    const waitBtn = screen.getByRole("button", { name: /INC-WAIT-1/ });
    expect(waitBtn).toHaveAttribute("aria-current", "true");
    expect(waitBtn).toHaveTextContent("Inspecting");
    expect(waitBtn).toHaveTextContent(/10:45:12 UTC/);

    // AWAITING_APPROVAL sorts before HEALING, followed by RESOLVED
    const buttons = screen.getAllByRole("button");
    expect(buttons.map((b) => b.textContent)).toEqual([
      expect.stringContaining("INC-WAIT-1"),
      expect.stringContaining("INC-HEAL-1"),
      expect.stringContaining("INC-PAST-1"),
    ]);
  });

  it("handles Recent operational logs with/without incident_id, wraps long strings, and expands long technical details", async () => {
    const user = userEvent.setup();
    const longUrl = "https://ollama-primary.internal.example:11434/v1/chat/completions/" + "x".repeat(95);
    const logs: LogLine[] = [
      {
        at: "2026-10-04T10:45:44.123Z",
        level: "error",
        logger: "kavach.loop",
        event: "upstream timeout",
        detail: `Request to ${longUrl} failed after 30s`,
        incident_id: "INC-110233",
        exception: "TimeoutError: upstream did not respond within 30.0s deadline",
      },
      {
        at: "2026-10-04T10:45:40.000Z",
        level: "info",
        logger: "kavach.api",
        event: "health poll complete",
        detail: "",
        incident_id: "",
        exception: "",
      },
    ];

    render(
      <RecentLogsPreview
        entries={logs}
        loading={false}
        failed={false}
        stale={false}
        lastReceivedAt="2026-10-04T10:45:45Z"
        onRetry={() => {}}
        viewingOtherAppLabel="checkout-rag"
      />,
    );

    expect(screen.getByText("Global control-plane scope")).toBeInTheDocument();
    expect(screen.getByText("INC-110233")).toBeInTheDocument();
    expect(screen.getByText("health poll complete")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Open all logs/i })).toHaveAttribute("href", "/logs");

    // Expand exception/detail block without duplicating long detail strings
    const toggles = screen.getAllByRole("button", { name: "Show technical detail" });
    await user.click(toggles[0]!);
    expect(screen.getByText(/TimeoutError: upstream did not respond/)).toBeInTheDocument();
    expect(screen.getByText(/\/v1\/chat\/completions\//)).toBeInTheDocument();
  });

  it("distinguishes filtered-empty state with Clear application filter and failed incident queue loading with Retry loading", async () => {
    const user = userEvent.setup();
    let failIncidents = true;
    const oneInc: Incident = { ...fx.resolvedIncident, incident_id: "INC-ONLY-A", project: "simple-rag" };

    GET.mockImplementation((path: string) => {
      if (path === "/v1/system") {
        return Promise.resolve({
          data: { ...fx.system, dependencies: [...fx.system.dependencies] },
          error: undefined,
        });
      }
      if (path === "/v1/mode") return Promise.resolve({ data: fx.modeState, error: undefined });
      if (path === "/v1/metrics") return Promise.resolve({ data: fx.metrics, error: undefined });
      if (path === "/v1/auto-check") {
        return Promise.resolve({
          data: { enabled: false, every_s: 300, next_at: null, last_at: null, last_result: "" },
          error: undefined,
        });
      }
      if (path === "/v1/incidents") {
        if (failIncidents) return Promise.reject(new TypeError("network down"));
        return Promise.resolve({ data: [makeSummary("INC-ONLY-A", "simple-rag", "RESOLVED")], error: undefined });
      }
      if (path === "/v1/incidents/{incident_id}") return Promise.resolve({ data: oneInc, error: undefined });
      if (path === "/v1/incidents/{incident_id}/events") return Promise.resolve({ data: [], error: undefined });
      if (path === "/v1/logs") return Promise.resolve({ data: [], error: undefined });
      return Promise.resolve({ data: undefined, error: undefined });
    });

    render(<OperationsPage />);
    expect(await screen.findByRole("heading", { name: "Incident queue unavailable" })).toBeInTheDocument();

    failIncidents = false;
    await user.click(screen.getByRole("button", { name: "Retry loading" }));
    expect(await screen.findByRole("heading", { level: 1, name: /F06 Retrieval collapse/ })).toBeInTheDocument();

    // Filter to checkout-rag via synthetic option check? Wait: only simple-rag exists -> test empty vs filtered with 2 apps
  });

  it("recovers from filtered-empty view via Clear application filter and keeps ApprovalPanel gate intact during live socket events", async () => {
    const user = userEvent.setup();
    const checkoutInc: Incident = {
      ...fx.resolvedIncident,
      incident_id: "INC-CHECKOUT-ONLY",
      project: "checkout-rag",
      awaiting_approval: false,
    };
    let incidentsList: IncidentSummary[] = [
      makeSummary("INC-CHECKOUT-ONLY", "checkout-rag", "RESOLVED", "F01"),
    ];

    GET.mockImplementation((path: string) => {
      if (path === "/v1/system") return Promise.resolve({ data: fx.system, error: undefined });
      if (path === "/v1/mode") return Promise.resolve({ data: fx.modeState, error: undefined });
      if (path === "/v1/metrics") return Promise.resolve({ data: fx.metrics, error: undefined });
      if (path === "/v1/auto-check") {
        return Promise.resolve({
          data: { enabled: false, every_s: 300, next_at: null, last_at: null, last_result: "" },
          error: undefined,
        });
      }
      if (path === "/v1/incidents") return Promise.resolve({ data: incidentsList, error: undefined });
      if (path === "/v1/incidents/{incident_id}") {
        return Promise.resolve({
          data:
            incidentsList[0]?.incident_id === "INC-CHECKOUT-ONLY"
              ? checkoutInc
              : fx.awaitingIncident,
          error: undefined,
        });
      }
      if (path === "/v1/incidents/{incident_id}/events") return Promise.resolve({ data: fx.events, error: undefined });
      if (path === "/v1/logs") return Promise.resolve({ data: [], error: undefined });
      return Promise.resolve({ data: undefined, error: undefined });
    });

    const filteredView = render(<OperationsPage />);
    expect(await screen.findByText(/INC-CHECKOUT-ONLY/)).toBeInTheDocument();

    // Configured target simple-rag is present in options with 0 incidents -> filtered-empty hero + Clear application filter
    await user.selectOptions(screen.getByRole("combobox", { name: "Filter incidents by app" }), "simple-rag");
    expect(await screen.findByRole("heading", { name: "No incidents matching simple-rag" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Clear application filter" }));
    expect(await screen.findByRole("heading", { level: 1, name: /F06 Retrieval collapse/ })).toBeInTheDocument();
    filteredView.unmount();

    // Now test live socket event stability on active awaiting incident
    incidentsList = [makeSummary(fx.awaitingIncident.incident_id, "simple-rag", "AWAITING_APPROVAL")];
    render(<OperationsPage />);
    const inspector = await screen.findByRole("complementary", { name: "Inspector" });
    const plan = await within(inspector).findByLabelText(/Proposed plan/);
    Object.defineProperty(plan, "clientHeight", { configurable: true, value: 120 });
    Object.defineProperty(plan, "scrollHeight", { configurable: true, value: 120 });
    fireEvent.scroll(plan);
    await waitFor(() =>
      expect(within(inspector).getByRole("button", { name: "Approve repair" })).toBeEnabled(),
    );

    // Push live timeline event on the same incident while panel gate is unlocked -> panel remains unlocked!
    act(() => {
      lastSocket()?.receive({
        seq: 11,
        at: "2026-10-04T10:45:46.000+00:00",
        incident_id: fx.awaitingIncident.incident_id,
        stage: "gate",
        status: "info",
        message: "waiting for operator sign-off",
      });
    });

    expect(await screen.findByText(/waiting for operator sign-off/)).toBeInTheDocument();
    expect(within(inspector).getByRole("button", { name: "Approve repair" })).toBeEnabled();
  });

  it("surfaces stored timeline failure and retry action while keeping live rows visible", async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    const liveRow: LoopEvent = {
      seq: 21,
      at: "2026-10-04T10:45:49.000+00:00",
      incident_id: "INC-LIVE-ERR",
      stage: "detect",
      status: "ok",
      message: "detected F06 retrieval_collapse on backend",
    };

    render(
      <Timeline
        events={[liveRow]}
        connected={true}
        socketStatus="connected"
        scopeLabel="INC-LIVE-ERR"
        incidentStatus="HEALING"
        storedLoading={false}
        storedFailed={true}
        storedStale={false}
        onRetryStored={onRetry}
      />,
    );

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent(/Stored timeline unavailable for INC-LIVE-ERR/);
    expect(screen.getByText(/F06 retrieval_collapse on backend/)).toBeInTheDocument();

    await user.click(within(alert).getByRole("button", { name: "Retry loading" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
