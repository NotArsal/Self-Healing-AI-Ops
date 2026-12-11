/**
 * The mode indicator — DESIGN_SYSTEM.md §7.9, and UX-01.
 *
 * It lives at the bottom of the 64px rail, so it is on every screen and never
 * scrolls away.
 *
 * IT IS AN INDICATOR, NOT A SWITCH, AND THAT IS DELIBERATE.
 * §7.9 describes a three-option segmented control. There is nothing to switch
 * to: `permit()` does not exist, the loop reads no mode, and the three modes
 * are P6 (docs/decisions/0006, amendment 2026-10-04). A control that appeared
 * to change a safety posture while changing nothing would be worse than no
 * control — so this reports the configured value and says, in words, that it is
 * configuration rather than an enforced gate.
 *
 * The segmented control arrives with the thing it controls.
 */

import { Icon } from "../ui/Icon";

export function ModeIndicator({
  mode,
  enforced,
  variant = "compact",
}: {
  mode: string;
  enforced: boolean;
  variant?: "compact" | "expanded";
}) {
  const label = mode.charAt(0) + mode.slice(1).toLowerCase();
  const titleText = enforced
    ? `Mode ${mode} is enforced by the safety engine.`
    : `Mode ${mode} is the configured default. It is not yet an enforced gate: the safety engine (permit()) is not implemented, and the loop runs only when an operator asks it to.`;
  const iconColor = enforced ? "var(--k-risk-low)" : "var(--k-text-muted)";

  if (variant === "expanded") {
    return (
      <div
        title={titleText}
        style={{
          display: "flex",
          alignItems: "center",
          gap: "var(--k-space-2)",
          width: "100%",
          padding: "8px 10px",
          borderRadius: "var(--k-radius-sm)",
          border: "1px solid var(--k-border)",
          background: "var(--k-surface-raised)",
          color: "var(--k-text)",
          minWidth: 0,
        }}
      >
        <span
          aria-hidden="true"
          style={{ display: "inline-flex", flex: "0 0 auto", color: iconColor }}
        >
          <Icon name={enforced ? "shield" : "info"} size={15} />
        </span>
        <div style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: 1 }}>
          <span
            className="k-xs"
            style={{
              color: "var(--k-text)",
              fontWeight: 600,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {label}
          </span>
          <span
            aria-hidden="true"
            className="k-xs"
            style={{
              color: enforced ? "var(--k-risk-low)" : "var(--k-text-faint)",
              fontWeight: 400,
              whiteSpace: "nowrap",
            }}
          >
            {enforced ? "Enforced gate" : "Not gated · config"}
          </span>
        </div>
        <span className="k-sr-only">
          Operating mode: {mode}.{" "}
          {enforced
            ? "Enforced by the safety engine."
            : "Configured value only; the safety engine is not implemented, so this does not gate any action."}
        </span>
      </div>
    );
  }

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
        title={titleText}
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 2,
          padding: "6px 2px",
          width: 48,
          textAlign: "center",
          borderRadius: "var(--k-radius-sm)",
          border: "1px solid var(--k-border)",
          background: "var(--k-surface-raised)",
          color: iconColor,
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
            color: "var(--k-text-muted)",
          }}
        >
          {label}
        </span>
      </span>
      <span className="k-sr-only">
        Operating mode: {mode}.{" "}
        {enforced
          ? "Enforced by the safety engine."
          : "Configured value only; the safety engine is not implemented, so this does not gate any action."}
      </span>
      {!enforced && (
        <span
          aria-hidden="true"
          className="k-faint"
          style={{ fontSize: 9, lineHeight: "11px", textAlign: "center" }}
        >
          not gated
        </span>
      )}
    </div>
  );
}
