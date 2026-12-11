/**
 * Traces — Execution Waterfall Workspace (ADR 0029 & Phase 6 Concept C).
 *
 * Inspects stored timeline events per run (`lib/stats.ts` & `lib/metricsView.ts`)
 * with an inline execution waterfall, preserved mandatory ASCII stage breakdown,
 * Jaeger span link, request ordering, and stale-data recovery notices.
 */

"use client";

import { useEffect, useState } from "react";

import { ExecutionWaterfall } from "@/components/traces/ExecutionWaterfall";
import { Button } from "@/components/ui/controls";
import { Icon, type IconName } from "@/components/ui/Icon";
import {
  Empty,
  Page,
  RetainedNotice,
  Section,
  Unreachable,
  UNREACHABLE,
} from "@/components/ui/Page";
import { StatePill } from "@/components/ui/pills";
import { api, type Incident } from "@/lib/api";
import { BAR_CELLS, bar, seconds } from "@/lib/ascii";
import { projectLabelFor } from "@/lib/dashboard";
import { faultName } from "@/lib/faults";
import { usePolled, useStoredEventsState, useSystem } from "@/lib/live";
import {
  approvedFrom,
  duration,
  runSeconds,
  runSummary,
  stageTimings,
  tookLabel,
} from "@/lib/stats";

const JAEGER_BASE = process.env.NEXT_PUBLIC_KAVACH_JAEGER ?? "http://localhost:16686";

/** Jaeger's own deep link, by the span attribute `telemetry.py` sets. */
const traceUrl = (incidentId: string): string =>
  `${JAEGER_BASE}/search?service=kavach-control-plane` +
  `&tags=${encodeURIComponent(JSON.stringify({ "kavach.incident_id": incidentId }))}`;

const RESULT: Record<string, { icon: IconName; colour: string }> = {
  ok: { icon: "check", colour: "var(--k-risk-low)" },
  failed: { icon: "cross", colour: "var(--k-risk-high)" },
  info: { icon: "info", colour: "var(--k-text-muted)" },
  started: { icon: "pending", colour: "var(--k-text-muted)" },
};

const loadRuns = () => api.GET("/v1/incidents", { params: { query: { limit: 100 } } });

export default function TracesPage() {
  const { system } = useSystem();
  const runs = usePolled(loadRuns, 30_000);
  const [picked, setPicked] = useState("");
  const matchedRun = picked
    ? (runs.data?.find((r) => r.incident_id === picked) ?? null)
    : (runs.data?.[0] ?? null);
  const id = picked || runs.data?.[0]?.incident_id || "";
  const [pickedDetail, setPickedDetail] = useState<Incident | null>(null);
  const [pickedLoadingId, setPickedLoadingId] = useState("");

  useEffect(() => {
    if (!picked || runs.data === null || matchedRun) {
      setPickedLoadingId("");
      return undefined;
    }
    const controller =
      typeof AbortController !== "undefined" ? new AbortController() : null;
    let cancelled = false;
    setPickedLoadingId(picked);

    api
      .GET("/v1/incidents/{incident_id}", {
        params: { path: { incident_id: picked } },
        signal: controller?.signal,
      })
      .then(
        (res) => {
          if (cancelled) return;
          if (res.data && res.data.incident_id === picked) {
            setPickedDetail(res.data);
          }
        },
        () => {
          // Non-fatal: summary strip omits project/status when metadata is unavailable.
        },
      )
      .finally(() => {
        if (!cancelled) setPickedLoadingId("");
      });

    return () => {
      cancelled = true;
      controller?.abort();
    };
  }, [picked, runs.data, matchedRun]);

  const activeRun =
    matchedRun ?? (picked && pickedDetail?.incident_id === picked ? pickedDetail : null);
  const outOfWindowLoading = Boolean(picked && !activeRun && pickedLoadingId === picked);
  const eventsState = useStoredEventsState(id);
  const stages = stageTimings(eventsState.events);
  const total = runSeconds(eventsState.events);
  const summary = runSummary(eventsState.events);
  const parent = approvedFrom(eventsState.events);

  const firstFail =
    (runs.failed && runs.data === null) ||
    (eventsState.failed && !eventsState.stale);
  const retryFailed = (): void => {
    if (runs.failed || runs.data === null) runs.refresh();
    if (eventsState.failed) eventsState.refresh();
  };

  return (
    <Page
      system={system}
      current="/traces"
      title="Traces"
      intro="Stage-by-stage timing derived strictly from each incident's stored execution timeline. Open a run in Jaeger for distributed OpenTelemetry child spans."
    >
      <Unreachable message={firstFail ? UNREACHABLE : ""} onRetry={retryFailed} />
      {runs.stale && runs.data !== null && (
        <RetainedNotice
          ageIso={runs.lastReceivedAt}
          scope={`newest 100 stored runs across all apps (${runs.data.length} loaded)`}
          detail="Latest `/v1/incidents` refresh failed."
          onRetry={runs.refresh}
        />
      )}
      {eventsState.stale && id && (
        <RetainedNotice
          ageIso={eventsState.lastReceivedAt}
          scope={`stored stage timings for ${id} (${stages.length} stages)`}
          detail="Latest `/v1/incidents/{id}/events` refresh failed."
          onRetry={eventsState.refresh}
        />
      )}

      <div className="k-traces-grid">
        <Section title="Runs" hint="Newest 100 stored runs across all apps. Select a run to inspect stage timings.">
          {runs.data === null && runs.loading && !runs.failed ? (
            <Empty>Loading recent runs…</Empty>
          ) : runs.data === null ? (
            <Empty>Runs unavailable while the control plane is unreachable.</Empty>
          ) : runs.data.length === 0 ? (
            <Empty>No runs yet (searched newest 100 runs across all apps). Start one from the operations screen.</Empty>
          ) : (
            <ul
              className="k-scroll k-traces-runs"
              style={{ listStyle: "none", margin: 0, padding: 0 }}
            >
              {runs.data.map((r) => {
                const active = r.incident_id === id;
                const dur = seconds(r.detected_at, r.resolved_at);
                return (
                  <li key={r.incident_id}>
                    <button
                      type="button"
                      onClick={() => setPicked(r.incident_id)}
                      aria-current={active ? "true" : undefined}
                      className="k-trace-run-btn"
                      data-active={active ? "true" : undefined}
                    >
                      <span style={{ minWidth: 0 }}>
                        <span className="k-sm" style={{ display: "block", fontWeight: 500, overflowWrap: "anywhere" }}>
                          {r.fault_class
                            ? `${r.fault_class} ${faultName(r.fault_class, r.fault_name)}`
                            : "No fault class"}
                        </span>
                        <span className="k-mono-sm k-faint k-trace-run-meta">
                          <span>{r.incident_id}</span>
                          <span>· {projectLabelFor(r.project)}</span>
                          {dur !== null && <span>· {dur}s</span>}
                        </span>
                      </span>
                      <StatePill status={r.status} />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Section>

        <Section
          title={id ? `Stages of ${id}` : "Stages"}
          hint="Each stage spans its first to last recorded event line; single-event stages report — because duration is unmeasured. Bars scale to the whole run."
          right={
            id ? (
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--k-space-2)" }}>
                <Button
                  variant="secondary"
                  loading={eventsState.loading}
                  onClick={eventsState.refresh}
                >
                  {eventsState.loading ? "Refreshing…" : "Refresh stages"}
                </Button>
                <a
                  href={traceUrl(id)}
                  target="_blank"
                  rel="noreferrer"
                  className="k-btn k-btn-secondary k-sm"
                >
                  <span>Open in Jaeger</span>
                </a>
              </div>
            ) : undefined
          }
        >
          {id && (
            <div className="k-card k-trace-summary-strip" style={{ marginBottom: "var(--k-space-3)" }}>
              <div style={{ minWidth: 0 }}>
                <span className="k-xs k-faint" style={{ display: "block" }}>
                  Selected incident
                </span>
                <span className="k-mono-sm" style={{ fontWeight: 600 }}>
                  {activeRun ? activeRun.incident_id : id}
                </span>
                {activeRun ? (
                  <span className="k-xs k-muted"> · {projectLabelFor(activeRun.project)}</span>
                ) : (
                  <span className="k-xs k-muted">
                    {outOfWindowLoading
                      ? " · Loading run metadata…"
                      : " · Metadata outside loaded 100-run window"}
                  </span>
                )}
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "var(--k-space-2)", flexWrap: "wrap" }}>
                <span className="k-pill-tag k-mono-sm k-num">
                  {stages.length} stage{stages.length === 1 ? "" : "s"}
                </span>
                {activeRun && <StatePill status={activeRun.status} />}
              </div>
            </div>
          )}

          {eventsState.loading && stages.length === 0 ? (
            <Empty>Loading stored events for {id}…</Empty>
          ) : eventsState.failed && !eventsState.stale ? (
            <Empty>Could not load stored events for {id} while the API is unreachable.</Empty>
          ) : stages.length === 0 ? (
            <Empty>
              No stored events for this run. Events are stored since 2026-11-13, so an
              older run has only its Jaeger trace.
            </Empty>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "var(--k-space-3)" }}>
              {parent && (
                <div className="k-card" style={{ padding: "var(--k-space-2) var(--k-space-3)" }}>
                  <p className="k-sm" style={{ margin: 0 }}>
                    Carries out the repair approved on{" "}
                    <button
                      type="button"
                      onClick={() => setPicked(parent)}
                      className="k-mono-sm"
                      style={{
                        background: "none",
                        border: 0,
                        padding: 0,
                        minHeight: 40,
                        color: "var(--k-accent-cyan)",
                        textDecoration: "underline",
                        cursor: "pointer",
                      }}
                    >
                      {parent}
                    </button>
                    , which made the diagnosis.
                  </p>
                </div>
              )}

              <ExecutionWaterfall
                stages={stages}
                events={eventsState.events}
                totalS={total}
              />

              <div
                className="k-scroll-x"
                style={{
                  border: "1px solid var(--k-border)",
                  borderRadius: "var(--k-radius-md)",
                  background: "var(--k-surface)",
                }}
              >
                <table className="k-sm k-data-table" style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
                  <caption className="k-sr-only">Each stage of the run, its start, length and result.</caption>
                  <thead>
                    <tr className="k-xs k-faint k-table-head-row">
                      <th scope="col">Stage</th>
                      <th scope="col">Starts at</th>
                      <th scope="col">Took</th>
                      <th scope="col">Result</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stages.map((s) => {
                      const look = RESULT[s.status] ?? RESULT.info!;
                      return (
                        <tr key={s.stage} className="k-table-row">
                          <td className="k-mono">{s.stage}</td>
                          <td className="k-mono-sm k-num">+{s.offsetS.toFixed(1)}s</td>
                          <td className="k-mono-sm k-num" style={{ whiteSpace: "nowrap" }}>
                            {/* Data-bound ASCII (§7.12 B): the number beside it is the fact. */}
                            <span aria-hidden="true" className="k-muted k-ascii-bar">
                              {bar(s.tookS, total ?? 0)}
                            </span>{" "}
                            {tookLabel(s)}
                          </td>
                          <td style={{ whiteSpace: "nowrap" }}>
                            <span style={{ color: look.colour, display: "inline-flex", gap: 6, alignItems: "center" }}>
                              <Icon name={look.icon} />
                              {s.status}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {total !== null && total > 0 && (
                <p className="k-xs k-faint" style={{ margin: 0 }}>
                  Whole run {total.toFixed(1)}s. One cell is {(total / BAR_CELLS).toFixed(1)}s.
                </p>
              )}

              {(summary.decisionS !== null || summary.llmS !== null || summary.appS !== null) && (
                <p className="k-sm k-num k-muted" style={{ margin: 0 }}>
                  {[
                    summary.decisionS !== null && `Diagnosis to safety-gate decision: ${duration(summary.decisionS)}`,
                    summary.llmS !== null && `RCA (evidence + LLM): ${duration(summary.llmS)}`,
                    summary.appS !== null && `Asking the app (detect + verify): ${duration(summary.appS)}`,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              )}

              {eventsState.events.length > 0 && (
                <details className="k-card" style={{ padding: "var(--k-space-2) var(--k-space-3)" }}>
                  <summary className="k-xs k-muted" style={{ cursor: "pointer", minHeight: 24 }}>
                    Raw recorded timeline events ({eventsState.events.length})
                  </summary>
                  <ul className="k-mono-sm" style={{ margin: "8px 0 0", padding: 0, listStyle: "none", display: "grid", gap: 4 }}>
                    {eventsState.events.map((ev) => (
                      <li key={`${ev.seq}-${ev.at}`} className="k-xs k-muted" style={{ overflowWrap: "anywhere" }}>
                        <span className="k-faint">#{ev.seq} {ev.at.slice(11, 23)}</span>{" "}
                        <span style={{ color: "var(--k-text)" }}>[{ev.stage}]</span>{" "}
                        <span>({ev.status})</span> {ev.message}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </div>
          )}
        </Section>
      </div>
    </Page>
  );
}
