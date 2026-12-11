/**
 * Structured configuration parameter diff for Kavach repair & approval plans.
 *
 * Compares `ActionOut.inverse_settings` (recorded pre-state / undo target)
 * alongside `ActionOut.requested_settings` (proposed or applied settings)
 * without fabricating missing keys, collapsing complex non-scalar objects into
 * a safe readable fallback, and separating unchanged scalar entries into a
 * button-driven disclosure (avoiding `<details>` / `role="group"` surprises).
 */

"use client";

import { useState } from "react";

import { Icon } from "../ui/Icon";
import type { Action, Unwind } from "@/lib/api";

type ScalarSetting = string | number | boolean | null;

export interface ParameterDiffEntry {
  key: string;
  hasInverse: boolean;
  hasRequested: boolean;
  inverseText: string;
  requestedText: string;
  changed: boolean;
}

export interface ParsedActionDiff {
  mode: "diff" | "non_config" | "fallback";
  changed: ParameterDiffEntry[];
  unchanged: ParameterDiffEntry[];
  fallbackInverse: string;
  fallbackRequested: string;
}

const isScalarSetting = (v: unknown): v is ScalarSetting =>
  v === null ||
  typeof v === "string" ||
  typeof v === "number" ||
  typeof v === "boolean";

const formatScalar = (v: ScalarSetting): string =>
  v === null ? "null" : String(v);

const safeJson = (val: unknown): string => {
  try {
    return JSON.stringify(val);
  } catch {
    return String(val);
  }
};

export function extractParameterDiffs(action: Action | null): ParsedActionDiff {
  if (!action) {
    return {
      mode: "non_config",
      changed: [],
      unchanged: [],
      fallbackInverse: "—",
      fallbackRequested: "—",
    };
  }

  const invRaw = action.inverse_settings as unknown;
  const reqRaw = action.requested_settings as unknown;

  const invIsPlainObj =
    invRaw !== null && typeof invRaw === "object" && !Array.isArray(invRaw);
  const reqIsPlainObj =
    reqRaw !== null && typeof reqRaw === "object" && !Array.isArray(reqRaw);

  if (!invIsPlainObj || !reqIsPlainObj) {
    return {
      mode: "fallback",
      changed: [],
      unchanged: [],
      fallbackInverse: safeJson(invRaw ?? null),
      fallbackRequested: safeJson(reqRaw ?? null),
    };
  }

  const invRec = invRaw as Record<string, unknown>;
  const reqRec = reqRaw as Record<string, unknown>;
  const keys = Array.from(
    new Set([...Object.keys(invRec), ...Object.keys(reqRec)]),
  ).sort();

  if (keys.length === 0) {
    return {
      mode: "non_config",
      changed: [],
      unchanged: [],
      fallbackInverse: "—",
      fallbackRequested: "—",
    };
  }

  const allScalars = keys.every(
    (k) =>
      (!(k in invRec) || isScalarSetting(invRec[k])) &&
      (!(k in reqRec) || isScalarSetting(reqRec[k])),
  );

  if (!allScalars) {
    return {
      mode: "fallback",
      changed: [],
      unchanged: [],
      fallbackInverse: safeJson(invRec),
      fallbackRequested: safeJson(reqRec),
    };
  }

  const changed: ParameterDiffEntry[] = [];
  const unchanged: ParameterDiffEntry[] = [];

  for (const key of keys) {
    const hasInverse = Object.prototype.hasOwnProperty.call(invRec, key);
    const hasRequested = Object.prototype.hasOwnProperty.call(reqRec, key);
    const invVal = hasInverse ? (invRec[key] as ScalarSetting) : null;
    const reqVal = hasRequested ? (reqRec[key] as ScalarSetting) : null;
    const inverseText = hasInverse ? formatScalar(invVal) : "Not recorded";
    const requestedText = hasRequested ? formatScalar(reqVal) : "Not specified";
    const isChanged =
      !hasInverse || !hasRequested || invVal !== reqVal;

    const entry: ParameterDiffEntry = {
      key,
      hasInverse,
      hasRequested,
      inverseText,
      requestedText,
      changed: isChanged,
    };
    if (isChanged) changed.push(entry);
    else unchanged.push(entry);
  }

  return {
    mode: "diff",
    changed,
    unchanged,
    fallbackInverse: safeJson(invRec),
    fallbackRequested: safeJson(reqRec),
  };
}

export function ConfigDiffView({
  action,
  plannedAction,
  unwind = null,
  compact = false,
}: {
  action: Action | null;
  plannedAction?: string | null;
  unwind?: Unwind | null;
  compact?: boolean;
}) {
  const [showUnchanged, setShowUnchanged] = useState(false);
  const [showRaw, setShowRaw] = useState(false);
  const parsed = extractParameterDiffs(action);

  if (!action) {
    return (
      <div className="k-sunken k-diff-empty">
        <p className="k-xs k-muted" style={{ margin: 0 }}>
          {plannedAction
            ? `Action ${plannedAction} has not captured parameter settings yet.`
            : "No repair parameters recorded."}
        </p>
      </div>
    );
  }

  const hasRollbackSignal = Boolean(unwind || action.reverted);
  const beforeLabel = !hasRollbackSignal
    ? "Recorded pre-state / undo"
    : unwind?.clean
      ? "Restored pre-state (verified)"
      : unwind
        ? "Inverse target (unwind incomplete)"
        : "Inverse target (unverified)";
  const afterLabel = !hasRollbackSignal
    ? action.executed
      ? "Applied target value"
      : "Proposed value"
    : action.executed
      ? "Previously applied value"
      : "Proposed target (not confirmed)";
  const afterCellClass = hasRollbackSignal ? "k-diff-cell-reverted" : "k-diff-cell-after";

  if (parsed.mode === "non_config") {
    const files = action.restored_files ?? [];
    const hasPromptsDir = Boolean(action.prompts_dir);
    return (
      <div className="k-diff-wrap" data-compact={compact ? "true" : undefined}>
        <div className="k-sunken k-diff-nonconfig">
          <div className="k-diff-nonconfig-head">
            <Icon name="wrench" size={14} />
            <span className="k-mono-sm" style={{ fontWeight: 600 }}>
              {action.action}
            </span>
            <span className="k-xs k-faint">Runtime action</span>
          </div>
          {files.length > 0 && (
            <p className="k-mono-sm k-muted" style={{ margin: 0, overflowWrap: "anywhere" }}>
              Files: {files.join(", ")}
            </p>
          )}
          {hasPromptsDir && (
            <p className="k-mono-sm k-muted" style={{ margin: 0, overflowWrap: "anywhere" }}>
              Prompts dir: {action.prompts_dir}
            </p>
          )}
          {files.length === 0 && !hasPromptsDir && (
            <p className="k-xs k-muted" style={{ margin: 0 }}>
              Operational runtime action (no key/value config settings modified).
            </p>
          )}
        </div>
      </div>
    );
  }

  if (parsed.mode === "fallback") {
    return (
      <div className="k-diff-wrap" data-compact={compact ? "true" : undefined}>
        <p className="k-xs k-faint" style={{ margin: 0 }}>
          Structured key diff unavailable for nested parameters; showing full recorded payload:
        </p>
        <div className="k-diff-grid" style={{ marginTop: 4 }}>
          <div className="k-diff-cell k-diff-cell-before">
            <span className="k-diff-cell-label">{beforeLabel}</span>
            <code className="k-mono-sm k-diff-cell-val">{parsed.fallbackInverse}</code>
          </div>
          <div className={`k-diff-cell ${afterCellClass}`}>
            <span className="k-diff-cell-label">{afterLabel}</span>
            <code className="k-mono-sm k-diff-cell-val">{parsed.fallbackRequested}</code>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="k-diff-wrap" data-compact={compact ? "true" : undefined}>
      {parsed.changed.length > 0 ? (
        <div className="k-diff-list">
          {parsed.changed.map((entry) => (
            <div key={entry.key} className="k-diff-param">
              <div className="k-diff-param-head">
                <span className="k-mono-sm k-diff-param-key">{entry.key}</span>
                {(!entry.hasInverse || !entry.hasRequested) && (
                  <span className="k-xs k-faint">partial record</span>
                )}
              </div>
              <div className="k-diff-grid">
                <div
                  className={`k-diff-cell ${
                    entry.hasInverse ? "k-diff-cell-before" : "k-diff-cell-missing"
                  }`}
                >
                  <span className="k-diff-cell-label">{beforeLabel}</span>
                  <span className="k-mono-sm k-num k-diff-cell-val">
                    {entry.inverseText}
                  </span>
                </div>
                <span aria-hidden="true" className="k-diff-arrow">
                  →
                </span>
                <div
                  className={`k-diff-cell ${
                    entry.hasRequested ? afterCellClass : "k-diff-cell-missing"
                  }`}
                >
                  <span className="k-diff-cell-label">{afterLabel}</span>
                  <span className="k-mono-sm k-num k-diff-cell-val">
                    {entry.requestedText}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="k-xs k-muted" style={{ margin: 0 }}>
          All recorded setting keys match their recorded pre-state values.
        </p>
      )}

      {parsed.unchanged.length > 0 && (
        <div>
          <button
            type="button"
            className="k-tl-detail-toggle k-xs"
            aria-expanded={showUnchanged}
            onClick={() => setShowUnchanged((open) => !open)}
          >
            <Icon name={showUnchanged ? "chevron-down" : "chevron-right"} size={12} />
            <span>
              Unchanged parameters ({parsed.unchanged.length})
            </span>
          </button>
          {showUnchanged && (
            <dl className="k-sunken k-tl-raw" style={{ marginTop: 4 }}>
              {parsed.unchanged.map((item) => (
                <div key={item.key} style={{ display: "contents" }}>
                  <dt className="k-faint k-mono-sm">{item.key}</dt>
                  <dd className="k-mono-sm">{item.requestedText}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      )}

      {!compact && (
        <div>
          <button
            type="button"
            className="k-tl-detail-toggle k-xs"
            aria-expanded={showRaw}
            onClick={() => setShowRaw((open) => !open)}
          >
            <Icon name={showRaw ? "chevron-down" : "chevron-right"} size={12} />
            <span>Raw requested &amp; inverse JSON</span>
          </button>
          {showRaw && (
            <dl className="k-sunken k-tl-raw" style={{ marginTop: 4 }}>
              <dt className="k-faint k-mono-sm">requested_settings</dt>
              <dd className="k-mono-sm">{parsed.fallbackRequested}</dd>
              <dt className="k-faint k-mono-sm">inverse_settings</dt>
              <dd className="k-mono-sm">{parsed.fallbackInverse}</dd>
            </dl>
          )}
        </div>
      )}
    </div>
  );
}
