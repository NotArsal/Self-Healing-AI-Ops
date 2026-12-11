/**
 * Evidence items — DESIGN_SYSTEM.md §7.4 & Concept C investigation drawer.
 *
 * Groups source counts cleanly across metric/config/log/health/baseline items,
 * highlights diagnosis-cited evidence, shows non-truncated tabular values,
 * renders supported numeric threshold comparisons only when numbers exist, and
 * moves focus cleanly when revealed from a diagnosis citation click.
 */

"use client";

import { useEffect, useRef, useState } from "react";

import { Icon, type IconName } from "../ui/Icon";
import type { EvidenceItem } from "@/lib/api";

const KIND_ICON: Record<string, IconName> = {
  metric: "activity",
  config: "cpu",
  verification: "check",
  health: "gauge",
  log: "list",
  baseline: "database",
  service: "cpu",
};

const KIND_LABEL: Record<string, string> = {
  metric: "Metric",
  config: "Config",
  verification: "Verification",
  health: "Health",
  log: "Log",
  baseline: "Baseline",
  service: "Service",
};

const parseStrictNumber = (raw: string): number | null => {
  const trimmed = raw.trim();
  if (!/^-?\d+(\.\d+)?$/.test(trimmed)) return null;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : null;
};

const describeNumericComparison = (
  valueRaw: string,
  expectedRaw: string,
): string | null => {
  const obs = parseStrictNumber(valueRaw);
  const exp = parseStrictNumber(expectedRaw);
  if (obs === null || exp === null) return null;
  const delta = obs - exp;
  if (delta === 0) return `matches expected baseline (${exp})`;
  const sign = delta > 0 ? "+" : "";
  return `${sign}${Number(delta.toFixed(4))} vs expected ${exp}`;
};

function Item({
  item,
  cited,
  open,
  shouldFocus,
  onToggle,
}: {
  item: EvidenceItem;
  cited: boolean;
  open: boolean;
  shouldFocus: boolean;
  onToggle: () => void;
}) {
  const row = useRef<HTMLLIElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open) {
      row.current?.scrollIntoView({ block: "nearest" });
      if (shouldFocus) {
        toggleRef.current?.focus();
      }
    }
  }, [open, shouldFocus]);

  const numericNote =
    item.expected ? describeNumericComparison(item.value, item.expected) : null;

  return (
    <li
      ref={row}
      id={`evidence-${item.eid}`}
      className="k-ev-item"
      data-cited={cited ? "true" : undefined}
      data-open={open ? "true" : undefined}
    >
      <button
        ref={toggleRef}
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={`evidence-body-${item.eid}`}
        className="k-ev-toggle"
      >
        <span className="k-faint" style={{ display: "inline-flex" }}>
          <Icon name={KIND_ICON[item.kind] ?? "info"} size={14} />
        </span>
        <span className="k-mono-sm k-ev-eid">{item.eid}</span>
        <span className="k-ev-kind k-xs">
          {KIND_LABEL[item.kind] ?? item.kind}
        </span>
        <span className="k-sm k-ev-name">
          {item.name.replace(/_/g, " ")}
        </span>
        <span className="k-ev-tail">
          {cited && (
            <span className="k-xs k-ev-cited-badge">Cited</span>
          )}
          <span className="k-mono-sm k-num k-ev-value" title={item.value}>
            {item.value}
          </span>
          <span className="k-faint" style={{ display: "inline-flex" }}>
            <Icon name={open ? "chevron-down" : "chevron-right"} size={14} />
          </span>
        </span>
      </button>

      {open && (
        <dl
          id={`evidence-body-${item.eid}`}
          className="k-sunken k-mono k-ev-body"
        >
          <dt className="k-faint">value</dt>
          <dd style={{ margin: 0, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
            {item.value}
            {numericNote && (
              <span className="k-xs k-muted" style={{ marginLeft: 8 }}>
                ({numericNote})
              </span>
            )}
          </dd>
          <dt className="k-faint">kind</dt>
          <dd style={{ margin: 0 }}>{item.kind}</dd>
          {item.kind === "metric" && (
            <>
              <dt className="k-faint">source</dt>
              <dd style={{ margin: 0, whiteSpace: "pre-wrap" }}>
                {/retrieval|ragapp|similarity|chunk/i.test(item.name)
                  ? "Monitored app retrieval metric (target telemetry)"
                  : "Monitored app metric (target telemetry)"}
              </dd>
            </>
          )}
          {item.expected && (
            <>
              <dt className="k-faint">healthy</dt>
              <dd style={{ margin: 0, whiteSpace: "pre-wrap" }}>{item.expected}</dd>
            </>
          )}
          {item.note && (
            <>
              <dt className="k-faint">note</dt>
              <dd style={{ margin: 0, whiteSpace: "pre-wrap" }}>{item.note}</dd>
            </>
          )}
        </dl>
      )}
    </li>
  );
}

export function EvidenceList({
  items,
  citedIds,
  openId,
  onOpenChange,
  citationFocusSeq = 0,
  hasRca = false,
  detectionEvidenceCount = 0,
}: {
  items: EvidenceItem[];
  citedIds: string[];
  openId: string;
  onOpenChange: (eid: string) => void;
  citationFocusSeq?: number;
  hasRca?: boolean;
  detectionEvidenceCount?: number;
}) {
  const [filterCited, setFilterCited] = useState(false);
  const cited = new Set(citedIds);
  const shown = filterCited ? items.filter((i) => cited.has(i.eid)) : items;

  const kindCounts = new Map<string, number>();
  for (const item of items) {
    kindCounts.set(item.kind, (kindCounts.get(item.kind) ?? 0) + 1);
  }

  return (
    <section aria-labelledby="evidence-heading" className="k-card k-ev-section">
      <div className="k-ev-header-wrap">
        <div>
          <p className="k-xs k-faint" style={{ margin: "0 0 2px" }}>
            Step 2 · Retrieval &amp; system evidence
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
            <h3 id="evidence-heading">Evidence ({items.length})</h3>
            {items.length > 0 && (
              <div className="k-ev-kind-counts" aria-label="Evidence categories">
                {Array.from(kindCounts.entries()).map(([kind, count]) => (
                  <span key={kind} className="k-xs k-pill-tag">
                    <Icon name={KIND_ICON[kind] ?? "info"} size={11} />
                    <span>
                      {count} {kind}
                    </span>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
        {citedIds.length > 0 && (
          <button
            type="button"
            onClick={() => setFilterCited((on) => !on)}
            aria-pressed={filterCited}
            className="k-xs k-cite-filter-btn"
            data-active={filterCited ? "true" : undefined}
          >
            {filterCited ? "Showing cited only" : `Cited (${citedIds.length})`}
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <p className="k-sm k-muted" style={{ margin: 0 }}>
          {hasRca
            ? "No citable EV-* evidence items were attached to this RCA record."
            : detectionEvidenceCount > 0
              ? "No RCA evidence frame (EV-*) recorded; see Observed symptom signals above."
              : "No evidence collected. The frame is built when RCA runs."}
        </p>
      ) : (
        <ul className="k-scroll k-ev-list">
          {shown.map((item) => (
            <Item
              key={item.eid}
              item={item}
              cited={cited.has(item.eid)}
              open={openId === item.eid}
              shouldFocus={citationFocusSeq > 0 && openId === item.eid}
              onToggle={() => onOpenChange(openId === item.eid ? "" : item.eid)}
            />
          ))}
        </ul>
      )}

      {(items.length > 0 || hasRca) && (
        <p className="k-xs k-faint" style={{ margin: 0, overflowWrap: "anywhere" }}>
          Supplied via <span className="k-mono-sm">/v1/incidents</span> telemetry/config/log frames
          (retrieved passage text is not exposed by the backend API).
        </p>
      )}
    </section>
  );
}
