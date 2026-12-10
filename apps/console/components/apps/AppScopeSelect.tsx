/**
 * Compact app selector bar for `/history`, `/logs`, and `/metrics` pages.
 * Renders only when registered apps exist (`GET /v1/apps`).
 */

"use client";

import type { TargetApp } from "@/lib/api";
import { ALL_APPS } from "@/lib/dashboard";

export function AppScopeSelect({
  apps,
  value,
  onChange,
  label = "Filter by target app",
}: {
  apps: readonly TargetApp[];
  value: string;
  onChange: (next: string) => void;
  label?: string;
}) {
  if (apps.length === 0) return null;

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "var(--k-space-2)",
        marginBottom: "var(--k-space-3)",
        flexWrap: "wrap",
      }}
    >
      <label htmlFor="subpage-app-filter" className="k-xs k-muted">
        Target app
      </label>
      <select
        id="subpage-app-filter"
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        style={{
          minHeight: 34,
          padding: "0 10px",
          borderRadius: "var(--k-radius-sm)",
          border: "1px solid var(--k-border-strong)",
          background: "var(--k-surface-raised)",
          color: "var(--k-text)",
          font: "inherit",
          fontSize: 13,
        }}
      >
        <option value={ALL_APPS}>All Apps</option>
        {apps.map((app) => (
          <option key={app.app_id} value={app.app_id}>
            {app.name === app.app_id ? app.app_id : `${app.name} (${app.app_id})`}
          </option>
        ))}
      </select>
    </div>
  );
}
