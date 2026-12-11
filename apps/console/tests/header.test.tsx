/**
 * Phase 3B regression suite: OperationsHeader, shared interactive controls,
 * honest connection/freshness state, disclosure popovers (Escape & focus
 * restoration), single-request Run loop protection, and incident header cleanup.
 */

import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { GET, PUT, POST } = vi.hoisted(() => ({
  GET: vi.fn(),
  PUT: vi.fn(),
  POST: vi.fn(),
}));

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return {
    ...actual,
    api: { GET, PUT, POST },
  };
});

import OperationsPage from "@/app/page";
import { deriveHeaderConnectionState } from "@/components/operations/OperationsHeader";
import type { AutoCheck, Incident, IncidentSummary } from "@/lib/api";

import * as fx from "./fixtures";
import { lastSocket } from "./setup";

function setupDefaultApi(overrides: {
  system?: unknown;
  modeState?: unknown;
  incidents?: IncidentSummary[];
  details?: Record<string, Incident>;
  autoCheck?: AutoCheck;
} = {}): void {
  const sys = "system" in overrides ? overrides.system : fx.system;
  const modeState = "modeState" in overrides ? overrides.modeState : fx.modeState;
  const list = overrides.incidents ?? fx.summaries;
  const details = overrides.details ?? { [fx.resolvedIncident.incident_id]: fx.resolvedIncident };
  const auto = overrides.autoCheck ?? {
    enabled: false,
    every_s: 300,
    next_at: null,
    last_at: null,
    last_result: "",
  };

  GET.mockImplementation((path: string, init?: { params?: { path?: { incident_id?: string } } }) => {
    switch (path) {
      case "/v1/system":
        return Promise.resolve({ data: sys, error: undefined });
      case "/v1/mode":
        return Promise.resolve({ data: modeState, error: undefined });
      case "/v1/metrics":
        return Promise.resolve({ data: fx.metrics, error: undefined });
      case "/v1/auto-check":
        return Promise.resolve({ data: auto, error: undefined });
      case "/v1/incidents":
        return Promise.resolve({ data: list, error: undefined });
      case "/v1/incidents/{incident_id}": {
        const id = init?.params?.path?.incident_id ?? "";
        return Promise.resolve({ data: details[id] ?? fx.resolvedIncident, error: undefined });
      }
      case "/v1/incidents/{incident_id}/events":
        return Promise.resolve({ data: fx.events, error: undefined });
      case "/v1/logs":
        return Promise.resolve({ data: [], error: undefined });
      default:
        return Promise.resolve({ data: undefined, error: undefined });
    }
  });
}

beforeEach(() => {
  GET.mockReset();
  PUT.mockReset();
  POST.mockReset();
  window.history.replaceState({}, "", "/");
  setupDefaultApi();
});

describe("deriveHeaderConnectionState", () => {
  it("distinguishes Connected, Reconnecting, Disconnected, Stale, and Unavailable", () => {
    expect(
      deriveHeaderConnectionState({
        system: null,
        systemError: "Cannot reach",
        systemStale: false,
        lastReceivedAt: "",
        socketStatus: "disconnected",
      }).kind,
    ).toBe("Unavailable");

    expect(
      deriveHeaderConnectionState({
        system: fx.system,
        systemError: "Cannot reach",
        systemStale: true,
        lastReceivedAt: "2026-10-16T09:37:16.000Z",
        socketStatus: "connected",
      }),
    ).toMatchObject({ kind: "Stale", tone: "warn", detail: "09:37:16 UTC" });

    expect(
      deriveHeaderConnectionState({
        system: fx.system,
        systemError: "",
        systemStale: false,
        lastReceivedAt: "2026-10-16T09:37:16.000Z",
        socketStatus: "disconnected",
      }),
    ).toMatchObject({ kind: "Disconnected", tone: "warn", detail: "API polling ok" });

    expect(
      deriveHeaderConnectionState({
        system: fx.system,
        systemError: "",
        systemStale: false,
        lastReceivedAt: "2026-10-16T09:37:16.000Z",
        socketStatus: "reconnecting",
      }),
    ).toMatchObject({ kind: "Reconnecting", tone: "warn", detail: "API polling ok" });

    expect(
      deriveHeaderConnectionState({
        system: fx.system,
        systemError: "",
        systemStale: false,
        lastReceivedAt: "2026-10-16T09:37:16.000Z",
        socketStatus: "connected",
      }),
    ).toMatchObject({ kind: "Connected", tone: "ok", detail: "09:37:16 UTC" });
  });
});

describe("OperationsHeader composition and workspace integration", () => {
  it("renders command header outside central incident column and keeps long fault titles unwrapped", async () => {
    render(<OperationsPage />);

    const header = await screen.findByRole("banner", { name: "Operations command bar" });
    expect(within(header).getByText("Operations")).toBeInTheDocument();
    expect(within(header).getByRole("combobox", { name: "Filter incidents by app" })).toBeInTheDocument();
    expect(within(header).getAllByText("simple-rag").length).toBeGreaterThanOrEqual(1);
    expect(within(header).getByRole("button", { name: "Run loop" })).toBeInTheDocument();

    const incidentHeading = await screen.findByRole("heading", {
      level: 1,
      name: /F06 Retrieval collapse/,
    });
    expect(header.contains(incidentHeading)).toBe(false);
    expect(incidentHeading.style.whiteSpace).not.toBe("nowrap");
    expect(incidentHeading.style.textOverflow).not.toBe("ellipsis");
    expect(incidentHeading.style.overflowWrap).toBe("anywhere");
  });

  it("shows Disconnected when socket closes, Connected when open, and Stale on retained poll failure", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let failSystem = false;
    GET.mockImplementation((path: string) => {
      if (path === "/v1/system") {
        return failSystem
          ? Promise.reject(new TypeError("network down"))
          : Promise.resolve({ data: fx.system, error: undefined });
      }
      if (path === "/v1/mode") return Promise.resolve({ data: fx.modeState, error: undefined });
      if (path === "/v1/metrics") return Promise.resolve({ data: fx.metrics, error: undefined });
      if (path === "/v1/auto-check") {
        return Promise.resolve({
          data: { enabled: false, every_s: 300, next_at: null, last_at: null, last_result: "" },
          error: undefined,
        });
      }
      if (path === "/v1/incidents") return Promise.resolve({ data: fx.summaries, error: undefined });
      if (path === "/v1/incidents/{incident_id}") return Promise.resolve({ data: fx.resolvedIncident, error: undefined });
      if (path === "/v1/incidents/{incident_id}/events") return Promise.resolve({ data: fx.events, error: undefined });
      return Promise.resolve({ data: [], error: undefined });
    });

    try {
      render(<OperationsPage />);
      const header = await screen.findByRole("banner", { name: "Operations command bar" });

      await waitFor(() => expect(within(header).getByText("Connected")).toBeInTheDocument());

      // Dropping an open socket transitions to Reconnecting while retaining HTTP ok detail.
      act(() => {
        lastSocket()?.close();
      });
      expect(within(header).getByText("Reconnecting")).toBeInTheDocument();
      expect(within(header).queryByText("Connected")).not.toBeInTheDocument();

      // If /v1/system refresh fails with a retained snapshot, header never shows green Connected.
      failSystem = true;
      await act(async () => {
        await vi.advanceTimersByTimeAsync(5_100);
      });
      expect(within(header).getByText("Stale")).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("prevents duplicate Run loop POSTs while in flight and switches cleanly back when done", async () => {
    const user = userEvent.setup();
    let resolveRun: ((value: unknown) => void) | null = null;
    POST.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveRun = resolve;
        }),
    );

    render(<OperationsPage />);
    const runBtn = await screen.findByRole("button", { name: "Run loop" });
    await user.click(runBtn);

    const runningBtn = screen.getByRole("button", { name: "Running" });
    expect(runningBtn).toBeDisabled();
    expect(runningBtn).toHaveAttribute("aria-busy", "true");
    await user.click(runningBtn);
    expect(POST).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveRun?.({
        data: {
          incident_id: "INC-NEW-RUN",
          started_at: "2026-10-16T11:10:00+00:00",
          mode: "APPROVAL",
          rca_enabled: true,
          approved_from: "",
        },
        error: undefined,
      });
    });

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Run loop" })).toBeEnabled(),
    );
  });

  it("operates mode popover and Autonomous confirmation with Escape layering and no duplicate controls", async () => {
    const user = userEvent.setup();
    PUT.mockResolvedValue({
      data: { ...fx.modeState, mode: "AUTONOMOUS" },
      error: undefined,
    });

    render(<OperationsPage />);
    const header = await screen.findByRole("banner", { name: "Operations command bar" });

    // Closed popover mounts zero duplicate ModeSwitch radios on the page.
    expect(screen.queryByRole("radiogroup", { name: "Operating mode" })).not.toBeInTheDocument();

    const modeTrigger = within(header).getByRole("button", {
      name: /Operating mode: Approval mode/,
    });
    await user.click(modeTrigger);

    const dialog = screen.getByRole("dialog", { name: "Operating mode controls" });
    const radios = within(dialog).getAllByRole("radio");
    expect(radios).toHaveLength(3);

    // Selecting Autonomous opens confirmation alertdialog; Escape cancels it back to radio without closing popover.
    await user.click(within(dialog).getByRole("radio", { name: "Autonomous" }));
    const confirmBox = within(dialog).getByRole("alertdialog", { name: "Switch to autonomous?" });
    expect(confirmBox).toHaveFocus();

    await user.keyboard("{Escape}");
    expect(within(dialog).queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(within(dialog).getByRole("radio", { name: "Autonomous" })).toHaveFocus();
    expect(PUT).not.toHaveBeenCalled();

    // Second Escape closes the popover and restores focus to the header mode trigger.
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog", { name: "Operating mode controls" })).not.toBeInTheDocument();
    expect(modeTrigger).toHaveFocus();
  });

  it("shares one /v1/auto-check poll between header summary and open disclosure", async () => {
    const user = userEvent.setup();
    PUT.mockResolvedValue({
      data: { enabled: true, every_s: 300, next_at: null, last_at: null, last_result: "" },
      error: undefined,
    });

    render(<OperationsPage />);
    const header = await screen.findByRole("banner", { name: "Operations command bar" });
    const trigger = await within(header).findByRole("button", { name: "Auto checks · Off" });

    const autoCheckCalls = GET.mock.calls.filter(([p]) => p === "/v1/auto-check").length;
    expect(autoCheckCalls).toBe(1);

    await user.click(trigger);
    const dialog = screen.getByRole("dialog", { name: "Automatic check controls" });
    const switchBtn = within(dialog).getByRole("switch", { name: "Automatic checks" });
    expect(switchBtn).toHaveAttribute("aria-checked", "false");

    await user.click(switchBtn);
    expect(PUT).toHaveBeenCalledWith("/v1/auto-check", { body: { enabled: true } });
    await waitFor(() =>
      expect(within(header).getByRole("button", { name: "Auto checks · On" })).toBeInTheDocument(),
    );

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog", { name: "Automatic check controls" })).not.toBeInTheDocument();
    expect(within(header).getByRole("button", { name: "Auto checks · On" })).toHaveFocus();
  });

  it("keeps unenforced safety policy warning visible in header without opening popovers", async () => {
    setupDefaultApi({
      system: { ...fx.system, mode: "AUTONOMOUS", mode_is_enforced: false },
      modeState: { ...fx.modeState, mode: "AUTONOMOUS", enforced: false },
    });

    render(<OperationsPage />);
    const header = await screen.findByRole("banner", { name: "Operations command bar" });

    expect(within(header).getByText("Policy not enforced")).toBeInTheDocument();
    expect(
      within(header).getByRole("button", { name: /Operating mode: Autonomous \(blocked\)/ }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("does not steal focus back to disclosure trigger when clicking an interactive header control outside", async () => {
    const user = userEvent.setup();
    render(<OperationsPage />);
    const header = await screen.findByRole("banner", { name: "Operations command bar" });

    const modeTrigger = within(header).getByRole("button", {
      name: /Operating mode: Approval mode/,
    });
    await user.click(modeTrigger);
    expect(screen.getByRole("dialog", { name: "Operating mode controls" })).toBeInTheDocument();

    const appSelect = within(header).getByRole("combobox", { name: "Filter incidents by app" });
    await user.click(appSelect);

    expect(screen.queryByRole("dialog", { name: "Operating mode controls" })).not.toBeInTheDocument();
    expect(modeTrigger).not.toHaveFocus();
  });

  it("isolates Execution timeline strictly to the selected incident across apps and drops unscoped socket frames", async () => {
    const user = userEvent.setup();
    const list: IncidentSummary[] = [
      { ...fx.summaries[0]!, incident_id: "INC-A-1", project: "simple-rag", fault_class: "F06" },
      {
        ...fx.summaries[0]!,
        incident_id: "INC-B-1",
        project: "checkout-rag",
        fault_class: "F01",
        fault_name: "endpoint_outage",
        status: "RESOLVED",
      },
    ];
    const details: Record<string, Incident> = {
      "INC-A-1": { ...fx.resolvedIncident, incident_id: "INC-A-1", project: "simple-rag", fault_class: "F06" },
      "INC-B-1": {
        ...fx.resolvedIncident,
        incident_id: "INC-B-1",
        project: "checkout-rag",
        fault_class: "F01",
        fault_name: "endpoint_outage",
      },
    };
    const eventsByIncident: Record<string, typeof fx.events> = {
      "INC-A-1": [
        { seq: 1, at: "2026-10-04T10:45:12+00:00", incident_id: "INC-A-1", stage: "detect", status: "ok", message: "F06 event for simple-rag" },
      ],
      "INC-B-1": [
        { seq: 1, at: "2026-10-04T09:12:12+00:00", incident_id: "INC-B-1", stage: "detect", status: "ok", message: "F01 event for checkout-rag" },
      ],
    };

    GET.mockImplementation((path: string, init?: { params?: { path?: { incident_id?: string } } }) => {
      const id = init?.params?.path?.incident_id ?? "";
      if (path === "/v1/system") return Promise.resolve({ data: fx.system, error: undefined });
      if (path === "/v1/mode") return Promise.resolve({ data: fx.modeState, error: undefined });
      if (path === "/v1/metrics") return Promise.resolve({ data: fx.metrics, error: undefined });
      if (path === "/v1/auto-check") {
        return Promise.resolve({
          data: { enabled: false, every_s: 300, next_at: null, last_at: null, last_result: "" },
          error: undefined,
        });
      }
      if (path === "/v1/incidents") return Promise.resolve({ data: list, error: undefined });
      if (path === "/v1/incidents/{incident_id}") return Promise.resolve({ data: details[id], error: undefined });
      if (path === "/v1/incidents/{incident_id}/events") {
        return Promise.resolve({ data: eventsByIncident[id] ?? [], error: undefined });
      }
      return Promise.resolve({ data: [], error: undefined });
    });

    render(<OperationsPage />);
    await screen.findByText(/F06 event for simple-rag/);

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Filter incidents by app" }),
      "checkout-rag",
    );
    await screen.findByText(/F01 event for checkout-rag/);
    expect(screen.queryByText(/F06 event for simple-rag/)).not.toBeInTheDocument();
    expect(screen.getByText(/Selected incident ·/)).toBeInTheDocument();

    // Unscoped WebSocket frame (empty incident_id) and simple-rag frame must not leak into INC-B-1 timeline.
    act(() => {
      lastSocket()?.receive({
        seq: 9,
        at: "2026-10-04T11:00:00+00:00",
        incident_id: "",
        stage: "detect",
        status: "info",
        message: "unscoped global notice",
      });
      lastSocket()?.receive({
        seq: 10,
        at: "2026-10-04T11:00:05+00:00",
        incident_id: "INC-A-1",
        stage: "repair",
        status: "ok",
        message: "other app repair event",
      });
    });

    expect(screen.queryByText(/unscoped global notice/)).not.toBeInTheDocument();
    expect(screen.queryByText(/other app repair event/)).not.toBeInTheDocument();
  });
});

describe("mobile popover modal focus and auto-check PUT vs stale GET race", () => {
  const origWidth = window.innerWidth;

  beforeEach(() => {
    vi.clearAllMocks();
    setupDefaultApi();
  });

  afterEach(() => {
    Object.defineProperty(window, "innerWidth", {
      configurable: true,
      writable: true,
      value: origWidth,
    });
    vi.useRealTimers();
  });

  it("traps keyboard Tab focus inside mobile popovers and restores trigger on Escape while keeping desktop nonmodal", async () => {
    const user = userEvent.setup();
    Object.defineProperty(window, "innerWidth", {
      configurable: true,
      writable: true,
      value: 390,
    });
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });

    const mobileView = render(<OperationsPage />);
    const header = await screen.findByRole("banner", { name: "Operations command bar" });
    const autoTrigger = await within(header).findByRole("button", { name: "Auto checks · Off" });

    await user.click(autoTrigger);
    const dialog = screen.getByRole("dialog", { name: "Automatic check controls" });
    expect(dialog).toHaveAttribute("aria-modal", "true");

    const switchBtn = within(dialog).getByRole("switch", { name: "Automatic checks" });
    await waitFor(() => expect(switchBtn).toHaveFocus());

    // Tabbing past the last control inside mobile modal stays contained inside dialog (never moves to Run loop)
    await user.tab();
    expect(dialog.contains(document.activeElement)).toBe(true);
    expect(screen.getByRole("button", { name: "Run loop" })).not.toHaveFocus();

    await user.tab({ shift: true });
    expect(dialog.contains(document.activeElement)).toBe(true);

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog", { name: "Automatic check controls" })).not.toBeInTheDocument();
    expect(autoTrigger).toHaveFocus();
    mobileView.unmount();

    // Desktop keeps nonmodal dialog semantics
    Object.defineProperty(window, "innerWidth", {
      configurable: true,
      writable: true,
      value: 1440,
    });
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
    render(<OperationsPage />);
    const desktopHeader = await screen.findByRole("banner", { name: "Operations command bar" });
    await user.click(await within(desktopHeader).findByRole("button", { name: "Auto checks · Off" }));
    expect(screen.getByRole("dialog", { name: "Automatic check controls" })).toHaveAttribute(
      "aria-modal",
      "false",
    );
  });

  it("ignores a stale pre-PUT /v1/auto-check GET settling after PUT enables automatic checks", async () => {
    const user = userEvent.setup();
    vi.useFakeTimers({ shouldAdvanceTime: true });

    let autoCallCount = 0;
    let resolveStaleGet2: ((v: { data: AutoCheck; error: undefined }) => void) | null = null;
    let staleGet2Signal: AbortSignal | undefined;
    let serverEnabled = false;

    const autoPayload = (enabled: boolean): AutoCheck => ({
      enabled,
      every_s: 300,
      next_at: null,
      last_at: null,
      last_result: "",
    });

    GET.mockImplementation((path: string, init?: { signal?: AbortSignal }) => {
      if (path === "/v1/auto-check") {
        autoCallCount += 1;
        if (autoCallCount === 1) {
          return Promise.resolve({ data: autoPayload(false), error: undefined });
        }
        if (autoCallCount === 2) {
          staleGet2Signal = init?.signal;
          return new Promise((resolve) => {
            resolveStaleGet2 = resolve as (v: { data: AutoCheck; error: undefined }) => void;
          });
        }
        return Promise.resolve({ data: autoPayload(serverEnabled), error: undefined });
      }
      if (path === "/v1/system") return Promise.resolve({ data: fx.system, error: undefined });
      if (path === "/v1/mode") return Promise.resolve({ data: fx.modeState, error: undefined });
      if (path === "/v1/metrics") return Promise.resolve({ data: fx.metrics, error: undefined });
      if (path === "/v1/incidents") return Promise.resolve({ data: fx.summaries, error: undefined });
      if (path === "/v1/incidents/{incident_id}") return Promise.resolve({ data: fx.resolvedIncident, error: undefined });
      if (path === "/v1/incidents/{incident_id}/events") return Promise.resolve({ data: fx.events, error: undefined });
      return Promise.resolve({ data: [], error: undefined });
    });

    PUT.mockImplementation(() => {
      serverEnabled = true;
      return Promise.resolve({ data: autoPayload(true), error: undefined });
    });

    render(<OperationsPage />);
    const header = await screen.findByRole("banner", { name: "Operations command bar" });
    const triggerOff = await within(header).findByRole("button", { name: "Auto checks · Off" });
    await user.click(triggerOff);

    const dialog = screen.getByRole("dialog", { name: "Automatic check controls" });
    const switchBtn = within(dialog).getByRole("switch", { name: "Automatic checks" });

    // Trigger 5s interval poll (GET #2) before clicking PUT
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5_050);
    });
    expect(autoCallCount).toBe(2);

    // Toggle Automatic checks ON via PUT while stale GET #2 is still in flight
    await user.click(switchBtn);
    await waitFor(() =>
      expect(within(header).getByRole("button", { name: "Auto checks · On" })).toBeInTheDocument(),
    );
    expect(switchBtn).toHaveAttribute("aria-checked", "true");
    expect(staleGet2Signal?.aborted).toBe(true);

    // Delayed stale GET #2 finally settles with enabled=false -> must NOT overwrite PUT result
    await act(async () => {
      resolveStaleGet2?.({ data: autoPayload(false), error: undefined });
      await Promise.resolve();
    });

    expect(within(header).getByRole("button", { name: "Auto checks · On" })).toBeInTheDocument();
    expect(switchBtn).toHaveAttribute("aria-checked", "true");

    // Next post-PUT scheduled poll runs cleanly and keeps confirmed state
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5_050);
    });
    expect(autoCallCount).toBeGreaterThanOrEqual(3);
    expect(within(header).getByRole("button", { name: "Auto checks · On" })).toBeInTheDocument();
    expect(switchBtn).toHaveAttribute("aria-checked", "true");
  });
});
