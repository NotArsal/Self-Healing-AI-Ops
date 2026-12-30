/**
 * The mode indicator — DESIGN_SYSTEM.md §7.9, and UX-01.
 *
 * It lives at the bottom of the 64px rail, so it is on every screen and never
 * scrolls away.
 *
 * It only reports the mode; `ModeSwitch` changes it. Two states are not a
 * mode in force, and it says so rather than name one: nothing has been read
 * from the API yet, and the API cannot read the target's safety policy, in
 * which case the mode is a fallback and no new repair can start.
 */

import { Icon } from "../ui/Icon";

export function ModeIndicator({
  mode,
  enforced,
}: {
  /** Empty until the API has said what it is. */
  mode: string;
  enforced: boolean;
}) {
  const says = !mode
    ? "Operating mode: not read yet."
    : enforced
      ? `Operating mode: ${mode}. Enforced by the safety engine.`
      : `Operating mode: ${mode}. The target's safety policy could not be read, so this is a fallback and no new repair can start.`;
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 4,
      }}
    >
      <span
        className="k-xs"
        title={says}
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 2,
          padding: "6px 2px",
          width: 58,
          textAlign: "center",
          borderRadius: "var(--k-radius-sm)",
          border: "1px solid var(--k-border)",
          background: "var(--k-surface-raised)",
          color: "var(--k-text-muted)",
        }}
      >
        <Icon name={enforced ? "shield" : "info"} />
        {/* The full word, never an abbreviation: UX-01 asks for the mode to be
            visible, and "Sim." on a projector is not that. 9px with tightened
            tracking fits the longest of the three ("Autonomous", 10 characters)
            inside a 64px rail. The earlier 10px/52px version clipped it. */}
        <span
          style={{
            fontSize: 9,
            lineHeight: "12px",
            letterSpacing: "-0.2px",
            whiteSpace: "nowrap",
          }}
        >
          {mode ? mode.charAt(0) + mode.slice(1).toLowerCase() : "Not read"}
        </span>
      </span>
      <span className="k-sr-only">{says}</span>
      {mode && !enforced && (
        <span
          aria-hidden="true"
          className="k-faint"
          style={{ fontSize: 9, lineHeight: "11px", textAlign: "center" }}
        >
          no repairs
        </span>
      )}
    </div>
  );
}
