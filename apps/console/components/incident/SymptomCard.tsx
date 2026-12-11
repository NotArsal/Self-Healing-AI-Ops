/**
 * Observed symptom ("What happened") grounded in `DetectionOut` (`incident.detection`).
 *
 * Leads with the measured symptom narrative, affected service, anomalous signal
 * callout, and expandable detection evidence without duplicating the primary
 * fault title already rendered in `HealingEngine`, while preserving clean
 * conciseness on NO_FAULT runs.
 */

import { Icon } from "../ui/Icon";
import type { Detection, Incident } from "@/lib/api";

const isRetrievalMetric = (source: string, kind: string): boolean =>
  kind === "metric" && /retrieval|ragapp|similarity|chunk/i.test(source);

export function SymptomCard({
  incident,
  detection,
}: {
  incident: Incident | null;
  detection: Detection | null;
}) {
  if (!incident) return null;

  if (!detection) {
    return (
      <section aria-labelledby="symptom-heading" className="k-card k-narrative-card">
        <div className="k-narrative-head">
          <div>
            <p className="k-xs k-faint" style={{ margin: "0 0 2px" }}>
              Observed symptom
            </p>
            <h3 id="symptom-heading" className="k-narrative-title">
              <Icon name="activity" size={15} />
              <span>Detection pending</span>
            </h3>
          </div>
          <span className="k-xs k-pill-tag">Probing</span>
        </div>
        <p className="k-sm k-muted" style={{ margin: 0 }}>
          No detection verdict recorded for {incident.incident_id} yet.
        </p>
      </section>
    );
  }

  const noFault = incident.status === "NO_FAULT" || detection.verdict === "NO_FAULT";
  const insufficient = detection.verdict === "INSUFFICIENT_EVIDENCE";
  const expandSignalsByDefault = !incident.rca;
  const anomalousSignals = detection.evidence.filter((ev) => ev.supports_fault);
  const verdictTone = noFault
    ? "var(--k-risk-low)"
    : insufficient
      ? "var(--k-risk-high)"
      : "var(--k-state-detected)";

  return (
    <section
      aria-labelledby="symptom-heading"
      className="k-card k-narrative-card"
    >
      <div className="k-narrative-head">
        <div style={{ minWidth: 0 }}>
          <p className="k-xs k-faint" style={{ margin: "0 0 2px" }}>
            Observed symptom
          </p>
          <h3 id="symptom-heading" className="k-narrative-title">
            <span style={{ color: verdictTone, display: "inline-flex" }}>
              <Icon name={noFault ? "check" : insufficient ? "cross" : "activity"} size={15} />
            </span>
            <span>What happened</span>
          </h3>
        </div>
        <span
          className="k-mono-sm k-pill-tag"
          style={{
            color: verdictTone,
            borderColor: "var(--k-border-strong)",
          }}
        >
          {detection.verdict}
        </span>
      </div>

      {(detection.service || detection.concluded_at) && (
        <p className="k-xs k-muted" style={{ margin: 0 }}>
          Target service <span className="k-mono-sm">{detection.service || "—"}</span>
          {detection.concluded_at
            ? ` · detected ${detection.concluded_at.slice(11, 19)} UTC`
            : ""}
          {detection.evidence.length > 0
            ? ` · Measured (${detection.evidence.length} signal${detection.evidence.length === 1 ? "" : "s"})`
            : " · Measured"}
        </p>
      )}

      {detection.reasons.length > 0 ? (
        <ul
          className="k-sm"
          style={{ margin: 0, paddingLeft: 18, color: "var(--k-text)" }}
        >
          {detection.reasons.map((reason) => (
            <li key={reason} style={{ overflowWrap: "anywhere" }}>
              {reason}
            </li>
          ))}
        </ul>
      ) : (
        <p className="k-sm k-muted" style={{ margin: 0 }}>
          {noFault
            ? incident.outcome || "All detection checks stayed within healthy bounds."
            : "No detection reason strings recorded."}
        </p>
      )}

      {!expandSignalsByDefault && anomalousSignals.length > 0 && (
        <div className="k-sunken k-signal-callout">
          <span className="k-xs k-faint">Key measured signal</span>
          {anomalousSignals.slice(0, 2).map((sig, i) => (
            <div key={`${sig.source}-${i}`} className="k-signal-callout-row">
              <span className="k-mono-sm" style={{ overflowWrap: "anywhere" }}>
                {sig.source}
              </span>
              <span className="k-mono-sm k-num" style={{ color: "var(--k-state-detected)", fontWeight: 600 }}>
                {sig.value}
                {sig.expected ? ` (expected ${sig.expected})` : ""}
              </span>
            </div>
          ))}
        </div>
      )}

      {detection.evidence.length > 0 && (
        <details open={expandSignalsByDefault}>
          <summary className="k-xs k-muted" style={{ cursor: "pointer", minHeight: 24 }}>
            Detection signals ({detection.evidence.length})
          </summary>
          <ul
            style={{
              listStyle: "none",
              margin: "6px 0 0",
              padding: 0,
              display: "flex",
              flexDirection: "column",
              gap: 6,
            }}
          >
            {detection.evidence.map((ev, index) => (
              <li
                key={`${ev.kind}-${ev.source}-${index}`}
                className="k-sunken"
                style={{
                  padding: "6px 8px",
                  minWidth: 0,
                  borderLeft: ev.supports_fault
                    ? "2px solid var(--k-state-detected)"
                    : "2px solid transparent",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    gap: "4px 8px",
                  }}
                >
                  <span className="k-mono-sm" style={{ overflowWrap: "anywhere" }}>
                    {ev.source}
                  </span>
                  <span
                    className="k-xs"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                      color: ev.supports_fault
                        ? "var(--k-state-detected)"
                        : "var(--k-text-faint)",
                    }}
                  >
                    <Icon name={ev.supports_fault ? "shield-alert" : "check"} />
                    {ev.supports_fault ? "anomalous signal" : "baseline"}
                  </span>
                </div>
                <p
                  className="k-mono-sm k-muted"
                  style={{ margin: "2px 0 0", overflowWrap: "anywhere" }}
                >
                  observed {ev.value}
                  {ev.expected ? ` · expected ${ev.expected}` : ""} · {ev.kind}
                  {isRetrievalMetric(ev.source, ev.kind)
                    ? " (monitored app retrieval metric)"
                    : ""}
                </p>
              </li>
            ))}
          </ul>
        </details>
      )}

      {detection.pre_verification && (
        <details>
          <summary className="k-xs k-muted" style={{ cursor: "pointer", minHeight: 24 }}>
            Pre-repair probe snapshot (
            {detection.pre_verification.cases.filter((c) => c.passed).length}/
            {detection.pre_verification.cases.length} fast cases passed)
          </summary>
          <p className="k-xs k-muted" style={{ margin: "6px 0 0" }}>
            Health: {detection.pre_verification.health_ok ? "ok" : "failing"} · Fast
            quality: {detection.pre_verification.quality_ok ? "ok" : "failing"} (
            {detection.pre_verification.total_s}s / {detection.pre_verification.budget_s}s
            budget)
          </p>
        </details>
      )}

      {noFault && incident.outcome && (
        <p className="k-xs k-muted" style={{ margin: 0, overflowWrap: "anywhere" }}>
          Outcome: {incident.outcome}
        </p>
      )}
    </section>
  );
}
