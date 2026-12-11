/**
 * Metrics — Observability Analytics Dashboard (ADR 0029 & Phase 6 Concept C).
 *
 * Primary analytics route combining lightweight inline SVG visualizations
 * with exact backend tabular readouts across Fleet outcomes, Fault-class
 * breakdowns, AI validator utilization, Latency comparisons, Safety gate
 * alerts, and Service health — strictly avoiding synthetic trends or `null -> 0`.
 */

"use client";

import {
  FaultClassBarChart,
  LatencyComparisonChart,
  OutcomeDistributionBar,
  RepairSuccessRing,
  ValidatorSplitChart,
} from "@/components/metrics/MetricsCharts";
import { SystemHealth } from "@/components/safety/SystemHealth";
import { Icon, type IconName } from "@/components/ui/Icon";
import {
  Empty,
  Page,
  RetainedNotice,
  Section,
  Unreachable,
  UNREACHABLE,
} from "@/components/ui/Page";
import { sentence } from "@/components/ui/pills";
import { api } from "@/lib/api";
import { faultName } from "@/lib/faults";
import { usePolled, useSystem } from "@/lib/live";
import {
  computeFleetBreakdown,
  computeLatencyComparisons,
  computeValidatorStats,
} from "@/lib/metricsView";
import { byFaultClass } from "@/lib/stats";

const GRAFANA_BASE = process.env.NEXT_PUBLIC_KAVACH_GRAFANA ?? "http://localhost:3002";

const SEVERITY: Record<string, { colour: string; icon: IconName }> = {
  critical: { colour: "var(--k-state-escalated)", icon: "shield-x" },
  warning: { colour: "var(--k-risk-med)", icon: "shield-alert" },
  info: { colour: "var(--k-text-muted)", icon: "info" },
};

const loadFleet = (signal?: AbortSignal) => api.GET("/v1/metrics", { signal });
const loadIncidents = (signal?: AbortSignal) =>
  api.GET("/v1/incidents", { params: { query: { limit: 1000 } }, signal });
const loadAlerts = (signal?: AbortSignal) => api.GET("/v1/alerts", { signal });
const loadCalls = (signal?: AbortSignal) =>
  api.GET("/v1/llm-calls", { params: { query: { limit: 200 } }, signal });

function KpiStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="k-sunken k-metrics-kpi-cell">
      <div className="k-mono-metric k-num">{value}</div>
      <div className="k-xs k-faint">{label}</div>
    </div>
  );
}

const secs = (s: number | null | undefined): string =>
  s === null || s === undefined || !Number.isFinite(s) ? "—" : `${s.toFixed(1)}s`;

export default function MetricsPage() {
  const { system, error, stale: sysStale, lastReceivedAt: sysAt, refresh: refreshSystem } = useSystem();
  const fleet = usePolled(loadFleet, 10_000);
  const incidents = usePolled(loadIncidents, 30_000);
  const alerts = usePolled(loadAlerts, 10_000);
  const calls = usePolled(loadCalls, 30_000);

  const f = fleet.data;
  const classes = byFaultClass(incidents.data ?? []);
  const llm = calls.data ?? [];

  const fleetBreakdown = computeFleetBreakdown(f);
  const validatorStats = computeValidatorStats(llm);
  const latencyEntries = computeLatencyComparisons(f, classes, validatorStats);

  const anyFirstFail =
    (fleet.failed && fleet.data === null) ||
    (incidents.failed && incidents.data === null) ||
    (alerts.failed && alerts.data === null) ||
    (calls.failed && calls.data === null);

  const retryAll = (): void => {
    refreshSystem();
    fleet.refresh();
    incidents.refresh();
    alerts.refresh();
    calls.refresh();
  };

  return (
    <Page
      system={system}
      current="/metrics"
      title="Metrics"
      intro="Global analytics across stored incidents, deterministic validator decisions, measured latencies, active safety gate alerts, and live service probes."
    >
      <Unreachable message={anyFirstFail ? UNREACHABLE : ""} onRetry={retryAll} />

      <Section
        title="Fleet"
        hint="Global stored fleet scope across all monitored applications. Repair success counts only repairs that ran; MTTR is the mean over resolved incidents."
      >
        {fleet.stale && f && (
          <RetainedNotice
            ageIso={fleet.lastReceivedAt}
            scope="global stored fleet metrics across all apps"
            detail="Latest `/v1/metrics` refresh failed."
            onRetry={fleet.refresh}
          />
        )}
        {!f && fleet.loading && !fleet.failed ? (
          <Empty>Loading fleet figures…</Empty>
        ) : !f ? (
          <Empty>Fleet figures unavailable while the control plane is unreachable.</Empty>
        ) : !f.available ? (
          <Empty>No incident store, so there is nothing to count. These need persisted history.</Empty>
        ) : (
          <div className="k-metrics-fleet-grid">
            <div className="k-card k-metrics-fleet-primary">
              <RepairSuccessRing
                breakdown={fleetBreakdown}
                resolvedCount={f.resolved}
                escalatedCount={f.escalated}
              />
              <OutcomeDistributionBar breakdown={fleetBreakdown} />
            </div>

            <div className="k-card k-metrics-kpi-grid">
              <KpiStat label="Incidents" value={String(f.incidents)} />
              <KpiStat label="Healed" value={String(f.resolved)} />
              <KpiStat label="Escalated" value={String(f.escalated)} />
              <KpiStat label="Awaiting approval" value={String(f.awaiting)} />
              <KpiStat
                label="Repair success"
                value={
                  fleetBreakdown.repairSuccessPct === null
                    ? "—"
                    : `${fleetBreakdown.repairSuccessPct}%`
                }
              />
              <KpiStat label="MTTR" value={secs(f.mttr_seconds)} />
            </div>
          </div>
        )}
      </Section>

      <Section
        title="By fault class"
        hint="Derived from the newest 1,000 stored incidents across all apps. An approved heal counts as the parked parent plan plus its resolved follow-up run."
        right={
          <a href={`${GRAFANA_BASE}/d/kavach-overview`} target="_blank" rel="noreferrer" className="k-sm">
            History over time in Grafana
          </a>
        }
      >
        {incidents.stale && incidents.data !== null && (
          <RetainedNotice
            ageIso={incidents.lastReceivedAt}
            scope={`per-class breakdown derived from ${incidents.data.length} newest stored incidents across all apps`}
            detail="Latest `/v1/incidents` refresh failed."
            onRetry={incidents.refresh}
          />
        )}
        {incidents.data === null && incidents.loading && !incidents.failed ? (
          <Empty>Loading fault-class breakdown…</Empty>
        ) : incidents.data === null ? (
          <Empty>Fault-class breakdown unavailable while the control plane is unreachable.</Empty>
        ) : classes.length === 0 ? (
          <Empty>No incidents yet (searched newest 1000 stored runs).</Empty>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "var(--k-space-3)" }}>
            <FaultClassBarChart classes={classes} />

            <div
              className="k-scroll-x"
              style={{
                border: "1px solid var(--k-border)",
                borderRadius: "var(--k-radius-md)",
                background: "var(--k-surface)",
              }}
            >
              <table className="k-sm k-data-table" style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
                <caption className="k-sr-only">Incidents and outcomes per fault class.</caption>
                <thead>
                  <tr className="k-xs k-faint k-table-head-row">
                    <th scope="col">Class</th>
                    <th scope="col">Fault</th>
                    <th scope="col">Incidents</th>
                    <th scope="col">Healed</th>
                    <th scope="col">Approved</th>
                    <th scope="col">Escalated</th>
                    <th scope="col">Median MTTR</th>
                  </tr>
                </thead>
                <tbody className="k-num">
                  {classes.map((c) => (
                    <tr key={c.faultClass} className="k-table-row">
                      <td className="k-mono">{c.faultClass}</td>
                      <td>{c.faultClass === "none" ? "No fault class" : faultName(c.faultClass)}</td>
                      <td>{c.incidents}</td>
                      <td>{c.resolved}</td>
                      <td>{c.approved}</td>
                      <td>{c.escalated}</td>
                      <td className="k-mono">{secs(c.medianMttrS)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Section>

      <Section
        title="AI calls"
        hint="Newest 200 LLM diagnoses and deterministic validator verdicts across all apps. Confident diagnoses rejected by the validator confirm gate enforcement. Raw generations are omitted."
      >
        {calls.stale && calls.data !== null && (
          <RetainedNotice
            ageIso={calls.lastReceivedAt}
            scope={`newest 200 LLM diagnoses across all apps (${llm.length} loaded)`}
            detail="Latest `/v1/llm-calls` refresh failed."
            onRetry={calls.refresh}
          />
        )}
        {calls.data === null && calls.loading && !calls.failed ? (
          <Empty>Loading AI call ledger…</Empty>
        ) : calls.data === null ? (
          <Empty>AI call ledger unavailable while the control plane is unreachable.</Empty>
        ) : llm.length === 0 ? (
          <Empty>No LLM diagnosis yet. RCA runs only after detection finds a fault.</Empty>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "var(--k-space-3)" }}>
            <div className="k-card k-metrics-kpi-grid">
              <KpiStat label="Diagnoses" value={String(validatorStats.total)} />
              <KpiStat label="Accepted" value={String(validatorStats.accepted)} />
              <KpiStat label="Refused by validator" value={String(validatorStats.refused)} />
              <KpiStat label="Median latency" value={secs(validatorStats.medianLatencyS)} />
              <KpiStat label="Tokens, all calls" value={validatorStats.totalTokens.toLocaleString("en-GB")} />
            </div>

            <ValidatorSplitChart stats={validatorStats} />

            <div
              className="k-scroll k-scroll-x"
              style={{
                maxHeight: 420,
                border: "1px solid var(--k-border)",
                borderRadius: "var(--k-radius-md)",
                background: "var(--k-surface)",
              }}
            >
              <table className="k-sm k-data-table" style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
                <caption className="k-sr-only">LLM diagnoses, newest first.</caption>
                <thead>
                  <tr className="k-xs k-faint k-table-head-row">
                    <th scope="col">Incident</th>
                    <th scope="col">Model</th>
                    <th scope="col">Latency</th>
                    <th scope="col">Tokens in / out</th>
                    <th scope="col">Said</th>
                    <th scope="col">Confidence</th>
                    <th scope="col">Validator</th>
                  </tr>
                </thead>
                <tbody className="k-num">
                  {llm.map((c) => (
                    <tr key={`${c.incident_id}-${c.at}`} className="k-table-row">
                      <td className="k-mono" style={{ whiteSpace: "nowrap" }}>{c.incident_id}</td>
                      <td className="k-mono">{c.model || "—"}</td>
                      <td>{c.latency_s ? `${c.latency_s.toFixed(1)}s` : "—"}</td>
                      <td>
                        {c.prompt_tokens || c.completion_tokens
                          ? `${c.prompt_tokens} / ${c.completion_tokens}`
                          : "—"}
                      </td>
                      <td className="k-mono">
                        {c.error ? (
                          <span style={{ color: "var(--k-state-escalated)" }}>error</span>
                        ) : (
                          (c.fault_class ?? "—")
                        )}
                      </td>
                      <td title="The model's own number, not calibrated">
                        {c.confidence == null ? "—" : `${c.confidence.toFixed(2)}*`}
                      </td>
                      <td style={{ whiteSpace: "nowrap" }}>
                        {c.approved ? (
                          <span style={{ color: "var(--k-state-resolved)", display: "inline-flex", gap: 6, alignItems: "center" }}>
                            <Icon name="check" /> {c.approved_action ?? "accepted"}
                          </span>
                        ) : (
                          <span
                            style={{ color: "var(--k-risk-med)", display: "inline-flex", gap: 6, alignItems: "center" }}
                            title={(c.rejection_reasons ?? []).join("; ") || c.error}
                          >
                            <Icon name="ban" /> refused
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="k-xs k-faint" style={{ margin: 0 }}>
              * The model&apos;s own confidence, not calibrated. It must clear 0.75 to be
              acted on; it is not a probability of being right.
            </p>
          </div>
        )}
      </Section>

      <Section
        title="Latency measurements"
        hint="Direct comparison of recorded repair resolution time and RCA inference latency. Unmeasured series remain blank rather than defaulting to zero."
      >
        <LatencyComparisonChart entries={latencyEntries} />
      </Section>

      <Section
        title="Alerts"
        hint="Rules evaluated over Kavach's own state, most severe first. Absence of active firing alerts never implies that a repair bypasses deterministic gate checks."
      >
        {alerts.stale && alerts.data !== null && (
          <RetainedNotice
            ageIso={alerts.lastReceivedAt}
            scope="safety-gate alerts for configured control plane"
            detail="Latest `/v1/alerts` refresh failed."
            onRetry={alerts.refresh}
          />
        )}
        {alerts.data === null && alerts.loading && !alerts.failed ? (
          <Empty>Checking gate alerts…</Empty>
        ) : alerts.data === null ? (
          <Empty>Gate alerts unavailable while the control plane is unreachable.</Empty>
        ) : alerts.data.length === 0 ? (
          <Empty>
            {alerts.stale
              ? "No alerts were present in the last successful reading. Current alert state is unknown."
              : "No active alerts reported."}
          </Empty>
        ) : (
          <ul
            style={{
              listStyle: "none",
              margin: 0,
              padding: 0,
              display: "grid",
              gridTemplateColumns: "minmax(0, 1fr)",
              gap: "var(--k-space-2)",
            }}
          >
            {alerts.data.map((a) => {
              const look = SEVERITY[a.severity] ?? SEVERITY.info!;
              return (
                <li
                  key={a.id}
                  className="k-card"
                  style={{
                    minWidth: 0,
                    padding: "var(--k-space-3)",
                    borderLeft: `3px solid ${look.colour}`,
                  }}
                >
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--k-space-2)", alignItems: "center" }}>
                    {/* Icon and word, never colour alone (§10); sentence case (§3.2). */}
                    <span className="k-sm" style={{ color: look.colour, display: "inline-flex", gap: 6, alignItems: "center", fontWeight: 600 }}>
                      <Icon name={look.icon} />
                      {sentence(a.severity)}
                    </span>
                    <strong style={{ overflowWrap: "anywhere" }}>{a.title}</strong>
                  </div>
                  <p className="k-sm" style={{ margin: "6px 0 0", overflowWrap: "anywhere" }}>{a.detail}</p>
                  {a.action && (
                    <p className="k-sm k-muted" style={{ margin: "4px 0 0", overflowWrap: "anywhere" }}>Fix: {a.action}</p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      <Section
        title="Service health"
        hint="Configured target probes vs direct control-plane dependencies (/v1/system). Detection reads these same endpoints."
      >
        <div className="k-card">
          <SystemHealth
            system={system}
            error={error}
            stale={sysStale}
            lastReceivedAt={sysAt}
            onRetry={refreshSystem}
          />
        </div>
      </Section>
    </Page>
  );
}
