/**
 * Chronological execution timeline — Phase 4B (Concept C Kavach Nexus).
 *
 * Maps backend `LoopEvent` entries (`stage`, `status`, `message`) into scannable
 * milestones connected by a vertical timeline rail, while preserving verbatim
 * raw metadata inside per-event expandable Details disclosures.
 *
 * Distinguishes live streaming vs stored historical runs honestly and protects
 * the operator's scroll position when inspecting older entries.
 */

"use client";

import { useEffect, useRef, useState } from "react";

import { Button } from "../ui/controls";
import { Icon, type IconName } from "../ui/Icon";
import { formatSnapshotAge } from "../ui/Page";
import { sentence } from "../ui/pills";
import type { LoopEvent } from "@/lib/api";
import type { SocketStatus } from "@/lib/live";

const HISTORICAL_STATUSES = new Set([
  "RESOLVED",
  "ESCALATED",
  "APPROVED",
  "NO_FAULT",
]);

export type TimelineNodeKind =
  | "ok"
  | "active"
  | "awaiting"
  | "failed"
  | "rollback"
  | "neutral";

export type TimelineEventView = {
  headline: string;
  detail: string;
  kind: TimelineNodeKind;
  icon: IconName;
  badgeLabel: string;
};

const NODE_COLORS: Record<TimelineNodeKind, { fg: string; bg: string }> = {
  ok: { fg: "var(--k-risk-low)", bg: "var(--k-risk-low-bg)" },
  active: { fg: "var(--k-accent-cyan)", bg: "var(--k-nav-active-bg)" },
  awaiting: { fg: "var(--k-state-awaiting)", bg: "var(--k-risk-med-bg)" },
  failed: { fg: "var(--k-risk-high)", bg: "var(--k-risk-high-bg)" },
  rollback: { fg: "var(--k-state-rolledback)", bg: "var(--k-surface-raised)" },
  neutral: { fg: "var(--k-text-muted)", bg: "var(--k-surface-raised)" },
};

const formatUtcClock = (iso: string): string => {
  if (!iso) return "—";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toISOString().slice(11, 19);
};

/**
 * Derive a readable stage headline and non-repetitive secondary detail strictly
 * from the backend event without inventing outcomes or durations.
 */
export function describeTimelineEvent(
  event: LoopEvent,
  options: { historical?: boolean; paused?: boolean; isLatest?: boolean } = {},
): TimelineEventView {
  const stage = (event.stage || "").toLowerCase();
  const status = (event.status || "").toLowerCase();
  const msg = event.message || "";
  const isCurrentActive =
    !options.historical && !options.paused && options.isLatest !== false;

  const incompleteRollback =
    /\b(incomplete|partial|not fully|could not)\b|\bfailures?:|\bunwound\s+0\/\d+/i.test(msg);
  const explicitRollbackStage = stage === "rollback" || stage === "unwind";
  const explicitRollbackOutcome =
    stage !== "detect" &&
    stage !== "diagnose" &&
    stage !== "validate" &&
    stage !== "plan" &&
    stage !== "verify" &&
    /\b(rolled back|prior state restored|unwound \d+\/\d+)\b/i.test(msg);
  const isRollback = explicitRollbackStage || explicitRollbackOutcome;

  if (isRollback) {
    if (status === "started") {
      return {
        headline: "Rollback started",
        detail: msg,
        kind: isCurrentActive ? "active" : "neutral",
        icon: "rotate-ccw",
        badgeLabel: isCurrentActive ? "Active" : "Started",
      };
    }
    if (status === "failed" || incompleteRollback) {
      return {
        headline: "Rollback incomplete or failed",
        detail: msg,
        kind: "failed",
        icon: "cross",
        badgeLabel: "Failed",
      };
    }
    return {
      headline: "Rollback recorded",
      detail: msg,
      kind: "rollback",
      icon: "rotate-ccw",
      badgeLabel: "Rollback",
    };
  }

  let headline = stage ? `${sentence(stage)} recorded` : "Event recorded";
  let detail = msg;
  let kind: TimelineNodeKind =
    status === "ok"
      ? "ok"
      : status === "failed"
        ? "failed"
        : status === "started"
          ? isCurrentActive
            ? "active"
            : "neutral"
          : "neutral";
  let icon: IconName =
    status === "ok"
      ? "check"
      : status === "failed"
        ? "cross"
        : status === "started"
          ? "activity"
          : "info";
  let badgeLabel =
    status === "ok"
      ? "Done"
      : status === "failed"
        ? "Failed"
        : status === "started"
          ? isCurrentActive
            ? "Active"
            : "Started"
          : "Info";

  switch (stage) {
    case "run":
      headline =
        status === "failed"
          ? "Run failed"
          : status === "ok"
            ? "Run completed"
            : "Run started";
      icon = status === "failed" ? "cross" : status === "ok" ? "check" : "play";
      break;
    case "detect":
      if (status === "started") {
        headline = "Detection started";
      } else if (status === "failed") {
        headline = "Detection failed";
      } else if (/no_fault|no fault detected|target healthy/i.test(msg)) {
        headline = "No fault detected";
      } else {
        headline = "Fault detected";
      }
      break;
    case "evidence":
      headline =
        status === "started"
          ? "Collecting evidence"
          : status === "failed"
            ? "Evidence incomplete"
            : "Evidence collected";
      icon = status === "failed" ? "cross" : status === "ok" ? "check" : "file";
      break;
    case "diagnose":
      if (status === "started") {
        headline = "AI diagnosis started";
      } else if (status === "failed") {
        headline = "AI diagnosis failed";
      } else {
        headline = "AI diagnosis recorded";
        detail = msg.replace(/^diagnosis returned:\s*/i, "");
      }
      break;
    case "validate":
      headline =
        status === "failed"
          ? "Validation rejected diagnosis"
          : status === "started"
            ? "Validating diagnosis"
            : "Diagnosis validated";
      break;
    case "gate":
      if (status === "failed") {
        headline = "Safety gate denied action";
        icon = "ban";
      } else if (/require_approval|awaiting human|awaiting approval|paused|require_sandbox/i.test(msg)) {
        headline = "Awaiting human approval";
        kind = "awaiting";
        icon = "pause";
        badgeLabel = "Awaiting";
      } else {
        headline = "Safety gate evaluated";
        icon = status === "ok" ? "shield" : icon;
      }
      break;
    case "plan":
    case "prepare":
      headline =
        status === "failed" ? "Plan preparation failed" : "Repair plan prepared";
      break;
    case "repair":
      headline =
        status === "failed"
          ? "Repair failed"
          : status === "started"
            ? "Repair started"
            : "Repair executed";
      icon = status === "failed" ? "cross" : status === "started" ? "wrench" : "check";
      break;
    case "verify":
      headline =
        status === "failed"
          ? "Verification failed"
          : status === "started"
            ? "Verification started"
            : "Verification completed";
      break;
    case "resolve":
      if (status === "failed") {
        headline = "Escalated to operator";
        icon = "shield-alert";
      } else if (/require_approval|awaiting/i.test(msg)) {
        headline = "Awaiting human approval";
        kind = "awaiting";
        icon = "pause";
        badgeLabel = "Awaiting";
      } else if (/no_fault|no fault/i.test(msg)) {
        headline = "Run closed · No fault";
      } else {
        headline = "Outcome recorded";
      }
      break;
    default:
      break;
  }

  return { headline, detail, kind, icon, badgeLabel };
}

export function Timeline({
  events,
  connected,
  socketStatus,
  scopeLabel,
  incidentStatus,
  storedFailed = false,
  storedLoading = false,
  storedStale = false,
  storedLastAt = "",
  onRetryStored,
}: {
  events: LoopEvent[];
  connected: boolean;
  socketStatus?: SocketStatus;
  scopeLabel?: string;
  incidentStatus?: string;
  storedFailed?: boolean;
  storedLoading?: boolean;
  storedStale?: boolean;
  storedLastAt?: string;
  onRetryStored?: () => void;
}) {
  const listRef = useRef<HTMLOListElement>(null);
  const prevLenRef = useRef(events.length);
  const prevScopeRef = useRef(scopeLabel);
  const [following, setFollowing] = useState(true);
  const followingRef = useRef(true);
  const [unseenCount, setUnseenCount] = useState(0);
  const [expandedKey, setExpandedKey] = useState("");

  const isHistorical = Boolean(incidentStatus && HISTORICAL_STATUSES.has(incidentStatus));
  const countUnit = events.length === 1 ? "event" : "events";
  const resolvedSocket = socketStatus ?? (connected ? "connected" : "disconnected");

  useEffect(() => {
    const scopeChanged = prevScopeRef.current !== scopeLabel;
    if (scopeChanged) {
      prevScopeRef.current = scopeLabel;
      prevLenRef.current = events.length;
      followingRef.current = true;
      setFollowing(true);
      setUnseenCount(0);
      setExpandedKey("");
      if (listRef.current) {
        listRef.current.scrollTop = 0;
      }
      return;
    }

    const prevLen = prevLenRef.current;
    const added = events.length - prevLen;
    prevLenRef.current = events.length;
    if (added <= 0) return;

    // Historical runs stay anchored at the top when stored records first arrive
    // so the operator reads from step 1 forward without unexpected jumps.
    if (isHistorical && prevLen === 0) return;

    const el = listRef.current;
    if (followingRef.current) {
      if (el && el.scrollHeight > el.clientHeight) {
        el.scrollTop = el.scrollHeight;
      }
    } else {
      setUnseenCount((n) => n + added);
    }
  }, [events.length, isHistorical, scopeLabel]);

  const handleListScroll = (): void => {
    const el = listRef.current;
    if (!el) return;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight <= 16;
    followingRef.current = atBottom;
    if (atBottom) {
      setFollowing(true);
      if (unseenCount > 0) setUnseenCount(0);
    } else {
      setFollowing(false);
    }
  };

  const jumpToLatest = (): void => {
    const el = listRef.current;
    if (el && el.scrollHeight > el.clientHeight) {
      el.scrollTop = el.scrollHeight;
    }
    followingRef.current = true;
    setFollowing(true);
    setUnseenCount(0);
  };

  let statusText = `${connected ? "Live · streaming" : resolvedSocket === "disconnected" && socketStatus ? "Disconnected" : "Disconnected · reconnecting"} · ${events.length} ${countUnit}`;
  let statusIcon: IconName = connected ? "activity" : "pending";
  let statusColor = connected ? "var(--k-risk-low)" : "var(--k-risk-med)";

  if (isHistorical) {
    statusText = `Stored record · ${events.length} ${countUnit}`;
    statusIcon = "file";
    statusColor = "var(--k-text-muted)";
  }

  return (
    <section
      aria-labelledby="timeline-heading"
      style={{ display: "flex", flexDirection: "column", gap: "var(--k-space-3)", minHeight: 0, flex: 1, minWidth: 0 }}
    >
      <header
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: "var(--k-space-2) var(--k-space-3)",
        }}
      >
        <div style={{ minWidth: 0 }}>
          <h2 id="timeline-heading">Execution timeline</h2>
          {scopeLabel && (
            <p className="k-xs k-faint" style={{ margin: "2px 0 0" }}>
              Selected incident · <span className="k-mono-sm">{scopeLabel}</span>
            </p>
          )}
        </div>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "flex-end",
            gap: "var(--k-space-2)",
          }}
        >
          {isHistorical && (
            <span className="k-xs k-faint" title="Completed or parked historical incident">
              {resolvedSocket === "connected"
                ? "Socket idle"
                : resolvedSocket === "reconnecting"
                  ? "Socket reconnecting"
                  : "Socket offline"}
            </span>
          )}
          <span
            className="k-xs"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              color: statusColor,
              fontWeight: 500,
            }}
          >
            <Icon name={statusIcon} />
            {statusText}
          </span>
        </div>
      </header>

      {storedStale && events.length > 0 && (
        <div
          role="alert"
          className="k-xs"
          style={{
            padding: "6px 10px",
            borderRadius: "var(--k-radius-sm)",
            border: "1px solid var(--k-risk-med)",
            background: "var(--k-risk-med-bg)",
            color: "var(--k-risk-med)",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
          }}
        >
          <span>
            Retained stored timeline{storedLastAt ? ` · captured ${formatSnapshotAge(storedLastAt)}` : ""} · latest refresh failed.
          </span>
          {onRetryStored && (
            <Button variant="secondary" onClick={onRetryStored} style={{ minHeight: 30 }}>
              Retry
            </Button>
          )}
        </div>
      )}

      {storedFailed && !storedStale && events.length > 0 && (
        <div
          role="alert"
          className="k-xs"
          style={{
            padding: "6px 10px",
            borderRadius: "var(--k-radius-sm)",
            border: "1px solid var(--k-risk-high)",
            background: "var(--k-risk-high-bg)",
            color: "var(--k-risk-high)",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
          }}
        >
          <span>
            Stored timeline unavailable for {scopeLabel || "this incident"} · showing {events.length} live{" "}
            {countUnit}.
          </span>
          {onRetryStored && (
            <Button variant="secondary" onClick={onRetryStored} style={{ minHeight: 30 }}>
              Retry loading
            </Button>
          )}
        </div>
      )}

      {!isHistorical && !connected && events.length > 0 && (
        <p
          role="status"
          className="k-xs"
          style={{
            margin: 0,
            padding: "6px 10px",
            borderRadius: "var(--k-radius-sm)",
            border: "1px solid var(--k-border)",
            background: "var(--k-surface-sunken)",
            color: "var(--k-risk-med)",
          }}
        >
          Live updates {resolvedSocket === "reconnecting" ? "reconnecting" : "disconnected"} — showing{" "}
          {events.length} stored/retained {countUnit}.
        </p>
      )}

      {storedLoading && events.length === 0 ? (
        <div
          data-testid="timeline-skeleton"
          style={{
            height: 96,
            borderRadius: "var(--k-radius-sm)",
            background: "var(--k-surface-raised)",
          }}
        />
      ) : storedFailed && events.length === 0 ? (
        <div
          role="alert"
          className="k-sunken"
          style={{
            padding: "var(--k-space-3)",
            borderColor: "var(--k-risk-high)",
            background: "var(--k-risk-high-bg)",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "var(--k-space-2)",
          }}
        >
          <p className="k-sm" style={{ margin: 0, color: "var(--k-risk-high)" }}>
            Stored timeline unavailable for {scopeLabel || "this incident"}.
          </p>
          {onRetryStored && (
            <Button variant="secondary" onClick={onRetryStored} style={{ minHeight: 34 }}>
              Retry loading
            </Button>
          )}
        </div>
      ) : events.length === 0 ? (
        <p className="k-sm k-muted" style={{ margin: 0 }}>
          {isHistorical
            ? "No stored stage events recorded for this incident."
            : connected
              ? "No events yet. Start a loop run to watch detection, diagnosis, validation, repair and verification arrive here as they happen."
              : "No events recorded yet and live stream is disconnected (reconnecting automatically). Stored events appear when an incident is selected."}
        </p>
      ) : (
        <>
          <ol
            ref={listRef}
            onScroll={handleListScroll}
            className="k-scroll k-timeline-list"
            aria-live={isHistorical ? "off" : "polite"}
            aria-relevant="additions"
          >
            {events.map((event, idx) => {
              const key = `${event.seq}|${event.at}`;
              const isLast = idx === events.length - 1;
              const view = describeTimelineEvent(event, {
                historical: isHistorical,
                paused: incidentStatus === "AWAITING_APPROVAL",
                isLatest: isLast,
              });
              const tone = NODE_COLORS[view.kind];
              const isOpen = expandedKey === key;

              return (
                <li
                  key={key}
                  className="k-tl-item"
                  data-last={isLast ? "true" : undefined}
                >
                  <div className="k-tl-rail-col" aria-hidden="true">
                    <span
                      className="k-tl-node"
                      style={{
                        color: tone.fg,
                        background: tone.bg,
                        borderColor: `color-mix(in srgb, ${tone.fg} 45%, transparent)`,
                      }}
                    >
                      <Icon name={view.icon} size={13} />
                    </span>
                    {!isLast && <span className="k-tl-line" />}
                  </div>

                  <div className="k-tl-body">
                    <div className="k-tl-head">
                      <span className="k-sm" style={{ fontWeight: 600, overflowWrap: "anywhere" }}>
                        {view.headline}
                      </span>
                      <div className="k-tl-meta">
                        <span
                          className="k-xs"
                          style={{
                            color: tone.fg,
                            fontWeight: 500,
                          }}
                        >
                          {view.badgeLabel}
                        </span>
                        <time
                          className="k-mono-sm k-faint k-num"
                          dateTime={event.at}
                          title={event.at}
                        >
                          {formatUtcClock(event.at)} UTC
                        </time>
                      </div>
                    </div>

                    {view.detail && (
                      <p
                        className="k-xs k-muted"
                        style={{ margin: "2px 0 0", overflowWrap: "anywhere" }}
                      >
                        {view.detail}
                      </p>
                    )}

                    <span className="k-sr-only">
                      {" "}
                      Status: {event.status}.
                    </span>

                    <div className="k-tl-detail-row">
                      <button
                        type="button"
                        className="k-tl-detail-toggle k-xs"
                        aria-expanded={isOpen}
                        onClick={() => setExpandedKey((curr) => (curr === key ? "" : key))}
                        onKeyDown={(e) => {
                          if (e.key === "Escape" && isOpen) {
                            e.stopPropagation();
                            setExpandedKey("");
                          }
                        }}
                      >
                        <Icon name={isOpen ? "chevron-down" : "chevron-right"} size={12} />
                        <span>{isOpen ? "Hide raw details" : "Event details"}</span>
                      </button>
                    </div>

                    {isOpen && (
                      <dl className="k-sunken k-mono-sm k-tl-raw">
                        <dt className="k-faint">stage</dt>
                        <dd>{event.stage || "—"}</dd>
                        <dt className="k-faint">status</dt>
                        <dd>{event.status || "—"}</dd>
                        <dt className="k-faint">seq</dt>
                        <dd>{event.seq}</dd>
                        <dt className="k-faint">at</dt>
                        <dd>{event.at || "—"}</dd>
                        <dt className="k-faint">incident</dt>
                        <dd>{event.incident_id || "—"}</dd>
                        <dt className="k-faint">raw</dt>
                        <dd>{event.message || "—"}</dd>
                      </dl>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>

          {(!following || unseenCount > 0) && (
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <Button variant="secondary" onClick={jumpToLatest} style={{ minHeight: 32 }}>
                <Icon name="chevron-down" size={14} />
                <span>
                  {unseenCount > 0
                    ? `Jump to latest (${unseenCount} new)`
                    : "Jump to latest"}
                </span>
              </Button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
