/**
 * Phase 5A verification suite: pure stage derivation (`deriveHealingStages`),
 * HealingEngine interactive & keyboard stage inspection, ring/connector animation
 * boundaries, incident-scoped WS isolation, ApprovalPanel draft/gate preservation
 * during live updates, and truthful follow-up/rollback/failure rendering.
 */

import fs from "node:fs";
import path from "node:path";

import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { GET, PUT, POST } = vi.hoisted(() => ({
  GET: vi.fn(),
  PUT: vi.fn(),
  POST: vi.fn(),
}));

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return { ...actual, api: { GET, PUT, POST } };
});

import OperationsPage from "@/app/page";
import { HealingEngine } from "@/components/incident/HealingEngine";
import { VerificationStrip } from "@/components/incident/VerificationStrip";
import type { Incident, IncidentSummary, LoopEvent } from "@/lib/api";
import { deriveHealingStages } from "@/lib/healingPipeline";

import * as fx from "./fixtures";
import { FakeSocket, lastSocket } from "./setup";

const makeIncident = (overrides: Partial<Incident> = {}): Incident => ({
  ...fx.resolvedIncident,
  ...overrides,
});

const ev = (
  seq: number,
  stage: string,
  status: LoopEvent["status"],
  message: string,
  incidentId = "INC-104512",
): LoopEvent => ({
  seq,
  at: `2026-10-16T10:45:${String(10 + seq).padStart(2, "0")}+00:00`,
  incident_id: incidentId,
  stage,
  status,
  message,
});

describe("deriveHealingStages — backend contract mapping", () => {
  it("maps the seven observable backend stages without inventing an unimplemented Learn node", () => {
    const model = deriveHealingStages({
      incident: fx.resolvedIncident,
      events: [],
      storedEvents: fx.events,
      socketStatus: "connected",
    });

    expect(model.stages.map((s) => s.id)).toEqual([
      "detect",
      "evidence",
      "diagnose",
      "gate",
      "repair",
      "verify",
      "outcome",
    ]);
    expect(model.stages.map((s) => s.label)).not.toContain("Learn");
    expect(model.stages[2]?.label).toBe("AI Diagnosis");
    expect(model.stages[6]?.label).toBe("Outcome");
    expect(model.completedCount).toBe(7);
    expect(model.isHistorical).toBe(true);
    expect(model.inFlight).toBe(false);
  });

  it("handles null incident, NO_FAULT, INSUFFICIENT_EVIDENCE, and missing detail payloads honestly", () => {
    const emptyModel = deriveHealingStages({
      incident: null,
      selectedId: "",
      socketStatus: "disconnected",
    });
    expect(emptyModel.hasSelection).toBe(false);
    expect(emptyModel.inFlight).toBe(false);
    expect(emptyModel.stages.every((s) => s.status === "unavailable")).toBe(true);

    const noFault = makeIncident({
      incident_id: "INC-NF",
      status: "NO_FAULT",
      fault_class: "",
      fault_name: "",
      outcome: "no fault detected; SLIs stayed within baseline",
      detection: {
        ...fx.resolvedIncident.detection!,
        verdict: "NO_FAULT",
        fault_class: "",
        fault_name: "",
        reasons: ["p95 latency 120ms <= 3000ms"],
      },
      rca: null,
      decision: null,
      action: null,
      verification: null,
      planned_action: "",
    });
    const noFaultModel = deriveHealingStages({ incident: noFault, socketStatus: "connected" });
    expect(noFaultModel.stages.find((s) => s.id === "detect")?.status).toBe("completed");
    expect(noFaultModel.stages.find((s) => s.id === "outcome")?.status).toBe("completed");
    expect(
      ["evidence", "diagnose", "gate", "repair", "verify"].every(
        (id) => noFaultModel.stages.find((s) => s.id === id)?.status === "skipped",
      ),
    ).toBe(true);

    const insuff = makeIncident({
      incident_id: "INC-INS",
      status: "ESCALATED",
      fault_class: "",
      fault_name: "",
      outcome: "escalated: insufficient evidence",
      escalation_reason: "detection probes lacked Prometheus signal",
      detection: {
        ...fx.resolvedIncident.detection!,
        verdict: "INSUFFICIENT_EVIDENCE",
        reasons: ["prometheus metrics missing"],
      },
      rca: null,
      decision: null,
      action: null,
      verification: null,
      planned_action: "",
    });
    const insuffModel = deriveHealingStages({ incident: insuff });
    expect(insuffModel.stages.find((s) => s.id === "detect")?.status).toBe("failed");
    expect(insuffModel.stages.find((s) => s.id === "diagnose")?.status).toBe("skipped");
    expect(insuffModel.stages.find((s) => s.id === "outcome")?.status).toBe("failed");

    const bareEscalated = makeIncident({
      incident_id: "INC-BARE",
      status: "ESCALATED",
      fault_class: "",
      diagnosed_by: "",
      detection: null,
      rca: null,
      decision: null,
      action: null,
      verification: null,
      unwind: null,
      planned_action: "",
      outcome: "",
    });
    const bareModel = deriveHealingStages({ incident: bareEscalated });
    expect(bareModel.stages.find((s) => s.id === "detect")?.status).toBe("unavailable");
    expect(bareModel.stages.find((s) => s.id === "verify")?.status).toBe("unavailable");
  });

  it("distinguishes deterministic lookup from AI diagnosis, validator rejection, and safety gate DENY", () => {
    const detInc = makeIncident({
      incident_id: "INC-DET",
      diagnosed_by: "deterministic",
      rca: null,
      detection: {
        ...fx.resolvedIncident.detection!,
        evidence: [
          {
            kind: "metric",
            source: "prometheus",
            value: "1",
            expected: "1",
            supports_fault: true,
          },
        ],
      },
    });
    const detModel = deriveHealingStages({ incident: detInc });
    expect(detModel.stages.find((s) => s.id === "diagnose")?.label).toBe("Plan lookup");
    expect(detModel.stages.find((s) => s.id === "diagnose")?.statusLabel).toBe("Deterministic");

    const detMissingPlan = makeIncident({
      incident_id: "INC-DET-MISS",
      status: "ESCALATED",
      diagnosed_by: "deterministic",
      rca: null,
      planned_action: "",
      action: null,
      decision: null,
      verification: null,
      escalation_reason: "no repair registered for F07",
    });
    const detMissModel = deriveHealingStages({ incident: detMissingPlan });
    expect(detMissModel.stages.find((s) => s.id === "diagnose")?.status).toBe("failed");
    expect(detMissModel.stages.find((s) => s.id === "gate")?.status).toBe("skipped");
    expect(detMissModel.stages.find((s) => s.id === "repair")?.status).toBe("skipped");

    const rejected = makeIncident({
      incident_id: "INC-REJ",
      status: "ESCALATED",
      planned_action: "",
      decision: null,
      action: null,
      verification: null,
      escalation_reason: "citations_resolve failed",
      rca: {
        ...fx.resolvedIncident.rca!,
        approved: false,
        approved_action: "",
        validation: {
          outcome: "REJECTED",
          approved_action: "",
          rejection_reasons: ["cited unknown EV-M99"],
          checks: [{ name: "citations_resolve", passed: false, detail: "EV-M99 missing" }],
        },
      },
    });
    const rejModel = deriveHealingStages({ incident: rejected });
    expect(rejModel.stages.find((s) => s.id === "diagnose")?.status).toBe("failed");
    expect(rejModel.stages.find((s) => s.id === "diagnose")?.statusLabel).toBe("Rejected");
    expect(
      rejModel.stages.find((s) => s.id === "diagnose")?.facts.find((f) => f.label === "confidence")?.value,
    ).toContain("uncalibrated");
    expect(rejModel.stages.find((s) => s.id === "gate")?.status).toBe("skipped");

    const denied = makeIncident({
      incident_id: "INC-DENY",
      status: "ESCALATED",
      action: null,
      verification: null,
      escalation_reason: "forbidden service",
      decision: {
        ...fx.resolvedIncident.decision!,
        verdict: "DENY",
        reasons: ["deny_list blocked"],
      },
    });
    const denyModel = deriveHealingStages({ incident: denied });
    expect(denyModel.stages.find((s) => s.id === "gate")?.status).toBe("failed");
    expect(denyModel.stages.find((s) => s.id === "gate")?.statusLabel).toBe("Denied");
    expect(denyModel.stages.find((s) => s.id === "repair")?.status).toBe("skipped");
    expect(denyModel.headline).toBe("Denied at Safety Gate");
  });

  it("distinguishes approved parent vs follow-up run, failed repair, confirmed unwind, partial unwind, and unverified revert", () => {
    const approvedParent = makeIncident({
      incident_id: "INC-PAR",
      status: "APPROVED",
      outcome: "approved by the operator; the fix runs as INC-FOLLOW-2",
      awaiting_approval: false,
      action: { ...fx.resolvedIncident.action!, executed: false },
      verification: null,
    });
    const parentModel = deriveHealingStages({ incident: approvedParent });
    expect(parentModel.followUpRunId).toBe("INC-FOLLOW-2");
    expect(parentModel.stages.find((s) => s.id === "gate")?.summary).toContain("INC-FOLLOW-2");
    expect(parentModel.stages.find((s) => s.id === "repair")?.status).toBe("skipped");
    expect(parentModel.stages.find((s) => s.id === "verify")?.status).toBe("skipped");
    expect(parentModel.headline).toBe("Approved for follow-up run");

    const followUp = makeIncident({
      incident_id: "INC-FOLLOW-2",
      status: "RESOLVED",
      outcome: "resolved (approved_from: INC-PAR)",
    });
    const followModel = deriveHealingStages({
      incident: followUp,
      storedEvents: [
        ev(1, "run", "started", "new run executing decision APPROVED by operator", "INC-FOLLOW-2"),
        ev(2, "diagnose", "ok", "carried over approved diagnosis from INC-PAR", "INC-FOLLOW-2"),
      ],
    });
    expect(followModel.stages.find((s) => s.id === "diagnose")?.summary).toContain("Carried over");
    expect(followModel.stages.find((s) => s.id === "outcome")?.status).toBe("completed");

    const failedRepair = makeIncident({
      incident_id: "INC-ACTFAIL",
      status: "ESCALATED",
      action: {
        ...fx.resolvedIncident.action!,
        executed: false,
        error: "LockBusyError: writer lock held",
      },
      verification: null,
    });
    const actFailModel = deriveHealingStages({ incident: failedRepair });
    expect(actFailModel.stages.find((s) => s.id === "repair")?.status).toBe("failed");
    expect(actFailModel.stages.find((s) => s.id === "verify")?.status).toBe("skipped");

    const rolledBack = makeIncident({
      incident_id: "INC-RB",
      status: "ESCALATED",
      outcome: "escalated after rollback",
      action: { ...fx.resolvedIncident.action!, executed: true, reverted: true },
      verification: {
        ...fx.resolvedIncident.verification!,
        passed: false,
        quality_ok: false,
      },
      unwind: { attempted: 1, restored: 1, clean: true, failures: [] },
    });
    const rbModel = deriveHealingStages({ incident: rolledBack });
    expect(rbModel.stages.find((s) => s.id === "verify")?.status).toBe("failed");
    expect(rbModel.stages.find((s) => s.id === "verify")?.summary).toContain("fast quality failed");
    expect(rbModel.stages.find((s) => s.id === "repair")?.status).toBe("rolled_back");
    expect(rbModel.stages.find((s) => s.id === "repair")?.statusLabel).toBe("Rolled back");
    expect(rbModel.stages.find((s) => s.id === "outcome")?.status).toBe("rolled_back");
    expect(rbModel.headline).toBe("Rolled back after verification failure");

    const partialUnwind = makeIncident({
      incident_id: "INC-PART",
      status: "ESCALATED",
      action: { ...fx.resolvedIncident.action!, executed: true, reverted: false },
      unwind: { attempted: 2, restored: 1, clean: false, failures: ["container restart timed out"] },
    });
    const partModel = deriveHealingStages({ incident: partialUnwind });
    expect(partModel.stages.find((s) => s.id === "repair")?.status).toBe("failed");
    expect(partModel.stages.find((s) => s.id === "repair")?.statusLabel).toBe("Partial unwind");
    expect(partModel.stages.find((s) => s.id === "outcome")?.status).toBe("failed");
    expect(partModel.stages.find((s) => s.id === "outcome")?.statusLabel).toBe("Partial unwind");
    expect(partModel.subheadline).toContain("container restart timed out");

    const unverifiedRevert = makeIncident({
      incident_id: "INC-UNVER-RB",
      status: "ESCALATED",
      action: { ...fx.resolvedIncident.action!, executed: true, reverted: true },
      unwind: null,
    });
    const unverifiedModel = deriveHealingStages({ incident: unverifiedRevert });
    expect(unverifiedModel.stages.find((s) => s.id === "repair")?.status).toBe("failed");
    expect(unverifiedModel.stages.find((s) => s.id === "repair")?.statusLabel).toBe("Inverse ran");
    expect(unverifiedModel.stages.find((s) => s.id === "outcome")?.status).toBe("failed");
    expect(unverifiedModel.stages.find((s) => s.id === "outcome")?.statusLabel).toBe("Unverified rollback");
  });

  it("enforces live socket isolation, pauses rotation on reconnecting/disconnected streams, and deduplicates out-of-order events", () => {
    const activeInc = makeIncident({
      incident_id: "INC-LIVE-1",
      status: "HEALING",
      resolved_at: "",
      decision: { ...fx.resolvedIncident.decision!, verdict: "ALLOW_AUTO" },
      action: { ...fx.resolvedIncident.action!, incident_id: "INC-LIVE-1", executed: false },
      verification: null,
      outcome: "",
    });

    const connected = deriveHealingStages({
      incident: activeInc,
      socketStatus: "connected",
      events: [
        ev(4, "verify", "started", "probing health", "INC-LIVE-1"),
        // Out-of-order earlier event + duplicate seq + unscoped & foreign events must behave safely
        ev(2, "repair", "started", "applying rollback_config", "INC-LIVE-1"),
        ev(2, "repair", "started", "applying rollback_config", "INC-LIVE-1"),
        ev(99, "detect", "failed", "FOREIGN", "INC-FOREIGN"),
        ev(100, "detect", "failed", "UNSCOPED", ""),
      ],
      storedEvents: [
        // Legacy stored event without incident_id is accepted only from stored endpoint
        { seq: 1, at: "2026-10-16T10:45:05+00:00", incident_id: "", stage: "detect", status: "ok", message: "detected F06" },
      ],
    });

    expect(connected.inFlight).toBe(true);
    expect(connected.stages.find((s) => s.id === "detect")?.status).toBe("completed");
    expect(connected.stages.find((s) => s.id === "repair")?.status).toBe("running");

    const reconnecting = deriveHealingStages({
      incident: activeInc,
      socketStatus: "reconnecting",
      events: [ev(2, "repair", "started", "applying rollback_config", "INC-LIVE-1")],
    });
    expect(reconnecting.inFlight).toBe(false);
    expect(reconnecting.dataWarning).toContain("reconnecting");

    const disconnected = deriveHealingStages({
      incident: activeInc,
      socketStatus: "disconnected",
      storedStale: true,
    });
    expect(disconnected.inFlight).toBe(false);
    expect(disconnected.dataWarning).toContain("disconnected");
  });
});

describe("HealingEngine component interactions and keyboard accessibility", () => {
  it("supports keyboard inspection, Escape focus restoration, follow-up opening, and switch resets", async () => {
    const user = userEvent.setup();
    const onOpenIncident = vi.fn();

    const approvedParent = makeIncident({
      incident_id: "INC-PAR-1",
      status: "APPROVED",
      outcome: "approved by the operator; the fix runs as INC-FOLLOW-9",
      awaiting_approval: false,
      action: { ...fx.resolvedIncident.action!, incident_id: "INC-PAR-1", executed: false },
      verification: null,
    });
    const modelA = deriveHealingStages({
      incident: approvedParent,
      socketStatus: "connected",
    });

    const { rerender } = render(
      <HealingEngine
        model={modelA}
        incident={approvedParent}
        selectedId="INC-PAR-1"
        title="F06 Retrieval collapse"
        meta="simple-rag · backend · INC-PAR-1"
        onOpenIncident={onOpenIncident}
      />,
    );

    const gateBtn = screen.getByRole("button", { name: /^Safety Gate:/ });
    gateBtn.focus();
    await user.keyboard("{Enter}");

    const detailRegion = screen.getByRole("region", { name: "Safety Gate stage details" });
    expect(within(detailRegion).getByText(/INC-FOLLOW-9/)).toBeInTheDocument();
    expect(gateBtn).toHaveAttribute("aria-expanded", "true");

    const closeBtn = within(detailRegion).getByRole("button", { name: "Close Safety Gate details" });
    closeBtn.focus();
    await user.keyboard("{Escape}");

    expect(screen.queryByRole("region", { name: "Safety Gate stage details" })).not.toBeInTheDocument();
    expect(document.activeElement).toBe(gateBtn);

    // Inspect Outcome and activate the follow-up run shortcut
    const outcomeBtn = screen.getByRole("button", { name: /^Outcome:/ });
    await user.click(outcomeBtn);
    await user.click(screen.getByRole("button", { name: "Open follow-up incident INC-FOLLOW-9" }));
    expect(onOpenIncident).toHaveBeenCalledWith("INC-FOLLOW-9");

    // Switching incidents clears any open stage drawer and suppresses initial connector animation
    const modelB = deriveHealingStages({
      incident: fx.awaitingIncident,
      socketStatus: "connected",
    });
    rerender(
      <HealingEngine
        model={modelB}
        incident={fx.awaitingIncident}
        selectedId={fx.awaitingIncident.incident_id}
        title="F06 Retrieval collapse"
        meta="simple-rag · INC-110233"
      />,
    );
    expect(screen.queryByRole("region", { name: /stage details/i })).not.toBeInTheDocument();
    expect(screen.getByText("Paused at Safety Gate")).toBeInTheDocument();
    const list = document.querySelector(".k-engine-stages");
    expect(list?.getAttribute("data-animate-connectors")).toBe("false");
  });

  it("animates ring only when actively healing and keeps reduced-motion suppression in CSS", () => {
    const runningInc = makeIncident({
      incident_id: "INC-RUN-RING",
      status: "HEALING",
      resolved_at: "",
      decision: { ...fx.resolvedIncident.decision!, verdict: "ALLOW_AUTO" },
      action: { ...fx.resolvedIncident.action!, executed: false },
      verification: null,
    });
    const liveModel = deriveHealingStages({
      incident: runningInc,
      socketStatus: "connected",
      events: [ev(2, "repair", "started", "applying rollback_config", "INC-RUN-RING")],
    });
    const { container, rerender } = render(
      <HealingEngine
        model={liveModel}
        incident={runningInc}
        selectedId="INC-RUN-RING"
        title="F06 Retrieval collapse"
        meta="simple-rag"
      />,
    );

    const activeArc = container.querySelector(".k-loop-spin-arc");
    expect(activeArc).toHaveStyle({ animation: "k-spin 2.6s linear infinite" });

    // Awaiting approval pauses rotation immediately on same incident
    const pausedModel = deriveHealingStages({
      incident: fx.awaitingIncident,
      socketStatus: "connected",
    });
    rerender(
      <HealingEngine
        model={pausedModel}
        incident={fx.awaitingIncident}
        selectedId={fx.awaitingIncident.incident_id}
        title="F06 Retrieval collapse"
        meta="simple-rag"
      />,
    );
    expect(container.querySelector(".k-loop-spin-arc")).toBeNull();

    // Historical resolved run never animates
    const histModel = deriveHealingStages({
      incident: fx.resolvedIncident,
      socketStatus: "connected",
    });
    rerender(
      <HealingEngine
        model={histModel}
        incident={fx.resolvedIncident}
        selectedId={fx.resolvedIncident.incident_id}
        title="F06 Retrieval collapse"
        meta="simple-rag"
      />,
    );
    expect(container.querySelector(".k-loop-spin-arc")).toBeNull();

    const css = fs.readFileSync(path.resolve(__dirname, "../app/globals.css"), "utf8");
    expect(css).toMatch(/@media\s*\(prefers-reduced-motion:\s*reduce\)/);
    expect(css).toContain("animation-duration: 0.01ms !important");
    expect(css).toContain("transition-duration: 0.01ms !important");
  });

  it("preserves repair completion when verify starts ahead of REST action.executed sync, and flags unconfirmed execution honestly", () => {
    const baseFollow: Incident = makeIncident({
      incident_id: "INC-FOLLOW-SYNC",
      status: "HEALING",
      resolved_at: "",
      decision: { ...fx.resolvedIncident.decision!, verdict: "ALLOW_AUTO" },
      action: { ...fx.resolvedIncident.action!, incident_id: "INC-FOLLOW-SYNC", executed: false },
      verification: null,
    });

    // Repair ok streamed right before verify started while REST still reports executed=false
    const withStreamOk = deriveHealingStages({
      incident: baseFollow,
      socketStatus: "connected",
      events: [
        ev(2, "repair", "ok", "rollback_config executed; inverse recorded", "INC-FOLLOW-SYNC"),
        ev(3, "verify", "started", "verification started", "INC-FOLLOW-SYNC"),
      ],
    });
    const repairStage = withStreamOk.stages.find((s) => s.id === "repair");
    expect(repairStage?.status).toBe("completed");
    expect(repairStage?.statusLabel).toBe("Reported");
    expect(repairStage?.sourceNote).toContain("awaiting REST detail");
    expect(withStreamOk.stages.find((s) => s.id === "verify")?.status).toBe("running");

    // Verify started with neither action.executed nor repair:ok must never fabricate execution
    const missingRepairConfirm = deriveHealingStages({
      incident: baseFollow,
      socketStatus: "connected",
      events: [ev(3, "verify", "started", "verification started", "INC-FOLLOW-SYNC")],
    });
    const unconfirmed = missingRepairConfirm.stages.find((s) => s.id === "repair");
    expect(unconfirmed?.status).toBe("unavailable");
    expect(unconfirmed?.statusLabel).toBe("Unconfirmed");
  });

  it("reports accurate ring stage counters and skip counts across early exit and rollback outcomes", () => {
    const noFault = makeIncident({
      incident_id: "INC-NF-RING",
      status: "NO_FAULT",
      fault_class: "",
      rca: null,
      decision: null,
      action: null,
      verification: null,
      planned_action: "",
      detection: { ...fx.resolvedIncident.detection!, verdict: "NO_FAULT", fault_class: "", fault_name: "" },
    });
    const { rerender } = render(
      <HealingEngine
        model={deriveHealingStages({ incident: noFault, socketStatus: "connected" })}
        incident={noFault}
        selectedId="INC-NF-RING"
        title="No fault class"
        meta="simple-rag"
      />,
    );
    expect(screen.getByRole("img", { name: /2 of 7 stages ran \(5 skipped\)/i })).toBeInTheDocument();
    expect(screen.getByText(/5 skipped/)).toBeInTheDocument();

    const rolledBack = makeIncident({
      incident_id: "INC-RB-RING",
      status: "ESCALATED",
      action: { ...fx.resolvedIncident.action!, executed: true, reverted: true },
      verification: { ...fx.resolvedIncident.verification!, passed: false, quality_ok: false },
      unwind: { attempted: 1, restored: 1, clean: true, failures: [] },
    });
    rerender(
      <HealingEngine
        model={deriveHealingStages({ incident: rolledBack, socketStatus: "connected" })}
        incident={rolledBack}
        selectedId="INC-RB-RING"
        title="F06 Retrieval collapse"
        meta="simple-rag"
      />,
    );
    expect(screen.getByRole("img", { name: /7 of 7 stages ran/i })).toBeInTheDocument();

    const denied = makeIncident({
      incident_id: "INC-DENY-RING",
      status: "ESCALATED",
      action: null,
      verification: null,
      decision: { ...fx.resolvedIncident.decision!, verdict: "DENY", reasons: ["deny_list"] },
    });
    rerender(
      <HealingEngine
        model={deriveHealingStages({ incident: denied, socketStatus: "connected" })}
        incident={denied}
        selectedId="INC-DENY-RING"
        title="F06 Retrieval collapse"
        meta="simple-rag"
      />,
    );
    expect(screen.getByRole("img", { name: /5 of 7 stages ran \(2 skipped\)/i })).toBeInTheDocument();
  });
});

describe("OperationsPage Healing Engine live stream and ApprovalPanel integration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    FakeSocket.instances.length = 0;
    window.history.replaceState({}, "", "/");
  });

  it("advances stages via live WS events, ignores unscoped events, and preserves ApprovalPanel draft & scroll gate", async () => {
    const runningInc: Incident = {
      ...fx.awaitingIncident,
      incident_id: "INC-LIVE-DASH",
      status: "RUNNING",
      fault_class: "",
      fault_name: "",
      outcome: "",
      awaiting_approval: false,
      rca: null,
      decision: null,
      action: null,
      verification: null,
      detection: null,
    };
    const awaitingLive: Incident = {
      ...fx.awaitingIncident,
      incident_id: "INC-LIVE-DASH",
    };

    let currentIncident = runningInc;
    let summary: IncidentSummary = {
      ...fx.summaries[0]!,
      incident_id: "INC-LIVE-DASH",
      status: "RUNNING",
      fault_class: "",
      fault_name: "",
      resolved_at: "",
    };

    GET.mockImplementation((route: string, opts?: { params?: { path?: { incident_id?: string } } }) => {
      if (route === "/v1/system") {
        return Promise.resolve({
          data: { ...fx.system, loop_running: true, running_incident_id: "INC-LIVE-DASH" },
          error: undefined,
        });
      }
      if (route === "/v1/mode") return Promise.resolve({ data: fx.modeState, error: undefined });
      if (route === "/v1/auto-check") {
        return Promise.resolve({
          data: { enabled: false, every_s: 300, next_at: null, last_at: null, last_result: "" },
          error: undefined,
        });
      }
      if (route === "/v1/metrics") return Promise.resolve({ data: fx.metrics, error: undefined });
      if (route === "/v1/incidents") {
        return Promise.resolve({ data: [summary], error: undefined });
      }
      if (route === "/v1/logs") return Promise.resolve({ data: [], error: undefined });
      if (route === "/v1/incidents/{incident_id}") {
        const id = opts?.params?.path?.incident_id;
        return Promise.resolve({
          data: id === "INC-LIVE-DASH" ? currentIncident : fx.resolvedIncident,
          error: undefined,
        });
      }
      if (route === "/v1/incidents/{incident_id}/events") {
        return Promise.resolve({ data: [], error: undefined });
      }
      return Promise.resolve({ data: undefined, error: undefined });
    });

    render(<OperationsPage />);

    const engine = await screen.findByRole("region", {
      name: "Kavach Healing Engine execution pipeline",
    });
    expect(await within(engine).findByText("Probing target")).toBeInTheDocument();

    const sock = lastSocket();
    expect(sock).toBeDefined();

    // Foreign / unscoped WS events must be ignored completely by the pipeline & timeline
    act(() => {
      sock!.receive(ev(1, "diagnose", "failed", "unscoped leak", ""));
      sock!.receive(ev(2, "repair", "failed", "foreign leak", "INC-OTHER"));
      sock!.receive(ev(3, "detect", "ok", "detected F06 retrieval_collapse on backend", "INC-LIVE-DASH"));
      sock!.receive(ev(4, "evidence", "ok", "collected 4 items", "INC-LIVE-DASH"));
      sock!.receive(ev(5, "diagnose", "started", "querying llama3.2", "INC-LIVE-DASH"));
    });

    await waitFor(() => {
      expect(within(engine).getByText("Running AI diagnosis")).toBeInTheDocument();
      expect(within(engine).getByText("Querying LLM RCA")).toBeInTheDocument();
    });

    // Incident moves to AWAITING_APPROVAL -> ApprovalPanel mounts; operator scrolls & types a draft
    currentIncident = awaitingLive;
    summary = {
      ...fx.summaries[0]!,
      incident_id: "INC-LIVE-DASH",
      status: "AWAITING_APPROVAL",
      resolved_at: "",
    };
    act(() => {
      sock!.receive(
        ev(6, "gate", "ok", "permit returned REQUIRE_APPROVAL (MEDIUM); no write performed", "INC-LIVE-DASH"),
      );
      sock!.receive(ev(7, "resolve", "ok", "incident AWAITING_APPROVAL", "INC-LIVE-DASH"));
    });

    const inspector = await screen.findByRole("complementary", { name: "Inspector" });
    const planRegion = await within(inspector).findByLabelText(/Proposed plan/);
    Object.defineProperty(planRegion, "scrollHeight", { configurable: true, value: 400 });
    Object.defineProperty(planRegion, "clientHeight", { configurable: true, value: 200 });
    Object.defineProperty(planRegion, "scrollTop", { configurable: true, writable: true, value: 200 });
    fireEvent.scroll(planRegion);

    const approveTrigger = await within(inspector).findByRole("button", { name: "Approve repair" });
    await waitFor(() => expect(approveTrigger).toBeEnabled());

    // Open rejection form and enter a draft, then push another live WS event on the same incident
    fireEvent.click(within(inspector).getByRole("button", { name: "Reject" }));
    const reasonInput = await within(inspector).findByLabelText(/Why are you refusing/i);
    fireEvent.change(reasonInput, { target: { value: "Verify baseline first" } });

    // Incoming same-incident WS stage event must NOT wipe draft, unlock/relock gate, or lose ring pause
    act(() => {
      sock!.receive(ev(7, "gate", "info", "still paused awaiting review", "INC-LIVE-DASH"));
    });

    expect((reasonInput as HTMLTextAreaElement).value).toBe("Verify baseline first");
    expect(within(engine).getByText("Paused at Safety Gate")).toBeInTheDocument();
  });

  it("preserves failed verification when unwind fails/is partial, handles baseline-verified corpus recovery vs mismatch, treats intermediate verify/ok as active, and works without Array.prototype.findLast", () => {
    // Thread 6: Incomplete unwind AFTER verification failed must keep Verify Failed (not Skipped),
    // while failure BEFORE execution still marks Verify Skipped.
    const failedVerifyPartialUnwind = makeIncident({
      incident_id: "INC-VERFAIL-PARTUNWIND",
      status: "ESCALATED",
      action: { ...fx.resolvedIncident.action!, executed: true, reverted: true },
      verification: { ...fx.resolvedIncident.verification!, passed: false, quality_ok: false },
      unwind: { attempted: 2, restored: 1, clean: false, failures: ["container restart timed out"] },
    });
    const t6Model = deriveHealingStages({ incident: failedVerifyPartialUnwind });
    expect(t6Model.stages.find((s) => s.id === "repair")?.status).toBe("failed");
    expect(t6Model.stages.find((s) => s.id === "repair")?.statusLabel).toBe("Partial unwind");
    expect(t6Model.stages.find((s) => s.id === "verify")?.status).toBe("failed");
    expect(t6Model.stages.find((s) => s.id === "verify")?.statusLabel).toBe("Failed");
    expect(t6Model.stages.find((s) => s.id === "verify")?.summary).toContain("fast quality failed");
    expect(t6Model.stages.find((s) => s.id === "outcome")?.statusLabel).toBe("Partial unwind");

    // Thread 7a: Onboarding-baseline recovery where raw before ({0,0}) != after ({30,2}) and status is RESOLVED
    const baselineRecovered = makeIncident({
      incident_id: "INC-BASE-CORPUS",
      status: "RESOLVED",
      corpus_before: { chunks: 0, files: 0 },
      corpus_after: { chunks: 30, files: 2 },
      corpus_unchanged: false,
      verification: { ...fx.resolvedIncident.verification!, passed: true, health_ok: true, quality_ok: true },
    });
    const t7Pass = deriveHealingStages({ incident: baselineRecovered });
    expect(t7Pass.stages.find((s) => s.id === "verify")?.status).toBe("completed");
    expect(t7Pass.stages.find((s) => s.id === "verify")?.statusLabel).toBe("Passed");
    expect(t7Pass.headline).toBe("Recovery verified");
    expect(t7Pass.subheadline).toContain("baseline corpus check");
    expect(t7Pass.subheadline).not.toContain("corpus unchanged");
    const rawDiffFact = t7Pass.stages
      .find((s) => s.id === "verify")
      ?.facts.find((f) => f.label === "raw corpus diff");
    expect(rawDiffFact?.value).toContain("0ch/0f → 30ch/2f");

    const stripView = render(
      <VerificationStrip verification={baselineRecovered.verification ?? null} incident={baselineRecovered} />,
    );
    expect(screen.getByText(/resolved via onboarding baseline check/i)).toBeInTheDocument();
    expect(screen.queryByText(/changed, which blocks resolution/i)).not.toBeInTheDocument();
    stripView.unmount();

    // Thread 7b: Genuine corpus mismatch on ESCALATED incident must still fail verification
    const genuineMismatch = makeIncident({
      incident_id: "INC-CORPUS-MISMATCH",
      status: "ESCALATED",
      corpus_before: { chunks: 30, files: 2 },
      corpus_after: { chunks: 12, files: 1 },
      corpus_unchanged: false,
      action: { ...fx.resolvedIncident.action!, executed: true, reverted: true },
      verification: { ...fx.resolvedIncident.verification!, passed: true, health_ok: true, quality_ok: true },
      unwind: { attempted: 1, restored: 1, clean: true, failures: [] },
    });
    const t7Fail = deriveHealingStages({ incident: genuineMismatch });
    expect(t7Fail.stages.find((s) => s.id === "verify")?.status).toBe("failed");
    expect(t7Fail.stages.find((s) => s.id === "verify")?.summary).toContain("corpus changed");

    // Thread 8: Intermediate wait_healthy verify/ok stays Active until final verification passed or failure arrives
    const restarting = makeIncident({
      incident_id: "INC-SETTLE-VERIFY",
      status: "HEALING",
      resolved_at: "",
      decision: { ...fx.resolvedIncident.decision!, verdict: "ALLOW_AUTO" },
      action: { ...fx.resolvedIncident.action!, incident_id: "INC-SETTLE-VERIFY", action: "restart_container", executed: true },
      verification: null,
      outcome: "",
    });
    const settled = deriveHealingStages({
      incident: restarting,
      socketStatus: "connected",
      events: [
        ev(1, "verify", "started", "verification started: health probe and the 3 fast-set cases", "INC-SETTLE-VERIFY"),
        ev(2, "verify", "ok", "waited for the target to report healthy after restart_container: healthy", "INC-SETTLE-VERIFY"),
      ],
    });
    expect(settled.stages.find((s) => s.id === "verify")?.status).toBe("running");
    expect(settled.stages.find((s) => s.id === "verify")?.statusLabel).toBe("Active");
    expect(settled.inFlight).toBe(true);

    const laterFailed = deriveHealingStages({
      incident: restarting,
      socketStatus: "connected",
      events: [
        ev(1, "verify", "started", "verification started: health probe and the 3 fast-set cases", "INC-SETTLE-VERIFY"),
        ev(2, "verify", "ok", "waited for the target to report healthy after restart_container: healthy", "INC-SETTLE-VERIFY"),
        ev(3, "verify", "failed", "fast verification did not pass after the repair", "INC-SETTLE-VERIFY"),
      ],
    });
    expect(laterFailed.stages.find((s) => s.id === "verify")?.status).toBe("failed");

    const finalOk = deriveHealingStages({
      incident: restarting,
      socketStatus: "connected",
      events: [
        ev(1, "verify", "started", "verification started: health probe and the 3 fast-set cases", "INC-SETTLE-VERIFY"),
        ev(2, "verify", "ok", "waited for the target to report healthy after restart_container: healthy", "INC-SETTLE-VERIFY"),
        ev(3, "verify", "ok", "verification passed: health ok, fast set 100% in 1.1s, repair applied, scope respected, corpus unchanged", "INC-SETTLE-VERIFY"),
      ],
    });
    expect(finalOk.stages.find((s) => s.id === "verify")?.status).toBe("completed");
    expect(finalOk.stages.find((s) => s.id === "verify")?.statusLabel).toBe("Passed");

    // Thread 9: Browsers lacking Array.prototype.findLast / findLastIndex must still derive and render cleanly
    const proto = Array.prototype as unknown as {
      findLast?: unknown;
      findLastIndex?: unknown;
    };
    const origFindLast = Object.getOwnPropertyDescriptor(Array.prototype, "findLast");
    const origFindLastIndex = Object.getOwnPropertyDescriptor(Array.prototype, "findLastIndex");
    try {
      Object.defineProperty(Array.prototype, "findLast", {
        configurable: true,
        writable: true,
        value: undefined,
      });
      Object.defineProperty(Array.prototype, "findLastIndex", {
        configurable: true,
        writable: true,
        value: undefined,
      });

      const compatModel = deriveHealingStages({
        incident: restarting,
        socketStatus: "connected",
        events: [
          ev(1, "verify", "ok", "waited for the target to report healthy after restart_container: healthy", "INC-SETTLE-VERIFY"),
        ],
      });
      expect(compatModel.activeStageId).toBe("verify");

      render(
        <HealingEngine
          model={compatModel}
          incident={restarting}
          selectedId="INC-SETTLE-VERIFY"
          title="F01 Endpoint outage"
          meta="simple-rag"
        />,
      );
      expect(screen.getByRole("img", { name: /Stage 6 of 7: Verify/i })).toBeInTheDocument();
    } finally {
      if (origFindLast) Object.defineProperty(Array.prototype, "findLast", origFindLast);
      else delete proto.findLast;
      if (origFindLastIndex) Object.defineProperty(Array.prototype, "findLastIndex", origFindLastIndex);
      else delete proto.findLastIndex;
    }
  });
});
