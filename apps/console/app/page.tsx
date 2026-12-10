/**
 * The operations screen — Phase 4A (Concept C Kavach Nexus).
 *
 * Vertical hierarchy:
 *   1. Operations command header (filter, configured target, mode, auto-check, Run loop)
 *   2. Unified telemetry strip (target health, probe bars, global fleet metrics, System details)
 *   3. Selected incident & lifecycle banner with accessible queue switcher
 *   4. Asymmetric 7/12 + 5/12 workspace: Investigation (Symptom, Evidence, Diagnosis)
 *      paired with Inspector / Human Decision (Approvals, ActionPlan, Verification)
 *   5. Secondary execution timeline, active/past incident queue, and operational logs
 */

"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";

import { ActionPlan } from "@/components/incident/ActionPlan";
import { DiagnosisCard } from "@/components/incident/DiagnosisCard";
import { EvidenceList } from "@/components/incident/EvidenceList";
import { IncidentStream, reachedStages } from "@/components/incident/IncidentStream";
import { LoopRing } from "@/components/incident/LoopRing";
import { SymptomCard } from "@/components/incident/SymptomCard";
import { Timeline } from "@/components/incident/Timeline";
import { VerificationStrip } from "@/components/incident/VerificationStrip";
import { ICOSAHEDRON } from "@/components/ascii/icosahedron";
import { OperationsHeader } from "@/components/operations/OperationsHeader";
import { TelemetryOverview } from "@/components/operations/TelemetryOverview";
import { ApprovalPanel } from "@/components/safety/ApprovalPanel";
import { RecentLogsPreview } from "@/components/logs/RecentLogsPreview";
import { DecisionFeedback, type DecisionOutcome } from "@/components/safety/DecisionFeedback";
import { AppShell } from "@/components/ui/AppShell";
import { Button, PopoverDisclosure } from "@/components/ui/controls";
import { DecisionToast, type DecisionToastNotice } from "@/components/ui/DecisionToast";
import { StatePill, sentence } from "@/components/ui/pills";
import { api } from "@/lib/api";
import {
  ALL_APPS,
  RECENT_INCIDENTS_WINDOW,
  buildAppOptions,
  filterIncidentsByApp,
  partitionIncidents,
  projectKeyFor,
  projectLabelFor,
} from "@/lib/dashboard";
import { faultName } from "@/lib/faults";
import {
  mergeEvents,
  useAutoCheckState,
  useEvents,
  useIncidents,
  usePolled,
  useSafetyState,
  useStoredEventsState,
  useSystem,
} from "@/lib/live";

// The newest few. Everything else is on the History page (ADR 0029): the
// full table used to sit under this list, 3654px down a 210px box.
const STREAM_MAX = 8;
const loadRecentLogs = () => api.GET("/v1/logs", { params: { query: { limit: 10 } } });

type StoredDecisionNotice = {
  outcome: DecisionOutcome;
  inlineToken?: string;
  showWhileAway: boolean;
};

export default function OperationsPage() {
  const {
    system,
    error,
    stale,
    lastReceivedAt,
    refresh: refreshSystem,
  } = useSystem();
  const { mode, metrics, metricsFailed, setMode, refresh: refreshSafety } = useSafetyState();
  const autoCheck = useAutoCheckState();
  const logsQuery = usePolled(loadRecentLogs, 5_000);
  const { events, connected, status: socketStatus } = useEvents();
  const [appFilter, setAppFilter] = useState(ALL_APPS);
  const [selectedId, setSelectedId] = useState("");
  const {
    incidents,
    loaded,
    loading: incidentsLoading,
    error: incidentsError,
    lastReceivedAt: incidentsLastAt,
    selected,
    detailError,
    refresh,
  } = useIncidents(selectedId);
  const [openEvidence, setOpenEvidence] = useState("");
  const [queueOpen, setQueueOpen] = useState(false);
  const [showUnscopedEvents, setShowUnscopedEvents] = useState(false);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState("");
  const [runNotice, setRunNotice] = useState<{ project: string; runId: string } | null>(null);
  const [decisionNotices, setDecisionNotices] = useState<StoredDecisionNotice[]>([]);
  const [unavailablePlans, setUnavailablePlans] = useState<Record<string, boolean>>({});
  const terminalOutcomeIdsRef = useRef<Set<string>>(new Set());
  const latestReadRef = useRef<Record<string, number>>({});
  const [activeToast, setActiveToast] = useState<DecisionToastNotice | null>(null);
  const [focusNoticeId, setFocusNoticeId] = useState("");
  const [checkingNoticeId, setCheckingNoticeId] = useState("");
  const dismissToast = useCallback(() => setActiveToast(null), []);
  const selectedIdRef = useRef(selectedId);
  selectedIdRef.current = selectedId;
  // Explicit deep-link / follow-up run target bypasses active app filter by
  // widening the view filter to All Apps so the requested incident is shown.
  const explicitTargetRef = useRef("");

  const appOptions = useMemo(
    () => buildAppOptions(incidents, system),
    [incidents, system],
  );
  const filteredIncidents = useMemo(
    () => filterIncidentsByApp(incidents, appFilter),
    [incidents, appFilter],
  );
  const { active: activeIncidents, past: pastIncidents } = useMemo(
    () => partitionIncidents(filteredIncidents),
    [filteredIncidents],
  );
  const orderedFiltered = useMemo(
    () => [...activeIncidents, ...pastIncidents],
    [activeIncidents, pastIncidents],
  );

  useEffect(() => {
    setOpenEvidence("");
    setDecisionNotices((prev) =>
      prev.some((entry) => entry.inlineToken)
        ? prev.map((entry) =>
            entry.inlineToken ? { ...entry, inlineToken: undefined } : entry,
          )
        : prev,
    );
  }, [selectedId]);

  // The History page (and approved-run links) target /?incident=<id>.
  // Keep URL arrival and browser history transitions aligned with selection.
  useEffect(() => {
    const syncFromLocation = (): void => {
      const wanted = new URLSearchParams(window.location.search).get("incident");
      if (wanted) {
        explicitTargetRef.current = wanted;
        setAppFilter(ALL_APPS);
        setSelectedId(wanted);
      } else {
        explicitTargetRef.current = "";
      }
    };
    syncFromLocation();
    window.addEventListener("popstate", syncFromLocation);
    return () => window.removeEventListener("popstate", syncFromLocation);
  }, []);

  // Jump to a run when it STARTS (if in view), and otherwise pick the highest
  // priority incident inside the active filter so out-of-scope runs never hijack.
  // Always honor an explicit deep-link or Back/Forward selection first.
  const followed = useRef("");
  useEffect(() => {
    const running = system?.running_incident_id;
    if (explicitTargetRef.current) {
      if (running) followed.current = running;
      return;
    }
    if (running && running !== followed.current) {
      followed.current = running;
      const matchesFilter =
        appFilter === ALL_APPS ||
        !system?.project ||
        projectKeyFor(system.project) === appFilter;
      if (matchesFilter) {
        setSelectedId(running);
        return;
      }
    }
    if (!selectedId && orderedFiltered.length > 0) {
      setSelectedId(orderedFiltered[0]?.incident_id ?? "");
    }
  }, [
    system?.running_incident_id,
    system?.project,
    appFilter,
    orderedFiltered,
    selectedId,
  ]);

  const changeAppFilter = useCallback(
    (nextFilter: string): void => {
      explicitTargetRef.current = "";
      setAppFilter(nextFilter);
      if (nextFilter === ALL_APPS || (runNotice && projectKeyFor(runNotice.project) === nextFilter)) {
        setRunNotice(null);
      }
      const nextFiltered = filterIncidentsByApp(incidents, nextFilter);
      if (selectedId && nextFiltered.some((i) => i.incident_id === selectedId)) {
        return;
      }
      const { active, past } = partitionIncidents(nextFiltered);
      setSelectedId(active[0]?.incident_id ?? past[0]?.incident_id ?? "");
    },
    [incidents, selectedId, runNotice],
  );

  const openLinkedIncident = useCallback(
    (targetId: string): void => {
      explicitTargetRef.current = targetId;
      setAppFilter(ALL_APPS);
      setSelectedId(targetId);
      refresh();
    },
    [refresh],
  );

  // Refetch the incident when a stage finishes: the socket carries progress
  // lines, the REST detail carries the structured record the cards render.
  const lastSeq = events.at(-1)?.seq ?? 0;
  useEffect(() => {
    if (lastSeq > 0) {
      refresh();
      refreshSystem();
      refreshSafety();
      logsQuery.refresh();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastSeq]);

  // Stored events come from `/v1/incidents/{id}/events` (allow legacy empty
  // `incident_id` only from that per-incident store read while rejecting
  // foreign IDs). Global WebSocket frames must match `selectedId` strictly;
  // any unscoped live events stay separated so they are never misattributed.
  const {
    events: storedEvents,
    loading: storedLoading,
    failed: storedFailed,
    stale: storedStale,
    lastReceivedAt: storedLastAt,
    refresh: refreshStoredEvents,
  } = useStoredEventsState(selectedId);
  const scopedEvents = useMemo(
    () =>
      selectedId
        ? mergeEvents(
            storedEvents.filter((e) => !e.incident_id || e.incident_id === selectedId),
            events.filter((e) => e.incident_id === selectedId),
          )
        : [],
    [events, storedEvents, selectedId],
  );
  const unscopedLiveEvents = useMemo(
    () => events.filter((e) => !e.incident_id),
    [events],
  );

  const ring = useMemo(
    () => reachedStages(scopedEvents, selectedId),
    [scopedEvents, selectedId],
  );

  const run = async (): Promise<void> => {
    setStarting(true);
    setStartError("");
    setRunNotice(null);
    // try/finally: `api.POST` REJECTS when the control plane is down, and the
    // plain `setStarting(false)` after the await never ran - the button read
    // "Running" and stayed disabled until the page was reloaded.
    try {
      const { data, error: err, response } = await api.POST("/v1/loop/run", {
        params: { query: { rca: true } },
      });
      if (err || !data) {
        setStartError(
          response?.status === 409
            ? "A loop run is already in flight. One writer at a time."
            : response?.status === 412
              ? "No baseline capture on disk. Run `make onboard` against a healthy target first."
              : "Could not start a run. Is the control plane up?",
        );
        return;
      }
      const targetProject = system?.project?.trim() ?? "";
      const inScope =
        appFilter === ALL_APPS ||
        !targetProject ||
        projectKeyFor(targetProject) === appFilter;
      followed.current = data.incident_id;
      if (inScope) {
        explicitTargetRef.current = "";
        setSelectedId(data.incident_id);
      } else {
        setRunNotice({ project: targetProject, runId: data.incident_id });
      }
      refresh();
    } catch {
      setStartError("Could not start a run. Is the control plane up?");
    } finally {
      setStarting(false);
    }
  };

  const inspected = useMemo(() => {
    if (!selected || selected.incident_id !== selectedId) return null;
    if (
      appFilter === ALL_APPS ||
      explicitTargetRef.current === selected.incident_id ||
      projectKeyFor(selected.project) === appFilter
    ) {
      return selected;
    }
    return null;
  }, [selected, selectedId, appFilter]);

  const busy = Boolean(system?.loop_running) || starting;
  // "No active incident" only when nothing is in scope/selected. A selected
  // incident with no class says "No fault class".
  const title = inspected?.fault_class
    ? `${inspected.fault_class} ${faultName(inspected.fault_class, inspected.fault_name)}`
    : inspected
      ? "No fault class"
      : "No active incident";
  const meta = inspected
    ? [
        projectLabelFor(projectKeyFor(inspected.project)),
        inspected.incident_id,
        inspected.service,
        inspected.detected_at && `detected ${inspected.detected_at.slice(11, 19)}`,
        inspected.diagnosed_by,
      ]
        .filter(Boolean)
        .join(" · ")
    : "";
  const evidence = inspected?.rca?.evidence ?? [];
  const cited = inspected?.rca?.diagnosis?.evidence_ids ?? [];
  const quietNoFault =
    inspected?.status === "NO_FAULT" &&
    !inspected.rca &&
    !inspected.decision &&
    !inspected.action &&
    !inspected.planned_action &&
    !inspected.verification &&
    !inspected.unwind;

  const isTerminalOutcome = (kind: DecisionOutcome["kind"]): boolean =>
    kind === "approved" || kind === "rejected" || kind === "reconciled";

  const recordOutcome = (
    outcome: DecisionOutcome,
    inlineToken?: string,
    preserveAwayVisibility = false,
    fromStatusCheck = false,
  ): void => {
    const isTerminal = isTerminalOutcome(outcome.kind);
    const alreadyTerminal = terminalOutcomeIdsRef.current.has(outcome.incidentId);
    if (alreadyTerminal && (!isTerminal || fromStatusCheck)) {
      return;
    }
    // A status reply from a read older than one already applied is stale:
    // without this a slow dashboard check re-locked a panel a newer check
    // had just confirmed (CodeRabbit, PR #4). Terminal outcomes are final and
    // carry no read time.
    if ("readStartedAt" in outcome && outcome.readStartedAt !== undefined) {
      const latest = latestReadRef.current[outcome.incidentId] ?? -Infinity;
      if (outcome.readStartedAt < latest) return;
      latestReadRef.current[outcome.incidentId] = outcome.readStartedAt;
    }
    if (isTerminal) {
      terminalOutcomeIdsRef.current.add(outcome.incidentId);
    }
    const shownInlineOnActivePanel =
      !isTerminal &&
      Boolean(inlineToken) &&
      outcome.incidentId === selectedIdRef.current;
    if (isTerminal && !fromStatusCheck && outcome.incidentId === selectedIdRef.current) {
      setFocusNoticeId(outcome.incidentId);
    }
    if (outcome.kind === "uncertain" && outcome.awaitingStill === false) {
      setUnavailablePlans((prev) =>
        prev[outcome.incidentId] ? prev : { ...prev, [outcome.incidentId]: true },
      );
    } else if (
      isTerminal ||
      ((outcome.kind === "uncertain" || outcome.kind === "conflict") &&
        outcome.awaitingStill === true)
    ) {
      setUnavailablePlans((prev) => {
        if (!prev[outcome.incidentId]) return prev;
        const next = { ...prev };
        delete next[outcome.incidentId];
        return next;
      });
    }
    if (outcome.kind === "approved") {
      setActiveToast({
        id: `${outcome.incidentId}-${outcome.runId}`,
        incidentId: outcome.incidentId,
        kind: "approved",
        runId: outcome.runId,
      });
    } else if (outcome.kind === "rejected") {
      setActiveToast({
        id: `${outcome.incidentId}-rejected`,
        incidentId: outcome.incidentId,
        kind: "rejected",
      });
    }
    setDecisionNotices((prev) => {
      const existing = prev.find((item) => item.outcome.incidentId === outcome.incidentId);
      // Do not allow a delayed/stale status-check result to overwrite or
      // downgrade an already confirmed terminal decision for the same incident.
      if (
        existing &&
        isTerminalOutcome(existing.outcome.kind) &&
        (!isTerminal || fromStatusCheck)
      ) {
        return prev;
      }
      const showWhileAway =
        isTerminal ||
        !shownInlineOnActivePanel ||
        (preserveAwayVisibility && Boolean(existing?.showWhileAway));
      const nextEntry: StoredDecisionNotice = {
        outcome,
        inlineToken: shownInlineOnActivePanel ? inlineToken : undefined,
        showWhileAway,
      };
      return [
        nextEntry,
        ...prev.filter((item) => item.outcome.incidentId !== outcome.incidentId),
      ];
    });
  };

  const checkOutcomeStatus = async (incidentId: string): Promise<void> => {
    if (checkingNoticeId) return;
    setCheckingNoticeId(incidentId);
    const readStartedAt = performance.now();
    try {
      const { data, error: err } = await api.GET("/v1/incidents/{incident_id}", {
        params: { path: { incident_id: incidentId } },
      });
      if (!err && data) {
        if (data.status !== "AWAITING_APPROVAL") {
          const match =
            data.status === "APPROVED"
              ? /fix runs as ([^\s;,.]+)/i.exec(data.outcome)
              : null;
          recordOutcome(
            {
              incidentId,
              kind: "reconciled",
              status: sentence(data.status),
              detail:
                data.outcome || data.escalation_reason || "No further detail recorded.",
              runId: match?.[1],
            },
            undefined,
            false,
            true,
          );
          refresh();
          refreshSystem();
          refreshSafety();
        } else if (!data.awaiting_approval) {
          recordOutcome(
            {
              incidentId,
              kind: "uncertain",
              attempted: "approve",
              detail: `${incidentId} is still recorded as awaiting approval, but its parked executable plan is unavailable. Use control-plane recovery without replaying the write; you can re-check status read-only.`,
              awaitingStill: false,
              readStartedAt,
            },
            undefined,
            true,
            true,
          );
        } else {
          recordOutcome(
            {
              incidentId,
              kind: "uncertain",
              attempted: "approve",
              detail: `Read-only check confirms ${incidentId} is still awaiting approval.`,
              awaitingStill: true,
              readStartedAt,
            },
            undefined,
            true,
            true,
          );
        }
        return;
      }
    } catch {
      // Keep an unreachable status explicit without retrying any write.
    } finally {
      setCheckingNoticeId("");
    }
    recordOutcome(
      {
        incidentId,
        kind: "uncertain",
        attempted: "approve",
        detail: `Cannot reach the Kavach control plane to confirm ${incidentId}'s status. Check again before retrying.`,
        awaitingStill: null,
        readStartedAt,
      },
      undefined,
      true,
      true,
    );
  };

  const visibleNotices = decisionNotices
    .filter((entry) => {
      const { outcome } = entry;
      const isTerminal =
        outcome.kind === "approved" ||
        outcome.kind === "rejected" ||
        outcome.kind === "reconciled";
      if (isTerminal) return true;
      if (outcome.incidentId === inspected?.incident_id) {
        // Hide only while the same mounted ApprovalPanel instance displays it inline.
        return !(inspected.awaiting_approval && entry.inlineToken);
      }
      return entry.showWhileAway;
    })
    .map((entry) => entry.outcome);
  const viewingOtherApp =
    appFilter !== ALL_APPS &&
    Boolean(system?.project) &&
    projectKeyFor(system?.project) !== appFilter;

  const loadingInitialQueue = incidentsLoading && !loaded && !incidentsError && !inspected;
  const noIncidentsLoaded = loaded && filteredIncidents.length === 0 && !selectedId;
  const queueLoadFailed = !loaded && Boolean(incidentsError) && !selectedId;
  const showEmptyWorkspace = noIncidentsLoaded || queueLoadFailed;
  const showFullSecondary = !loadingInitialQueue && !showEmptyWorkspace;

  const switchingSelectedDetail = Boolean(selectedId && !inspected && !detailError);
  const showInspectorColumn = Boolean(
    switchingSelectedDetail ||
      (detailError && !inspected && selectedId) ||
      visibleNotices.length > 0 ||
      inspected?.awaiting_approval ||
      (!quietNoFault &&
        inspected &&
        (inspected.action ||
          inspected.planned_action ||
          inspected.decision ||
          inspected.verification ||
          inspected.unwind ||
          inspected.status === "RESOLVED" ||
          inspected.status === "ESCALATED" ||
          inspected.status === "APPROVED")),
  );

  return (
    <AppShell
      mode={system?.mode ?? "SIMULATION"}
      modeEnforced={system?.mode_is_enforced ?? false}
      current="/"
    >
      <OperationsHeader
        system={system}
        systemError={error}
        systemStale={stale}
        lastReceivedAt={lastReceivedAt}
        socketStatus={socketStatus}
        mode={mode}
        onModeChanged={(next) => {
          setMode(next);
          refreshSystem();
        }}
        autoCheck={autoCheck}
        appFilter={appFilter}
        appOptions={appOptions}
        onAppFilterChange={changeAppFilter}
        onRunLoop={() => void run()}
        running={busy}
      />

      <main className="k-ops-scroll k-scroll">
        <TelemetryOverview
          system={system}
          error={error}
          stale={stale}
          lastReceivedAt={lastReceivedAt}
          metrics={metrics}
          metricsFailed={metricsFailed}
          incidents={incidents}
          viewedAppLabel={projectLabelFor(appFilter)}
          onRetry={refreshSystem}
          onRetryMetrics={refreshSafety}
        />

        {runNotice && (
          <div
            role="status"
            aria-live="polite"
            aria-label={`Loop run started for ${runNotice.project}`}
            className="k-sm"
            style={{
              margin: 0,
              padding: "var(--k-space-2) var(--k-space-3)",
              borderRadius: "var(--k-radius-md)",
              border: "1px solid var(--k-border-strong)",
              background: "var(--k-surface-raised)",
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "var(--k-space-2)",
            }}
          >
            <span style={{ overflowWrap: "anywhere" }}>
              Started loop run <span className="k-mono-sm">{runNotice.runId}</span>{" "}
              for configured target <strong>{runNotice.project}</strong> (keeping your{" "}
              {projectLabelFor(appFilter)} view intact).
            </span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: "var(--k-space-2)" }}>
              <Link
                href={`/?incident=${encodeURIComponent(runNotice.runId)}`}
                onClick={(event) => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                  setRunNotice(null);
                  openLinkedIncident(runNotice.runId);
                }}
                className="k-sm"
                style={{ fontWeight: 600 }}
              >
                Open run {runNotice.runId}
              </Link>
              <button
                type="button"
                onClick={() => setRunNotice(null)}
                className="k-xs"
                style={{
                  minHeight: 32,
                  padding: "0 10px",
                  borderRadius: "var(--k-radius-sm)",
                  border: "1px solid var(--k-border)",
                  background: "var(--k-surface)",
                  color: "var(--k-text-muted)",
                }}
              >
                Dismiss
              </button>
            </span>
          </div>
        )}

        {startError && (
          <p
            role="alert"
            className="k-sm"
            style={{
              margin: 0,
              padding: "var(--k-space-3)",
              borderRadius: "var(--k-radius-md)",
              border: "1px solid var(--k-risk-high)",
              background: "var(--k-risk-high-bg)",
              color: "var(--k-risk-high)",
            }}
          >
            {startError}
          </p>
        )}

        {loadingInitialQueue ? (
          <div className="k-workspace-split">
            <section
              aria-label="Loading incident workspace"
              className="k-investigation-col"
              data-span="full"
            >
              <div className="k-panel" style={{ padding: "var(--k-space-4)" }}>
                <div
                  data-testid="incidents-skeleton"
                  style={{
                    height: 84,
                    borderRadius: "var(--k-radius-sm)",
                    background: "var(--k-surface-raised)",
                  }}
                />
                <span className="k-sr-only">Loading incidents and execution timeline.</span>
              </div>
            </section>
          </div>
        ) : showEmptyWorkspace ? (
          <>
            <header className="k-panel k-empty-hero">
              <div className="k-empty-hero-copy">
                <h1 style={{ margin: 0 }}>
                  {queueLoadFailed
                    ? "Incident queue unavailable"
                    : appFilter !== ALL_APPS
                      ? `No incidents matching ${projectLabelFor(appFilter)}`
                      : "No incidents to investigate"}
                </h1>
                <p className="k-sm k-muted" style={{ margin: 0, overflowWrap: "anywhere" }}>
                  {queueLoadFailed
                    ? `Could not load recent incidents (${incidentsError}). Live health probes above continue querying ${system?.project ?? "the control plane"}.`
                    : appFilter !== ALL_APPS
                      ? `No active or historical incidents matched ${projectLabelFor(appFilter)} across the ${incidents.length} newest loaded records. Health telemetry and controls above still target ${system?.project ?? "the configured target"}.`
                      : `No incidents are recorded in the recent control-plane window (${incidents.length} loaded). Health probes above continue monitoring ${system?.project ?? "the configured target"} independently.`}
                </p>
                <div className="k-empty-hero-actions">
                  {queueLoadFailed && (
                    <Button variant="secondary" onClick={refresh}>
                      Retry loading
                    </Button>
                  )}
                  {appFilter !== ALL_APPS && noIncidentsLoaded && (
                    <Button variant="secondary" onClick={() => changeAppFilter(ALL_APPS)}>
                      Clear application filter
                    </Button>
                  )}
                  {!queueLoadFailed && (
                    <Button variant="primary" loading={busy} onClick={() => void run()}>
                      {busy ? "Running" : "Run loop"}
                    </Button>
                  )}
                  <Link href="/history" className="k-btn k-btn-secondary" style={{ textDecoration: "none" }}>
                    View history
                  </Link>
                </div>
              </div>
              {incidents.length === 0 && !queueLoadFailed && (
                <pre aria-hidden="true" className="k-ascii-art k-empty-ascii">
                  {ICOSAHEDRON}
                </pre>
              )}
            </header>

            {showInspectorColumn && (
              <div className="k-workspace-split">
                <aside className="k-decision-col" aria-label="Inspector" style={{ gridColumn: "1 / -1" }}>
                  {visibleNotices.map((notice) => (
                    <DecisionFeedback
                      key={notice.incidentId}
                      outcome={notice}
                      selectedIncidentId={selectedId}
                      checking={checkingNoticeId === notice.incidentId}
                      focusOnMount={focusNoticeId === notice.incidentId}
                      suppressLive={notice.kind === "approved" || notice.kind === "rejected"}
                      onOpenIncident={(runId) => openLinkedIncident(runId)}
                      onCheckStatus={(id) => void checkOutcomeStatus(id)}
                      onDismiss={(id) =>
                        setDecisionNotices((prev) =>
                          prev.filter((item) => item.outcome.incidentId !== id),
                        )
                      }
                    />
                  ))}
                </aside>
              </div>
            )}
          </>
        ) : (
          <>
            <header
              className="k-panel k-incident-banner"
              style={{
                // The 2px gradient top border is permitted only on the active
                // incident panel (§2.4).
                borderTop: busy ? "2px solid transparent" : undefined,
                backgroundImage: busy
                  ? "linear-gradient(var(--k-surface), var(--k-surface)), var(--k-loop-gradient)"
                  : undefined,
                backgroundOrigin: busy ? "border-box" : undefined,
                backgroundClip: busy ? "padding-box, border-box" : undefined,
              }}
            >
              <div className="k-incident-banner-main">
                <LoopRing
                  reached={ring.reached}
                  failed={ring.failed}
                  inFlight={ring.inFlight && busy}
                  size={52}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <h1 title={title} style={{ margin: 0, overflowWrap: "anywhere" }}>
                    {inspected?.fault_class ? (
                      <>
                        <span className="k-mono">{inspected.fault_class}</span>{" "}
                        {faultName(inspected.fault_class, inspected.fault_name)}
                      </>
                    ) : (
                      title
                    )}
                  </h1>
                  {inspected ? (
                    <div
                      style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, marginTop: 6 }}
                    >
                      <StatePill status={inspected.status} />
                      <p
                        className="k-mono-sm k-faint"
                        title={meta}
                        style={{ margin: 0, minWidth: 0, overflowWrap: "anywhere" }}
                      >
                        {meta}
                      </p>
                    </div>
                  ) : (
                    <p className="k-mono-sm k-faint" style={{ margin: "4px 0 0" }}>
                      Loading incident <span className="k-mono-sm">{selectedId}</span>…
                    </p>
                  )}
                </div>
              </div>

              <div className="k-incident-banner-actions">
                {orderedFiltered.length > 0 && (
                  <PopoverDisclosure
                    open={queueOpen}
                    onOpenChange={setQueueOpen}
                    icon="list"
                    tone={activeIncidents.length > 0 ? "warn" : "muted"}
                    label={`Queue · ${activeIncidents.length} active · ${orderedFiltered.length} loaded`}
                    triggerLabel={`Switch incident (${activeIncidents.length} active · ${orderedFiltered.length} loaded)`}
                    triggerTitle="Jump directly to another incident in the loaded queue"
                    panelAriaLabel="Loaded incident queue"
                  >
                    <div style={{ display: "flex", flexDirection: "column", gap: "var(--k-space-2)" }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                        <strong className="k-sm">Switch incident</strong>
                        <span className="k-xs k-faint">
                          {orderedFiltered.length} in {projectLabelFor(appFilter)} (max {RECENT_INCIDENTS_WINDOW})
                        </span>
                      </div>
                      <div className="k-queue-list">
                        {orderedFiltered.slice(0, STREAM_MAX).map((row) => (
                          <button
                            key={row.incident_id}
                            type="button"
                            className="k-queue-item"
                            aria-current={row.incident_id === selectedId ? "true" : undefined}
                            onClick={() => {
                              explicitTargetRef.current = "";
                              setSelectedId(row.incident_id);
                              setQueueOpen(false);
                            }}
                          >
                            <div
                              style={{
                                display: "flex",
                                width: "100%",
                                alignItems: "center",
                                justifyContent: "space-between",
                                gap: 8,
                              }}
                            >
                              <span className="k-mono-sm" style={{ fontWeight: 600 }}>
                                {row.fault_class ?? "NO_FAULT"} · {row.incident_id}
                              </span>
                              <StatePill status={row.status} />
                            </div>
                            <span className="k-xs k-muted">
                              {projectLabelFor(projectKeyFor(row.project))} ·{" "}
                              {row.fault_class
                                ? faultName(row.fault_class, row.fault_name)
                                : "No fault"}
                            </span>
                          </button>
                        ))}
                      </div>
                      <a
                        href="#incident-queue"
                        className="k-xs"
                        style={{ fontWeight: 600, paddingTop: 4 }}
                        onClick={() => setQueueOpen(false)}
                      >
                        Jump to full queue below ↓
                      </a>
                    </div>
                  </PopoverDisclosure>
                )}
              </div>
            </header>

            <div className="k-workspace-split">
              <section
                aria-label="Incident investigation"
                className="k-investigation-col"
                data-span={showInspectorColumn ? undefined : "full"}
              >
                {inspected ? (
                  <>
                    <SymptomCard
                      incident={inspected}
                      detection={inspected?.detection ?? null}
                    />
                    {!quietNoFault && (
                      <>
                        <EvidenceList
                          key={`evidence-${inspected?.incident_id ?? "none"}`}
                          items={evidence}
                          citedIds={cited}
                          openId={openEvidence}
                          onOpenChange={setOpenEvidence}
                          hasRca={Boolean(inspected?.rca)}
                          detectionEvidenceCount={inspected?.detection?.evidence.length ?? 0}
                        />
                        <DiagnosisCard
                          key={`diagnosis-${inspected?.incident_id ?? "none"}`}
                          rca={inspected?.rca ?? null}
                          onCitationClick={setOpenEvidence}
                          availableEvidenceIds={evidence.map((e) => e.eid)}
                          incidentStatus={inspected?.status ?? ""}
                          diagnosedBy={inspected?.diagnosed_by ?? ""}
                        />
                      </>
                    )}
                  </>
                ) : !detailError ? (
                  <div className="k-panel" style={{ padding: "var(--k-space-4)" }}>
                    <p className="k-sm k-faint" style={{ margin: 0 }}>
                      Loading incident <span className="k-mono-sm">{selectedId}</span>…
                    </p>
                  </div>
                ) : (
                  <div className="k-panel" style={{ padding: "var(--k-space-4)" }}>
                    <p className="k-sm k-muted" style={{ margin: 0 }}>
                      Incident investigation details could not be loaded. Use Retry now in the inspector panel.
                    </p>
                  </div>
                )}
              </section>

              {showInspectorColumn && (
                <aside className="k-decision-col" aria-label="Inspector">
                  {detailError && !inspected && selectedId && (
                    <div
                      role="alert"
                      className="k-card"
                      style={{
                        borderColor: "var(--k-risk-high)",
                        background: "var(--k-risk-high-bg)",
                        display: "flex",
                        flexDirection: "column",
                        gap: "var(--k-space-2)",
                      }}
                    >
                      <p className="k-sm" style={{ margin: 0, color: "var(--k-risk-high)" }}>
                        {detailError}
                      </p>
                      <div>
                        <Button variant="secondary" onClick={refresh} style={{ minHeight: 34 }}>
                          Retry now
                        </Button>
                      </div>
                    </div>
                  )}
                  {visibleNotices.map((notice) => (
                    <DecisionFeedback
                      key={notice.incidentId}
                      outcome={notice}
                      selectedIncidentId={selectedId}
                      checking={checkingNoticeId === notice.incidentId}
                      focusOnMount={focusNoticeId === notice.incidentId}
                      suppressLive={notice.kind === "approved" || notice.kind === "rejected"}
                      onOpenIncident={(runId) => openLinkedIncident(runId)}
                      onCheckStatus={(id) => void checkOutcomeStatus(id)}
                      onDismiss={(id) =>
                        setDecisionNotices((prev) =>
                          prev.filter((item) => item.outcome.incidentId !== id),
                        )
                      }
                    />
                  ))}
                  {inspected?.awaiting_approval && (
                    <ApprovalPanel
                      key={inspected.incident_id}
                      incident={inspected}
                      planUnavailable={Boolean(unavailablePlans[inspected.incident_id])}
                      onOutcome={recordOutcome}
                      onDecided={() => {
                        refresh();
                        refreshSystem();
                        refreshSafety();
                      }}
                    />
                  )}
                  {!quietNoFault && inspected && (
                    <>
                      <ActionPlan
                        action={inspected?.action ?? null}
                        plannedAction={inspected?.planned_action ?? null}
                        unwind={inspected?.unwind ?? null}
                        decision={inspected?.decision ?? null}
                        status={inspected?.status ?? ""}
                        awaitingApproval={Boolean(inspected?.awaiting_approval)}
                        currentMode={mode?.mode ?? system?.mode ?? ""}
                      />
                      <VerificationStrip
                        verification={inspected?.verification ?? null}
                        incident={inspected}
                      />
                    </>
                  )}
                </aside>
              )}
            </div>
          </>
        )}

        <section
          aria-label="Secondary activity and logs"
          className="k-secondary-grid"
        >
          {showFullSecondary && (
            <div
              key="secondary-timeline"
              className="k-panel"
              style={{
                padding: "var(--k-space-3) var(--k-space-4)",
                display: "flex",
                flexDirection: "column",
                gap: "var(--k-space-2)",
                minHeight: 160,
              }}
            >
              <Timeline
                events={scopedEvents}
                connected={connected}
                socketStatus={socketStatus}
                scopeLabel={inspected?.incident_id ?? (selectedId || undefined)}
                incidentStatus={inspected?.status}
                storedLoading={storedLoading}
                storedFailed={storedFailed}
                storedStale={storedStale}
                storedLastAt={storedLastAt}
                onRetryStored={refreshStoredEvents}
              />
              {unscopedLiveEvents.length > 0 && (
                <div className="k-sunken" style={{ padding: "6px 10px" }}>
                  <button
                    type="button"
                    onClick={() => setShowUnscopedEvents((open) => !open)}
                    aria-expanded={showUnscopedEvents}
                    className="k-xs k-muted"
                    style={{
                      background: "none",
                      border: "none",
                      padding: 0,
                      textAlign: "left",
                      width: "100%",
                    }}
                  >
                    Unscoped global stream events ({unscopedLiveEvents.length} kept separate from incident trace)
                  </button>
                  {showUnscopedEvents && (
                    <ul
                      className="k-mono-sm k-faint"
                      style={{ margin: "6px 0 0", paddingLeft: 16 }}
                    >
                      {unscopedLiveEvents.slice(-5).map((ev) => (
                        <li key={`${ev.seq}|${ev.at}`}>
                          {ev.at.slice(11, 19) || ev.at} · {ev.stage} ({ev.status}) · {ev.message}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          )}

          <div
            key="secondary-side"
            className="k-secondary-side"
            style={showFullSecondary ? undefined : { gridColumn: "1 / -1" }}
          >
            {showFullSecondary && (
              <div key="incident-queue" id="incident-queue" className="k-panel k-stream-box">
                <IncidentStream
                  incidents={filteredIncidents}
                  selectedId={selectedId}
                  onSelect={(id) => {
                    explicitTargetRef.current = "";
                    setSelectedId(id);
                  }}
                  events={events}
                  loading={incidentsLoading}
                  loaded={loaded}
                  error={incidentsError}
                  lastReceivedAt={incidentsLastAt}
                  onRetry={refresh}
                  maxVisible={STREAM_MAX}
                  appFilter={appFilter}
                  loadedTotal={incidents.length}
                  onShowAllApps={() => changeAppFilter(ALL_APPS)}
                />
              </div>
            )}

            <div key="recent-logs" className="k-panel k-logs-box">
              <RecentLogsPreview
                entries={logsQuery.data}
                loading={logsQuery.loading}
                failed={logsQuery.failed}
                stale={logsQuery.stale}
                lastReceivedAt={logsQuery.lastReceivedAt}
                onRetry={logsQuery.refresh}
                viewingOtherAppLabel={viewingOtherApp ? projectLabelFor(appFilter) : ""}
              />
            </div>
          </div>
        </section>
      </main>

      <DecisionToast
        toast={activeToast}
        onOpenIncident={openLinkedIncident}
        onDismiss={dismissToast}
      />
    </AppShell>
  );
}
