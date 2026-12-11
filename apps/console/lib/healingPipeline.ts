/**
 * Pure stage derivation for Kavach's execution lifecycle (`loop.py` + `runner.py`).
 *
 * Maps backend telemetry (`Incident`, `EventOut[]`) onto seven grounded,
 * observable pipeline stages without inventing unimplemented stages (e.g.
 * offline "Learn" is omitted and replaced by recorded `Outcome`), without
 * attributing deterministic plans to an LLM, and without claiming completed
 * stages when records are missing, paused, denied, or only parent-approved.
 */

import type { Incident, LoopEvent } from "./api";
import { faultName } from "./faults";
import { mergeEvents, type SocketStatus } from "./live";

/** Index of the final element matching `predicate`, compatible with browsers lacking ES2023 findLastIndex. */
export function findLastIndexMatch<T>(
  items: readonly T[],
  predicate: (item: T) => boolean,
): number {
  for (let i = items.length - 1; i >= 0; i -= 1) {
    const item = items[i];
    if (item !== undefined && predicate(item)) {
      return i;
    }
  }
  return -1;
}

function findLastMatch<T>(
  items: readonly T[],
  predicate: (item: T) => boolean,
): T | undefined {
  const idx = findLastIndexMatch(items, predicate);
  return idx >= 0 ? items[idx] : undefined;
}

export type PipelineStageId =
  | "detect"
  | "evidence"
  | "diagnose"
  | "gate"
  | "repair"
  | "verify"
  | "outcome";

export type PipelineStageStatus =
  | "pending"
  | "running"
  | "completed"
  | "awaiting_approval"
  | "failed"
  | "skipped"
  | "unavailable"
  | "rolled_back";

export interface PipelineStageFact {
  label: string;
  value: string;
  mono?: boolean;
}

export interface PipelineStage {
  id: PipelineStageId;
  label: string;
  status: PipelineStageStatus;
  statusLabel: string;
  summary: string;
  explanation: string;
  timestamp: string;
  sourceNote: string;
  facts: PipelineStageFact[];
}

export interface HealingRingSegment {
  id: PipelineStageId;
  status: PipelineStageStatus;
}

export interface HealingPipelineModel {
  hasSelection: boolean;
  incidentId: string;
  stages: PipelineStage[];
  segments: HealingRingSegment[];
  completedCount: number;
  activeStageId: PipelineStageId | null;
  headline: string;
  subheadline: string;
  inFlight: boolean;
  pausedAtGate: boolean;
  isHistorical: boolean;
  dataWarning: string | null;
  followUpRunId: string | null;
}

export interface DeriveHealingStagesInput {
  incident: Incident | null;
  selectedId?: string;
  /** Live WebSocket stream events (filtered strictly by exact incident_id). */
  events?: readonly LoopEvent[];
  /** Per-incident `/v1/incidents/{id}/events` records (legacy empty incident_id allowed). */
  storedEvents?: readonly LoopEvent[];
  socketStatus?: SocketStatus;
  storedFailed?: boolean;
  storedStale?: boolean;
  detailError?: string;
  systemLoopRunning?: boolean;
  runningIncidentId?: string;
}

export const TERMINAL_INCIDENT_STATUSES = new Set([
  "RESOLVED",
  "ESCALATED",
  "APPROVED",
  "NO_FAULT",
]);

export const isTerminalIncidentStatus = (status: string | undefined): boolean =>
  Boolean(status && TERMINAL_INCIDENT_STATUSES.has(status));

export const parseFollowUpRunId = (outcome: string | undefined): string | null => {
  if (!outcome) return null;
  const match = /fix runs as\s+([^\s;,.]+)/i.exec(outcome);
  return match?.[1] ?? null;
};

export const isGateAwaitingMessage = (message: string): boolean =>
  /\b(REQUIRE_APPROVAL|REQUIRE_SANDBOX)\b|awaiting human|awaiting approval|paused|no write performed/i.test(
    message,
  );

export const isApprovedCarryoverMessage = (message: string): boolean =>
  /carried over|approved diagnosis/i.test(message);

const formatStamp = (iso: string | undefined): string => {
  if (!iso) return "";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return `${dt.toISOString().slice(11, 19)} UTC`;
};

const latestStageEvents = (
  events: readonly LoopEvent[],
): Map<string, LoopEvent> => {
  const byStage = new Map<string, LoopEvent>();
  for (const ev of events) {
    if (ev.stage) {
      byStage.set(ev.stage.toLowerCase(), ev);
    }
  }
  return byStage;
};

const summarizeSettings = (
  settings: Record<string, string | number | boolean | null> | undefined,
): string => {
  if (!settings) return "—";
  const entries = Object.entries(settings);
  if (entries.length === 0) return "—";
  return entries.map(([k, v]) => `${k}=${String(v)}`).join(" · ");
};

const emptyPipeline = (
  selectedId: string,
  detailError: string,
): HealingPipelineModel => {
  const noIncWarning = detailError || null;
  const emptyStatus: PipelineStageStatus = "unavailable";
  const baseLabels: Array<[PipelineStageId, string]> = [
    ["detect", "Detect"],
    ["evidence", "Evidence"],
    ["diagnose", "Diagnosis"],
    ["gate", "Safety Gate"],
    ["repair", "Repair"],
    ["verify", "Verify"],
    ["outcome", "Outcome"],
  ];
  const stages: PipelineStage[] = baseLabels.map(([id, label]) => ({
    id,
    label,
    status: emptyStatus,
    statusLabel: detailError ? "Unavailable" : selectedId ? "Loading" : "Idle",
    summary: detailError
      ? "Control-plane record unavailable"
      : selectedId
        ? `Loading ${selectedId}`
        : "No incident selected",
    explanation: detailError
      ? detailError
      : selectedId
        ? `Waiting for /v1/incidents/${selectedId} details.`
        : "Select an incident from the queue or run the loop to trace execution.",
    timestamp: "",
    sourceNote: "Requires /v1/incidents/{id}",
    facts: [],
  }));
  return {
    hasSelection: Boolean(selectedId),
    incidentId: selectedId,
    stages,
    segments: stages.map((s) => ({ id: s.id, status: s.status })),
    completedCount: 0,
    activeStageId: null,
    headline: detailError
      ? "Record unavailable"
      : selectedId
        ? "Loading execution state"
        : "No incident selected",
    subheadline: detailError
      ? detailError
      : selectedId
        ? `Reading stored & live state for ${selectedId}`
        : "Select an incident or run a loop",
    inFlight: false,
    pausedAtGate: false,
    isHistorical: false,
    dataWarning: noIncWarning,
    followUpRunId: null,
  };
};

/**
 * Derive all seven Healing Engine pipeline stages purely from typed Kavach
 * API payloads and strictly incident-scoped live/stored events.
 */
export function deriveHealingStages({
  incident,
  selectedId = "",
  events = [],
  storedEvents = [],
  socketStatus = "disconnected",
  storedFailed = false,
  storedStale = false,
  detailError = "",
  systemLoopRunning = false,
  runningIncidentId = "",
}: DeriveHealingStagesInput): HealingPipelineModel {
  const targetId = incident?.incident_id || selectedId;
  if (!incident) {
    return emptyPipeline(selectedId, detailError);
  }

  // Reject unscoped or foreign WebSocket events strictly; allow legacy empty
  // `incident_id` only from `/v1/incidents/{id}/events` stored reads.
  const validStored = storedEvents.filter(
    (e) => !targetId || !e.incident_id || e.incident_id === targetId,
  );
  const validLive = events.filter(
    (e) => Boolean(targetId) && e.incident_id === targetId,
  );
  const timeline = mergeEvents([...validStored], [...validLive]);
  const byStage = latestStageEvents(timeline);

  const runEv = byStage.get("run");
  const detectEv = byStage.get("detect");
  const evidenceEv = byStage.get("evidence");
  const diagnoseEv = byStage.get("diagnose");
  const validateEv = byStage.get("validate");
  const planEv = byStage.get("plan");
  const gateEv = byStage.get("gate");
  const repairEv = byStage.get("repair");
  const verifyEv = byStage.get("verify");
  const rollbackEv = byStage.get("rollback") ?? byStage.get("unwind");
  const resolveEv = byStage.get("resolve");

  const status = incident.status;
  const isTerminal = isTerminalIncidentStatus(status);
  const pausedAtGate = status === "AWAITING_APPROVAL";
  const isApprovedParent = status === "APPROVED";
  const isNoFault =
    status === "NO_FAULT" || incident.detection?.verdict === "NO_FAULT";
  const followUpRunId = isApprovedParent
    ? parseFollowUpRunId(incident.outcome)
    : null;
  const isFollowUpRun = Boolean(
    (runEv && /operator APPROVED/i.test(runEv.message)) ||
      (diagnoseEv && isApprovedCarryoverMessage(diagnoseEv.message)) ||
      incident.outcome?.toLowerCase().includes("approved_from"),
  );

  // 1. DETECT
  const det = incident.detection ?? null;
  const insufficientEvidence =
    det?.verdict === "INSUFFICIENT_EVIDENCE" || detectEv?.status === "failed";
  let detectStatus: PipelineStageStatus = "pending";
  let detectStatusLabel = "Pending";
  let detectSummary = "Awaiting detection";
  let detectExplanation = "Running fast detection probes and detectors.";

  if (insufficientEvidence) {
    detectStatus = "failed";
    detectStatusLabel = "Failed";
    detectSummary = "Insufficient evidence";
    detectExplanation =
      det?.reasons[0] ||
      detectEv?.message ||
      "Detection returned INSUFFICIENT_EVIDENCE; escalated without proposing a repair.";
  } else if (isNoFault) {
    detectStatus = "completed";
    detectStatusLabel = "No fault";
    detectSummary = "All SLIs healthy";
    detectExplanation =
      det?.reasons.join("; ") ||
      detectEv?.message ||
      "Detection probes stayed within baseline SLO thresholds.";
  } else if (det || detectEv?.status === "ok" || incident.fault_class) {
    detectStatus = "completed";
    detectStatusLabel = "Done";
    const fLabel = incident.fault_class
      ? `${incident.fault_class} ${faultName(incident.fault_class, incident.fault_name)}`
      : det?.verdict || "Fault confirmed";
    detectSummary = fLabel;
    detectExplanation =
      det?.reasons.join("; ") ||
      detectEv?.message ||
      `Detected ${fLabel} on ${incident.service ?? det?.service ?? "target"}.`;
  } else if (
    detectEv?.status === "started" ||
    detectEv?.status === "info" ||
    runEv?.status === "started" ||
    status === "RUNNING"
  ) {
    detectStatus = isTerminal ? "unavailable" : "running";
    detectStatusLabel = isTerminal ? "Unrecorded" : "Active";
    detectSummary =
      detectEv?.status === "info"
        ? "Re-reading Prometheus"
        : "Probing target";
    detectExplanation =
      detectEv?.message ||
      "Running parallel 3-case detection fast set and metric probes.";
  } else if (isTerminal) {
    detectStatus = "unavailable";
    detectStatusLabel = "Unavailable";
    detectSummary = "Detection record missing";
    detectExplanation = "No detection record or event was supplied for this run.";
  }

  const detectFacts: PipelineStageFact[] = [];
  if (det?.verdict) detectFacts.push({ label: "verdict", value: det.verdict, mono: true });
  if (incident.fault_class) {
    detectFacts.push({
      label: "fault",
      value: `${incident.fault_class} · ${incident.service ?? det?.service ?? "—"}`,
      mono: true,
    });
  }
  if (det?.pre_verification) {
    detectFacts.push({
      label: "pre-check",
      value: `${Math.round(det.pre_verification.pass_rate * 100)}% fast set (${det.pre_verification.total_s}s)`,
      mono: true,
    });
  }
  if (det?.reasons.length) {
    detectFacts.push({ label: "signal", value: det.reasons.join("; ") });
  }

  // 2. EVIDENCE
  const rca = incident.rca ?? null;
  const detEvidenceCount = det?.evidence.length ?? 0;
  const rcaEvidenceCount = rca?.evidence.length ?? 0;
  const evProblems = rca?.evidence_problems ?? [];
  const deterministicMode = incident.diagnosed_by === "deterministic";

  let evidenceStatus: PipelineStageStatus = "pending";
  let evidenceStatusLabel = "Pending";
  let evidenceSummary = "Awaiting evidence";
  let evidenceExplanation = "Evidence frame has not been collected yet.";

  if (insufficientEvidence || isNoFault) {
    evidenceStatus = "skipped";
    evidenceStatusLabel = "Skipped";
    evidenceSummary = isNoFault ? "No fault to diagnose" : "Aborted at detection";
    evidenceExplanation = isNoFault
      ? "Skipped RCA evidence collection after a healthy NO_FAULT check."
      : "Stopped before RCA evidence collection because detection had insufficient evidence.";
  } else if (evidenceEv?.status === "failed" || (evProblems.length > 0 && rcaEvidenceCount === 0)) {
    evidenceStatus = "failed";
    evidenceStatusLabel = "Failed";
    evidenceSummary = "Collection problem";
    evidenceExplanation =
      evProblems.join("; ") || evidenceEv?.message || "Evidence collection incomplete.";
  } else if (rca && (rcaEvidenceCount > 0 || Boolean(rca.evidence_collected_at))) {
    evidenceStatus = "completed";
    evidenceStatusLabel = "Done";
    evidenceSummary = `${rcaEvidenceCount} item${rcaEvidenceCount === 1 ? "" : "s"} collected`;
    evidenceExplanation =
      evProblems.length > 0
        ? `Collected ${rcaEvidenceCount} evidence items with ${evProblems.length} warning(s): ${evProblems.join("; ")}.`
        : `Collected ${rcaEvidenceCount} citable evidence items across target metrics, config, and logs.`;
  } else if (evidenceEv?.status === "ok") {
    evidenceStatus = "completed";
    evidenceStatusLabel = "Done";
    evidenceSummary = "Evidence collected";
    evidenceExplanation = evidenceEv.message;
  } else if (detEvidenceCount > 0) {
    evidenceStatus = "completed";
    evidenceStatusLabel = "Done";
    evidenceSummary = `${detEvidenceCount} detection signal${detEvidenceCount === 1 ? "" : "s"}`;
    evidenceExplanation =
      "Deterministic detection signals recorded; no separate LLM RCA evidence frame recorded.";
  } else if (deterministicMode) {
    evidenceStatus = "skipped";
    evidenceStatusLabel = "Skipped";
    evidenceSummary = "Deterministic path";
    evidenceExplanation =
      "Run executed without LLM RCA; catalogue lookup used detection output directly.";
  } else if (evidenceEv?.status === "started") {
    evidenceStatus = isTerminal ? "unavailable" : "running";
    evidenceStatusLabel = isTerminal ? "Unrecorded" : "Active";
    evidenceSummary = "Collecting telemetry";
    evidenceExplanation = evidenceEv.message;
  } else if (detectStatus === "completed" && !isTerminal && diagnoseEv?.status === "started") {
    evidenceStatus = "running";
    evidenceStatusLabel = "Active";
    evidenceSummary = "Gathering evidence frame";
    evidenceExplanation =
      diagnoseEv.message || "Collecting telemetry frame ahead of LLM diagnosis.";
  } else if (isTerminal) {
    evidenceStatus = "unavailable";
    evidenceStatusLabel = "Unavailable";
    evidenceSummary = "Evidence not recorded";
    evidenceExplanation = "No citable evidence payload was recorded for this run.";
  }

  const evidenceFacts: PipelineStageFact[] = [
    { label: "rca items", value: String(rcaEvidenceCount), mono: true },
    { label: "detection signals", value: String(detEvidenceCount), mono: true },
  ];
  if (rca?.evidence_collected_at) {
    evidenceFacts.push({
      label: "collected at",
      value: formatStamp(rca.evidence_collected_at),
      mono: true,
    });
  }
  if (evProblems.length > 0) {
    evidenceFacts.push({ label: "problems", value: evProblems.join("; ") });
  }

  // 3. DIAGNOSIS / PLAN LOOKUP (honestly separates AI RCA + deterministic validation vs deterministic lookup)
  const hasAiSignals = Boolean(
    rca || incident.diagnosed_by === "llm_rca" || diagnoseEv,
  );
  const diagnoseStageLabel = deterministicMode
    ? "Plan lookup"
    : hasAiSignals
      ? "AI Diagnosis"
      : "Diagnosis";

  let diagnoseStatus: PipelineStageStatus = "pending";
  let diagnoseStatusLabel = "Pending";
  let diagnoseSummary = "Awaiting diagnosis";
  let diagnoseExplanation = "Diagnosis has not executed yet.";

  if (insufficientEvidence || isNoFault) {
    diagnoseStatus = "skipped";
    diagnoseStatusLabel = "Skipped";
    diagnoseSummary = isNoFault ? "Target healthy" : "No diagnosis attempted";
    diagnoseExplanation = isNoFault
      ? "No diagnosis needed because target passed detection cleanly."
      : "Diagnosis skipped after detection returned INSUFFICIENT_EVIDENCE.";
  } else if (deterministicMode) {
    if (
      planEv?.status === "failed" ||
      (!incident.planned_action && status === "ESCALATED" && !incident.action)
    ) {
      diagnoseStatus = "failed";
      diagnoseStatusLabel = "Failed";
      diagnoseSummary = "No registered repair";
      diagnoseExplanation =
        incident.escalation_reason ||
        planEv?.message ||
        "Deterministic catalogue lookup found no repair for this fault class.";
    } else if (incident.planned_action || planEv?.status === "ok") {
      diagnoseStatus = "completed";
      diagnoseStatusLabel = "Deterministic";
      diagnoseSummary = incident.planned_action
        ? `Plan · ${incident.planned_action}`
        : "Deterministic plan selected";
      diagnoseExplanation =
        "Deterministic fault-to-action mapping selected repair without calling an LLM.";
    } else {
      diagnoseStatus = isTerminal ? "unavailable" : "pending";
      diagnoseStatusLabel = isTerminal ? "Unavailable" : "Pending";
      diagnoseSummary = "Deterministic mode";
      diagnoseExplanation = "Deterministic plan record unavailable.";
    }
  } else if (rca?.error || diagnoseEv?.status === "failed") {
    diagnoseStatus = "failed";
    diagnoseStatusLabel = "Failed";
    diagnoseSummary = "LLM diagnosis error";
    diagnoseExplanation =
      rca?.error || diagnoseEv?.message || "LLM diagnosis failed to return a usable answer.";
  } else if (
    rca?.validation?.outcome === "REJECTED" ||
    validateEv?.status === "failed" ||
    (rca && !rca.approved)
  ) {
    diagnoseStatus = "failed";
    diagnoseStatusLabel = "Rejected";
    diagnoseSummary = "Validator rejected";
    diagnoseExplanation =
      rca?.validation?.rejection_reasons.join("; ") ||
      validateEv?.message ||
      incident.escalation_reason ||
      "Deterministic validation refused the model diagnosis.";
  } else if (rca?.approved || validateEv?.status === "ok") {
    diagnoseStatus = "completed";
    diagnoseStatusLabel = "Validated";
    const conf = rca?.diagnosis
      ? ` (${rca.diagnosis.confidence.toFixed(2)} uncalibrated)`
      : "";
    diagnoseSummary = isFollowUpRun
      ? `Carried over${conf}`
      : `${rca?.approved_action || incident.planned_action || "Accepted"}${conf}`;
    diagnoseExplanation = isFollowUpRun
      ? "Detector re-confirmed the approved diagnosis; carried forward without calling LLM again."
      : `Diagnosis accepted by deterministic validator${
          rca?.validation?.checks.length
            ? ` (${rca.validation.checks.filter((c) => c.passed).length}/${rca.validation.checks.length} checks)`
            : ""
        }.`;
  } else if (diagnoseEv?.status === "ok" && !isApprovedCarryoverMessage(diagnoseEv.message)) {
    // Diagnosis returned by model; check if validation ran yet.
    diagnoseStatus = isTerminal ? "unavailable" : "running";
    diagnoseStatusLabel = isTerminal ? "Unvalidated" : "Validating";
    diagnoseSummary = "Awaiting validation";
    diagnoseExplanation = diagnoseEv.message;
  } else if (diagnoseEv?.status === "ok" && isApprovedCarryoverMessage(diagnoseEv.message)) {
    diagnoseStatus = "completed";
    diagnoseStatusLabel = "Carried over";
    diagnoseSummary = "Approved diagnosis";
    diagnoseExplanation = diagnoseEv.message;
  } else if (diagnoseEv?.status === "started" && !isTerminal) {
    diagnoseStatus = "running";
    diagnoseStatusLabel = "Active";
    diagnoseSummary = "Querying LLM RCA";
    diagnoseExplanation = diagnoseEv.message;
  } else if (isTerminal) {
    diagnoseStatus = "unavailable";
    diagnoseStatusLabel = "Unavailable";
    diagnoseSummary = "No diagnosis recorded";
    diagnoseExplanation =
      "Control-plane record does not include an LLM or deterministic diagnosis for this incident.";
  }

  const diagnoseFacts: PipelineStageFact[] = [];
  if (incident.diagnosed_by) {
    diagnoseFacts.push({ label: "source", value: incident.diagnosed_by, mono: true });
  }
  if (rca?.model) {
    diagnoseFacts.push({
      label: "model",
      value: `${rca.model}${rca.provider ? ` (${rca.provider})` : ""} · ${rca.latency_s}s`,
      mono: true,
    });
  }
  if (rca?.diagnosis) {
    diagnoseFacts.push({
      label: "confidence",
      value: `${rca.diagnosis.confidence.toFixed(2)} (uncalibrated)`,
      mono: true,
    });
  }
  if (rca?.validation) {
    const passed = rca.validation.checks.filter((c) => c.passed).length;
    diagnoseFacts.push({
      label: "validation",
      value: `${rca.validation.outcome} · ${passed}/${rca.validation.checks.length} checks`,
    });
  }
  if (incident.planned_action) {
    diagnoseFacts.push({
      label: "planned action",
      value: incident.planned_action,
      mono: true,
    });
  }

  // 4. SAFETY GATE (`permit()`)
  const blockedBeforeGate =
    insufficientEvidence || isNoFault || diagnoseStatus === "failed";
  const dec = incident.decision ?? null;
  let gateStatus: PipelineStageStatus = "pending";
  let gateStatusLabel = "Pending";
  let gateSummary = "Awaiting permit()";
  let gateExplanation = "Deterministic safety policy has not evaluated this plan yet.";

  if (blockedBeforeGate) {
    gateStatus = "skipped";
    gateStatusLabel = "Skipped";
    gateSummary = "Not reached";
    gateExplanation = isNoFault
      ? "Target healthy; no repair proposed."
      : "Blocked before permit() due to detection or diagnosis failure.";
  } else if (dec?.verdict === "DENY" || gateEv?.status === "failed") {
    gateStatus = "failed";
    gateStatusLabel = "Denied";
    gateSummary = "Blocked by policy";
    gateExplanation =
      dec?.reasons.join("; ") ||
      gateEv?.message ||
      "Safety engine denied execution.";
  } else if (
    pausedAtGate ||
    incident.awaiting_approval ||
    (dec?.verdict === "REQUIRE_APPROVAL" && !isApprovedParent && !incident.action?.executed) ||
    (gateEv && isGateAwaitingMessage(gateEv.message) && !isApprovedParent && !incident.action?.executed)
  ) {
    gateStatus = "awaiting_approval";
    gateStatusLabel = "Paused";
    gateSummary = `Awaiting approval${dec?.risk_tier ? ` · ${dec.risk_tier}` : ""}`;
    gateExplanation =
      dec?.reasons.join("; ") ||
      gateEv?.message ||
      "Safety gate parked this action pending explicit human review.";
  } else if (isApprovedParent) {
    gateStatus = "completed";
    gateStatusLabel = "Approved";
    gateSummary = followUpRunId
      ? `Approved → ${followUpRunId}`
      : "Operator approved";
    gateExplanation = followUpRunId
      ? `Operator approved the parked plan; execution runs under follow-up incident ${followUpRunId}.`
      : "Operator approved the parked plan.";
  } else if (
    dec?.verdict === "ALLOW_AUTO" ||
    (gateEv?.status === "ok" && !isGateAwaitingMessage(gateEv.message))
  ) {
    gateStatus = "completed";
    gateStatusLabel = "Permitted";
    gateSummary = `${dec?.action || incident.planned_action || "ALLOW_AUTO"}${dec?.mode ? ` · ${dec.mode}` : ""}`;
    gateExplanation =
      dec?.reasons[0] ||
      gateEv?.message ||
      "Safety gate evaluated allow-list, deny-list, ownership, and inverse readiness cleanly.";
  } else if (dec?.verdict === "REQUIRE_SANDBOX") {
    if (incident.action?.executed) {
      gateStatus = "completed";
      gateStatusLabel = "Promoted";
      gateSummary = "Sandbox passed";
      gateExplanation = "Sandbox verified before promotion to production.";
    } else {
      gateStatus = "awaiting_approval";
      gateStatusLabel = "Sandbox";
      gateSummary = "Requires sandbox";
      gateExplanation = dec.reasons.join("; ") || "Sandbox requirement not satisfied.";
    }
  } else if (isTerminal) {
    gateStatus = "unavailable";
    gateStatusLabel = "Unavailable";
    gateSummary = "Decision not recorded";
    gateExplanation = "No safety decision payload was recorded on this incident.";
  }

  const gateFacts: PipelineStageFact[] = [];
  if (dec?.verdict) gateFacts.push({ label: "verdict", value: dec.verdict, mono: true });
  if (dec?.mode || dec?.risk_tier) {
    gateFacts.push({
      label: "policy",
      value: `${dec.mode || "—"} mode · ${dec.risk_tier || "—"} risk`,
      mono: true,
    });
  }
  if (dec?.checks.length) {
    const passed = dec.checks.filter((c) => c.passed).length;
    gateFacts.push({
      label: "checks",
      value: `${passed}/${dec.checks.length} passed`,
      mono: true,
    });
  }
  if (dec?.reasons.length) {
    gateFacts.push({ label: "reasons", value: dec.reasons.join("; ") });
  }

  // 5. REPAIR (`Action`)
  const act = incident.action ?? null;
  const unwind = incident.unwind ?? null;
  const blockedAtGate = blockedBeforeGate || gateStatus === "failed";
  let repairStatus: PipelineStageStatus = "pending";
  let repairStatusLabel = "Pending";
  let repairSummary = "Awaiting execution";
  let repairExplanation = "Repair action has not executed.";

  if (blockedAtGate) {
    repairStatus = "skipped";
    repairStatusLabel = "Skipped";
    repairSummary = "Not executed";
    repairExplanation = "Execution did not run because earlier validation or gate refused.";
  } else if (isApprovedParent) {
    repairStatus = "skipped";
    repairStatusLabel = "Follow-up";
    repairSummary = followUpRunId
      ? `Runs in ${followUpRunId}`
      : "Runs in follow-up";
    repairExplanation =
      "Approved parent incidents never execute writes directly; a follow-up run re-detects and executes.";
  } else if (pausedAtGate) {
    repairStatus = "pending";
    repairStatusLabel = "Parked";
    repairSummary = act
      ? `Prepared · ${act.action}`
      : "Parked at gate";
    repairExplanation =
      "Plan is prepared cleanly with its inverse witness captured; awaiting human approval before writing.";
  } else if (unwind && !unwind.clean) {
    repairStatus = "failed";
    repairStatusLabel = unwind.restored > 0 ? "Partial unwind" : "Unwind failed";
    repairSummary = `${act?.action || incident.planned_action || "Repair"} · ${unwind.restored}/${unwind.attempted} restored`;
    repairExplanation = `Action inverse was attempted (${unwind.restored}/${unwind.attempted} restored), but unwind did not verify clean restoration.${unwind.failures.length ? ` Failures: ${unwind.failures.join("; ")}` : ""}`;
  } else if (act?.reverted && unwind?.clean) {
    repairStatus = "rolled_back";
    repairStatusLabel = "Rolled back";
    repairSummary = `${act.action} · verified unwind`;
    repairExplanation = `Action ${act.action} executed and its inverse restored verified pre-state (${unwind.restored}/${unwind.attempted}).`;
  } else if (act?.reverted) {
    repairStatus = "failed";
    repairStatusLabel = "Inverse ran";
    repairSummary = `${act.action} · unverified`;
    repairExplanation = `Action ${act.action} ran its inverse, but no unwind verification record confirms prior state restoration.`;
  } else if (act?.executed) {
    repairStatus = "completed";
    repairStatusLabel = "Executed";
    repairSummary = `${act.action} executed`;
    repairExplanation =
      act.action === "restart_container"
        ? "Executed restart_container (a container restart has no inverse)."
        : `Executed ${act.action} cleanly with pre-state inverse recorded.`;
  } else if (act?.mutated) {
    repairStatus = "failed";
    repairStatusLabel = "Partial";
    repairSummary = `${act.action} mutated · failed`;
    repairExplanation =
      act.error ||
      "Execution failed after modifying the target; state is unverified.";
  } else if (
    repairEv?.status === "failed" ||
    Boolean(act?.error && !act.executed)
  ) {
    repairStatus = "failed";
    repairStatusLabel = "Failed";
    repairSummary = "Execution failed";
    repairExplanation =
      act?.error ||
      repairEv?.message ||
      incident.escalation_reason ||
      "Action preparation or write execution failed.";
  } else if (repairEv?.status === "ok" && !isTerminal) {
    repairStatus = "completed";
    repairStatusLabel = "Reported";
    repairSummary = `${act?.action || incident.planned_action || "Repair"} ran`;
    repairExplanation = `${repairEv.message} (Stream confirmed completion; awaiting REST detail sync.)`;
  } else if (repairEv?.status === "started" && !isTerminal) {
    repairStatus = "running";
    repairStatusLabel = "Active";
    repairSummary = repairEv.message.includes("pre-state")
      ? "Capturing pre-state"
      : `Applying ${incident.planned_action || "repair"}`;
    repairExplanation = repairEv.message;
  } else if (
    !act?.executed &&
    !isTerminal &&
    verifyEv &&
    (verifyEv.status === "started" || verifyEv.status === "ok" || verifyEv.status === "failed")
  ) {
    repairStatus = "unavailable";
    repairStatusLabel = "Unconfirmed";
    repairSummary = "Execution unconfirmed";
    repairExplanation =
      "Verification events are active, but neither action.executed nor a repair completion event confirmed execution.";
  } else if (isTerminal) {
    repairStatus = act ? "skipped" : "unavailable";
    repairStatusLabel = act ? "Not executed" : "Unavailable";
    repairSummary = act ? `${act.action} unexecuted` : "No action record";
    repairExplanation = act
      ? "Action record was prepared but not executed before incident closed."
      : "No repair execution record was supplied.";
  }

  const repairFacts: PipelineStageFact[] = [];
  if (act?.action || incident.planned_action) {
    repairFacts.push({
      label: "action",
      value: act?.action || incident.planned_action || "—",
      mono: true,
    });
  }
  if (act) {
    repairFacts.push({
      label: "requested",
      value: summarizeSettings(act.requested_settings),
      mono: true,
    });
    repairFacts.push({
      label: "inverse",
      value: summarizeSettings(act.inverse_settings),
      mono: true,
    });
    if (act.executed_at) {
      repairFacts.push({
        label: "executed at",
        value: formatStamp(act.executed_at),
        mono: true,
      });
    }
    if (act.error) repairFacts.push({ label: "error", value: act.error });
  }

  // 6. VERIFY (`VerificationOut`)
  const ver = incident.verification ?? null;
  const repairAttemptedVerify = Boolean(ver || verifyEv || act?.executed);
  const failedBeforeExecution =
    repairStatus === "failed" && !repairAttemptedVerify;
  const neverExecuted =
    blockedAtGate ||
    isApprovedParent ||
    failedBeforeExecution ||
    repairStatus === "skipped" ||
    (isTerminal && act !== null && !act.executed && !ver && !verifyEv);
  const isFinalVerifyPassed =
    verifyEv?.status === "ok" &&
    /^verification passed\b/i.test(verifyEv.message.trim());
  const isSettleVerifyEvent =
    verifyEv?.status === "ok" &&
    /waited for the target to report healthy/i.test(verifyEv.message);

  let verifyStatus: PipelineStageStatus = "pending";
  let verifyStatusLabel = "Pending";
  let verifySummary = "Awaits repair";
  let verifyExplanation = "Post-repair health, fast quality, and corpus probes wait for execution.";
  let baselineCorpusVerified = false;

  if (neverExecuted) {
    verifyStatus = "skipped";
    verifyStatusLabel = "Skipped";
    verifySummary = isApprovedParent ? "Runs in follow-up" : "Did not run";
    verifyExplanation = isApprovedParent
      ? "Post-repair verification runs inside the approved follow-up run."
      : "Verification did not run because no repair executed.";
  } else if (pausedAtGate) {
    verifyStatus = "pending";
    verifyStatusLabel = "Pending";
    verifySummary = "Awaits decision";
    verifyExplanation = "Post-repair probes stay idle while awaiting human approval.";
  } else if (verifyEv?.status === "started" && !ver && !isTerminal) {
    verifyStatus = "running";
    verifyStatusLabel = "Active";
    verifySummary = "Running probes";
    verifyExplanation = verifyEv.message;
  } else if (ver) {
    const repairAppliedOk = ver.repair_applied ? ver.repair_applied.ok : true;
    const scopeOk = ver.scope_respected ? ver.scope_respected.ok : true;
    // Backend `loop.py:corpus_reference` compares against the onboarding baseline
    // when pre-repair corpus readings were unreadable, while `/v1/incidents`
    // computes raw `corpus_unchanged = (before == after)`. A RESOLVED status
    // establishes all verification checks including corpus reference passed.
    baselineCorpusVerified =
      incident.corpus_unchanged === false &&
      status === "RESOLVED" &&
      ver.passed &&
      repairAppliedOk &&
      scopeOk;
    const corpusOk =
      incident.corpus_unchanged !== false || baselineCorpusVerified;
    const allOk = ver.passed && corpusOk && repairAppliedOk && scopeOk;
    if (allOk) {
      const passedCases = ver.cases.filter((c) => c.passed).length;
      verifyStatus = "completed";
      verifyStatusLabel = "Passed";
      verifySummary =
        ver.cases.length > 0
          ? `${passedCases}/${ver.cases.length} fast cases · ${ver.total_s}s`
          : `Passed · ${ver.total_s}s`;
      verifyExplanation = baselineCorpusVerified
        ? "Health probe, fast quality set, repair application, scope, and baseline corpus check passed (raw before/after corpus readings differ)."
        : "Health probe, fast quality set, repair application, scope, and corpus check passed.";
    } else {
      const problems: string[] = [];
      if (!ver.health_ok) problems.push("health failed");
      if (!ver.quality_ok) problems.push("fast quality failed");
      if (ver.repair_applied && !ver.repair_applied.ok) problems.push("repair not applied");
      if (ver.scope_respected && !ver.scope_respected.ok) problems.push("scope violated");
      if (!corpusOk) problems.push("corpus changed");
      if (problems.length === 0) problems.push("verification failed");
      verifyStatus = "failed";
      verifyStatusLabel = "Failed";
      verifySummary = problems.join(" · ");
      verifyExplanation = `Post-repair verification failed (${problems.join(", ")}), triggering automatic unwind.`;
    }
  } else if (verifyEv?.status === "failed") {
    verifyStatus = "failed";
    verifyStatusLabel = "Failed";
    verifySummary = "Probes failed";
    verifyExplanation = verifyEv.message;
  } else if (isFinalVerifyPassed && !isTerminal) {
    verifyStatus = "completed";
    verifyStatusLabel = "Passed";
    verifySummary = "Verification passed";
    verifyExplanation = verifyEv.message;
  } else if (verifyEv?.status === "ok" && !isTerminal) {
    // Intermediate progress (e.g. `wait_healthy` settling) before fast cases,
    // applied/scope checks, and corpus checks finish.
    verifyStatus = "running";
    verifyStatusLabel = "Active";
    verifySummary = isSettleVerifyEvent
      ? "Target settled · checking cases"
      : "Running fast verification";
    verifyExplanation = verifyEv.message;
  } else if (isTerminal) {
    verifyStatus = "unavailable";
    verifyStatusLabel = "Unavailable";
    verifySummary = "Not recorded";
    verifyExplanation = "No post-repair verification payload was recorded on this finished incident.";
  }

  const verifyFacts: PipelineStageFact[] = [];
  if (ver) {
    verifyFacts.push({
      label: "health",
      value: `${ver.health_ok ? "passed" : "failed"}${ver.health_detail ? ` (${ver.health_detail})` : ""}`,
    });
    verifyFacts.push({
      label: "fast quality",
      value: `${ver.quality_ok ? "passed" : "failed"} (${ver.cases.filter((c) => c.passed).length}/${ver.cases.length} cases)`,
    });
    verifyFacts.push({
      label: "timing",
      value: ver.budget_s > 0 ? `${ver.total_s}s / ${ver.budget_s}s budget` : `${ver.total_s}s`,
      mono: true,
    });
    if (incident.corpus_unchanged !== null && incident.corpus_unchanged !== undefined) {
      const beforeSpan = incident.corpus_before
        ? `${incident.corpus_before.chunks}ch/${incident.corpus_before.files}f`
        : "?";
      const afterSpan = incident.corpus_after
        ? `${incident.corpus_after.chunks}ch/${incident.corpus_after.files}f`
        : "?";
      verifyFacts.push({
        label: baselineCorpusVerified ? "raw corpus diff" : "corpus",
        value: incident.corpus_unchanged
          ? "unchanged"
          : baselineCorpusVerified
            ? `differs (${beforeSpan} → ${afterSpan}); resolved via onboarding baseline`
            : `changed (${beforeSpan} → ${afterSpan})`,
      });
    }
  }

  // 7. OUTCOME (Recorded resolution, follow-up link, escalation, or automatic unwind)
  let outcomeStatus: PipelineStageStatus = "pending";
  let outcomeStatusLabel = "Pending";
  let outcomeSummary = "In progress";
  let outcomeExplanation = "Incident has not reached a final outcome yet.";

  if (rollbackEv?.status === "started" && !unwind && !isTerminal) {
    outcomeStatus = "running";
    outcomeStatusLabel = "Unwinding";
    outcomeSummary = "Rolling back repair";
    outcomeExplanation = rollbackEv.message;
  } else if (status === "RESOLVED") {
    outcomeStatus = "completed";
    outcomeStatusLabel = "Resolved";
    outcomeSummary = "Verified recovery";
    outcomeExplanation =
      incident.outcome || "Target recovered and post-repair checks passed.";
  } else if (status === "NO_FAULT") {
    outcomeStatus = "completed";
    outcomeStatusLabel = "No fault";
    outcomeSummary = "Target healthy";
    outcomeExplanation =
      incident.outcome || "No fault detected; no action required.";
  } else if (status === "APPROVED") {
    outcomeStatus = "completed";
    outcomeStatusLabel = "Approved";
    outcomeSummary = followUpRunId
      ? `Follow-up ${followUpRunId}`
      : "Follow-up queued";
    outcomeExplanation =
      incident.outcome ||
      "Operator approved the plan; repair executes in a follow-up run rather than this parent record.";
  } else if (unwind) {
    if (unwind.clean) {
      outcomeStatus = "rolled_back";
      outcomeStatusLabel = "Rolled back";
      outcomeSummary = `Restored ${unwind.restored}/${unwind.attempted}`;
      outcomeExplanation = `${unwind.restored} of ${unwind.attempted} action(s) verified restored against pre-state witness; incident escalated.`;
    } else {
      outcomeStatus = "failed";
      outcomeStatusLabel = unwind.restored > 0 ? "Partial unwind" : "Rollback failed";
      outcomeSummary = `${unwind.restored}/${unwind.attempted} restored`;
      outcomeExplanation =
        unwind.failures.join("; ") ||
        incident.outcome ||
        "Automatic unwind did not confirm full prior state restoration.";
    }
  } else if (act?.reverted) {
    outcomeStatus = "failed";
    outcomeStatusLabel = "Unverified rollback";
    outcomeSummary = "Inverse unverified";
    outcomeExplanation =
      "Action inverse ran, but no unwind verification record confirms prior state restoration.";
  } else if (rollbackEv?.status === "failed") {
    outcomeStatus = "failed";
    outcomeStatusLabel = "Rollback failed";
    outcomeSummary = "Unwind failed";
    outcomeExplanation = rollbackEv.message;
  } else if (status === "ESCALATED") {
    outcomeStatus = "failed";
    outcomeStatusLabel = "Escalated";
    outcomeSummary = incident.escalation_reason
      ? "Escalated to human"
      : "Closed escalated";
    outcomeExplanation =
      incident.escalation_reason ||
      incident.outcome ||
      "Incident escalated without autonomous resolution.";
  } else if (pausedAtGate) {
    outcomeStatus = "pending";
    outcomeStatusLabel = "Paused";
    outcomeSummary = "Awaiting operator";
    outcomeExplanation = "Outcome waits on human approve or reject decision.";
  }

  const outcomeFacts: PipelineStageFact[] = [
    { label: "status", value: status, mono: true },
  ];
  if (incident.outcome) {
    outcomeFacts.push({ label: "outcome", value: incident.outcome });
  }
  if (followUpRunId) {
    outcomeFacts.push({ label: "follow-up run", value: followUpRunId, mono: true });
  }
  if (unwind) {
    outcomeFacts.push({
      label: "unwind",
      value: `${unwind.restored}/${unwind.attempted} restored (${unwind.clean ? "verified clean" : "not clean"})`,
      mono: true,
    });
    if (unwind.failures.length > 0) {
      outcomeFacts.push({ label: "unwind failures", value: unwind.failures.join("; ") });
    }
  }
  if (incident.escalation_reason) {
    outcomeFacts.push({ label: "escalation", value: incident.escalation_reason });
  }

  const stages: PipelineStage[] = [
    {
      id: "detect",
      label: "Detect",
      status: detectStatus,
      statusLabel: detectStatusLabel,
      summary: detectSummary,
      explanation: detectExplanation,
      timestamp: formatStamp(det?.concluded_at || detectEv?.at || incident.detected_at),
      sourceNote: det ? "Incident detection payload" : detectEv ? "Execution event stream" : "Summary state",
      facts: detectFacts,
    },
    {
      id: "evidence",
      label: "Evidence",
      status: evidenceStatus,
      statusLabel: evidenceStatusLabel,
      summary: evidenceSummary,
      explanation: evidenceExplanation,
      timestamp: formatStamp(rca?.evidence_collected_at || evidenceEv?.at),
      sourceNote: rca ? "RCA evidence frame" : detEvidenceCount > 0 ? "Detection signals" : "Lifecycle state",
      facts: evidenceFacts,
    },
    {
      id: "diagnose",
      label: diagnoseStageLabel,
      status: diagnoseStatus,
      statusLabel: diagnoseStatusLabel,
      summary: diagnoseSummary,
      explanation: diagnoseExplanation,
      timestamp: formatStamp(rca?.at || validateEv?.at || diagnoseEv?.at || planEv?.at),
      sourceNote: deterministicMode ? "Deterministic fault lookup" : rca ? "LLM RCA + validator" : "Event stream",
      facts: diagnoseFacts,
    },
    {
      id: "gate",
      label: "Safety Gate",
      status: gateStatus,
      statusLabel: gateStatusLabel,
      summary: gateSummary,
      explanation: gateExplanation,
      timestamp: formatStamp(dec?.at || gateEv?.at),
      sourceNote: dec ? "Safety engine permit()" : "Lifecycle state",
      facts: gateFacts,
    },
    {
      id: "repair",
      label: "Repair",
      status: repairStatus,
      statusLabel: repairStatusLabel,
      summary: repairSummary,
      explanation: repairExplanation,
      timestamp: formatStamp(act?.executed_at || repairEv?.at || act?.prepared_at),
      sourceNote: act?.executed
        ? "Executor action record"
        : repairEv?.status === "ok"
          ? "Execution event stream (awaiting REST detail)"
          : act
            ? "Prepared action record"
            : "Lifecycle state",
      facts: repairFacts,
    },
    {
      id: "verify",
      label: "Verify",
      status: verifyStatus,
      statusLabel: verifyStatusLabel,
      summary: verifySummary,
      explanation: verifyExplanation,
      timestamp: formatStamp(verifyEv?.at),
      sourceNote: ver ? "Fast verification probes" : "Lifecycle state",
      facts: verifyFacts,
    },
    {
      id: "outcome",
      label: "Outcome",
      status: outcomeStatus,
      statusLabel: outcomeStatusLabel,
      summary: outcomeSummary,
      explanation: outcomeExplanation,
      timestamp: formatStamp(incident.resolved_at || resolveEv?.at || rollbackEv?.at),
      sourceNote: unwind ? "Undo stack unwind report" : "Incident lifecycle state",
      facts: outcomeFacts,
    },
  ];

  const completedCount = stages.filter(
    (s) => s.status === "completed" || s.status === "rolled_back",
  ).length;
  const runningStage = findLastMatch(stages, (s) => s.status === "running");
  const awaitingStage = stages.find((s) => s.status === "awaiting_approval");
  const failedStage = stages.find((s) => s.status === "failed");
  const rolledBackStage = stages.find((s) => s.status === "rolled_back");

  const activeStageId =
    runningStage?.id ??
    awaitingStage?.id ??
    rolledBackStage?.id ??
    failedStage?.id ??
    findLastMatch(stages, (s) => s.status === "completed")?.id ??
    null;

  // Headline + subheadline reflecting truthful execution checkpoint.
  let headline = "Monitoring run";
  let subheadline = isTerminal ? "Stored historical run" : "Evaluating state";

  if (pausedAtGate) {
    headline = "Paused at Safety Gate";
    subheadline = `Awaiting human approval${dec?.risk_tier ? ` · ${dec.risk_tier} risk` : ""}`;
  } else if (runningStage) {
    headline =
      runningStage.id === "detect"
        ? "Detecting target fault"
        : runningStage.id === "evidence"
          ? "Collecting evidence"
          : runningStage.id === "diagnose"
            ? deterministicMode
              ? "Selecting repair plan"
              : "Running AI diagnosis"
            : runningStage.id === "repair"
              ? "Executing repair"
              : runningStage.id === "verify"
                ? "Verifying recovery"
                : runningStage.id === "outcome"
                  ? "Unwinding repair"
                  : "Evaluating safety gate";
    subheadline = `${runningStage.summary}${isFollowUpRun ? " · follow-up run" : ""}`;
  } else if (isNoFault) {
    headline = "No fault detected";
    subheadline = "Target within SLO thresholds";
  } else if (status === "RESOLVED") {
    headline = "Recovery verified";
    subheadline = ver
      ? baselineCorpusVerified
        ? `${ver.total_s}s verification · baseline corpus check`
        : incident.corpus_unchanged === false
          ? `${ver.total_s}s verification · raw corpus differs`
          : `${ver.total_s}s verification · corpus unchanged`
      : "Incident resolved";
  } else if (status === "APPROVED") {
    headline = "Approved for follow-up run";
    subheadline = followUpRunId
      ? `Parent closed · fix runs as ${followUpRunId}`
      : "Parent approved · follow-up executes repair";
  } else if (unwind?.clean) {
    headline = "Rolled back after verification failure";
    subheadline = `Verified ${unwind.restored}/${unwind.attempted} restored · escalated`;
  } else if (unwind && !unwind.clean) {
    headline = unwind.restored > 0 ? "Automatic rollback incomplete" : "Automatic rollback failed";
    subheadline = unwind.failures[0] || "Prior state restoration not confirmed";
  } else if (status === "ESCALATED") {
    headline =
      gateStatus === "failed"
        ? "Denied at Safety Gate"
        : diagnoseStatus === "failed"
          ? "Stopped before execution"
          : detectStatus === "failed"
            ? "Escalated at Detection"
            : "Escalated to operator";
    subheadline = incident.escalation_reason || incident.outcome || "No automated resolution";
  } else if (!isTerminal) {
    headline =
      status === "DETECTED"
        ? "Fault detected"
        : status === "HEALING"
          ? "Healing lifecycle active"
          : "Loop running";
    subheadline = activeStageId ? `${activeStageId} stage` : "In progress";
  }

  const streamOffline = socketStatus === "disconnected" || socketStatus === "reconnecting";
  const activityEstablished =
    !isTerminal &&
    !pausedAtGate &&
    !detailError &&
    !streamOffline &&
    (Boolean(runningStage) ||
      status === "RUNNING" ||
      status === "DETECTED" ||
      status === "HEALING" ||
      (systemLoopRunning && runningIncidentId === targetId));

  let dataWarning: string | null = null;
  if (detailError) {
    dataWarning = detailError;
  } else if (!isTerminal && streamOffline) {
    dataWarning =
      socketStatus === "reconnecting"
        ? "Live stream reconnecting · pausing rotation until confirmed"
        : "Live stream disconnected · showing latest stored snapshot";
  } else if (storedStale) {
    dataWarning = "Stored timeline refresh failed · showing retained events";
  } else if (storedFailed && timeline.length === 0) {
    dataWarning = "Stored timeline unavailable · showing structured incident fields only";
  }

  return {
    hasSelection: true,
    incidentId: targetId,
    stages,
    segments: stages.map((s) => ({ id: s.id, status: s.status })),
    completedCount,
    activeStageId,
    headline,
    subheadline,
    inFlight: Boolean(activityEstablished),
    pausedAtGate,
    isHistorical: isTerminal,
    dataWarning,
    followUpRunId,
  };
}
