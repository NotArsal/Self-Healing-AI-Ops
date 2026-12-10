/**
 * Shared control-plane log entry presentation (`LogOut`).
 *
 * Used by both `/logs` (`LogEntryTable`) and the main dashboard's compact
 * `RecentLogsPreview` operational feed so timestamp, severity, optional
 * `incident_id`, wrapping message, and optional exception/technical detail stay
 * honest and consistent.
 */

"use client";

import { useId, useState } from "react";

import { Icon } from "../ui/Icon";
import type { LogLine } from "@/lib/api";

export const LOG_LEVEL_COLOR: Record<string, string> = {
  critical: "var(--k-state-escalated)",
  error: "var(--k-state-escalated)",
  warning: "var(--k-risk-med)",
  info: "var(--k-text-muted)",
  debug: "var(--k-text-muted)",
};

export const LOG_LEVEL_BG: Record<string, string> = {
  critical: "var(--k-risk-high-bg)",
  error: "var(--k-risk-high-bg)",
  warning: "var(--k-risk-med-bg)",
  info: "var(--k-surface-raised)",
  debug: "var(--k-surface-raised)",
};

export function LogFeedRow({
  entry,
}: {
  entry: LogLine;
}) {
  const [expanded, setExpanded] = useState(false);
  const extraId = useId();
  const levelKey = entry.level ? entry.level.toLowerCase() : "";
  const color = LOG_LEVEL_COLOR[levelKey] ?? "var(--k-text-muted)";
  const bg = LOG_LEVEL_BG[levelKey] ?? "var(--k-surface-raised)";
  const timestamp = entry.at ? entry.at.slice(11, 23) || entry.at : "";
  const detailText = entry.detail?.trim() ?? "";
  const exceptionText = entry.exception?.trim() ?? "";
  const longDetail = detailText.length > 110;
  const hasExpandable = Boolean(exceptionText) || longDetail;
  const incidentTag = entry.incident_id?.trim() ?? "";
  const showSummaryDetail =
    Boolean(detailText) && (!longDetail || Boolean(exceptionText) || !expanded);

  return (
    <li className="k-log-item" data-level={levelKey || undefined}>
      <div className="k-log-meta">
        {timestamp && (
          <time
            className="k-mono-sm k-faint k-num"
            dateTime={entry.at}
            title={entry.at}
          >
            {timestamp}
          </time>
        )}
        {entry.level && (
          <span
            className="k-xs k-log-severity"
            style={{
              color,
              background: bg,
              borderColor: `color-mix(in srgb, ${color} 35%, var(--k-border))`,
            }}
          >
            {entry.level}
          </span>
        )}
        {incidentTag && (
          <span className="k-mono-sm k-log-incident">{incidentTag}</span>
        )}
      </div>

      <div style={{ minWidth: 0 }}>
        <p
          className="k-sm"
          style={{ margin: 0, fontWeight: 500, overflowWrap: "anywhere" }}
        >
          {entry.event || "(no event name)"}
        </p>
        {showSummaryDetail && (
          <p
            className="k-xs k-muted"
            style={{
              margin: "2px 0 0",
              overflowWrap: "anywhere",
              whiteSpace: expanded ? "pre-wrap" : undefined,
            }}
          >
            {longDetail && !expanded ? `${detailText.slice(0, 110)}…` : detailText}
          </p>
        )}
        {hasExpandable && (
          <div style={{ marginTop: 4 }}>
            <button
              type="button"
              className="k-tl-detail-toggle k-xs"
              aria-expanded={expanded}
              onClick={() => setExpanded((open) => !open)}
              aria-controls={extraId}
            >
              <Icon name={expanded ? "chevron-down" : "chevron-right"} size={12} />
              <span>{expanded ? "Hide detail" : "Show technical detail"}</span>
            </button>
          </div>
        )}
        {expanded && hasExpandable && (
          <div
            id={extraId}
            className="k-sunken k-mono-sm"
            style={{
              marginTop: 6,
              padding: "6px 8px",
              overflowWrap: "anywhere",
              whiteSpace: "pre-wrap",
              color: "var(--k-text-muted)",
            }}
          >
            {exceptionText || detailText}
          </div>
        )}
      </div>
    </li>
  );
}

export function LogEntryTable({
  entries,
  caption,
  maxHeight = 520,
}: {
  entries: LogLine[];
  caption: string;
  maxHeight?: number | "none";
}) {
  return (
    <div
      className={maxHeight === "none" ? "k-scroll-x" : "k-scroll k-scroll-x"}
      style={{
        maxHeight,
        border: "1px solid var(--k-border)",
        borderRadius: "var(--k-radius-sm)",
      }}
    >
      <table className="k-mono k-sm" style={{ width: "100%", borderCollapse: "collapse" }}>
        <caption className="k-sr-only">{caption}</caption>
        <tbody>
          {entries.map((entry, index) => {
            const levelKey = entry.level ? entry.level.toLowerCase() : "";
            const timestamp = entry.at ? entry.at.slice(11, 23) || entry.at : null;
            const hasMessage = Boolean(
              entry.event || entry.incident_id || entry.detail || entry.exception,
            );
            return (
              <tr
                key={`${entry.at || "no-ts"}-${index}`}
                style={{ borderBottom: "1px solid var(--k-border)" }}
              >
                {timestamp && (
                  <td
                    className="k-muted"
                    style={{ padding: "4px 10px", whiteSpace: "nowrap", verticalAlign: "top" }}
                  >
                    {timestamp}
                  </td>
                )}
                {entry.level && (
                  <td
                    style={{
                      padding: "4px 10px",
                      color: LOG_LEVEL_COLOR[levelKey] ?? "var(--k-text-muted)",
                      whiteSpace: "nowrap",
                      verticalAlign: "top",
                    }}
                  >
                    {entry.level}
                  </td>
                )}
                {hasMessage && (
                  <td
                    style={{
                      padding: "4px 10px",
                      verticalAlign: "top",
                      overflowWrap: "anywhere",
                      minWidth: 160,
                    }}
                  >
                    {entry.event}
                    {entry.incident_id && <span className="k-muted"> · {entry.incident_id}</span>}
                    {entry.detail && <span className="k-muted"> {entry.detail}</span>}
                    {entry.exception && (
                      <div className="k-xs k-faint" style={{ marginTop: 2, whiteSpace: "pre-wrap" }}>
                        {entry.exception}
                      </div>
                    )}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
