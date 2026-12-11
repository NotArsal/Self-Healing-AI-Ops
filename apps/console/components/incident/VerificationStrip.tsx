/**
 * Verification & rollback strip — Concept C compact status badges,
 * timing budget progress, per-case assertions, and honest unwind reporting.
 */

import { Icon, type IconName } from "../ui/Icon";
import { sentence } from "../ui/pills";
import type { Incident, Verification } from "@/lib/api";
import { BAR_CELLS, bar } from "@/lib/ascii";

type ProbeState = "passed" | "failed" | "pending";

function ProbePill({ label, state }: { label: string; state: ProbeState }) {
  const color =
    state === "passed"
      ? "var(--k-risk-low)"
      : state === "failed"
        ? "var(--k-risk-high)"
        : "var(--k-text-muted)";
  const bg =
    state === "passed"
      ? "var(--k-risk-low-bg)"
      : state === "failed"
        ? "var(--k-risk-high-bg)"
        : "var(--k-surface-sunken)";
  const icon: IconName =
    state === "passed" ? "check" : state === "failed" ? "cross" : "pending";
  return (
    <span
      className="k-xs"
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: "4px 10px",
        borderRadius: "var(--k-radius-sm)",
        border: `1px solid ${state === "pending" ? "var(--k-border)" : color}`,
        background: bg,
        color,
      }}
    >
      <Icon name={icon} />
      <span>{label}</span>
      <span style={{ fontWeight: 600 }}>{state}</span>
    </span>
  );
}

const TERMINAL_STATUSES = new Set([
  "RESOLVED",
  "ESCALATED",
  "APPROVED",
  "NO_FAULT",
]);

function verificationMissingReason(incident: Incident): string | null {
  if (incident.status === "APPROVED") {
    return "Post-repair verification did not run (follow-up run performs execution and verification).";
  }
  if (incident.status === "NO_FAULT") {
    return "Post-repair verification did not run (no fault detected).";
  }
  if (incident.status === "AWAITING_APPROVAL" || incident.awaiting_approval) {
    return "Post-repair verification did not run (awaiting operator decision before executing repair).";
  }
  if (incident.decision?.verdict === "DENY") {
    return "Post-repair verification did not run (denied by safety gate).";
  }
  if (incident.detection?.verdict === "INSUFFICIENT_EVIDENCE") {
    return "Post-repair verification did not run (detection returned INSUFFICIENT_EVIDENCE).";
  }
  if (incident.rca?.validation?.outcome === "REJECTED") {
    return "Post-repair verification did not run (RCA validation rejected the diagnosis).";
  }
  if (incident.action && !incident.action.executed && incident.status === "ESCALATED") {
    return "Post-repair verification did not run (repair was not executed).";
  }
  return null;
}

function UnwindOutcomeBanner({ incident }: { incident: Incident }) {
  const unwind = incident.unwind;
  const reverted = Boolean(incident.action?.reverted);
  const executed = Boolean(incident.action?.executed);
  const execClause = executed
    ? ""
    : " Note: the repair itself did not complete cleanly before unwinding.";

  if (unwind?.clean) {
    return (
      <div className="k-unwind-banner" data-tone="rolled-back">
        <p className="k-sm k-unwind-title" style={{ color: "var(--k-state-rolledback)" }}>
          <Icon name="rotate-ccw" />
          <span>Automatic rollback confirmed</span>
        </p>
        <p className="k-xs k-muted" style={{ margin: 0, overflowWrap: "anywhere" }}>
          {unwind.restored} of {unwind.attempted} action(s) inverted and verified
          against the pre-state witness.{execClause}
        </p>
      </div>
    );
  }

  if (unwind) {
    const partial = unwind.restored > 0;
    return (
      <div role="alert" className="k-unwind-banner" data-tone="failed">
        <p className="k-sm k-unwind-title" style={{ color: "var(--k-risk-high)" }}>
          <Icon name="cross" />
          <span>
            {partial ? "Automatic rollback incomplete" : "Automatic rollback failed"}
          </span>
        </p>
        <p className="k-xs" style={{ margin: 0, overflowWrap: "anywhere" }}>
          {unwind.restored} of {unwind.attempted} action(s) verified restored;
          prior state is not confirmed.{execClause}
        </p>
        {unwind.failures.length > 0 && (
          <ul
            className="k-xs"
            style={{ margin: 0, paddingLeft: 18, color: "var(--k-risk-high)" }}
          >
            {unwind.failures.map((failure) => (
              <li key={failure} style={{ overflowWrap: "anywhere" }}>
                {failure}
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  if (reverted) {
    return (
      <div className="k-unwind-banner" data-tone="warn">
        <p className="k-sm k-unwind-title" style={{ color: "var(--k-risk-med)" }}>
          <Icon name="shield-alert" />
          <span>Inverse ran (rollback unverified)</span>
        </p>
        <p className="k-xs k-muted" style={{ margin: 0, overflowWrap: "anywhere" }}>
          Action record marks reverted, but no unwind verification report is
          recorded.{execClause}
        </p>
      </div>
    );
  }

  return null;
}

export function VerificationStrip({
  verification,
  incident,
}: {
  verification: Verification | null;
  incident: Incident | null;
}) {
  const showUnwind = Boolean(incident?.unwind || incident?.action?.reverted);
  const outcomeText = incident?.outcome?.trim() || "";
  const isTerminal = incident ? TERMINAL_STATUSES.has(incident.status) : false;

  if (!verification) {
    const missingReason = incident ? verificationMissingReason(incident) : null;
    const isRunning = Boolean(
      incident && !isTerminal && incident.status !== "AWAITING_APPROVAL",
    );
    return (
      <div
        className="k-card"
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "var(--k-space-2)",
          minWidth: 0,
        }}
      >
        <div>
          <p className="k-xs k-faint" style={{ margin: "0 0 2px" }}>
            Step 5 · Outcome &amp; verification
          </p>
          <h3>Verification</h3>
        </div>
        {isRunning ? (
          <>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--k-space-2)" }}>
              <ProbePill label="health" state="pending" />
              <ProbePill label="fast quality" state="pending" />
            </div>
            <p className="k-xs k-faint" style={{ margin: 0, overflowWrap: "anywhere" }}>
              Standalone SLO-window verification is not reported by{" "}
              <span className="k-mono-sm">/v1/incidents</span>; post-repair probes
              verify health and fast quality.
            </p>
          </>
        ) : (
          <p className="k-sm k-muted" style={{ margin: 0, overflowWrap: "anywhere" }}>
            {missingReason ??
              (incident
                ? "No post-repair verification recorded."
                : "No verification yet.")}
          </p>
        )}
        {incident && showUnwind && <UnwindOutcomeBanner incident={incident} />}
        {incident && (incident.status || outcomeText) && (
          <div style={{ borderTop: "1px solid var(--k-border-subtle)", paddingTop: "var(--k-space-2)" }}>
            <h4 className="k-xs k-faint" style={{ margin: "0 0 4px", fontWeight: 500 }}>
              Outcome
            </h4>
            <p className="k-sm k-muted" style={{ margin: 0, overflowWrap: "anywhere" }}>
              {isTerminal ? "Final state" : "Current state"}{" "}
              <strong style={{ color: "var(--k-text)" }}>
                {sentence(incident.status)}
              </strong>
              {outcomeText ? ` · ${outcomeText}` : ""}
              {incident.escalation_reason
                ? ` · ${incident.escalation_reason}`
                : ""}
            </p>
          </div>
        )}
      </div>
    );
  }

  const totalPassed = verification.cases.filter((c) => c.passed).length;
  const hasBudget = verification.budget_s > 0;
  const budgetPct = hasBudget
    ? Math.min(100, Math.round((verification.total_s / verification.budget_s) * 100))
    : 0;

  return (
    <div
      className="k-card"
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "var(--k-space-3)",
        minWidth: 0,
      }}
    >
      <div className="k-narrative-head">
        <div>
          <p className="k-xs k-faint" style={{ margin: "0 0 2px" }}>
            Step 5 · Outcome &amp; verification
          </p>
          <h3>Verification</h3>
        </div>
        {verification.cases.length > 0 && (
          <span className="k-mono-sm k-pill-tag k-num">
            {totalPassed}/{verification.cases.length} fast cases
          </span>
        )}
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--k-space-2)" }}>
        <ProbePill
          label="health"
          state={verification.health_ok ? "passed" : "failed"}
        />
        <ProbePill
          label="fast quality"
          state={verification.quality_ok ? "passed" : "failed"}
        />
        {verification.repair_applied && (
          <ProbePill
            label="repair applied"
            state={verification.repair_applied.ok ? "passed" : "failed"}
          />
        )}
        {verification.scope_respected && (
          <ProbePill
            label="scope respected"
            state={verification.scope_respected.ok ? "passed" : "failed"}
          />
        )}
      </div>

      {verification.total_s > 0 && (() => {
        const asciiMeter = bar(verification.total_s, verification.budget_s);
        return (
          <div className="k-verif-timing">
            {asciiMeter ? (
              <p className="k-mono-sm k-num" style={{ margin: 0 }}>
                <span aria-hidden="true" className="k-muted k-ascii-bar">
                  {asciiMeter}
                </span>{" "}
                {verification.total_s}s of {verification.budget_s}s budget
                {verification.within_budget ? "" : ", over budget"}
                <span className="k-faint">
                  {" "}
                  · one cell is {(verification.budget_s / BAR_CELLS).toFixed(1)}s
                </span>
              </p>
            ) : (
              <p className="k-mono-sm k-num k-muted" style={{ margin: 0 }}>
                {verification.total_s}s elapsed
                {hasBudget ? ` of ${verification.budget_s}s budget` : ""}
                {verification.within_budget ? "" : ", over budget"}
              </p>
            )}
            {hasBudget && (
              <div aria-hidden="true" className="k-verif-bar-track">
                <div
                  className="k-verif-bar-fill"
                  style={{
                    width: `${budgetPct}%`,
                    background: verification.within_budget
                      ? "var(--k-accent-cyan)"
                      : "var(--k-risk-med)",
                  }}
                />
              </div>
            )}
          </div>
        );
      })()}

      <p className="k-xs k-faint" style={{ margin: 0, overflowWrap: "anywhere" }}>
        Standalone SLO-window verification is not reported by{" "}
        <span className="k-mono-sm">/v1/incidents</span>; post-repair probes
        verify health and fast quality.
      </p>

      <dl
        style={{
          margin: 0,
          display: "grid",
          gridTemplateColumns: "auto minmax(0, 1fr)",
          gap: "4px var(--k-space-3)",
        }}
      >
        {verification.repair_applied && (
          <>
            <dt className="k-xs k-faint">repair applied</dt>
            <dd className="k-sm" style={{ margin: 0, overflowWrap: "anywhere" }}>
              {verification.repair_applied.ok ? "yes" : "no"} —{" "}
              <span className="k-muted">{verification.repair_applied.detail}</span>
            </dd>
          </>
        )}
        {verification.scope_respected && (
          <>
            <dt className="k-xs k-faint">scope respected</dt>
            <dd className="k-sm" style={{ margin: 0, overflowWrap: "anywhere" }}>
              {verification.scope_respected.ok ? "yes" : "no"} —{" "}
              <span className="k-muted">{verification.scope_respected.detail}</span>
            </dd>
          </>
        )}
        <dt className="k-xs k-faint">corpus</dt>
        <dd className="k-sm k-mono-sm" style={{ margin: 0, overflowWrap: "anywhere" }}>
          {incident?.corpus_unchanged === null ||
          incident?.corpus_unchanged === undefined
            ? "not fingerprinted yet"
            : incident.corpus_unchanged
              ? `unchanged · ${incident?.corpus_after?.chunks ?? "?"} chunks / ${incident?.corpus_after?.files ?? "?"} files`
              : incident.status === "RESOLVED"
                ? `before/after readings differ (${incident.corpus_before?.chunks ?? 0} → ${incident.corpus_after?.chunks ?? "?"} chunks); resolved via onboarding baseline check`
                : "changed, which blocks resolution"}
        </dd>
        {incident?.action?.config_hash_after && (
          <>
            <dt className="k-xs k-faint">final config hash</dt>
            <dd className="k-sm k-mono-sm" style={{ margin: 0 }}>
              {incident.action.config_hash_after}
            </dd>
          </>
        )}
      </dl>

      {verification.cases.length > 0 && (
        <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 4 }}>
          {verification.cases.map((c) => (
            <li key={c.case_id} className="k-verif-case-row k-xs">
              <span
                style={{
                  color: c.passed ? "var(--k-risk-low)" : "var(--k-risk-high)",
                  display: "flex",
                }}
              >
                <Icon name={c.passed ? "check" : "cross"} />
              </span>
              <span className="k-mono-sm">{c.case_id}</span>
              <span className="k-muted" style={{ overflowWrap: "anywhere" }}>
                keyword {c.keyword_present ? "yes" : "no"} · answered{" "}
                {c.non_refusal ? "yes" : "no"} · grounded{" "}
                {c.sources_block ? "yes" : "no"}
                {c.error ? ` · ${c.error}` : ""}
              </span>
              <span
                className="k-mono-sm k-faint k-num"
                style={{ marginLeft: "auto" }}
              >
                {c.latency_s}s
              </span>
            </li>
          ))}
        </ul>
      )}

      {incident && showUnwind && <UnwindOutcomeBanner incident={incident} />}

      {incident && (incident.status || outcomeText) && (
        <div style={{ borderTop: "1px solid var(--k-border-subtle)", paddingTop: "var(--k-space-2)" }}>
          <h4 className="k-xs k-faint" style={{ margin: "0 0 4px", fontWeight: 500 }}>
            Outcome
          </h4>
          <p className="k-sm k-muted" style={{ margin: 0, overflowWrap: "anywhere" }}>
            {isTerminal ? "Final state" : "Current state"}{" "}
            <strong style={{ color: "var(--k-text)" }}>
              {sentence(incident.status)}
            </strong>
            {outcomeText ? ` · ${outcomeText}` : ""}
            {incident.escalation_reason ? ` · ${incident.escalation_reason}` : ""}
          </p>
        </div>
      )}
    </div>
  );
}
