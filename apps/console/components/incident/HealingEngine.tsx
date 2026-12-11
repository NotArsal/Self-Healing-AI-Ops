/**
 * Kavach Healing Engine — Phase 5A interactive, event-driven lifecycle strip.
 *
 * Renders the unified selected-incident summary bar, segmented 7-stage healing
 * ring, connected execution path, and accessible inline stage inspection
 * drawer without modifying approval, mode, or execution state.
 */

"use client";

import { useEffect, useId, useRef, useState } from "react";

import { LoopRing } from "./LoopRing";
import { Icon, type IconName } from "../ui/Icon";
import { Button } from "../ui/controls";
import { StatePill } from "../ui/pills";
import type { Incident } from "@/lib/api";
import { faultName } from "@/lib/faults";
import {
  findLastIndexMatch,
  type HealingPipelineModel,
  type PipelineStage,
  type PipelineStageId,
  type PipelineStageStatus,
} from "@/lib/healingPipeline";

const STAGE_BASE_ICON: Record<PipelineStageId, IconName> = {
  detect: "activity",
  evidence: "file",
  diagnose: "cpu",
  gate: "shield",
  repair: "wrench",
  verify: "gauge",
  outcome: "waterfall",
};

const STAGE_TONE: Record<
  PipelineStageStatus,
  { fg: string; bg: string; border: string; lineColor: string }
> = {
  completed: {
    fg: "var(--k-risk-low)",
    bg: "var(--k-risk-low-bg)",
    border: "var(--k-risk-low)",
    lineColor: "var(--k-risk-low)",
  },
  running: {
    fg: "var(--k-accent-cyan)",
    bg: "var(--k-accent-cyan-bg)",
    border: "var(--k-accent-cyan)",
    lineColor: "var(--k-accent-cyan)",
  },
  awaiting_approval: {
    fg: "var(--k-state-awaiting)",
    bg: "var(--k-risk-med-bg)",
    border: "var(--k-state-awaiting)",
    lineColor: "var(--k-state-awaiting)",
  },
  failed: {
    fg: "var(--k-risk-high)",
    bg: "var(--k-risk-high-bg)",
    border: "var(--k-risk-high)",
    lineColor: "var(--k-risk-high)",
  },
  rolled_back: {
    fg: "var(--k-state-rolledback)",
    bg: "var(--k-surface-raised)",
    border: "var(--k-state-rolledback)",
    lineColor: "var(--k-state-rolledback)",
  },
  skipped: {
    fg: "var(--k-text-faint)",
    bg: "var(--k-surface-raised)",
    border: "var(--k-border)",
    lineColor: "transparent",
  },
  unavailable: {
    fg: "var(--k-text-faint)",
    bg: "var(--k-surface-raised)",
    border: "var(--k-border)",
    lineColor: "transparent",
  },
  pending: {
    fg: "var(--k-text-muted)",
    bg: "var(--k-surface-raised)",
    border: "var(--k-border)",
    lineColor: "transparent",
  },
};

const iconForStage = (stage: PipelineStage): IconName => {
  switch (stage.status) {
    case "completed":
      return "check";
    case "awaiting_approval":
      return "pause";
    case "failed":
      return stage.id === "gate" ? "ban" : "cross";
    case "rolled_back":
      return "rotate-ccw";
    case "skipped":
      return "minus";
    case "unavailable":
      return "info";
    case "running":
    case "pending":
    default:
      return STAGE_BASE_ICON[stage.id];
  }
};

const isFilledStatus = (status: PipelineStageStatus): boolean =>
  status === "completed" ||
  status === "running" ||
  status === "awaiting_approval" ||
  status === "failed" ||
  status === "rolled_back";

const statusMapOf = (
  stages: readonly PipelineStage[],
): Record<PipelineStageId, PipelineStageStatus> => {
  const map = {} as Record<PipelineStageId, PipelineStageStatus>;
  for (const s of stages) map[s.id] = s.status;
  return map;
};

function StageConnector({
  visible,
  status,
  allowAnimate,
}: {
  visible: boolean;
  status: PipelineStageStatus;
  allowAnimate: boolean;
}) {
  if (!visible) {
    return <span aria-hidden="true" className="k-engine-conn-spacer" />;
  }
  const filled = isFilledStatus(status);
  const stroke = STAGE_TONE[status].lineColor;

  return (
    <svg
      aria-hidden="true"
      className="k-engine-conn-svg"
      viewBox="0 0 100 4"
      preserveAspectRatio="none"
    >
      <line
        x1="0"
        y1="2"
        x2="100"
        y2="2"
        stroke="var(--k-border)"
        strokeWidth="1.5"
        strokeDasharray="3 3"
      />
      <line
        x1="0"
        y1="2"
        x2="100"
        y2="2"
        pathLength={100}
        stroke={filled ? stroke : "transparent"}
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray="100"
        strokeDashoffset={filled ? 0 : 100}
        style={{
          transition: allowAnimate
            ? "stroke-dashoffset var(--k-dur-slow) var(--k-ease), stroke var(--k-dur-base) var(--k-ease)"
            : "none",
        }}
      />
    </svg>
  );
}

const describeRingProgress = (
  model: HealingPipelineModel,
): { numerator: number; ariaLabel: string; summarySuffix: string } => {
  const total = model.stages.length;
  if (!model.hasSelection) {
    return {
      numerator: 0,
      ariaLabel: `0 of ${total} stages; no incident selected`,
      summarySuffix: "",
    };
  }
  const ranCount = model.stages.filter(
    (s) =>
      s.status !== "pending" &&
      s.status !== "skipped" &&
      s.status !== "unavailable",
  ).length;
  const skippedCount = model.stages.filter((s) => s.status === "skipped").length;
  const unavailCount = model.stages.filter(
    (s) => s.status === "unavailable",
  ).length;

  if (!model.isHistorical) {
    const checkpointIdx = findLastIndexMatch(
      model.stages,
      (s) => s.status === "running" || s.status === "awaiting_approval",
    );
    if (checkpointIdx >= 0) {
      const stage = model.stages[checkpointIdx];
      const numerator = checkpointIdx + 1;
      return {
        numerator,
        ariaLabel: `Stage ${numerator} of ${total}: ${stage?.label ?? ""} (${stage?.statusLabel ?? "active"})`,
        summarySuffix: "",
      };
    }
    return {
      numerator: ranCount,
      ariaLabel: `${ranCount} of ${total} stages reached`,
      summarySuffix: "",
    };
  }

  if (unavailCount > 0) {
    return {
      numerator: ranCount,
      ariaLabel: `${ranCount} of ${total} stages recorded (${unavailCount} unavailable)`,
      summarySuffix: `${unavailCount} unrecorded`,
    };
  }
  if (skippedCount > 0) {
    return {
      numerator: ranCount,
      ariaLabel: `${ranCount} of ${total} stages ran (${skippedCount} skipped)`,
      summarySuffix: `${skippedCount} skipped`,
    };
  }
  return {
    numerator: ranCount,
    ariaLabel: `${ranCount} of ${total} stages ran (${model.headline.toLowerCase()})`,
    summarySuffix: "",
  };
};

export interface HealingEngineProps {
  model: HealingPipelineModel;
  incident: Incident | null;
  selectedId: string;
  title: string;
  meta: string;
  headerActions?: React.ReactNode;
  onOpenIncident?: (incidentId: string) => void;
}

export function HealingEngine({
  model,
  incident,
  selectedId,
  title,
  meta,
  headerActions,
  onOpenIncident,
}: HealingEngineProps) {
  const detailId = useId();
  const listId = useId();
  const [stageSelection, setStageSelection] = useState<{
    incidentId: string;
    stageId: PipelineStageId | null;
  }>({ incidentId: model.incidentId, stageId: null });
  const selectedStageId =
    stageSelection.incidentId === model.incidentId ? stageSelection.stageId : null;
  const setSelectedStageId = (
    updater:
      | PipelineStageId
      | null
      | ((curr: PipelineStageId | null) => PipelineStageId | null),
  ) => {
    setStageSelection((prev) => {
      const current = prev.incidentId === model.incidentId ? prev.stageId : null;
      const next = typeof updater === "function" ? updater(current) : updater;
      return { incidentId: model.incidentId, stageId: next };
    });
  };
  const [mobilePathOpen, setMobilePathOpen] = useState(false);
  const [recentAdv, setRecentAdv] = useState<{
    incidentId: string;
    ids: ReadonlySet<PipelineStageId>;
  }>(() => ({ incidentId: model.incidentId, ids: new Set() }));
  const recentlyAdvanced =
    recentAdv.incidentId === model.incidentId
      ? recentAdv.ids
      : EMPTY_ADVANCED_STAGES;

  const prevSnapshotRef = useRef<{
    incidentId: string;
    statuses: Record<PipelineStageId, PipelineStageStatus>;
  } | null>(null);
  const buttonRefs = useRef<Partial<Record<PipelineStageId, HTMLButtonElement | null>>>(
    {},
  );

  const sameIncidentSinceLastRender = Boolean(
    prevModelSame(prevSnapshotRef.current, model.incidentId),
  );

  useEffect(() => {
    const nextStatuses = statusMapOf(model.stages);
    const prev = prevSnapshotRef.current;

    if (!prev || prev.incidentId !== model.incidentId) {
      prevSnapshotRef.current = {
        incidentId: model.incidentId,
        statuses: nextStatuses,
      };
      return;
    }

    const changed = new Set<PipelineStageId>();
    for (const s of model.stages) {
      if (prev.statuses[s.id] !== s.status) {
        changed.add(s.id);
      }
    }
    prevSnapshotRef.current = {
      incidentId: model.incidentId,
      statuses: nextStatuses,
    };

    if (changed.size > 0) {
      setRecentAdv({ incidentId: model.incidentId, ids: changed });
      const timer = setTimeout(
        () => setRecentAdv({ incidentId: model.incidentId, ids: EMPTY_ADVANCED_STAGES }),
        450,
      );
      return () => clearTimeout(timer);
    }
  }, [model.incidentId, model.stages]);

  const inspectedStage = selectedStageId
    ? model.stages.find((s) => s.id === selectedStageId) ?? null
    : null;

  const closeStageDetails = (restoreFocusTo?: PipelineStageId | null): void => {
    const target = restoreFocusTo ?? selectedStageId;
    setSelectedStageId(null);
    if (target) {
      buttonRefs.current[target]?.focus();
    }
  };

  const ringMeta = describeRingProgress(model);
  const currentStageObj = model.activeStageId
    ? model.stages.find((s) => s.id === model.activeStageId) ?? null
    : null;
  const subheadlineText = ringMeta.summarySuffix
    ? `${model.subheadline} · ${ringMeta.summarySuffix}`
    : model.subheadline;

  return (
    <section
      aria-label="Kavach Healing Engine execution pipeline"
      className="k-panel k-engine-panel"
      data-incident-id={model.incidentId || undefined}
      style={{
        // §2.4: only the active executing panel uses the gradient top accent.
        borderTop: model.inFlight ? "2px solid transparent" : undefined,
        backgroundImage: model.inFlight
          ? "linear-gradient(var(--k-surface), var(--k-surface)), var(--k-loop-gradient)"
          : undefined,
        backgroundOrigin: model.inFlight ? "border-box" : undefined,
        backgroundClip: model.inFlight ? "padding-box, border-box" : undefined,
      }}
    >
      <div className="k-engine-top">
        <div className="k-engine-identity">
          <div className="k-engine-heading-row">
            <h1 className="k-engine-title" style={{ overflowWrap: "anywhere" }} title={title}>
              {incident?.fault_class ? (
                <>
                  <span className="k-mono">{incident.fault_class}</span>{" "}
                  {faultName(incident.fault_class, incident.fault_name)}
                </>
              ) : (
                title
              )}
            </h1>
            {incident ? (
              <StatePill status={incident.status} />
            ) : selectedId ? (
              <span className="k-xs k-faint k-mono-sm">Loading {selectedId}…</span>
            ) : null}
          </div>
          {meta && (
            <p className="k-mono-sm k-faint k-engine-meta" title={meta}>
              {meta}
            </p>
          )}
        </div>

        <div className="k-engine-actions">
          {incident?.status === "APPROVED" && model.followUpRunId && onOpenIncident && (
            <Button
              variant="secondary"
              onClick={() => onOpenIncident(model.followUpRunId!)}
              style={{ minHeight: 34 }}
            >
              Open follow-up {model.followUpRunId}
            </Button>
          )}
          {headerActions}
        </div>
      </div>

      <div className="k-engine-track">
        <div className="k-engine-summary">
          <LoopRing
            reached={new Set()}
            inFlight={model.inFlight}
            paused={model.pausedAtGate || !model.inFlight}
            segments={model.segments}
            centerLabel={`${ringMeta.numerator}/${model.stages.length}`}
            ariaLabel={ringMeta.ariaLabel}
            size={54}
          />
          <div className="k-engine-summary-copy">
            <span className="k-mono-sm k-engine-eyebrow">HEALING ENGINE</span>
            <p className="k-sm k-engine-headline">{model.headline}</p>
            <p
              className="k-xs k-engine-subline"
              style={{
                color: model.pausedAtGate
                  ? "var(--k-state-awaiting)"
                  : model.inFlight
                    ? "var(--k-accent-cyan)"
                    : "var(--k-text-muted)",
              }}
            >
              {subheadlineText}
            </p>
          </div>
          <button
            type="button"
            className="k-btn k-btn-secondary k-engine-mobile-toggle"
            aria-expanded={mobilePathOpen}
            aria-controls={listId}
            onClick={() => setMobilePathOpen((open) => !open)}
          >
            <span>
              {mobilePathOpen
                ? "Hide stages"
                : currentStageObj
                  ? `${currentStageObj.label} (${ringMeta.numerator}/${model.stages.length})`
                  : `Stages (${ringMeta.numerator}/${model.stages.length})`}
            </span>
            <Icon name={mobilePathOpen ? "chevron-down" : "chevron-right"} size={14} />
          </button>
        </div>

        <ol
          id={listId}
          className="k-engine-stages"
          data-mobile-open={mobilePathOpen ? "true" : undefined}
          data-animate-connectors={sameIncidentSinceLastRender ? "true" : "false"}
        >
          {model.stages.map((stage, idx) => {
            const tone = STAGE_TONE[stage.status];
            const isSelected = selectedStageId === stage.id;
            const isCheckpoint =
              stage.status === "running" || stage.status === "awaiting_approval";
            const nextStage = model.stages[idx + 1] ?? null;
            const justAdvanced = recentlyAdvanced.has(stage.id);

            return (
              <li
                key={stage.id}
                className="k-engine-stage"
                data-stage={stage.id}
                data-status={stage.status}
                data-advanced={justAdvanced ? "true" : undefined}
              >
                <div className="k-engine-node-row">
                  <StageConnector
                    visible={idx > 0}
                    status={stage.status}
                    allowAnimate={sameIncidentSinceLastRender}
                  />
                  <button
                    ref={(el) => {
                      buttonRefs.current[stage.id] = el;
                    }}
                    type="button"
                    className="k-engine-node-btn"
                    aria-expanded={isSelected}
                    aria-controls={isSelected ? detailId : undefined}
                    aria-label={`${stage.label}: ${stage.statusLabel}. ${stage.summary}`}
                    onClick={() =>
                      setSelectedStageId((curr) => (curr === stage.id ? null : stage.id))
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Escape" && isSelected) {
                        e.stopPropagation();
                        setSelectedStageId(null);
                      }
                    }}
                    data-state={stage.status}
                    data-checkpoint={isCheckpoint ? "true" : undefined}
                    data-selected={isSelected ? "true" : undefined}
                    style={{
                      color: tone.fg,
                      background: tone.bg,
                      borderColor: tone.border,
                    }}
                  >
                    <Icon name={iconForStage(stage)} size={15} />
                  </button>
                  <StageConnector
                    visible={idx < model.stages.length - 1}
                    status={nextStage ? nextStage.status : "pending"}
                    allowAnimate={sameIncidentSinceLastRender}
                  />
                </div>

                <button
                  type="button"
                  tabIndex={-1}
                  aria-hidden="true"
                  className="k-engine-stage-text"
                  onClick={() =>
                    setSelectedStageId((curr) => (curr === stage.id ? null : stage.id))
                  }
                >
                  <span
                    className="k-xs k-engine-stage-label"
                    style={{
                      color: isCheckpoint
                        ? tone.fg
                        : stage.status === "pending" || stage.status === "skipped"
                          ? "var(--k-text-muted)"
                          : "var(--k-text)",
                      fontWeight: isCheckpoint || isSelected ? 600 : 500,
                    }}
                  >
                    {stage.label}
                  </span>
                  <span
                    className="k-engine-stage-state"
                    style={{
                      color:
                        stage.status === "pending" ||
                        stage.status === "skipped" ||
                        stage.status === "unavailable"
                          ? "var(--k-text-faint)"
                          : tone.fg,
                    }}
                  >
                    {stage.statusLabel}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      {model.dataWarning && (
        <p role="status" className="k-xs k-engine-warning">
          <Icon name="clock" size={13} />
          <span>{model.dataWarning}</span>
        </p>
      )}

      {inspectedStage && (
        <div
          id={detailId}
          role="region"
          aria-label={`${inspectedStage.label} stage details`}
          className="k-engine-detail"
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.stopPropagation();
              closeStageDetails(inspectedStage.id);
            }
          }}
        >
          <div className="k-engine-detail-head">
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, minWidth: 0 }}>
              <span
                className="k-xs"
                style={{
                  fontWeight: 600,
                  color: STAGE_TONE[inspectedStage.status].fg,
                  background: STAGE_TONE[inspectedStage.status].bg,
                  border: `1px solid ${STAGE_TONE[inspectedStage.status].border}`,
                  padding: "1px 8px",
                  borderRadius: "var(--k-radius-sm)",
                }}
              >
                {inspectedStage.statusLabel}
              </span>
              <strong className="k-sm">{inspectedStage.label}</strong>
              {inspectedStage.timestamp && (
                <span className="k-mono-sm k-faint k-num">{inspectedStage.timestamp}</span>
              )}
              <span className="k-xs k-faint">· {inspectedStage.sourceNote}</span>
            </div>

            <button
              type="button"
              className="k-tl-detail-toggle k-xs"
              aria-label={`Close ${inspectedStage.label} details`}
              onClick={() => closeStageDetails(inspectedStage.id)}
            >
              <Icon name="cross" size={12} />
              <span>Close</span>
            </button>
          </div>

          <p className="k-sm k-muted" style={{ margin: 0, overflowWrap: "anywhere" }}>
            {inspectedStage.explanation}
          </p>

          {inspectedStage.facts.length > 0 && (
            <dl className="k-sunken k-tl-raw" style={{ marginTop: 2 }}>
              {inspectedStage.facts.map((fact) => (
                <div key={`${fact.label}-${fact.value}`} style={{ display: "contents" }}>
                  <dt className="k-faint k-mono-sm">{fact.label}</dt>
                  <dd className={fact.mono ? "k-mono-sm" : "k-sm"}>{fact.value}</dd>
                </div>
              ))}
            </dl>
          )}

          {inspectedStage.id === "outcome" && model.followUpRunId && onOpenIncident && (
            <div>
              <Button
                variant="secondary"
                onClick={() => onOpenIncident(model.followUpRunId!)}
                style={{ minHeight: 34 }}
              >
                Open follow-up incident {model.followUpRunId}
              </Button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

const EMPTY_ADVANCED_STAGES: ReadonlySet<PipelineStageId> = new Set();

const prevModelSame = (
  prev: { incidentId: string } | null,
  incidentId: string,
): boolean => Boolean(prev && prev.incidentId === incidentId);
