/**
 * Phase 5B + 5C verification suite: ConfigDiffView extraction & fallbacks,
 * Diagnosis -> Evidence citation focus navigation, numeric evidence comparison,
 * ApprovalPanel plan-mutation review invalidation, identical-poll preservation,
 * and OperationsPage narrative / decision integration.
 */

import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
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
import { ActionPlan } from "@/components/incident/ActionPlan";
import { ConfigDiffView, extractParameterDiffs } from "@/components/incident/ConfigDiffView";
import { DiagnosisCard } from "@/components/incident/DiagnosisCard";
import { EvidenceList } from "@/components/incident/EvidenceList";
import { ApprovalPanel } from "@/components/safety/ApprovalPanel";
import type { Action, Incident, IncidentSummary } from "@/lib/api";

import * as fx from "./fixtures";
import { FakeSocket } from "./setup";

const makeAction = (overrides: Partial<Action> = {}): Action => ({
  ...fx.resolvedIncident.action!,
  ...overrides,
});

describe("ConfigDiffView — structured parameter diff & honest fallbacks", () => {
  it("separates changed parameters from identical settings and discloses missing half-pairs honestly", async () => {
    const user = userEvent.setup();
    const actMulti = makeAction({
      inverse_settings: {
        rerank_threshold: 0.999,
        top_k: 5,
      },
      requested_settings: {
        rerank_threshold: 0.35,
        top_k: 5,
        fallback_timeout_s: 12,
      },
    });

    const parsed = extractParameterDiffs(actMulti);
    expect(parsed.mode).toBe("diff");
    expect(parsed.changed.map((c) => c.key)).toEqual([
      "fallback_timeout_s",
      "rerank_threshold",
    ]);
    expect(parsed.unchanged.map((u) => u.key)).toEqual(["top_k"]);

    render(<ConfigDiffView action={actMulti} />);
    expect(screen.getByText("rerank_threshold")).toBeInTheDocument();
    expect(screen.getByText("0.999")).toBeInTheDocument();
    expect(screen.getByText("0.35")).toBeInTheDocument();
    // Missing prior key is never invented as a fabricated baseline
    expect(screen.getByText("fallback_timeout_s")).toBeInTheDocument();
    expect(screen.getByText("Not recorded")).toBeInTheDocument();

    // Identical settings start collapsed behind a button (never a <details> group)
    expect(screen.queryByRole("group")).not.toBeInTheDocument();
    const unchangedToggle = screen.getByRole("button", {
      name: /Unchanged parameters \(1\)/i,
    });
    await user.click(unchangedToggle);
    expect(screen.getByText("top_k")).toBeInTheDocument();
  });

  it("handles non-configuration runtime actions and falls back cleanly for nested objects", () => {
    const restartAct = makeAction({
      action: "restart_service",
      inverse_settings: {},
      requested_settings: {},
      restored_files: ["prompts/rag_system.txt"],
    });
    const { rerender } = render(<ConfigDiffView action={restartAct} />);
    expect(screen.getByText("Runtime action")).toBeInTheDocument();
    expect(screen.getByText(/prompts\/rag_system\.txt/)).toBeInTheDocument();

    // Force nested JSON structure cleanly without throwing or fabricating diffs
    const nestedAct = makeAction({
      inverse_settings: { complex: { nested: true } } as unknown as Action["inverse_settings"],
      requested_settings: { complex: { nested: false } } as unknown as Action["requested_settings"],
    });
    rerender(<ConfigDiffView action={nestedAct} />);
    expect(screen.getByText(/Structured key diff unavailable/i)).toBeInTheDocument();
    expect(screen.getByText('{"complex":{"nested":true}}')).toBeInTheDocument();
  });

  it("omits duplicate ConfigDiffView inside ActionPlan while ApprovalPanel is actively parked above it", () => {
    const { rerender } = render(
      <ActionPlan
        action={fx.awaitingIncident.action ?? null}
        plannedAction={fx.awaitingIncident.planned_action ?? null}
        decision={fx.awaitingIncident.decision ?? null}
        status="AWAITING_APPROVAL"
        awaitingApproval
      />,
    );
    expect(screen.queryByText("Recorded pre-state / undo")).not.toBeInTheDocument();
    expect(screen.getByText("undo:")).toBeInTheDocument();

    rerender(
      <ActionPlan
        action={fx.resolvedIncident.action ?? null}
        plannedAction={fx.resolvedIncident.planned_action ?? null}
        decision={fx.resolvedIncident.decision ?? null}
        status="RESOLVED"
        awaitingApproval={false}
      />,
    );
    expect(screen.getByText("Recorded pre-state / undo")).toBeInTheDocument();
    expect(screen.getByText("Applied target value")).toBeInTheDocument();
  });

  it("distinguishes partial unwind from confirmed current state in diff labels", () => {
    render(
      <ActionPlan
        action={{ ...fx.resolvedIncident.action!, executed: true, reverted: true }}
        plannedAction="rollback_config"
        unwind={{ attempted: 2, restored: 1, clean: false, failures: ["restart timed out"] }}
        decision={fx.resolvedIncident.decision ?? null}
        status="ESCALATED"
      />,
    );
    expect(screen.getByText("Inverse target (unwind incomplete)")).toBeInTheDocument();
    expect(screen.getByText("Previously applied value")).toBeInTheDocument();
    expect(screen.queryByText("Applied target value")).not.toBeInTheDocument();
  });
});

describe("DiagnosisCard — concise causal explanation vs detailed reasoning", () => {
  it("shows first-sentence causal summary without repeating fault title while keeping additional reasoning expandable", async () => {
    const user = userEvent.setup();
    render(
      <DiagnosisCard
        rca={{
          ...fx.resolvedIncident.rca!,
          diagnosis: {
            ...fx.resolvedIncident.rca!.diagnosis!,
            reasoning:
              "Rerank threshold rose to 0.999 and filtered every document out. Detailed trace: EV-M01 remained at 0.658 while EV-M02 dropped to zero.",
          },
        }}
        onCitationClick={() => {}}
      />,
    );

    expect(
      screen.getByText("Rerank threshold rose to 0.999 and filtered every document out."),
    ).toBeVisible();
    expect(screen.queryByText(/^Cause:/)).not.toBeInTheDocument();
    const detailText = screen.getByText(/Detailed trace: EV-M01 remained at 0\.658/);
    expect(detailText).not.toBeVisible();
    await user.click(screen.getByText("Model's reasoning"));
    expect(detailText).toBeVisible();
  });
});

describe("EvidenceList — categorization, numeric deltas & citation focus", () => {
  it("computes numeric delta only when both value and expected parse as numbers, and moves focus on citation", async () => {
    const items = fx.resolvedIncident.rca!.evidence;
    const { rerender } = render(
      <EvidenceList
        items={items}
        citedIds={["EV-C01", "EV-M02"]}
        openId=""
        citationFocusSeq={0}
        onOpenChange={() => {}}
      />,
    );

    expect(screen.getByText("2 metric")).toBeInTheDocument();
    expect(screen.getByText("1 config")).toBeInTheDocument();
    expect(screen.getByText("1 log")).toBeInTheDocument();

    rerender(
      <EvidenceList
        items={items}
        citedIds={["EV-C01", "EV-M02"]}
        openId="EV-C01"
        citationFocusSeq={1}
        onOpenChange={() => {}}
      />,
    );

    // Wait for effect to reveal and focus EV-C01 toggle button
    const c01Btn = screen.getByRole("button", { name: /EV-C01/ });
    expect(c01Btn).toHaveAttribute("aria-expanded", "true");
    await waitFor(() => expect(document.activeElement).toBe(c01Btn));

    // Re-render EV-C01 with numeric expected baseline -> delta shown truthfully
    rerender(
      <EvidenceList
        items={[
          {
            eid: "EV-C01",
            kind: "config",
            name: "rerank_threshold",
            value: "0.999",
            expected: "0.35",
            note: "",
          },
        ]}
        citedIds={["EV-C01"]}
        openId="EV-C01"
        citationFocusSeq={2}
        onOpenChange={() => {}}
      />,
    );
    expect(screen.getByText(/\+0\.649 vs expected 0\.35/)).toBeInTheDocument();
  });
});

describe("ApprovalPanel — safety-critical plan mutation guard & review progress", () => {
  it("invalidates reading unlock and open confirmation if safety-critical plan changes on the same incident, while preserving identical polls", async () => {
    const user = userEvent.setup();
    const incA: Incident = { ...fx.awaitingIncident };
    const { rerender } = render(
      <ApprovalPanel incident={incA} onDecided={() => {}} />,
    );

    const planRegion = screen.getByLabelText(/Proposed plan/);
    Object.defineProperty(planRegion, "scrollHeight", { value: 420, configurable: true });
    Object.defineProperty(planRegion, "clientHeight", { value: 200, configurable: true });
    Object.defineProperty(planRegion, "scrollTop", {
      value: 220,
      writable: true,
      configurable: true,
    });
    fireEvent.scroll(planRegion);

    const approveBtn = await screen.findByRole("button", { name: "Approve repair" });
    await waitFor(() => expect(approveBtn).toBeEnabled());
    expect(screen.getByText("Plan reviewed — ready for decision")).toBeInTheDocument();

    // Open two-step confirmation
    await user.click(approveBtn);
    expect(screen.getByRole("button", { name: "Confirm approval" })).toBeInTheDocument();

    // 1. Identical poll (new object identity, same values) keeps confirmation open & unlocked
    rerender(
      <ApprovalPanel
        incident={{
          ...incA,
          action: { ...incA.action!, requested_settings: { ...incA.action!.requested_settings } },
          decision: { ...incA.decision!, reasons: [...incA.decision!.reasons] },
        }}
        onDecided={() => {}}
      />,
    );
    expect(screen.getByRole("button", { name: "Confirm approval" })).toBeInTheDocument();

    // 2. Plan changes target value -> closes confirmation, resets scroll to top, locks approve, warns operator
    rerender(
      <ApprovalPanel
        incident={{
          ...incA,
          action: {
            ...incA.action!,
            requested_settings: { rerank_threshold: 0.12 },
          },
        }}
        onDecided={() => {}}
      />,
    );

    expect(screen.queryByRole("button", { name: "Confirm approval" })).not.toBeInTheDocument();
    expect(
      screen.getByText(/The proposed repair plan changed while under review/i),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Approve repair" })).toBeDisabled();
    expect(planRegion.scrollTop).toBe(0);
  });
});

describe("OperationsPage — What happened + Why it happened + Evidence citation navigation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    FakeSocket.instances.length = 0;
    window.history.replaceState({}, "", "/");
  });

  it("renders paired Symptom & Diagnosis narrative cards and focuses cited evidence on dashboard click", async () => {
    const user = userEvent.setup();
    const summary: IncidentSummary = {
      incident_id: fx.awaitingIncident.incident_id,
      project: "simple-rag",
      status: "AWAITING_APPROVAL",
      detected_at: fx.awaitingIncident.detected_at,
      resolved_at: "",
      fault_class: "F06",
      fault_name: "retrieval_collapse",
      service: "backend",
      diagnosed_by: "llm_rca",
      outcome: fx.awaitingIncident.outcome,
    };

    GET.mockImplementation((route: string) => {
      if (route === "/v1/system") return Promise.resolve({ data: fx.system, error: undefined });
      if (route === "/v1/mode") return Promise.resolve({ data: fx.modeState, error: undefined });
      if (route === "/v1/auto-check") {
        return Promise.resolve({
          data: { enabled: false, every_s: 300, next_at: null, last_at: null, last_result: "" },
          error: undefined,
        });
      }
      if (route === "/v1/metrics") return Promise.resolve({ data: fx.metrics, error: undefined });
      if (route === "/v1/incidents") return Promise.resolve({ data: [summary], error: undefined });
      if (route === "/v1/incidents/{incident_id}") {
        return Promise.resolve({ data: fx.awaitingIncident, error: undefined });
      }
      if (route === "/v1/incidents/{incident_id}/events") {
        return Promise.resolve({ data: fx.events, error: undefined });
      }
      if (route === "/v1/logs") return Promise.resolve({ data: [], error: undefined });
      return Promise.resolve({ data: undefined, error: undefined });
    });

    render(<OperationsPage />);
    const investigation = await screen.findByRole("region", { name: "Incident investigation" });

    expect(await within(investigation).findByRole("heading", { name: "What happened" })).toBeInTheDocument();
    expect(within(investigation).getByRole("heading", { name: "Why it happened" })).toBeInTheDocument();

    // Clicking cited evidence in Diagnosis moves keyboard focus to the corresponding EvidenceList button
    const citeBtn = within(investigation).getByRole("button", { name: "EV-L06" });
    await user.click(citeBtn);

    const evidenceSection = within(investigation)
      .getByRole("heading", { name: /^Evidence/ })
      .closest("section")!;
    const evidenceToggle = within(evidenceSection).getByRole("button", { name: /^EV-L06/ });
    await waitFor(() => {
      expect(evidenceToggle).toHaveAttribute("aria-expanded", "true");
      expect(document.activeElement).toBe(evidenceToggle);
    });
  });
});
