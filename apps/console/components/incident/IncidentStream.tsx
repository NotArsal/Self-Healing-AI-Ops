/**
 * The incident stream and the history table — DESIGN_SYSTEM.md §7.3, §7.10.
 *
 * A real `<ul>` of `<li>`, not a div soup (§10). The selected row gets
 * `--k-border-strong` and a 2px left bar in its state colour, which is a
 * second, non-colour cue on top of `aria-current`.
 *
 * History is in-memory for P4: `Incident` is a dataclass and there is no
 * database yet, so restarting the control plane empties this. That is the
 * scope the phase was given, not an oversight.
 */

"use client";

import Link from "next/link";

import { LoopRing, ringStage } from "./LoopRing";
import { ICOSAHEDRON } from "../ascii/icosahedron";
import { formatSnapshotAge } from "../ui/Page";
import { StatePill } from "../ui/pills";
import type { IncidentSummary, LoopEvent } from "@/lib/api";
import { BAR_CELLS, bar, seconds } from "@/lib/ascii";
import {
  ALL_APPS,
  RECENT_INCIDENTS_WINDOW,
  partitionIncidents,
  projectKeyFor,
  projectLabelFor,
} from "@/lib/dashboard";
import { faultName } from "@/lib/faults";
import { type LoopStage } from "@/lib/tokens";
import { stateVar } from "@/lib/tokens";

/**
 * "56s" or "7m17s", or "—" when there is no end time. It used to count up to
 * `Date.now()` instead, which only suits a running incident: `resolved_at` is
 * set on RESOLVED alone, so every APPROVED, ESCALATED and NO_FAULT row showed
 * a duration that grew for as long as the page was open.
 */
const duration = (from: string, to: string): string => {
  const s = seconds(from, to);
  if (s === null) return "—";
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m${String(s % 60).padStart(2, "0")}s`;
};

export function reachedStages(
  events: LoopEvent[],
  incidentId: string,
): { reached: Set<LoopStage>; failed: Set<LoopStage>; inFlight: boolean } {
  const reached = new Set<LoopStage>();
  const failed = new Set<LoopStage>();
  let inFlight = false;
  for (const event of events) {
    if (incidentId && event.incident_id && event.incident_id !== incidentId) continue;
    const stage = ringStage(event.stage);
    if (!stage) continue;
    reached.add(stage);
    if (event.status === "failed") failed.add(stage);
    // Every stage emits `started` and then `ok` or `failed`, so a stage is in
    // flight exactly when the newest event is a `started`. Latching this on a
    // `started` and only clearing it at `resolve` made the ring rotate from the
    // first event to the last, which would have been a spinner pretending to be
    // progress.
    inFlight = event.status === "started" && event.stage !== "resolve";
  }
  return { reached, failed, inFlight };
}

function IncidentRow({
  incident,
  selected,
  events,
  onSelect,
}: {
  incident: IncidentSummary;
  selected: boolean;
  events: LoopEvent[];
  onSelect: (id: string) => void;
}) {
  const { reached, failed, inFlight } = reachedStages(
    events,
    incident.incident_id,
  );
  const appName = projectLabelFor(projectKeyFor(incident.project));
  const detectedUtc = incident.detected_at ? `${incident.detected_at.slice(11, 19)} UTC` : "";
  const dur = duration(incident.detected_at, incident.resolved_at);

  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect(incident.incident_id)}
        aria-current={selected ? "true" : undefined}
        className="k-incident-row"
        data-selected={selected ? "true" : undefined}
        style={{
          borderLeftColor: selected ? stateVar(incident.status) : "transparent",
        }}
      >
        <LoopRing
          reached={reached}
          failed={failed}
          inFlight={inFlight}
          size={20}
        />
        <span
          style={{
            minWidth: 0,
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "6px var(--k-space-3)",
          }}
        >
          <span style={{ flex: "1 1 190px", minWidth: 0 }}>
            <span
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "baseline",
                gap: "6px",
                fontWeight: selected ? 600 : 500,
                overflowWrap: "anywhere",
              }}
            >
              {incident.fault_class ? (
                <>
                  <span className="k-mono-sm" style={{ color: "var(--k-text-muted)" }}>
                    {incident.fault_class}
                  </span>{" "}
                  <span>{faultName(incident.fault_class, incident.fault_name)}</span>
                </>
              ) : (
                <span>No fault class</span>
              )}
            </span>
            <span
              className="k-mono-sm k-faint"
              style={{ display: "block", marginTop: 2, overflowWrap: "anywhere" }}
            >
              {appName} · {incident.incident_id}
              {incident.service ? ` · ${incident.service}` : ""}
              {detectedUtc ? ` · ${detectedUtc}` : ""}
            </span>
          </span>
          <span
            style={{
              display: "inline-flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: "var(--k-space-2)",
            }}
          >
            <StatePill status={incident.status} />
            <span
              className="k-xs"
              style={{
                whiteSpace: "nowrap",
                fontWeight: selected ? 600 : 400,
                color: selected ? "var(--k-accent-cyan)" : "var(--k-text-muted)",
              }}
            >
              {selected ? "Inspecting" : "Inspect"}
            </span>
            <span className="k-mono-sm k-faint k-num" style={{ whiteSpace: "nowrap" }}>
              {dur}
            </span>
          </span>
        </span>
      </button>
    </li>
  );
}

export function IncidentStream({
  incidents,
  selectedId,
  onSelect,
  events,
  loading = false,
  loaded = true,
  error = "",
  lastReceivedAt = "",
  onRetry,
  maxVisible = 8,
  appFilter = ALL_APPS,
  loadedTotal,
  onShowAllApps,
}: {
  incidents: IncidentSummary[];
  selectedId: string;
  onSelect: (id: string) => void;
  events: LoopEvent[];
  /** True until the first list arrives. An empty list before then is not
   *  "no incidents", and drawing that empty state flashed on every load. */
  loading?: boolean;
  /** False until at least one list response succeeds. */
  loaded?: boolean;
  error?: string;
  lastReceivedAt?: string;
  onRetry?: () => void;
  /** Maximum rows rendered on the dashboard AFTER filtering & active priority. */
  maxVisible?: number;
  appFilter?: string;
  /** Unfiltered recent window count returned by `/v1/incidents` before filtering. */
  loadedTotal?: number;
  onShowAllApps?: () => void;
}) {
  const { active, past } = partitionIncidents(incidents);
  const shownActive = active.slice(0, maxVisible);
  const remaining = Math.max(0, maxVisible - shownActive.length);
  const shownPast = past.slice(0, remaining);
  const shownCount = shownActive.length + shownPast.length;
  const awaitingCount = active.filter(
    (i) => i.status === "AWAITING_APPROVAL",
  ).length;
  const appLabel = projectLabelFor(appFilter);
  const filteredEmpty =
    loaded && incidents.length === 0 && appFilter !== ALL_APPS;
  const firstLoadFailed = !loaded && Boolean(error);
  const stale = loaded && Boolean(error);

  return (
    <section aria-labelledby="stream-heading" aria-busy={loading && !error}>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "baseline",
          justifyContent: "space-between",
          gap: "var(--k-space-2)",
          marginBottom: "var(--k-space-3)",
        }}
      >
        <h2 id="stream-heading">Incidents</h2>
        {loaded && loadedTotal !== undefined && loadedTotal > 0 && (
          <p className="k-xs k-faint" style={{ margin: 0 }}>
            Showing {shownCount} of {incidents.length} in {appLabel}
            {loadedTotal > incidents.length
              ? ` (from ${loadedTotal} newest loaded${loadedTotal >= RECENT_INCIDENTS_WINDOW ? `, API window ${RECENT_INCIDENTS_WINDOW}` : ""})`
              : loadedTotal >= RECENT_INCIDENTS_WINDOW
                ? ` (API recent window limit: ${RECENT_INCIDENTS_WINDOW})`
                : ""}
          </p>
        )}
      </div>

      {stale && (
        <div
          role="alert"
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "var(--k-space-2)",
            marginBottom: "var(--k-space-3)",
            padding: "var(--k-space-2) var(--k-space-3)",
            borderRadius: "var(--k-radius-sm)",
            border: "1px solid var(--k-risk-med)",
            background: "var(--k-risk-med-bg)",
          }}
        >
          <p className="k-xs" style={{ margin: 0, color: "var(--k-risk-med)" }}>
            Retained incident list · captured {formatSnapshotAge(lastReceivedAt)} · Scope: {appLabel} ({incidents.length} loaded). {error}
          </p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="k-xs"
              style={{
                minHeight: 32,
                padding: "0 10px",
                borderRadius: "var(--k-radius-sm)",
                border: "1px solid var(--k-risk-med)",
                background: "var(--k-surface)",
                color: "var(--k-text)",
              }}
            >
              Retry now
            </button>
          )}
        </div>
      )}

      {firstLoadFailed ? (
        <div
          role="alert"
          style={{
            padding: "var(--k-space-3)",
            borderRadius: "var(--k-radius-sm)",
            border: "1px solid var(--k-risk-high)",
            background: "var(--k-risk-high-bg)",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "var(--k-space-2)",
          }}
        >
          <p className="k-sm" style={{ margin: 0, color: "var(--k-risk-high)" }}>
            {error} Retrying automatically.
          </p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="k-sm"
              style={{
                minHeight: 36,
                padding: "0 var(--k-space-3)",
                borderRadius: "var(--k-radius-sm)",
                border: "1px solid var(--k-risk-high)",
                background: "var(--k-surface)",
                color: "var(--k-text)",
              }}
            >
              Retry now
            </button>
          )}
        </div>
      ) : loading ? (
        // §8 Loading: a skeleton block the height of one row, never a spinner.
        <div
          data-testid="incidents-skeleton"
          style={{
            height: 64,
            borderRadius: "var(--k-radius-sm)",
            background: "var(--k-surface-raised)",
          }}
        />
      ) : filteredEmpty ? (
        <div
          style={{
            padding: "var(--k-space-3)",
            borderRadius: "var(--k-radius-sm)",
            border: "1px dashed var(--k-border)",
          }}
        >
          <p className="k-sm k-muted" style={{ margin: 0 }}>
            No active or completed incidents for {appLabel} in the{" "}
            {loadedTotal ?? 0} recent loaded runs.
          </p>
          {onShowAllApps && (
            <button
              type="button"
              onClick={onShowAllApps}
              className="k-sm"
              style={{
                marginTop: "var(--k-space-2)",
                minHeight: 40,
                padding: "0 var(--k-space-3)",
                borderRadius: "var(--k-radius-md)",
                border: "1px solid var(--k-border-strong)",
                background: "transparent",
                color: "var(--k-text)",
              }}
            >
              Show All Apps
            </button>
          )}
        </div>
      ) : incidents.length === 0 ? (
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--k-space-2)" }}>
          <h3 className="k-sm" style={{ margin: 0 }}>
            Active incidents (0)
          </h3>
          {/* Decoration only (§7.12 A): the sentence carries the meaning. */}
          <pre
            aria-hidden="true"
            className="k-ascii-art"
            style={{ marginBottom: "var(--k-space-1)" }}
          >
            {ICOSAHEDRON}
          </pre>
          <p className="k-sm k-muted" style={{ margin: 0 }}>
            No incidents. Kavach is watching one project and has run no loop yet.
          </p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--k-space-3)" }}>
          <div>
            <div
              style={{
                display: "flex",
                alignItems: "baseline",
                justifyContent: "space-between",
                gap: "var(--k-space-2)",
                margin: "0 0 var(--k-space-2)",
              }}
            >
              <h3 className="k-sm" style={{ margin: 0 }}>
                Active incidents ({active.length}
                {awaitingCount > 0 ? ` · ${awaitingCount} awaiting approval` : ""})
              </h3>
            </div>
            {shownActive.length > 0 ? (
              <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
                {shownActive.map((incident) => (
                  <IncidentRow
                    key={incident.incident_id}
                    incident={incident}
                    selected={incident.incident_id === selectedId}
                    events={events}
                    onSelect={onSelect}
                  />
                ))}
              </ul>
            ) : (
              <p className="k-xs k-faint" style={{ margin: 0 }}>
                No active incidents needing attention
                {appFilter !== ALL_APPS ? ` for ${appLabel}` : ""}.
              </p>
            )}
          </div>

          <div
            style={{
              paddingTop: "var(--k-space-3)",
              borderTop: "1px solid var(--k-border-subtle)",
            }}
          >
            <h3 className="k-sm k-muted" style={{ margin: "0 0 var(--k-space-2)" }}>
              Past activity ({past.length})
            </h3>
            {shownPast.length > 0 ? (
              <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
                {shownPast.map((incident) => (
                  <IncidentRow
                    key={incident.incident_id}
                    incident={incident}
                    selected={incident.incident_id === selectedId}
                    events={events}
                    onSelect={onSelect}
                  />
                ))}
              </ul>
            ) : (
              <p className="k-xs k-faint" style={{ margin: 0 }}>
                {active.length >= maxVisible
                  ? "Past activity is omitted while active incidents fill the dashboard view."
                  : "No completed incidents in this view."}
              </p>
            )}
          </div>
        </div>
      )}

      {loaded && (
        <nav
          aria-label="Past activity destinations"
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "6px var(--k-space-4)",
            marginTop: "var(--k-space-3)",
            paddingTop: "var(--k-space-2)",
            borderTop: "1px solid var(--k-border-subtle)",
          }}
        >
          <span className="k-xs">
            <Link href="/history" style={{ fontWeight: 500 }}>
              Open the full history
            </Link>
            <span className="k-faint"> · all stored runs (global)</span>
          </span>
          <span className="k-xs">
            <Link href="/logs" style={{ fontWeight: 500 }}>
              Operational logs (global)
            </Link>
            <span className="k-faint"> · control-plane &amp; target logs</span>
          </span>
        </nav>
      )}
    </section>
  );
}

export function HistoryTable({
  incidents,
  title = "History",
  subtitle,
  linkIds = false,
}: {
  incidents: IncidentSummary[];
  title?: string;
  subtitle?: string;
  /** Each ID opens that incident on the operations screen. */
  linkIds?: boolean;
}) {
  if (incidents.length === 0) return null;
  // Bars scale to the longest FINISHED incident; open ones are not drawn (§7.12 B).
  const longest = Math.max(
    0,
    ...incidents.map((i) => seconds(i.detected_at, i.resolved_at) ?? 0),
  );
  return (
    <section aria-labelledby="history-heading" style={{ marginTop: "var(--k-space-4)", minWidth: 0 }}>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "baseline",
          justifyContent: "space-between",
          gap: "var(--k-space-2)",
          marginBottom: "var(--k-space-3)",
        }}
      >
        <h2 id="history-heading" style={{ margin: 0 }}>
          {title}
        </h2>
        {subtitle && (
          <p className="k-xs k-muted" style={{ margin: 0 }}>
            {subtitle}
          </p>
        )}
      </div>
      <div
        className="k-scroll-x"
        style={{
          border: "1px solid var(--k-border)",
          borderRadius: "var(--k-radius-md)",
          background: "var(--k-surface)",
        }}
      >
        <table
          className="k-sm k-data-table"
          style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}
        >
          <caption className="k-sr-only">
            Stored incidents, newest first.
          </caption>
          <thead>
            <tr className="k-xs k-faint k-table-head-row">
              <th scope="col">Incident</th>
              <th scope="col">App</th>
              <th scope="col">Fault</th>
              <th scope="col">Service</th>
              <th scope="col">Detected (UTC)</th>
              <th scope="col">Duration</th>
              <th scope="col">Status</th>
              <th scope="col">Outcome</th>
            </tr>
          </thead>
          <tbody className="k-mono-sm">
            {incidents.map((incident) => {
              const s = seconds(incident.detected_at, incident.resolved_at);
              const faultLabel = incident.fault_class
                ? `${incident.fault_class} · ${faultName(incident.fault_class, incident.fault_name)}`
                : "No fault class";
              return (
                <tr key={incident.incident_id} className="k-table-row">
                  <td style={{ whiteSpace: "nowrap" }}>
                    {linkIds ? (
                      <Link
                        href={`/?incident=${encodeURIComponent(incident.incident_id)}`}
                        className="k-table-id-link"
                      >
                        {incident.incident_id}
                      </Link>
                    ) : (
                      incident.incident_id
                    )}
                  </td>
                  <td style={{ fontFamily: "var(--k-font-sans)", whiteSpace: "nowrap" }}>
                    <span className="k-pill-tag k-xs">{projectLabelFor(incident.project)}</span>
                  </td>
                  <td style={{ fontFamily: "var(--k-font-sans)", minWidth: 160 }}>
                    {incident.fault_class ? faultLabel : "—"}
                  </td>
                  <td>{incident.service ?? "—"}</td>
                  <td style={{ whiteSpace: "nowrap" }} title={incident.detected_at || undefined}>
                    {incident.detected_at.slice(11, 19) || "—"}
                  </td>
                  <td style={{ whiteSpace: "nowrap" }}>
                    {/* "—", not "open": `resolved_at` is set only on RESOLVED
                        (loop.py), so an empty one also means NO_FAULT, APPROVED
                        or ESCALATED, all finished. The status pill says which. */}
                    {s === null ? (
                      "—"
                    ) : (
                      <>
                        <span aria-hidden="true" className="k-muted k-ascii-bar">
                          {bar(s, longest)}
                        </span>{" "}
                        {duration(incident.detected_at, incident.resolved_at)}
                      </>
                    )}
                  </td>
                  <td>
                    <StatePill status={incident.status} />
                  </td>
                  <td
                    className="k-sm k-muted"
                    style={{
                      fontFamily: "var(--k-font-sans)",
                      minWidth: 220,
                      overflowWrap: "anywhere",
                    }}
                  >
                    {incident.outcome || "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {longest > 0 && (
        <p className="k-xs k-faint" style={{ margin: "var(--k-space-2) 0 0" }}>
          Duration bars scale to the longest finished incident here ({longest}s).
          One cell is {(longest / BAR_CELLS).toFixed(1)}s.
        </p>
      )}
    </section>
  );
}
