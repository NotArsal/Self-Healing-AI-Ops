/**
 * Logs — Operational Log Viewer (ADR 0029 & ADR 0031, Phase 6 Concept C).
 *
 * Separates control-plane global in-process logs (`/v1/logs`) from the
 * fixed `rag_backend` container log (`/v1/target-logs`) with text
 * search, severity filtering, expandable exception payloads, and copy actions
 * without fake live-streaming or forced auto-scroll.
 */

"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { formatLogLineForCopy, LogFeedRow } from "@/components/logs/LogEntryTable";
import { Button, SelectField } from "@/components/ui/controls";
import { Icon } from "@/components/ui/Icon";
import {
  Empty,
  Page,
  RetainedNotice,
  Section,
  Unreachable,
  UNREACHABLE,
} from "@/components/ui/Page";
import { api, type LogLine } from "@/lib/api";
import { usePolled, useSystem } from "@/lib/live";

const loadLogs = () => api.GET("/v1/logs", { params: { query: { limit: 300 } } });
const loadTargetLogs = () =>
  api.GET("/v1/target-logs", { params: { query: { limit: 300 } } });
const PROBLEM = /ERROR|Traceback|Error|Failed|timed out|Cannot connect/;

type SeverityScope = "all" | "warnings" | "errors";

export default function LogsPage() {
  const { system } = useSystem();
  const logsQuery = usePolled(loadLogs, 5_000);
  const targetQuery = usePolled(loadTargetLogs, 5_000);
  const targetLines: string[] = useMemo(() => targetQuery.data ?? [], [targetQuery.data]);

  const [severityScope, setSeverityScope] = useState<SeverityScope>("all");
  const [logSearch, setLogSearch] = useState("");
  const [targetSearch, setTargetSearch] = useState("");
  const [targetProblemsOnly, setTargetProblemsOnly] = useState(false);
  const [copiedKey, setCopiedKey] = useState("");

  const logs: LogLine[] = useMemo(() => logsQuery.data ?? [], [logsQuery.data]);
  const warningsOnly = severityScope !== "all";

  const filteredLogs = useMemo(() => {
    const needle = logSearch.trim().toLowerCase();
    return logs.filter((r) => {
      const level = (r.level || "").toLowerCase();
      if (severityScope === "warnings" && !["warning", "error", "critical"].includes(level)) {
        return false;
      }
      if (severityScope === "errors" && !["error", "critical"].includes(level)) {
        return false;
      }
      if (!needle) return true;
      const hay = [r.event, r.detail, r.exception, r.incident_id, r.logger, r.level]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(needle);
    });
  }, [logs, severityScope, logSearch]);

  const filteredTargetLines = useMemo(() => {
    const needle = targetSearch.trim().toLowerCase();
    return targetLines.filter((line) => {
      if (targetProblemsOnly && !PROBLEM.test(line)) return false;
      if (needle && !line.toLowerCase().includes(needle)) return false;
      return true;
    });
  }, [targetLines, targetProblemsOnly, targetSearch]);

  const exceptions = logs.filter(
    (r) => r.exception || r.level === "error" || r.level === "critical",
  );
  const firstFail =
    (logsQuery.failed && logsQuery.data === null) ||
    (targetQuery.failed && targetQuery.data === null);

  const retryAll = (): void => {
    logsQuery.refresh();
    targetQuery.refresh();
  };

  const copyText = async (key: string, text: string): Promise<void> => {
    try {
      await navigator.clipboard?.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((curr) => (curr === key ? "" : curr)), 1800);
    } catch {
      // Clipboard unavailable in constrained context; leave UI unchanged.
    }
  };

  return (
    <Page
      system={system}
      current="/logs"
      title="Logs"
      intro="Global control-plane log buffer and configured-target container logs, newest first. In-process buffers reset on restart; the hash-chained audit trail holds durable actions."
    >
      <Unreachable message={firstFail ? UNREACHABLE : ""} onRetry={retryAll} />

      <Section
        title="Errors"
        hint="Global control-plane scope: errors and tracebacks from Kavach itself. Not the same as an escalated incident, which is Kavach deciding not to act."
        right={
          exceptions.length > 0 ? (
            <span className="k-pill-tag k-xs" style={{ color: "var(--k-state-escalated)" }}>
              {exceptions.length} error{exceptions.length === 1 ? "" : "s"}
            </span>
          ) : undefined
        }
      >
        {logsQuery.data === null && logsQuery.loading && !logsQuery.failed ? (
          <Empty>Loading control-plane errors…</Empty>
        ) : logsQuery.data === null && logsQuery.failed ? (
          <Empty>Control-plane errors unavailable while the API is unreachable.</Empty>
        ) : exceptions.length === 0 ? (
          <Empty>No errors recorded since the control plane started.</Empty>
        ) : (
          <ul className="k-error-list">
            {exceptions.slice(0, 20).map((r, i) => {
              const key = `err-${r.at}-${i}`;
              return (
                <li key={key} className="k-card k-error-card">
                  <div className="k-log-meta">
                    {r.at && (
                      <time className="k-mono-sm k-faint k-num" dateTime={r.at}>
                        {r.at.slice(11, 23) || r.at} UTC
                      </time>
                    )}
                    {r.level && (
                      <span
                        className="k-xs k-log-severity"
                        style={{
                          color: "var(--k-state-escalated)",
                          background: "var(--k-risk-high-bg)",
                          borderColor: "var(--k-state-escalated)",
                        }}
                      >
                        {r.level}
                      </span>
                    )}
                    {r.logger && <span className="k-mono-sm k-faint">{r.logger}</span>}
                    {r.incident_id && (
                      <Link
                        href={`/?incident=${encodeURIComponent(r.incident_id)}`}
                        className="k-mono-sm k-log-incident"
                      >
                        {r.incident_id}
                      </Link>
                    )}
                    <button
                      type="button"
                      className="k-tl-detail-toggle k-xs"
                      onClick={() => void copyText(key, formatLogLineForCopy(r))}
                      style={{ marginLeft: "auto" }}
                      aria-label={`Copy error log ${r.event || i}`}
                    >
                      <Icon name={copiedKey === key ? "check" : "file"} size={12} />
                      <span>{copiedKey === key ? "Copied" : "Copy"}</span>
                    </button>
                  </div>
                  <p className="k-sm" style={{ margin: "4px 0 0", fontWeight: 600, overflowWrap: "anywhere" }}>
                    {r.event}
                  </p>
                  {r.detail && (
                    <p
                      className="k-sm k-muted"
                      style={{ margin: "4px 0 0", overflowWrap: "anywhere" }}
                    >
                      {r.detail}
                    </p>
                  )}
                  {r.exception && (
                    <details style={{ marginTop: 6 }}>
                      <summary className="k-xs k-muted" style={{ cursor: "pointer" }}>
                        Traceback / exception
                      </summary>
                      <pre
                        className="k-mono-sm k-scroll k-scroll-x k-sunken"
                        style={{
                          margin: "6px 0 0",
                          padding: "8px 10px",
                          maxHeight: 200,
                          overflow: "auto",
                          maxWidth: "100%",
                          overflowWrap: "anywhere",
                        }}
                      >
                        {r.exception}
                      </pre>
                    </details>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      <Section
        title="Log"
        hint="Global control-plane scope (/v1/logs, newest 300 in-memory entries). Keys matching credentials are redacted before storage; newer polls do not pull your scroll position."
        right={
          <Button
            variant="secondary"
            aria-pressed={warningsOnly}
            onClick={() => setSeverityScope((curr) => (curr === "all" ? "warnings" : "all"))}
          >
            {warningsOnly ? "Showing warnings and above" : "Showing everything"}
          </Button>
        }
      >
        {logsQuery.stale && logsQuery.data !== null && (
          <RetainedNotice
            ageIso={logsQuery.lastReceivedAt}
            scope={`newest 300 in-memory control-plane log lines (${logs.length} loaded)`}
            detail="Latest `/v1/logs` refresh failed."
            onRetry={logsQuery.refresh}
          />
        )}

        <div className="k-card k-filter-toolbar" style={{ marginBottom: "var(--k-space-3)" }}>
          <div className="k-filter-controls">
            <div className="k-search-field">
              <label htmlFor="cp-log-search" className="k-sr-only">
                Search control-plane logs
              </label>
              <input
                id="cp-log-search"
                type="search"
                value={logSearch}
                onChange={(e) => setLogSearch(e.target.value)}
                placeholder="Search event, detail, logger, or incident ID…"
                className="k-input"
              />
            </div>
            <SelectField
              id="cp-log-severity"
              label="Severity"
              value={severityScope}
              onChange={(v) => setSeverityScope(v as SeverityScope)}
              options={[
                { value: "all", label: "All levels" },
                { value: "warnings", label: "Warnings & above" },
                { value: "errors", label: "Errors & critical" },
              ]}
            />
            {(logSearch.trim() || severityScope !== "all") && (
              <Button
                variant="secondary"
                onClick={() => {
                  setLogSearch("");
                  setSeverityScope("all");
                }}
              >
                Clear filters
              </Button>
            )}
          </div>
          <div className="k-filter-scope-bar k-xs k-muted">
            <span>
              Scope: Global control plane · showing {filteredLogs.length} of {logs.length} entries
            </span>
            <span className="k-faint">Polled every 5s (scroll preserved)</span>
          </div>
        </div>

        {logsQuery.data === null && logsQuery.loading && !logsQuery.failed ? (
          <Empty>Loading control-plane logs…</Empty>
        ) : logsQuery.data === null && logsQuery.failed ? (
          <Empty>Control-plane log unavailable while the API is unreachable.</Empty>
        ) : filteredLogs.length === 0 ? (
          <Empty>
            {warningsOnly || logSearch.trim()
              ? "No control-plane log entries match the active severity or search filter."
              : "Nothing logged yet. The control plane is deliberately quiet, and the audit trail carries the decisions."}
          </Empty>
        ) : (
          <div className="k-card" style={{ padding: "var(--k-space-3)" }}>
            <ul
              aria-label="Control-plane log lines, newest first"
              className="k-log-feed k-scroll"
              style={{ maxHeight: 540, overflowY: "auto" }}
            >
              {filteredLogs.map((entry, idx) => (
                <LogFeedRow
                  key={`${entry.at || "no-ts"}-${idx}`}
                  entry={entry}
                  enableCopy
                  linkIncident
                />
              ))}
            </ul>
          </div>
        )}
      </Section>

      <Section
        title="Target app log"
        hint="Container scope (`rag_backend` via `/v1/target-logs`): user prompts and answers are scrubbed before leaving the container, and routine health checks are omitted. Note: this endpoint always reads the default `rag_backend` container regardless of configured target project."
      >
        {targetQuery.stale && targetQuery.data !== null && (
          <RetainedNotice
            ageIso={targetQuery.lastReceivedAt}
            scope={`newest 300 rag_backend container log lines (${targetLines.length} loaded)`}
            detail="Latest `/v1/target-logs` refresh failed."
            onRetry={targetQuery.refresh}
          />
        )}

        {targetLines.length > 0 && (
          <div className="k-card k-filter-toolbar" style={{ marginBottom: "var(--k-space-3)" }}>
            <div className="k-filter-controls">
              <div className="k-search-field">
                <label htmlFor="target-log-search" className="k-sr-only">
                  Search target app log lines
                </label>
                <input
                  id="target-log-search"
                  type="search"
                  value={targetSearch}
                  onChange={(e) => setTargetSearch(e.target.value)}
                  placeholder="Search target log output…"
                  className="k-input"
                />
              </div>
              <Button
                variant="secondary"
                aria-pressed={targetProblemsOnly}
                onClick={() => setTargetProblemsOnly((on) => !on)}
              >
                {targetProblemsOnly ? "Errors / timeouts only" : "All target lines"}
              </Button>
            </div>
            <div className="k-filter-scope-bar k-xs k-muted">
              <span>
                Source: rag_backend container (/v1/target-logs) · showing{" "}
                {filteredTargetLines.length} of {targetLines.length} lines
              </span>
            </div>
          </div>
        )}

        {targetQuery.data === null && targetQuery.loading && !targetQuery.failed ? (
          <Empty>Loading target app logs…</Empty>
        ) : targetQuery.data === null && targetQuery.failed ? (
          <Empty>Target app logs unavailable while the control plane is unreachable.</Empty>
        ) : targetLines.length === 0 ? (
          <Empty>
            No target log lines. Either the target has been quiet, or Kavach
            cannot reach Docker to read them.
          </Empty>
        ) : filteredTargetLines.length === 0 ? (
          <Empty>No target log lines match the current filter.</Empty>
        ) : (
          <div
            className="k-scroll k-card"
            style={{
              maxHeight: 520,
              overflowY: "auto",
              padding: 0,
            }}
          >
            <ul
              aria-label="Target app log lines, newest first"
              className="k-mono-sm"
              style={{ listStyle: "none", margin: 0, padding: 0 }}
            >
              {filteredTargetLines.map((line, i) => {
                const isProblem = PROBLEM.test(line);
                const key = `tgt-${i}`;
                return (
                  <li
                    key={`${i}-${line}`}
                    className="k-target-log-row"
                    style={{
                      color: isProblem ? "var(--k-state-escalated)" : "var(--k-text-muted)",
                    }}
                  >
                    <span style={{ overflowWrap: "anywhere", minWidth: 0 }}>{line}</span>
                    <button
                      type="button"
                      className="k-tl-detail-toggle k-xs"
                      onClick={() => void copyText(key, line)}
                      aria-label={`Copy target log line ${i + 1}`}
                    >
                      <Icon name={copiedKey === key ? "check" : "file"} size={12} />
                      <span>{copiedKey === key ? "Copied" : "Copy"}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </Section>
    </Page>
  );
}
