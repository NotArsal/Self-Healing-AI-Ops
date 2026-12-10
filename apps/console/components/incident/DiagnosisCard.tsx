/**
 * Diagnosis card ("Why it happened") — Concept C narrative & DESIGN_SYSTEM.md §7.5.
 *
 * THE UNCALIBRATED LABEL IS LOAD-BEARING
 * `confidence` is raw model output (never calibrated against accuracy).
 * Rendered via an accessible inline SVG precision gauge paired with its exact
 * numeric score and explicit uncalibrated disclosure.
 */

"use client";

import { useState } from "react";

import { Icon } from "../ui/Icon";
import { sentence } from "../ui/pills";
import type { Rca } from "@/lib/api";

/**
 * Splits multi-sentence RCA prose into a concise immediate causal summary
 * plus remaining model reasoning, without fabricating summaries for
 * single-sentence records.
 */
function splitCausalReasoning(reasoning: string): { summary: string; details: string } {
  const trimmed = reasoning.trim();
  if (!trimmed) return { summary: "", details: "" };
  const match = /^(.+?(?:[!?]|(?<!\d)\.(?!\d)))(?:\s+|\n+)([\s\S]+)$/.exec(trimmed);
  if (!match) {
    return { summary: "", details: trimmed };
  }
  const summary = match[1]?.trim() ?? "";
  const details = match[2]?.trim() ?? "";
  if (!summary || !details) {
    return { summary: "", details: trimmed };
  }
  return { summary, details };
}

const SEGMENTS = 5;
const TERMINAL_NO_RCA = new Set(["RESOLVED", "ESCALATED", "APPROVED", "NO_FAULT"]);

function ConfidenceMeter({ value }: { value: number }) {
  const clamped = Math.max(0, Math.min(1, value));
  const filledCount = Math.round(clamped * SEGMENTS);
  const segWidth = 20;
  const gap = 3;
  const totalWidth = SEGMENTS * segWidth + (SEGMENTS - 1) * gap;

  return (
    <svg
      width={totalWidth}
      height={10}
      viewBox={`0 0 ${totalWidth} 10`}
      role="img"
      aria-label={`Model-reported confidence ${value.toFixed(2)} of 1, uncalibrated`}
      style={{ display: "block", flex: "0 0 auto" }}
    >
      {Array.from({ length: SEGMENTS }, (_, index) => {
        const active = index < filledCount;
        return (
          <rect
            key={index}
            x={index * (segWidth + gap)}
            y={1}
            width={segWidth}
            height={8}
            rx={3}
            fill={active ? "var(--k-confidence-fill)" : "var(--k-confidence-track)"}
          />
        );
      })}
    </svg>
  );
}

export function DiagnosisCard({
  rca,
  onCitationClick,
  availableEvidenceIds,
  incidentStatus = "",
  diagnosedBy = "",
}: {
  rca: Rca | null;
  onCitationClick: (eid: string) => void;
  availableEvidenceIds?: readonly string[];
  incidentStatus?: string;
  diagnosedBy?: string;
}) {
  const [showRuledOut, setShowRuledOut] = useState(false);
  const diagnosis = rca?.diagnosis ?? null;

  if (!rca) {
    const finishedWithoutRca = TERMINAL_NO_RCA.has(incidentStatus);
    const deterministic = diagnosedBy === "deterministic";
    return (
      <section aria-labelledby="diagnosis-heading" className="k-card k-narrative-card">
        <div className="k-narrative-head">
          <div>
            <p className="k-xs k-faint" style={{ margin: "0 0 2px" }}>
              <span>Why it happened</span> · <span>Step 3 · Diagnosis</span>
            </p>
            <h3 id="diagnosis-heading" className="k-narrative-title">
              <Icon name="cpu" size={15} />
              <span>Root-cause analysis (RCA)</span>
            </h3>
          </div>
          {diagnosedBy && (
            <span className="k-mono-sm k-pill-tag">
              {deterministic ? "Deterministic" : diagnosedBy}
            </span>
          )}
        </div>
        <p className="k-sm k-muted" style={{ margin: 0 }}>
          {finishedWithoutRca
            ? `No LLM root-cause analysis was recorded for this run${diagnosedBy ? ` (${diagnosedBy})` : ""}.`
            : "No diagnosis yet. The LLM RCA stage runs after deterministic detection finds a fault, and never before."}
        </p>
      </section>
    );
  }

  if (!diagnosis) {
    const honest = /insufficient|unknown/i.test(rca.error ?? "");
    return (
      <section aria-labelledby="diagnosis-heading" className="k-card k-narrative-card">
        <div className="k-narrative-head">
          <div>
            <p className="k-xs k-faint" style={{ margin: "0 0 2px" }}>
              <span>Step 3 · Diagnosis</span> · <span>Root-cause analysis (RCA)</span>
            </p>
            <h3 id="diagnosis-heading" className="k-narrative-title">
              <Icon name={honest ? "info" : "cross"} size={15} />
              <span>Why it happened</span>
            </h3>
          </div>
          <span
            className="k-xs k-pill-tag"
            style={{
              color: honest ? "var(--k-text-muted)" : "var(--k-risk-high)",
              borderColor: honest ? "var(--k-border)" : "var(--k-risk-high)",
            }}
          >
            {honest ? "Insufficient evidence" : rca.error ? "RCA error" : "No diagnosis"}
          </span>
        </div>

        <p
          className="k-sm"
          style={{
            margin: 0,
            color: honest ? "var(--k-text-muted)" : "var(--k-risk-high)",
            display: "flex",
            gap: 8,
            alignItems: "flex-start",
            overflowWrap: "anywhere",
          }}
        >
          <Icon name={honest ? "info" : "cross"} />
          <span>
            {honest
              ? "Not enough evidence to diagnose."
              : rca.error
                ? `RCA error: ${rca.error}`
                : "RCA recorded no diagnosis."}
          </span>
        </p>

        {(rca.model || rca.provider) && (
          <p className="k-xs k-faint" style={{ margin: 0 }}>
            Source: AI · <span className="k-mono-sm">{rca.model || "unknown"}</span>
            {rca.provider ? ` (${rca.provider})` : ""}
          </p>
        )}

        {rca.evidence_problems.length > 0 && (
          <ul
            className="k-xs k-muted"
            style={{ margin: 0, paddingLeft: 18, overflowWrap: "anywhere" }}
          >
            {rca.evidence_problems.map((problem) => (
              <li key={problem}>{problem}</li>
            ))}
          </ul>
        )}
      </section>
    );
  }

  const approved = rca.approved;
  const { summary: causalSummary, details: reasoningDetails } = splitCausalReasoning(
    diagnosis.reasoning ?? "",
  );
  const availableSet = availableEvidenceIds
    ? new Set(availableEvidenceIds)
    : null;
  const missingCitations = availableSet
    ? diagnosis.evidence_ids.filter((eid) => !availableSet.has(eid))
    : [];

  return (
    <section aria-labelledby="diagnosis-heading" className="k-card k-narrative-card">
      <div className="k-narrative-head">
        <div style={{ minWidth: 0 }}>
          {/* Keep explicit Step 3 + RCA identifiers alongside human Why-it-happened title. */}
          <p className="k-xs k-faint" style={{ margin: "0 0 2px" }}>
            <span>Step 3 · Diagnosis</span> · <span>Root-cause analysis (RCA)</span>
          </p>
          <h3 id="diagnosis-heading" className="k-narrative-title">
            <Icon name="cpu" size={15} />
            <span>Why it happened</span>
          </h3>
        </div>
        <span className="k-mono-sm k-pill-tag" style={{ color: "var(--k-accent-indigo)" }}>
          AI · {rca.model}
          {rca.provider ? ` (${rca.provider})` : ""}
        </span>
      </div>

      <p className="k-xs k-muted" style={{ margin: 0, overflowWrap: "anywhere" }}>
        Target service <span className="k-mono-sm" style={{ color: "var(--k-text)" }}>{diagnosis.service}</span>
        {" · "}
        <span className="k-mono-sm k-faint">{diagnosis.fault_class}</span>
        {" · "}
        <span className="k-num">{rca.latency_s}s</span>
      </p>

      {causalSummary && (
        <p className="k-sm" style={{ margin: 0, overflowWrap: "anywhere", color: "var(--k-text)" }}>
          {causalSummary}
        </p>
      )}

      {reasoningDetails && (
        <details>
          <summary className="k-xs k-muted" style={{ cursor: "pointer", minHeight: 24 }}>
            Model&apos;s reasoning
          </summary>
          <p
            className="k-sm k-muted"
            style={{ margin: "6px 0 0", overflowWrap: "anywhere" }}
          >
            {reasoningDetails}
          </p>
        </details>
      )}

      <div className="k-conf-row">
        <ConfidenceMeter value={diagnosis.confidence} />
        <span className="k-mono k-num" style={{ fontWeight: 600 }}>
          {diagnosis.confidence.toFixed(2)}
        </span>
        <span className="k-xs k-faint">uncalibrated</span>
      </div>

      <p className="k-xs k-sunken k-uncalibrated-note">
        <Icon name="info" />
        <span>
          Uncalibrated: the model&apos;s own number, not a measured probability
          of correctness. The gate&apos;s real check is deterministic agreement.
        </span>
      </p>

      <div style={{ minWidth: 0 }}>
        <h4 className="k-xs k-muted" style={{ margin: "0 0 6px", fontWeight: 500 }}>
          Cited evidence
        </h4>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {diagnosis.evidence_ids.map((eid) => {
            const available = !availableSet || availableSet.has(eid);
            if (!available) {
              return (
                <span
                  key={eid}
                  className="k-mono-sm"
                  style={{
                    padding: "3px 8px",
                    minHeight: 26,
                    display: "inline-flex",
                    alignItems: "center",
                    borderRadius: "var(--k-radius-sm)",
                    border: "1px dashed var(--k-risk-med)",
                    background: "var(--k-risk-med-bg)",
                    color: "var(--k-risk-med)",
                  }}
                >
                  {eid} (unavailable)
                </span>
              );
            }
            return (
              <button
                key={eid}
                type="button"
                onClick={() => onCitationClick(eid)}
                className="k-mono-sm k-cite-btn"
              >
                {eid}
              </button>
            );
          })}
        </div>
        {missingCitations.length > 0 && (
          <p className="k-xs" style={{ margin: "6px 0 0", color: "var(--k-risk-med)" }}>
            Missing from payload: {missingCitations.join(", ")} (evidence item unavailable).
          </p>
        )}
      </div>

      <div
        className="k-sunken"
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 4,
          padding: "var(--k-space-2) var(--k-space-3)",
          minWidth: 0,
        }}
      >
        <p className="k-xs k-muted" style={{ margin: 0 }}>
          Model suggestion:{" "}
          <span className="k-mono-sm" style={{ color: "var(--k-text)" }}>
            {diagnosis.candidate_repair || "none"}
          </span>
        </p>
        <p
          className="k-sm"
          style={{
            margin: 0,
            display: "flex",
            gap: 8,
            alignItems: "center",
            color: approved ? "var(--k-risk-low)" : "var(--k-risk-high)",
            overflowWrap: "anywhere",
          }}
        >
          <Icon name={approved ? "check" : "cross"} />
          <span>
            {approved
              ? `Validation accepted · approved action ${rca.approved_action}`
              : "Validation rejected this diagnosis · nothing was executed"}
          </span>
        </p>
      </div>

      {rca.evidence_problems.length > 0 && (
        <details>
          <summary className="k-xs k-muted" style={{ cursor: "pointer", minHeight: 24 }}>
            Evidence collection notes ({rca.evidence_problems.length})
          </summary>
          <ul
            className="k-xs k-muted"
            style={{ margin: "6px 0 0", paddingLeft: 18, overflowWrap: "anywhere" }}
          >
            {rca.evidence_problems.map((problem) => (
              <li key={problem}>{problem}</li>
            ))}
          </ul>
        </details>
      )}

      {diagnosis.rejected_alternatives.length > 0 && (
        <div>
          <button
            type="button"
            onClick={() => setShowRuledOut((open) => !open)}
            aria-expanded={showRuledOut}
            className="k-xs k-muted"
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              background: "none",
              border: "none",
              padding: "4px 0",
              minHeight: 24,
            }}
          >
            <Icon name={showRuledOut ? "chevron-down" : "chevron-right"} />
            Ruled out ({diagnosis.rejected_alternatives.length})
          </button>
          {showRuledOut && (
            <ul style={{ margin: "4px 0 0", paddingLeft: 18 }}>
              {diagnosis.rejected_alternatives.map((alt) => (
                <li
                  key={alt.fault_class}
                  className="k-sm k-muted"
                  style={{ overflowWrap: "anywhere" }}
                >
                  <span className="k-mono-sm">{alt.fault_class}</span> — {alt.reason}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {rca.validation && (
        <details>
          <summary className="k-xs k-muted" style={{ cursor: "pointer", minHeight: 24 }}>
            Validation checks ({rca.validation.checks.filter((c) => c.passed).length}/
            {rca.validation.checks.length} passed)
          </summary>
          <ul style={{ margin: "6px 0 0", padding: 0, listStyle: "none" }}>
            {rca.validation.checks.map((check) => (
              <li
                key={check.name}
                className="k-sm"
                style={{ display: "flex", gap: 8, alignItems: "start", padding: "2px 0" }}
              >
                <span
                  style={{
                    color: check.passed ? "var(--k-risk-low)" : "var(--k-risk-high)",
                    display: "flex",
                    marginTop: 3,
                  }}
                >
                  <Icon name={check.passed ? "check" : "cross"} />
                </span>
                <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>
                  <span className="k-mono-sm">{check.name}</span>{" "}
                  <span className="k-muted">{check.detail}</span>
                  <span className="k-sr-only">
                    {check.passed ? " passed" : " failed"}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}

      {!approved && rca.validation?.rejection_reasons.length ? (
        <ul style={{ margin: 0, paddingLeft: 18 }}>
          {rca.validation.rejection_reasons.map((reason) => (
            <li
              key={reason}
              className="k-sm"
              style={{ color: "var(--k-risk-high)", overflowWrap: "anywhere" }}
            >
              {sentence(reason)}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
