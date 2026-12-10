/**
 * Multi-target UI switching tests: target fleet panel, runtime registration,
 * concurrent polling, app-scoped Run loop dispatch, and sub-page filtering.
 */

import { render, screen, waitFor, within } from "@testing-library/react";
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

import HistoryPage from "@/app/history/page";
import LogsPage from "@/app/logs/page";
import MetricsPage from "@/app/metrics/page";
import OperationsPage from "@/app/page";
import type { Incident, IncidentSummary, TargetApp } from "@/lib/api";

import * as fx from "./fixtures";

const makeSummary = (
  id: string,
  appId: string,
  status: IncidentSummary["status"],
  faultClass = "F01",
): IncidentSummary => ({
  incident_id: id,
  project: appId,
  app_id: appId,
  status,
  detected_at: "2026-10-16T11:00:00+00:00",
  resolved_at: status === "RESOLVED" ? "2026-10-16T11:01:00+00:00" : "",
  fault_class: faultClass,
  fault_name: faultClass === "F01" ? "endpoint_outage" : "retrieval_collapse",
  service: "backend",
  diagnosed_by: "deterministic",
  outcome: `${status.toLowerCase()} for ${appId}`,
});

const makeDetail = (
  id: string,
  appId: string,
  status: Incident["status"],
): Incident => ({
  ...fx.resolvedIncident,
  incident_id: id,
  project: appId,
  app_id: appId,
  status,
  awaiting_approval: status === "AWAITING_APPROVAL",
});

const INITIAL_APPS: TargetApp[] = [
  {
    app_id: "simple-rag",
    name: "Simple RAG",
    health_endpoint: "http://localhost:8000/healthz",
    log_source: "rag_backend",
    chat_endpoint: "http://localhost:8000/v1/chat",
    config_endpoint: "http://localhost:8000/v1/admin/config",
    compose_project: "rag",
    services: ["backend"],
    enabled: true,
    has_admin_token: false,
    created_at: "2026-12-10T10:00:00+00:00",
    remediation_policy: {
      mode: "APPROVAL",
      allowed_actions: ["rollback_config"],
      denied_mutations: ["database_drop"],
      confidence_threshold: 0.75,
      compose_project: "rag",
      services: ["backend"],
    },
    health: {
      app_id: "simple-rag",
      name: "Simple RAG",
      healthy: true,
      status_detail: "ok",
      latency_ms: 14.2,
      metrics: { llm_error_ratio: 0, corpus_chunks: 120 },
      log_chunks_ingested: 1,
      checked_at: "2026-12-10T10:01:00+00:00",
      error: "",
    },
  },
  {
    app_id: "checkout-rag",
    name: "Checkout RAG",
    health_endpoint: "http://localhost:8002/healthz",
    log_source: "checkout_backend",
    chat_endpoint: "http://localhost:8002/v1/chat",
    config_endpoint: "http://localhost:8002/v1/admin/config",
    compose_project: "checkout",
    services: ["backend"],
    enabled: true,
    has_admin_token: false,
    created_at: "2026-12-10T10:00:00+00:00",
    remediation_policy: {
      mode: "AUTONOMOUS",
      allowed_actions: ["switch_llm_endpoint"],
      denied_mutations: ["database_drop"],
      confidence_threshold: 0.75,
      compose_project: "checkout",
      services: ["backend"],
    },
    health: {
      app_id: "checkout-rag",
      name: "Checkout RAG",
      healthy: false,
      status_detail: "degraded",
      latency_ms: 81.5,
      metrics: { llm_error_ratio: 1, corpus_chunks: 40 },
      log_chunks_ingested: 2,
      checked_at: "2026-12-10T10:01:05+00:00",
      error: "status 503",
    },
  },
];

beforeEach(() => {
  GET.mockReset().mockResolvedValue({ data: undefined, error: undefined });
  PUT.mockReset().mockResolvedValue({ data: fx.modeState, error: undefined });
  POST.mockReset().mockResolvedValue({ data: {}, error: undefined });
  window.history.replaceState({}, "", "/");
});

describe("multi-target UI switching", () => {
  it("switches active target, health card, scoped telemetry, and Run loop app_id", async () => {
    const user = userEvent.setup();
    const apps = structuredClone(INITIAL_APPS);
    const incA = makeSummary("INC-A-1", "simple-rag", "RESOLVED", "F06");
    const incB = makeSummary("INC-B-1", "checkout-rag", "RESOLVED", "F01");

    GET.mockImplementation(
      (
        path: string,
        init?: {
          params?: { path?: { incident_id?: string }; query?: { app_id?: string } };
        },
      ) => {
        if (path === "/v1/apps") {
          return Promise.resolve({ data: [...apps], error: undefined });
        }
        if (path === "/v1/system") {
          return Promise.resolve({
            data: {
              ...fx.system,
              // Default app simple-rag is busy, checkout-rag is idle!
              loop_running: true,
              running_incident_id: "INC-A-LIVE",
              running_apps: { "simple-rag": "INC-A-LIVE" },
            },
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
        if (path === "/v1/logs") return Promise.resolve({ data: [], error: undefined });
        if (path === "/v1/incidents") {
          const appId = init?.params?.query?.app_id;
          const rows =
            appId === "checkout-rag"
              ? [incB]
              : appId === "simple-rag"
                ? [incA]
                : [incA, incB];
          return Promise.resolve({ data: rows, error: undefined });
        }
        if (path === "/v1/incidents/{incident_id}") {
          const id = init?.params?.path?.incident_id ?? "";
          return Promise.resolve({
            data: makeDetail(id, id.includes("-B") ? "checkout-rag" : "simple-rag", "RESOLVED"),
            error: undefined,
          });
        }
        if (path === "/v1/incidents/{incident_id}/events") {
          return Promise.resolve({ data: [], error: undefined });
        }
        if (path === "/v1/alerts") {
          return Promise.resolve({
            data: [
              {
                id: "app_unhealthy:checkout-rag",
                app_id: "checkout-rag",
                severity: "critical",
                title: "Target app checkout-rag unhealthy",
                detail: "HTTP 503",
                action: "Poll or inspect target logs",
              },
            ],
            error: undefined,
          });
        }
        if (path === "/v1/target-logs") {
          return Promise.resolve({
            data: ["ERROR checkout_backend ollama unreachable"],
            error: undefined,
          });
        }
        if (path === "/v1/logs/chunks") {
          return Promise.resolve({
            data: [
              {
                chunk_id: "CHK-B-1",
                app_id: "checkout-rag",
                source: "checkout_backend",
                lines: ["ERROR checkout_backend ollama unreachable"],
                line_count: 1,
                ingested_at: "2026-12-10T10:01:05+00:00",
                digest: "abc123",
              },
            ],
            error: undefined,
          });
        }
        return Promise.resolve({ data: undefined, error: undefined });
      },
    );

    POST.mockImplementation((path: string) => {
      if (path === "/v1/loop/run") {
        return Promise.resolve({
          data: {
            incident_id: "INC-B-NEW",
            app_id: "checkout-rag",
            started_at: "2026-12-10T10:02:00+00:00",
            mode: "AUTONOMOUS",
            rca_enabled: true,
            approved_from: "",
          },
          error: undefined,
        });
      }
      if (path === "/v1/apps") {
        const created: TargetApp = {
          app_id: "orders-rag",
          name: "Orders Assistant",
          health_endpoint: "http://localhost:8003/healthz",
          log_source: "orders_backend",
          chat_endpoint: "http://localhost:8003/v1/chat",
          config_endpoint: "http://localhost:8003/v1/admin/config",
          compose_project: "",
          services: ["backend"],
          enabled: true,
          has_admin_token: false,
          created_at: "2026-12-10T10:03:00+00:00",
          remediation_policy: {
            mode: "SIMULATION",
            allowed_actions: ["rollback_config"],
            denied_mutations: ["database_drop"],
            confidence_threshold: 0.75,
            compose_project: "",
            services: ["backend"],
          },
          health: null,
        };
        apps.push(created);
        return Promise.resolve({ data: created, error: undefined });
      }
      return Promise.resolve({ data: {}, error: undefined });
    });

    render(<OperationsPage />);

    // Target fleet panel loads both registered apps.
    const fleet = await screen.findByRole("list", { name: "Registered target apps" });
    expect(within(fleet).getByText("Simple RAG")).toBeInTheDocument();
    expect(within(fleet).getByText("Checkout RAG")).toBeInTheDocument();

    // Select Checkout RAG from Target Fleet.
    await user.click(within(fleet).getByRole("button", { name: /Checkout RAG/ }));

    // Live health switches to Checkout RAG (status 503, AUTONOMOUS, scoped metrics).
    const healthAside = screen.getByRole("complementary", { name: "System health" });
    expect(await within(healthAside).findByRole("heading", { name: "Checkout RAG" })).toBeInTheDocument();
    expect(within(healthAside).getByText("http://localhost:8002/healthz")).toBeInTheDocument();
    expect(within(healthAside).getByText("switch_llm_endpoint")).toBeInTheDocument();
    expect(within(healthAside).getByText("Scoped metrics · checkout-rag")).toBeInTheDocument();
    expect(screen.queryByText(/Run loop, mode, and live health probes still target/)).not.toBeInTheDocument();

    // Scoped telemetry shows alerts, target logs, and log chunks for checkout-rag.
    const telemetry = await screen.findByRole("region", {
      name: "Target telemetry for checkout-rag",
    });
    expect(within(telemetry).getByText(/Target app checkout-rag unhealthy/)).toBeInTheDocument();
    expect(within(telemetry).getByText(/checkout_backend ollama unreachable/)).toBeInTheDocument();

    // Even though simple-rag is busy, checkout-rag Run loop is enabled and passes app_id="checkout-rag".
    const runBtn = screen.getByRole("button", { name: "Run loop" });
    expect(runBtn).toBeEnabled();
    expect(runBtn).toHaveAttribute("title", "Run one pass against target checkout-rag");
    await user.click(runBtn);
    expect(POST).toHaveBeenCalledWith("/v1/loop/run", {
      params: { query: { rca: true, app_id: "checkout-rag" } },
    });

    // Polling all apps calls /v1/monitor/poll; per-app poll calls /v1/apps/{app_id}/poll.
    await user.click(screen.getByRole("button", { name: "Poll all" }));
    expect(POST).toHaveBeenCalledWith("/v1/monitor/poll");

    await user.click(within(fleet).getByRole("button", { name: "Poll checkout-rag" }));
    expect(POST).toHaveBeenCalledWith("/v1/apps/{app_id}/poll", {
      params: { path: { app_id: "checkout-rag" } },
    });

    // Runtime app registration submits POST /v1/apps and selects the new app.
    await user.click(screen.getByRole("button", { name: "Add target" }));
    const form = screen.getByRole("form", { name: "Register target app" });
    await user.type(within(form).getByLabelText("App ID"), "orders-rag");
    await user.type(within(form).getByLabelText("Name"), "Orders Assistant");
    await user.type(within(form).getByLabelText("Health endpoint"), "http://localhost:8003/healthz");
    await user.type(within(form).getByLabelText("Log source"), "orders_backend");
    await user.type(within(form).getByLabelText(/Allowed actions/), "rollback_config");
    await user.click(within(form).getByRole("button", { name: "Save target" }));

    await waitFor(() =>
      expect(POST).toHaveBeenCalledWith(
        "/v1/apps",
        expect.objectContaining({
          body: expect.objectContaining({
            app_id: "orders-rag",
            name: "Orders Assistant",
            health_endpoint: "http://localhost:8003/healthz",
            log_source: "orders_backend",
          }),
        }),
      ),
    );
    expect(await within(healthAside).findByRole("heading", { name: "Orders Assistant" })).toBeInTheDocument();
  });

  it("switches app scope on History, Logs, and Metrics sub-pages when registered apps exist", async () => {
    const user = userEvent.setup();
    GET.mockImplementation((path: string) => {
      if (path === "/v1/apps") return Promise.resolve({ data: INITIAL_APPS, error: undefined });
      if (path === "/v1/system") return Promise.resolve({ data: fx.system, error: undefined });
      if (path === "/v1/incidents") return Promise.resolve({ data: fx.summaries, error: undefined });
      if (path === "/v1/logs") return Promise.resolve({ data: [], error: undefined });
      if (path === "/v1/target-logs") return Promise.resolve({ data: ["INFO steady"], error: undefined });
      if (path === "/v1/logs/chunks") return Promise.resolve({ data: [], error: undefined });
      if (path === "/v1/retrievals") return Promise.resolve({ data: [], error: undefined });
      if (path === "/v1/metrics") return Promise.resolve({ data: fx.metrics, error: undefined });
      if (path === "/v1/alerts") return Promise.resolve({ data: [], error: undefined });
      if (path === "/v1/llm-calls") return Promise.resolve({ data: [], error: undefined });
      return Promise.resolve({ data: undefined, error: undefined });
    });

    const hView = render(<HistoryPage />);
    const histSelect = await screen.findByRole("combobox", { name: "Filter by target app" });
    await user.selectOptions(histSelect, "checkout-rag");
    await waitFor(() =>
      expect(GET).toHaveBeenCalledWith("/v1/incidents", {
        params: { query: { limit: 1000, app_id: "checkout-rag" } },
      }),
    );
    hView.unmount();

    const lView = render(<LogsPage />);
    const logsSelect = await screen.findByRole("combobox", { name: "Filter by target app" });
    await user.selectOptions(logsSelect, "checkout-rag");
    await waitFor(() => {
      expect(GET).toHaveBeenCalledWith("/v1/target-logs", {
        params: { query: { limit: 300, app_id: "checkout-rag" } },
      });
      expect(GET).toHaveBeenCalledWith("/v1/logs/chunks", {
        params: { query: { limit: 50, app_id: "checkout-rag" } },
      });
      expect(GET).toHaveBeenCalledWith("/v1/retrievals", {
        params: { query: { limit: 50, app_id: "checkout-rag" } },
      });
    });
    lView.unmount();

    render(<MetricsPage />);
    const metSelect = await screen.findByRole("combobox", { name: "Filter by target app" });
    await user.selectOptions(metSelect, "checkout-rag");
    await waitFor(() =>
      expect(GET).toHaveBeenCalledWith(
        "/v1/alerts",
        expect.objectContaining({
          params: { query: { app_id: "checkout-rag" } },
        }),
      ),
    );
  });
});
