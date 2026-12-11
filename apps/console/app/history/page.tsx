/**
 * History — Incident Explorer (ADR 0029 & Phase 6 Concept C).
 *
 * Loads up to 1,000 newest stored incidents across all apps and provides
 * client-side search + application/status filtering with explicit window
 * attribution so truncated history is never mistaken for a complete archive.
 */

"use client";

import { useMemo, useState } from "react";

import { HistoryTable } from "@/components/incident/IncidentStream";
import { Button, SelectField } from "@/components/ui/controls";
import { Icon } from "@/components/ui/Icon";
import { Empty, Page, RetainedNotice, Unreachable, UNREACHABLE } from "@/components/ui/Page";
import { sentence } from "@/components/ui/pills";
import { api } from "@/lib/api";
import { ALL_APPS, projectKeyFor, projectLabelFor } from "@/lib/dashboard";
import { faultName } from "@/lib/faults";
import { usePolled, useSystem } from "@/lib/live";

const LIMIT = 1000;
const loadAll = () => api.GET("/v1/incidents", { params: { query: { limit: LIMIT } } });

export default function HistoryPage() {
  const { system } = useSystem();
  const {
    data: incidents,
    loading,
    failed,
    stale,
    lastReceivedAt,
    refresh,
  } = usePolled(loadAll, 15_000);

  const [query, setQuery] = useState("");
  const [appFilter, setAppFilter] = useState(ALL_APPS);
  const [statusFilter, setStatusFilter] = useState("all");

  const appOptions = useMemo(() => {
    const keys = new Map<string, string>();
    for (const row of incidents ?? []) {
      const k = projectKeyFor(row.project);
      if (!keys.has(k)) keys.set(k, projectLabelFor(row.project));
    }
    return [
      { value: ALL_APPS, label: "All Apps" },
      ...[...keys.entries()]
        .sort((a, b) => a[1].localeCompare(b[1]))
        .map(([value, label]) => ({ value, label })),
    ];
  }, [incidents]);

  const statusOptions = useMemo(() => {
    const set = new Set<string>();
    for (const row of incidents ?? []) {
      if (row.status) set.add(row.status);
    }
    return [
      { value: "all", label: "All statuses" },
      ...[...set].sort().map((status) => ({ value: status, label: sentence(status) })),
    ];
  }, [incidents]);

  const filtered = useMemo(() => {
    const rows = incidents ?? [];
    const needle = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (appFilter !== ALL_APPS && projectKeyFor(row.project) !== appFilter) {
        return false;
      }
      if (statusFilter !== "all" && row.status !== statusFilter) {
        return false;
      }
      if (!needle) return true;
      const hay = [
        row.incident_id,
        row.project,
        row.fault_class ?? "",
        row.fault_name ?? "",
        row.fault_class ? faultName(row.fault_class, row.fault_name) : "",
        row.service ?? "",
        row.outcome,
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(needle);
    });
  }, [incidents, query, appFilter, statusFilter]);

  const hasActiveFilters =
    query.trim().length > 0 || appFilter !== ALL_APPS || statusFilter !== "all";
  const clearFilters = (): void => {
    setQuery("");
    setAppFilter(ALL_APPS);
    setStatusFilter("all");
  };

  return (
    <Page
      system={system}
      current="/history"
      title="History"
      intro="Stored incidents across monitored applications, newest first. Select an incident ID to open its full RCA trace, plan diff, and verification on the operations dashboard."
    >
      {!stale && <Unreachable message={failed ? UNREACHABLE : ""} onRetry={refresh} />}
      {stale && incidents !== null && (
        <RetainedNotice
          ageIso={lastReceivedAt}
          scope={`newest ${LIMIT} stored incidents across all apps (${incidents.length} loaded)`}
          detail="Latest refresh from `/v1/incidents` failed."
          onRetry={refresh}
        />
      )}

      {incidents === null && loading && !failed ? (
        // §8 Loading: a skeleton block, never a spinner.
        <div
          data-testid="history-skeleton"
          style={{
            height: 180,
            maxWidth: 1200,
            borderRadius: "var(--k-radius-md)",
            background: "var(--k-surface-raised)",
            border: "1px solid var(--k-border)",
          }}
        />
      ) : incidents === null ? (
        <Empty>
          Could not load incident history (searched newest {LIMIT} records across
          all apps via `/v1/incidents`). Use Retry now or start the control plane.
        </Empty>
      ) : incidents.length === 0 ? (
        <Empty>
          No incidents found across all stored apps (searched the newest {LIMIT}{" "}
          records from `/v1/incidents`). Start a run from the operations screen.
        </Empty>
      ) : (
        <div style={{ maxWidth: 1200, minWidth: 0 }}>
          <div className="k-card k-filter-toolbar" role="region" aria-label="Incident history filters">
            <div className="k-filter-controls">
              <div className="k-search-field">
                <label htmlFor="history-search" className="k-sr-only">
                  Search incidents by ID, fault, service, or app
                </label>
                <input
                  id="history-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search ID, fault, service, or app…"
                  className="k-input"
                />
              </div>

              <SelectField
                id="history-app-filter"
                label="App"
                value={appFilter}
                onChange={setAppFilter}
                options={appOptions}
              />

              <SelectField
                id="history-status-filter"
                label="Status"
                value={statusFilter}
                onChange={setStatusFilter}
                options={statusOptions}
              />

              {hasActiveFilters && (
                <Button variant="secondary" onClick={clearFilters}>
                  <Icon name="rotate-ccw" size={13} />
                  <span>Clear filters</span>
                </Button>
              )}
            </div>

            <div className="k-filter-scope-bar k-xs k-muted">
              <span>
                Showing{" "}
                <strong className="k-num" style={{ color: "var(--k-text)" }}>
                  {filtered.length}
                </strong>{" "}
                of{" "}
                <strong className="k-num" style={{ color: "var(--k-text)" }}>
                  {incidents.length}
                </strong>
                {incidents.length === LIMIT ? "+" : ""} loaded incidents
              </span>
              <span className="k-faint">
                Client-side filter over the newest {LIMIT.toLocaleString("en-GB")} records from /v1/incidents
                {incidents.length === LIMIT
                  ? " (window full — older records outside the 1,000-row cap are omitted)"
                  : ""}
              </span>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div
              className="k-card"
              style={{
                marginTop: "var(--k-space-3)",
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "var(--k-space-3)",
              }}
            >
              <p className="k-sm k-muted" style={{ margin: 0 }}>
                No matching incidents in the loaded {incidents.length}-record window (searched newest {LIMIT} stored records across all apps).
              </p>
              <Button variant="secondary" onClick={clearFilters}>
                Clear filters
              </Button>
            </div>
          ) : (
            <HistoryTable
              incidents={filtered}
              title={
                hasActiveFilters
                  ? `${filtered.length} matching incident${filtered.length === 1 ? "" : "s"}`
                  : `${incidents.length}${incidents.length === LIMIT ? "+" : ""} incidents`
              }
              subtitle={
                hasActiveFilters
                  ? `Filtered from ${incidents.length} loaded records`
                  : undefined
              }
              linkIds
            />
          )}
        </div>
      )}
    </Page>
  );
}
