/**
 * Multi-target fleet switcher, live per-app health polling, and runtime app
 * registration (`GET /v1/apps`, `POST /v1/apps`, `POST /v1/monitor/poll`).
 */

"use client";

import { useState, type FormEvent } from "react";

import type { AppCreate, Mode, TargetApp } from "@/lib/api";
import { ALL_APPS } from "@/lib/dashboard";
import { Icon } from "../ui/Icon";

export function TargetFleetPanel({
  apps,
  selectedAppId,
  runningApps = {},
  polling,
  pollError = "",
  onSelectApp,
  onPollAll,
  onPollApp,
  onRegisterApp,
}: {
  apps: TargetApp[];
  selectedAppId: string;
  runningApps?: Record<string, string>;
  polling: boolean;
  pollError?: string;
  onSelectApp: (appId: string) => void;
  onPollAll: () => void;
  onPollApp: (appId: string) => void;
  onRegisterApp: (
    payload: AppCreate,
  ) => Promise<{ app: TargetApp | null; error: string }>;
}) {
  const [showAdd, setShowAdd] = useState(false);
  const [appId, setAppId] = useState("");
  const [name, setName] = useState("");
  const [healthEndpoint, setHealthEndpoint] = useState("");
  const [logSource, setLogSource] = useState("");
  const [mode, setMode] = useState<Mode>("SIMULATION");
  const [allowedActions, setAllowedActions] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const submit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    setFormError("");
    const trimmedId = appId.trim();
    const trimmedName = name.trim();
    const trimmedHealth = healthEndpoint.trim();
    if (!trimmedId || !trimmedName || !trimmedHealth) {
      setFormError("App ID, name, and health endpoint are required.");
      return;
    }
    const actions = allowedActions
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    setSubmitting(true);
    try {
      const { app, error } = await onRegisterApp({
        app_id: trimmedId,
        name: trimmedName,
        health_endpoint: trimmedHealth,
        log_source: logSource.trim(),
        chat_endpoint: "",
        config_endpoint: "",
        admin_token: "",
        admin_token_env: "",
        compose_project: "",
        target_path: "",
        prometheus_project: "",
        enabled: true,
        remediation_policy: {
          mode,
          allowed_actions: actions,
          compose_project: "",
          confidence_threshold: 0.75,
        },
      });
      if (error || !app) {
        setFormError(error || "Could not register app.");
        return;
      }
      setAppId("");
      setName("");
      setHealthEndpoint("");
      setLogSource("");
      setMode("SIMULATION");
      setAllowedActions("");
      setShowAdd(false);
      onSelectApp(app.app_id);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      aria-labelledby="target-fleet-heading"
      className="k-card"
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "var(--k-space-3)",
        minWidth: 0,
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "var(--k-space-2)",
        }}
      >
        <div>
          <h3 id="target-fleet-heading" style={{ margin: 0 }}>
            Target fleet
          </h3>
          <span className="k-xs k-faint">{apps.length} registered</span>
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <button
            type="button"
            className="k-xs"
            onClick={onPollAll}
            disabled={polling}
            style={{
              minHeight: 32,
              padding: "0 8px",
              borderRadius: "var(--k-radius-sm)",
              border: "1px solid var(--k-border-strong)",
              background: "var(--k-surface-raised)",
              color: "var(--k-text)",
            }}
          >
            {polling ? "Polling..." : "Poll all"}
          </button>
          <button
            type="button"
            className="k-xs"
            onClick={() => setShowAdd((prev) => !prev)}
            aria-expanded={showAdd}
            style={{
              minHeight: 32,
              padding: "0 8px",
              borderRadius: "var(--k-radius-sm)",
              border: "1px solid var(--k-border-strong)",
              background: showAdd ? "var(--k-surface)" : "var(--k-surface-raised)",
              color: "var(--k-text)",
            }}
          >
            {showAdd ? "Cancel" : "Add target"}
          </button>
        </div>
      </div>

      {pollError && (
        <p role="alert" className="k-xs" style={{ margin: 0, color: "var(--k-risk-high)" }}>
          {pollError}
        </p>
      )}

      {showAdd && (
        <form
          onSubmit={(e) => void submit(e)}
          aria-label="Register target app"
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "var(--k-space-2)",
            padding: "var(--k-space-2)",
            borderRadius: "var(--k-radius-sm)",
            border: "1px solid var(--k-border)",
            background: "var(--k-surface)",
          }}
        >
          <label className="k-xs" style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            App ID
            <input
              type="text"
              value={appId}
              onChange={(e) => setAppId(e.target.value)}
              placeholder="orders-rag"
              style={{
                minHeight: 32,
                padding: "0 8px",
                borderRadius: "var(--k-radius-sm)",
                border: "1px solid var(--k-border-strong)",
                background: "var(--k-surface-raised)",
                color: "var(--k-text)",
                font: "inherit",
              }}
            />
          </label>
          <label className="k-xs" style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            Name
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Orders Assistant"
              style={{
                minHeight: 32,
                padding: "0 8px",
                borderRadius: "var(--k-radius-sm)",
                border: "1px solid var(--k-border-strong)",
                background: "var(--k-surface-raised)",
                color: "var(--k-text)",
                font: "inherit",
              }}
            />
          </label>
          <label className="k-xs" style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            Health endpoint
            <input
              type="url"
              value={healthEndpoint}
              onChange={(e) => setHealthEndpoint(e.target.value)}
              placeholder="http://localhost:8002/healthz"
              style={{
                minHeight: 32,
                padding: "0 8px",
                borderRadius: "var(--k-radius-sm)",
                border: "1px solid var(--k-border-strong)",
                background: "var(--k-surface-raised)",
                color: "var(--k-text)",
                font: "inherit",
              }}
            />
          </label>
          <label className="k-xs" style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            Log source
            <input
              type="text"
              value={logSource}
              onChange={(e) => setLogSource(e.target.value)}
              placeholder="orders_backend"
              style={{
                minHeight: 32,
                padding: "0 8px",
                borderRadius: "var(--k-radius-sm)",
                border: "1px solid var(--k-border-strong)",
                background: "var(--k-surface-raised)",
                color: "var(--k-text)",
                font: "inherit",
              }}
            />
          </label>
          <label className="k-xs" style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            Remediation mode
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as Mode)}
              style={{
                minHeight: 32,
                padding: "0 8px",
                borderRadius: "var(--k-radius-sm)",
                border: "1px solid var(--k-border-strong)",
                background: "var(--k-surface-raised)",
                color: "var(--k-text)",
                font: "inherit",
              }}
            >
              <option value="SIMULATION">SIMULATION</option>
              <option value="APPROVAL">APPROVAL</option>
              <option value="AUTONOMOUS">AUTONOMOUS</option>
            </select>
          </label>
          <label className="k-xs" style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            Allowed actions (comma-separated)
            <input
              type="text"
              value={allowedActions}
              onChange={(e) => setAllowedActions(e.target.value)}
              placeholder="switch_llm_endpoint, rollback_config"
              style={{
                minHeight: 32,
                padding: "0 8px",
                borderRadius: "var(--k-radius-sm)",
                border: "1px solid var(--k-border-strong)",
                background: "var(--k-surface-raised)",
                color: "var(--k-text)",
                font: "inherit",
              }}
            />
          </label>
          {formError && (
            <p role="alert" className="k-xs" style={{ margin: 0, color: "var(--k-risk-high)" }}>
              {formError}
            </p>
          )}
          <button
            type="submit"
            disabled={submitting}
            className="k-xs"
            style={{
              minHeight: 34,
              padding: "0 10px",
              borderRadius: "var(--k-radius-sm)",
              border: "none",
              background: "var(--k-loop-gradient)",
              color: "var(--k-text-inverse)",
              fontWeight: 600,
            }}
          >
            {submitting ? "Registering..." : "Save target"}
          </button>
        </form>
      )}

      <ul
        aria-label="Registered target apps"
        style={{
          listStyle: "none",
          margin: 0,
          padding: 0,
          display: "flex",
          flexDirection: "column",
          gap: "var(--k-space-2)",
        }}
      >
        {apps.map((app) => {
          const isSelected = selectedAppId === app.app_id;
          const isRunning = Boolean(runningApps[app.app_id]);
          const health = app.health;
          const statusLabel = health
            ? health.healthy
              ? "Healthy"
              : health.status_detail || "Unhealthy"
            : "Pending";
          const statusColor = health
            ? health.healthy
              ? "var(--k-risk-low)"
              : "var(--k-risk-high)"
            : "var(--k-text-muted)";

          return (
            <li
              key={app.app_id}
              style={{
                padding: "8px 10px",
                borderRadius: "var(--k-radius-sm)",
                border: isSelected
                  ? "1px solid var(--k-border-strong)"
                  : "1px solid var(--k-border-subtle)",
                background: isSelected ? "var(--k-surface)" : "var(--k-surface-raised)",
                display: "flex",
                flexDirection: "column",
                gap: 4,
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 6,
                }}
              >
                <button
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onSelectApp(isSelected ? ALL_APPS : app.app_id)}
                  style={{
                    flex: 1,
                    textAlign: "left",
                    border: "none",
                    background: "transparent",
                    padding: 0,
                    color: "var(--k-text)",
                    font: "inherit",
                    minWidth: 0,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span className="k-sm" style={{ fontWeight: isSelected ? 600 : 500 }}>
                      {app.name}
                    </span>
                    {app.name !== app.app_id && (
                      <span className="k-mono-sm k-faint">{app.app_id}</span>
                    )}
                  </div>
                </button>
                <span
                  className="k-xs"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                    color: statusColor,
                  }}
                >
                  <Icon
                    name={health ? (health.healthy ? "check" : "cross") : "pending"}
                    size={12}
                  />
                  {statusLabel}
                </span>
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 6,
                  flexWrap: "wrap",
                }}
              >
                <span className="k-mono-sm k-faint" style={{ overflowWrap: "anywhere" }}>
                  {app.remediation_policy.mode}
                  {health?.latency_ms != null ? ` · ${health.latency_ms}ms` : ""}
                  {isRunning ? " · running" : ""}
                </span>
                <button
                  type="button"
                  className="k-xs"
                  onClick={() => onPollApp(app.app_id)}
                  aria-label={`Poll ${app.app_id}`}
                  disabled={polling}
                  style={{
                    minHeight: 24,
                    padding: "0 6px",
                    borderRadius: "var(--k-radius-sm)",
                    border: "1px solid var(--k-border)",
                    background: "transparent",
                    color: "var(--k-text-muted)",
                  }}
                >
                  Poll
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
