/** Console findings of the second system audit (2026-12-30). */

import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { GET, PUT, POST } = vi.hoisted(() => ({ GET: vi.fn(), PUT: vi.fn(), POST: vi.fn() }));

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return { ...actual, api: { GET, PUT, POST } };
});

import MetricsPage from "@/app/metrics/page";
import OperationsPage from "@/app/page";
import PreflightPage from "@/app/preflight/page";
import { ModeIndicator } from "@/components/safety/ModeIndicator";

import * as fx from "./fixtures";
import { lastSocket } from "./setup";

let routes: Record<string, unknown>;
const calls = (path: string): number => GET.mock.calls.filter((c) => c[0] === path).length;

beforeEach(() => {
  window.history.replaceState({}, "", "/");
  routes = {
    "/v1/system": fx.system,
    "/v1/mode": fx.modeState,
    "/v1/metrics": fx.metrics,
    "/v1/incidents": fx.summaries,
    "/v1/incidents/{incident_id}": fx.resolvedIncident,
    "/v1/incidents/{incident_id}/events": [],
    "/v1/logs": [],
    "/v1/alerts": [],
    "/v1/llm-calls": [],
  };
  GET.mockReset().mockImplementation((path: string) =>
    Promise.resolve({ data: routes[path], error: undefined }),
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const signalOf = (path: string): AbortSignal | undefined =>
  GET.mock.calls.find((c) => c[0] === path)?.[1]?.signal;

describe("a slow reply", () => {
  it("is waited for on the alerts, which run the same checks as system health", async () => {
    vi.useFakeTimers();
    GET.mockImplementation(() => new Promise(() => {}));
    render(<MetricsPage />);
    await act(() => vi.advanceTimersByTimeAsync(30_000));
    expect(signalOf("/v1/alerts")?.aborted).toBe(false);
    await act(() => vi.advanceTimersByTimeAsync(31_000));
    expect(signalOf("/v1/alerts")?.aborted).toBe(true);
  });

  it("does not leave preflight running for ever", async () => {
    const timeout = vi.spyOn(AbortSignal, "timeout");
    render(<PreflightPage />);
    await waitFor(() => expect(calls("/v1/preflight")).toBe(1));
    const made = timeout.mock.results.findIndex((r) => r.value === signalOf("/v1/preflight"));
    expect(timeout.mock.calls[made]?.[0]).toBe(120_000);
  });
});

describe("a burst of loop events", () => {
  it("costs one refresh, not one for each event", async () => {
    render(<OperationsPage />);
    await waitFor(() => expect(calls("/v1/incidents")).toBeGreaterThan(0));
    await act(() => new Promise((r) => setTimeout(r, 400)));
    const before = calls("/v1/incidents");
    for (let seq = 1; seq <= 10; seq += 1) {
      act(() =>
        lastSocket()?.receive({
          seq, at: "2026-12-30T10:00:00.000+00:00", incident_id: "INC-1",
          stage: "detect", status: "ok", message: `line ${seq}`,
        }),
      );
    }
    await act(() => new Promise((r) => setTimeout(r, 400)));
    expect(calls("/v1/incidents") - before).toBe(1);
  });
});

describe("the mode indicator", () => {
  it("does not name a mode before one has been read", async () => {
    GET.mockImplementation(() => Promise.reject(new TypeError("Failed to fetch")));
    render(<PreflightPage />);
    expect(await screen.findByText("Not read")).toBeInTheDocument();
    expect(screen.queryByText("Simulation")).not.toBeInTheDocument();
  });

  it("says no repair can start when the policy cannot be read", () => {
    render(<ModeIndicator mode="APPROVAL" enforced={false} />);
    expect(screen.getByText(/no new repair can start/i)).toBeInTheDocument();
    expect(screen.queryByText(/not implemented/i)).not.toBeInTheDocument();
  });
});
