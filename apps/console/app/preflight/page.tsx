/**
 * Preflight — System Readiness Workspace (Phase 6 Concept C).
 *
 * Exposes the existing read-only check registry (`/v1/preflight`). A skipped
 * check blocks enablement because `PreflightReport.passed` treats unknown as
 * unhealthy. Duplicate-click requests are blocked while checks are running,
 * and pending re-runs explicitly warn that displayed results are prior/stale.
 */

"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/controls";
import { Icon } from "@/components/ui/Icon";
import { Empty, Page, RetainedNotice, Unreachable } from "@/components/ui/Page";
import { api, type Preflight } from "@/lib/api";
import { useSystem } from "@/lib/live";

export default function PreflightPage() {
  const { system } = useSystem();
  const [report, setReport] = useState<Preflight | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState("");
  const [lastReceivedAt, setLastReceivedAt] = useState("");
  const inFlightRef = useRef(false);

  const load = useCallback(async () => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setLoading(true);
    try {
      const { data, error } = await api.GET("/v1/preflight");
      if (error || !data) {
        setFailed("Could not run preflight. Is the control plane up?");
        return;
      }
      setFailed("");
      setReport(data);
      setLastReceivedAt(new Date().toISOString());
    } catch {
      setFailed("Could not run preflight. Is the control plane up?");
    } finally {
      inFlightRef.current = false;
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const passedCount = report?.checks.filter((c) => c.passed).length ?? 0;
  const skippedCount = report?.checks.filter((c) => c.skipped).length ?? 0;
  const failedCount =
    report?.checks.filter((c) => !c.passed && !c.skipped).length ?? 0;

  return (
    <Page
      system={system}
      current="/preflight"
      title="Onboarding and preflight"
      intro="Every dependency check is read-only. Skipped or unknown checks count as blocking until verified."
      headerAction={
        <Button
          variant="primary"
          loading={loading}
          onClick={() => void load()}
        >
          <Icon name={loading ? "pending" : "play"} size={13} />
          <span>{loading ? "Running" : "Run preflight"}</span>
        </Button>
      }
    >
      {failed && !report && (
        <Unreachable message={failed} onRetry={() => void load()} />
      )}

      {failed && report && (
        <RetainedNotice
          ageIso={lastReceivedAt}
          scope={`configured target ${report.project} · ${report.checks.length} preflight checks`}
          detail={failed}
          onRetry={() => void load()}
        />
      )}

      {loading && report && !failed && (
        <div
          role="status"
          className="k-card"
          style={{
            maxWidth: 1200,
            marginBottom: "var(--k-space-3)",
            borderColor: "var(--k-accent-cyan)",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <Icon name="pending" />
          <span className="k-sm">
            Re-running read-only preflight checks for{" "}
            <strong className="k-mono-sm">{report.project}</strong> — prior results
            below are unconfirmed until the current check finishes.
          </span>
        </div>
      )}

      {loading && !report && !failed && (
        <Empty>Running read-only preflight checks against the configured target…</Empty>
      )}

      {report && (
        <div style={{ maxWidth: 1200, minWidth: 0, display: "flex", flexDirection: "column", gap: "var(--k-space-3)" }}>
          <div className="k-card k-preflight-summary">
            <div className="k-preflight-verdict">
              <p
                className="k-sm k-preflight-pill"
                style={{
                  borderColor: report.passed ? "var(--k-risk-low)" : "var(--k-risk-high)",
                  background: report.passed
                    ? "var(--k-risk-low-bg)"
                    : "var(--k-risk-high-bg)",
                  color: report.passed ? "var(--k-risk-low)" : "var(--k-risk-high)",
                }}
              >
                <Icon name={report.passed ? "check" : "cross"} />
                <span>
                  {report.passed
                    ? `Preflight passed · ${report.checks.length} checks`
                    : `Preflight blocked · ${report.blocking_count} of ${report.checks.length} checks`}
                </span>
              </p>

              <p className="k-xs k-muted" style={{ margin: 0 }}>
                Target: <span className="k-mono-sm" style={{ color: "var(--k-text)" }}>{report.project}</span>
                {report.ran_at && (
                  <>
                    {" · "}Recorded{" "}
                    <time className="k-mono-sm k-num" dateTime={report.ran_at} title={report.ran_at}>
                      {report.ran_at.slice(0, 19).replace("T", " ")} UTC
                    </time>
                  </>
                )}
              </p>
            </div>

            <div className="k-preflight-counts">
              <div className="k-sunken k-preflight-count-box">
                <span className="k-mono k-num" style={{ color: "var(--k-risk-low)", fontWeight: 600 }}>
                  {passedCount}
                </span>
                <span className="k-xs k-faint">Passed</span>
              </div>
              <div className="k-sunken k-preflight-count-box">
                <span className="k-mono k-num" style={{ color: failedCount > 0 ? "var(--k-risk-high)" : "var(--k-text-muted)", fontWeight: 600 }}>
                  {failedCount}
                </span>
                <span className="k-xs k-faint">Failed</span>
              </div>
              <div className="k-sunken k-preflight-count-box">
                <span className="k-mono k-num" style={{ color: skippedCount > 0 ? "var(--k-risk-med)" : "var(--k-text-muted)", fontWeight: 600 }}>
                  {skippedCount}
                </span>
                <span className="k-xs k-faint">Skipped (blocking)</span>
              </div>
            </div>
          </div>

          {report.error && (
            <p className="k-sm" style={{ margin: 0, color: "var(--k-risk-high)", overflowWrap: "anywhere" }}>
              {report.error}
            </p>
          )}

          {report.checks.length === 0 ? (
            <Empty>No preflight checks reported for {report.project}.</Empty>
          ) : (
            <div
              className="k-scroll-x"
              style={{
                border: "1px solid var(--k-border)",
                borderRadius: "var(--k-radius-md)",
                background: "var(--k-surface)",
              }}
            >
              <table
                className="k-sm k-data-table"
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  textAlign: "left",
                }}
              >
                <caption className="k-sr-only">
                  Preflight checks for {report.project}, with status and remediation.
                </caption>
                <thead>
                  <tr className="k-xs k-faint k-table-head-row">
                    <th scope="col" style={{ whiteSpace: "nowrap" }}>
                      Status
                    </th>
                    <th scope="col" style={{ minWidth: 170 }}>
                      Check
                    </th>
                    <th scope="col" style={{ minWidth: 220 }}>
                      Detail &amp; remediation
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {report.checks.map((check) => {
                    const colour = check.skipped
                      ? "var(--k-risk-med)"
                      : check.passed
                        ? "var(--k-risk-low)"
                        : "var(--k-risk-high)";
                    const bg = check.skipped
                      ? "var(--k-risk-med-bg)"
                      : check.passed
                        ? "var(--k-risk-low-bg)"
                        : "var(--k-risk-high-bg)";
                    return (
                      <tr key={check.name} className="k-table-row">
                        <td style={{ verticalAlign: "top", whiteSpace: "nowrap" }}>
                          <span
                            className="k-xs"
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 6,
                              padding: "2px 8px",
                              borderRadius: "var(--k-radius-sm)",
                              border: `1px solid color-mix(in srgb, ${colour} 35%, transparent)`,
                              background: bg,
                              color: colour,
                              fontWeight: 600,
                            }}
                          >
                            <Icon
                              name={
                                check.skipped
                                  ? "info"
                                  : check.passed
                                    ? "check"
                                    : "cross"
                              }
                            />
                            {check.status}
                          </span>
                        </td>
                        <td
                          className="k-mono-sm"
                          style={{ verticalAlign: "top", overflowWrap: "anywhere", fontWeight: 500 }}
                        >
                          {check.name}
                        </td>
                        <td style={{ verticalAlign: "top", overflowWrap: "anywhere" }}>
                          <span className="k-muted">{check.detail || "No technical detail recorded."}</span>
                          {check.remediation && !check.passed && (
                            <div
                              className="k-mono-sm k-sunken"
                              style={{
                                marginTop: 6,
                                padding: "6px 8px",
                                borderLeft: `2px solid ${colour}`,
                                color: colour,
                                overflowWrap: "anywhere",
                              }}
                            >
                              {check.remediation}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <details className="k-card" style={{ padding: "var(--k-space-2) var(--k-space-3)" }}>
            <summary className="k-xs k-muted" style={{ cursor: "pointer", minHeight: 24 }}>
              Expandable technical details ({report.checks.length} checks)
            </summary>
            <pre
              className="k-mono-sm k-scroll k-scroll-x k-sunken"
              style={{
                margin: "8px 0 0",
                padding: "8px 10px",
                maxHeight: 240,
                overflow: "auto",
                maxWidth: "100%",
              }}
            >
              {JSON.stringify(report, null, 2)}
            </pre>
          </details>
        </div>
      )}
    </Page>
  );
}
