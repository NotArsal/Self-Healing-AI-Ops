/**
 * The console must not keep, or act on, a reading the server has moved past.
 *
 * System audit 2026-12-24, finding 19 and state machines M41 to M52. The WebSocket
 * says only that a loop stage happened. An API restart, or a mode change made in
 * another tab, publishes no event, so the page went on showing the old incident
 * and the old mode, and a click on that old mode was dropped without a word.
 */

import { act, render, renderHook, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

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
import TracesPage from "@/app/traces/page";
import { ActionPlan } from "@/components/incident/ActionPlan";
import { IncidentStream, reachedStages } from "@/components/incident/IncidentStream";
import { SymptomCard } from "@/components/incident/SymptomCard";
import { VerificationStrip } from "@/components/incident/VerificationStrip";
import { ModeSwitch } from "@/components/safety/ModeSwitch";
import type { Incident, IncidentSummary, LoopEvent, ModeState } from "@/lib/api";
import { isActiveStatus, isFinalStatus } from "@/lib/dashboard";
import { useIncidents, useSafetyState, useSystem } from "@/lib/live";

import * as fx from "./fixtures";
import { lastSocket } from "./setup";

type Init = { params?: { path?: { incident_id?: string } }; signal?: AbortSignal };
type Reply = { data?: unknown; error?: unknown };
type Route = unknown | ((init?: Init) => Promise<Reply>);

const ok = (data: unknown): Promise<Reply> => Promise.resolve({ data, error: undefined });
const down = (): Promise<never> => Promise.reject(new TypeError("Failed to fetch"));

/** Routes are read on every call, so a test changes the "server" by assignment. */
let routes: Record<string, Route>;

const row = (id: string, status: string): IncidentSummary => ({
  ...fx.summaries[0]!,
  incident_id: id,
  status,
  resolved_at: "",
  outcome: "",
});
const detail = (id: string, status: string, extra: Partial<Incident> = {}): Incident => ({
  ...fx.resolvedIncident,
  incident_id: id,
  status,
  ...extra,
});
const event = (seq: number, stage: string, status: string, id = "INC-1"): LoopEvent => ({
  seq,
  at: `2026-12-24T10:00:${String(seq).padStart(2, "0")}.000+00:00`,
  incident_id: id,
  stage,
  status,
  message: `${stage} ${status}`,
});
const deferred = (): { promise: Promise<Reply>; resolve: (v: Reply) => void } => {
  let resolve: (v: Reply) => void = () => {};
  const promise = new Promise<Reply>((r) => {
    resolve = r;
  });
  return { promise, resolve };
};
const calls = (path: string): number => GET.mock.calls.filter((c) => c[0] === path).length;
const DETAIL = "/v1/incidents/{incident_id}";
const EVENTS = "/v1/incidents/{incident_id}/events";

beforeEach(() => {
  window.history.replaceState({}, "", "/");
  routes = {
    "/v1/system": fx.system,
    "/v1/mode": fx.modeState,
    "/v1/metrics": fx.metrics,
    "/v1/incidents": [row("INC-1", "RESOLVED")],
    [DETAIL]: detail("INC-1", "RESOLVED"),
    [EVENTS]: [],
    "/v1/logs": [],
  };
  GET.mockReset().mockImplementation((path: string, init?: Init) => {
    const route = routes[path];
    return typeof route === "function" ? (route as (i?: Init) => Promise<Reply>)(init) : ok(route);
  });
  PUT.mockReset().mockResolvedValue({ data: fx.modeState, error: undefined });
  POST.mockReset().mockResolvedValue({ data: {}, error: undefined });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("after a reconnect (finding 19, M42)", () => {
  it("re-reads the incidents and the mode, although the restarted API sends no event", async () => {
    routes["/v1/incidents"] = [row("INC-1", "RUNNING")];
    routes[DETAIL] = detail("INC-1", "RUNNING");
    render(<OperationsPage />);
    expect((await screen.findAllByText("Running")).length).toBeGreaterThan(0);

    // The API dies mid-run. At startup it settles the row and publishes nothing.
    const before = lastSocket();
    act(() => before?.close());
    routes["/v1/incidents"] = [row("INC-1", "ESCALATED")];
    routes[DETAIL] = detail("INC-1", "ESCALATED");
    routes["/v1/mode"] = { ...fx.modeState, mode: "SIMULATION" };
    const modeReads = calls("/v1/mode");
    await waitFor(() => expect(lastSocket()).not.toBe(before), { timeout: 4000 });

    // Both the list row and the inspected header.
    await waitFor(() => expect(screen.getAllByText("Escalated").length).toBeGreaterThan(1));
    expect(calls("/v1/mode")).toBeGreaterThan(modeReads);
    expect(screen.getByRole("radio", { name: "Simulation" })).toBeChecked();
  });

  it("refreshes on an event whose seq repeats the last one from before the restart", async () => {
    render(<OperationsPage />);
    await waitFor(() => expect(calls("/v1/incidents")).toBeGreaterThan(0));
    act(() => lastSocket()?.receive(event(1, "run", "started")));
    await screen.findByText("run started");
    const reads = calls("/v1/incidents");
    act(() =>
      lastSocket()?.receive({ ...event(1, "run", "ok"), at: "2026-12-24T11:00:00.000+00:00" }),
    );
    await waitFor(() => expect(calls("/v1/incidents")).toBeGreaterThan(reads));
  });
});

describe("the operating mode (finding 19, M41)", () => {
  it("follows a mode change made elsewhere, with no loop event", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    render(<OperationsPage />);
    await waitFor(() => expect(screen.getByRole("radio", { name: "Approval" })).toBeChecked());
    // Let the first load and the socket's own refresh finish: neither may be
    // what brings the new mode in.
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1_000);
    });

    routes["/v1/system"] = { ...fx.system, mode: "AUTONOMOUS" };
    routes["/v1/mode"] = { ...fx.modeState, mode: "AUTONOMOUS" };
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5_100);
    });
    await waitFor(() => expect(screen.getByRole("radio", { name: "Autonomous" })).toBeChecked());
    expect(PUT).not.toHaveBeenCalled();
  });

  it.each(["SIMULATION", "APPROVAL"] as const)(
    "sends a click on %s even when it is already shown as selected",
    async (mode) => {
      const user = userEvent.setup();
      render(<ModeSwitch state={{ ...fx.modeState, mode }} onChanged={() => {}} />);
      await user.click(
        screen.getByRole("radio", { name: mode === "APPROVAL" ? "Approval" : "Simulation" }),
      );
      await waitFor(() => expect(PUT).toHaveBeenCalledWith("/v1/mode", { body: { mode } }));
    },
  );

  it("claims no mode, and offers no consent list, before the mode is known", async () => {
    const user = userEvent.setup();
    render(<ModeSwitch state={null} onChanged={() => {}} />);
    for (const radio of screen.getAllByRole("radio")) expect(radio).not.toBeChecked();
    // The confirmation would list "none", which is not known either.
    expect(screen.getByRole("radio", { name: "Autonomous" })).toBeDisabled();
    // Toward caution stays available.
    await user.click(screen.getByRole("radio", { name: "Simulation" }));
    await waitFor(() =>
      expect(PUT).toHaveBeenCalledWith("/v1/mode", { body: { mode: "SIMULATION" } }),
    );
  });

  it("keeps a mode that arrived although /v1/metrics failed", async () => {
    routes["/v1/metrics"] = down;
    const { result, unmount } = renderHook(() => useSafetyState());
    await waitFor(() => expect(result.current.mode?.mode).toBe("APPROVAL"));
    unmount();
  });

  it("shows the mode without waiting for a slow /v1/metrics", async () => {
    routes["/v1/metrics"] = () => new Promise<Reply>(() => {});
    const { result, unmount } = renderHook(() => useSafetyState());
    await waitFor(() => expect(result.current.mode?.mode).toBe("APPROVAL"));
    unmount();
  });

  it("drops an old mode reply that lands after the operator's change", async () => {
    const { result } = renderHook(() => useSafetyState());
    await waitFor(() => expect(result.current.metrics).not.toBeNull());

    const slow = deferred();
    routes["/v1/mode"] = () => slow.promise;
    act(() => result.current.refresh());
    const chosen: ModeState = { ...fx.modeState, mode: "SIMULATION" };
    act(() => result.current.setMode(chosen));
    await act(async () => slow.resolve({ data: { ...fx.modeState, mode: "AUTONOMOUS" } }));

    expect(result.current.mode?.mode).toBe("SIMULATION");
  });

  it.each([
    ["does not answer", down],
    ["answers with an error", () => Promise.resolve({ data: undefined, error: {} })],
  ])("shows no mode when the read %s, and asks again until it has one", async (_why, broken) => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    render(<OperationsPage />);
    await waitFor(() => expect(screen.getByRole("radio", { name: "Approval" })).toBeChecked());

    routes["/v1/mode"] = broken;
    act(() => lastSocket()?.receive(event(1, "run", "started")));
    await screen.findByText("The current mode has not been read yet.");
    expect(screen.getByRole("radio", { name: "Approval" })).not.toBeChecked();

    // No event and no reconnect: only the system poll is left to notice.
    routes["/v1/mode"] = fx.modeState;
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5_100);
    });
    await waitFor(() => expect(screen.getByRole("radio", { name: "Approval" })).toBeChecked());
  });

  it("keeps a newer mode when an older read fails late", async () => {
    const { result } = renderHook(() => useSafetyState());
    await waitFor(() => expect(result.current.metrics).not.toBeNull());

    let fail: (e: Error) => void = () => {};
    routes["/v1/mode"] = () => new Promise<Reply>((_, reject) => (fail = reject));
    act(() => result.current.refresh());
    act(() => result.current.setMode({ ...fx.modeState, mode: "SIMULATION" }));
    await act(async () => fail(new TypeError("Failed to fetch")));

    expect(result.current.mode?.mode).toBe("SIMULATION");
  });

  it("closes the autonomous question when the mode is no longer known", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<ModeSwitch state={fx.modeState} onChanged={() => {}} />);
    await user.click(screen.getByRole("radio", { name: "Autonomous" }));
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    // Left open it would say "none - nothing would run anyway", which is not known.
    rerender(<ModeSwitch state={null} onChanged={() => {}} />);
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    // The button that had focus is disabled now, so focus waits for it.
    rerender(<ModeSwitch state={fx.modeState} onChanged={() => {}} />);
    expect(screen.getByRole("radio", { name: "Autonomous" })).toHaveFocus();
  });
});

describe("a decided plan (M43)", () => {
  it.each(["ESCALATED", "APPROVED"])("is not drawn as parked once %s", (status) => {
    const plan = fx.awaitingIncident;
    const { unmount } = render(
      <ActionPlan
        action={{ ...plan.action!, executed: false }}
        plannedAction={plan.planned_action ?? null}
        decision={plan.decision ?? null}
        status={status}
      />,
    );
    expect(screen.queryByText(/parked/i)).not.toBeInTheDocument();
    expect(screen.getByText("Prepared, not executed")).toBeInTheDocument();
    unmount();

    render(
      <ActionPlan
        action={null}
        plannedAction="rollback_config"
        decision={plan.decision ?? null}
        status={status}
      />,
    );
    expect(screen.queryByText(/parked/i)).not.toBeInTheDocument();
    expect(screen.getByText("Proposed: rollback_config. Not executed.")).toBeInTheDocument();
  });
});

describe("incident list and detail (M44)", () => {
  it("says so when the detail on screen could not be refreshed", async () => {
    const user = userEvent.setup();
    render(<OperationsPage />);
    const inspector = screen.getByRole("complementary", { name: "Inspector" });
    await within(inspector).findByText(/Observed symptom/);

    routes[DETAIL] = down;
    act(() => lastSocket()?.receive(event(1, "resolve", "ok")));

    const alert = await within(inspector).findByRole("alert");
    expect(alert).toHaveTextContent(/Cannot reach the Kavach control plane for INC-1/);
    expect(alert).toHaveTextContent(/may be out of date/);
    // The old copy is kept, not cleared.
    expect(within(inspector).getByText(/Observed symptom/)).toBeInTheDocument();

    routes[DETAIL] = detail("INC-1", "RESOLVED");
    await user.click(within(alert).getByRole("button", { name: "Retry now" }));
    await waitFor(() => expect(within(inspector).queryByRole("alert")).not.toBeInTheDocument());
  });

  it("keeps the newest list when an older reply lands last", async () => {
    const { result } = renderHook(() => useIncidents(""));
    await waitFor(() => expect(result.current.loaded).toBe(true));

    const older = deferred();
    routes["/v1/incidents"] = () => older.promise;
    act(() => result.current.refresh());
    routes["/v1/incidents"] = [row("INC-1", "ESCALATED")];
    act(() => result.current.refresh());
    await waitFor(() => expect(result.current.incidents[0]?.status).toBe("ESCALATED"));

    await act(async () => older.resolve({ data: [row("INC-1", "RUNNING")] }));
    expect(result.current.incidents[0]?.status).toBe("ESCALATED");
  });

  it("does not call a fresh list stale because an older request failed late", async () => {
    const { result } = renderHook(() => useIncidents(""));
    await waitFor(() => expect(result.current.loaded).toBe(true));

    const older = deferred();
    routes["/v1/incidents"] = () => older.promise;
    act(() => result.current.refresh());
    routes["/v1/incidents"] = [row("INC-1", "ESCALATED")];
    act(() => result.current.refresh());
    await waitFor(() => expect(result.current.incidents[0]?.status).toBe("ESCALATED"));

    await act(async () => older.resolve({ data: undefined, error: { message: "late" } }));
    expect(result.current.error).toBe("");
  });

  it("keeps retrying the first load when a newer read failed before it", async () => {
    const first = deferred();
    routes["/v1/incidents"] = () => first.promise;
    const { result } = renderHook(() => useIncidents(""));
    routes["/v1/incidents"] = down;
    act(() => result.current.refresh());
    await waitFor(() => expect(result.current.error).not.toBe(""));

    // The API is back; the first read, now old news, must still lead to a retry.
    routes["/v1/incidents"] = [row("INC-1", "RUNNING")];
    await act(async () => first.resolve({ data: undefined, error: { message: "late" } }));
    await waitFor(() => expect(result.current.loaded).toBe(true), { timeout: 4000 });
    expect(result.current.error).toBe("");
  });

  it("does not let an older reply clear the error of a newer failed read", async () => {
    const { result } = renderHook(() => useIncidents(""));
    await waitFor(() => expect(result.current.loaded).toBe(true));

    const older = deferred();
    routes["/v1/incidents"] = () => older.promise;
    act(() => result.current.refresh());
    routes["/v1/incidents"] = down;
    act(() => result.current.refresh());
    await waitFor(() => expect(result.current.error).not.toBe(""));

    await act(async () => older.resolve({ data: [row("INC-1", "RUNNING")] }));
    expect(result.current.error).not.toBe("");
  });
});

describe("Check status on two notices (M46)", () => {
  it("answers the second click while the first check is still running", async () => {
    const user = userEvent.setup();
    routes["/v1/incidents"] = ["INC-A", "INC-B", "INC-C"].map((id) => row(id, "AWAITING_APPROVAL"));
    const waiting = (id: string): Incident => ({ ...fx.awaitingIncident, incident_id: id });
    routes[DETAIL] = (init?: Init) => ok(waiting(init?.params?.path?.incident_id ?? ""));
    render(<OperationsPage />);
    const inspector = screen.getByRole("complementary", { name: "Inspector" });
    const stream = (await screen.findByRole("heading", { name: "Incidents" })).closest("section")!;

    // Two rejections whose replies are lost after the operator has moved on,
    // so each leaves its own notice on the dashboard.
    const lost: Array<() => void> = [];
    POST.mockImplementation(
      () => new Promise((_, reject) => lost.push(() => reject(new TypeError("Failed to fetch")))),
    );
    for (const id of ["INC-A", "INC-B"]) {
      await user.click(await within(stream).findByRole("button", { name: new RegExp(id) }));
      await within(inspector).findByText(`for ${id}`);
      await user.click(within(inspector).getByRole("button", { name: "Reject" }));
      await user.type(within(inspector).getByLabelText(/Why are you refusing/), "not now");
      await user.click(within(inspector).getByRole("button", { name: "Reject repair" }));
    }
    await user.click(within(stream).getByRole("button", { name: /INC-C/ }));
    await within(inspector).findByText("for INC-C");
    await act(async () => lost.forEach((lose) => lose()));
    const checkB = await within(inspector).findByRole("button", { name: "Check status for INC-B" });

    const asked: string[] = [];
    routes[DETAIL] = (init?: Init) => {
      asked.push(init?.params?.path?.incident_id ?? "");
      return new Promise<Reply>(() => {});
    };
    await user.click(within(inspector).getByRole("button", { name: "Check status for INC-A" }));
    await user.click(checkB);
    expect(asked).toEqual(["INC-A", "INC-B"]);
    expect(POST).toHaveBeenCalledTimes(2);
  });
});

describe("final statuses (M48)", () => {
  // `MOVES` in apps/control-plane/kavach/loop.py: the four with no way out.
  it("splits the backend's eight statuses once, for every card", () => {
    const final = ["NO_FAULT", "RESOLVED", "ESCALATED", "APPROVED"];
    const open = ["RUNNING", "DETECTED", "HEALING", "AWAITING_APPROVAL"];
    for (const s of final) expect([isFinalStatus(s), isActiveStatus(s)]).toEqual([true, false]);
    for (const s of open) expect([isFinalStatus(s), isActiveStatus(s)]).toEqual([false, true]);
  });

  it("does not promise a detection to a run that ended without one", () => {
    const crashed = detail("INC-1", "ESCALATED", { detection: null });
    const { rerender } = render(<SymptomCard incident={crashed} detection={null} />);
    expect(screen.queryByText(/Detection pending/)).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "No detection recorded" })).toBeInTheDocument();

    rerender(<SymptomCard incident={{ ...crashed, status: "RUNNING" }} detection={null} />);
    expect(screen.getByText("Detection pending")).toBeInTheDocument();
  });

  it("still tells an undecided plan why nothing was verified", () => {
    render(<VerificationStrip verification={null} incident={fx.awaitingIncident} />);
    expect(screen.getByText(/awaiting operator decision/)).toBeInTheDocument();
  });
});

describe("the loop ring (M49)", () => {
  it("clears a failed stage when that same stage later succeeds", () => {
    // A runbook run: detect failed (too little evidence), then detect ok.
    const { failed } = reachedStages(
      [event(1, "detect", "started"), event(2, "detect", "failed"), event(3, "detect", "ok")],
      "INC-1",
    );
    expect([...failed]).toEqual([]);
  });

  it("does not let another stage on the same tick hide a failure", () => {
    const { failed } = reachedStages(
      [event(1, "gate", "failed"), event(2, "validate", "ok")],
      "INC-1",
    );
    expect([...failed]).toEqual(["gate"]);
    const undone = reachedStages(
      [event(1, "verify", "failed"), event(2, "rollback", "started"), event(3, "rollback", "ok")],
      "INC-1",
    );
    expect([...undone.failed]).toEqual(["verify"]);
    expect(undone.inFlight).toBe(false);
  });

  it("does not light verify for an undo when nothing was verified", () => {
    const { reached } = reachedStages(
      [event(1, "repair", "failed"), event(2, "rollback", "ok")],
      "INC-1",
    );
    expect(reached.has("verify")).toBe(false);
  });

  it("turns while a rollback runs, and while a repair runs past its gate line", () => {
    const rollback = [event(1, "verify", "failed"), event(2, "rollback", "started")];
    expect(reachedStages(rollback, "INC-1").inFlight).toBe(true);

    const repair = [event(1, "repair", "started"), event(2, "gate", "ok")];
    expect(reachedStages(repair, "INC-1").inFlight).toBe(true);
    expect(reachedStages([...repair, event(3, "repair", "ok")], "INC-1").inFlight).toBe(false);
    // A denied or parked plan ends the run: nothing is in flight.
    const denied = [event(1, "repair", "started"), event(2, "gate", "failed")];
    expect(reachedStages(denied, "INC-1").inFlight).toBe(false);
    expect(reachedStages([...repair, event(3, "resolve", "info")], "INC-1").inFlight).toBe(false);
  });

  it("never spins for a finished incident", () => {
    const events = [event(1, "diagnose", "started")];
    const props = { selectedId: "", onSelect: () => {}, events };
    const { rerender } = render(
      <IncidentStream incidents={[row("INC-1", "RUNNING")]} {...props} />,
    );
    const ring = (): HTMLElement => screen.getByRole("img", { name: /Loop progress/ });
    expect(ring().style.animation).toMatch(/k-spin/);
    rerender(<IncidentStream incidents={[row("INC-1", "ESCALATED")]} {...props} />);
    expect(ring().style.animation).toBe("");
  });

  it("does not spin a crashed incident's header ring because another run is going", async () => {
    routes["/v1/system"] = { ...fx.system, loop_running: true };
    routes["/v1/incidents"] = [row("INC-1", "ESCALATED")];
    routes[DETAIL] = detail("INC-1", "ESCALATED");
    routes[EVENTS] = [event(1, "diagnose", "started")];
    render(<OperationsPage />);
    await screen.findByText("diagnose started");
    await screen.findByRole("button", { name: "Running" });
    for (const ring of screen.getAllByRole("img", { name: /Loop progress/ })) {
      expect(ring.style.animation).toBe("");
    }
  });
});

describe("a request that never answers (M50)", () => {
  /** Hangs until its signal aborts, as a paused API container does. */
  const hang = (init?: Init): Promise<Reply> =>
    new Promise((_, reject) => {
      init?.signal?.addEventListener("abort", () => reject(init.signal!.reason));
    });

  it("becomes an error, and the next poll goes out", async () => {
    vi.useFakeTimers();
    const limit = new AbortController();
    vi.spyOn(AbortSignal, "timeout").mockReturnValue(limit.signal);
    const { result } = renderHook(() => useSystem());
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(result.current.system).not.toBeNull();

    routes["/v1/system"] = hang;
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5_000);
    });
    expect(result.current.stale).toBe(false);
    await act(async () => limit.abort(new DOMException("timed out", "TimeoutError")));
    expect(result.current.stale).toBe(true);

    routes["/v1/system"] = fx.system;
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5_000);
    });
    expect(result.current.stale).toBe(false);
  });

  it("bounds the incident, mode and metrics reads too", async () => {
    render(<OperationsPage />);
    await screen.findByText(/Observed symptom/);
    for (const path of ["/v1/incidents", DETAIL, EVENTS, "/v1/mode", "/v1/metrics"]) {
      const inits = GET.mock.calls.filter((c) => c[0] === path).map((c) => c[1] as Init);
      expect(inits.length, path).toBeGreaterThan(0);
      for (const init of inits) expect(init?.signal, path).toBeInstanceOf(AbortSignal);
    }
  });
});

describe("the stored timeline (M52)", () => {
  it("says when it could not be loaded, and loads on retry", async () => {
    const user = userEvent.setup();
    routes[EVENTS] = down;
    render(<OperationsPage />);
    const timeline = screen
      .getByRole("heading", { name: "Execution timeline" })
      .closest("section")!;
    const alert = await within(timeline).findByRole("alert");
    expect(alert).toHaveTextContent(/Could not load the stored timeline/);
    // "Nothing happened yet" is not what an unread timeline means.
    expect(within(timeline).queryByText(/No events/)).not.toBeInTheDocument();

    routes[EVENTS] = [event(1, "resolve", "ok")];
    await user.click(within(alert).getByRole("button", { name: "Retry now" }));
    expect(await within(timeline).findByText("resolve ok")).toBeInTheDocument();
    expect(within(timeline).queryByRole("alert")).not.toBeInTheDocument();
  });

  it("reloads a run's stages on Traces when that run ends", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    routes["/v1/incidents"] = [row("INC-1", "RUNNING")];
    routes[EVENTS] = [event(1, "detect", "started")];
    render(<TracesPage />);
    expect(await screen.findByRole("cell", { name: "detect" })).toBeInTheDocument();

    routes["/v1/incidents"] = [row("INC-1", "RESOLVED")];
    routes[EVENTS] = [event(1, "detect", "started"), event(2, "verify", "ok")];
    await act(async () => {
      await vi.advanceTimersByTimeAsync(30_100);
    });
    expect(await screen.findByRole("cell", { name: "verify" })).toBeInTheDocument();
  });
});
