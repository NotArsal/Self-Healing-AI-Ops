/**
 * The icon set. Inline stroke SVG, sized by prop, `currentColor` throughout.
 *
 * It exists because DESIGN_SYSTEM.md §10 requires that every state, risk tier
 * and probe result carry an icon as well as a colour — a reviewer with
 * deuteranopia must be able to read the console, and a projector washes out
 * greens regardless. §11 forbids emoji as status icons, so these are drawn.
 *
 * `aria-hidden` on every glyph: the adjacent text label is the accessible
 * name, so announcing the icon too would just duplicate it.
 */

export type IconName =
  | "check"
  | "cross"
  | "pending"
  | "shield"
  | "shield-alert"
  | "shield-x"
  | "ban"
  | "info"
  | "chevron-right"
  | "chevron-down"
  | "activity"
  | "database"
  | "cpu"
  | "gauge"
  | "list"
  | "sun"
  | "moon"
  | "clock"
  | "file"
  | "waterfall"
  | "menu"
  | "panel-left-close"
  | "panel-left-open"
  | "play"
  | "pause"
  | "rotate-ccw"
  | "wrench"
  | "minus";

const PATHS: Record<IconName, React.ReactNode> = {
  check: <polyline points="3.5 8.5 6.5 11.5 12.5 4.5" />,
  cross: (
    <>
      <line x1="4" y1="4" x2="12" y2="12" />
      <line x1="12" y1="4" x2="4" y2="12" />
    </>
  ),
  pending: <circle cx="8" cy="8" r="4.5" />,
  shield: <path d="M8 2 13 4v4c0 3-2.2 5.3-5 6-2.8-.7-5-3-5-6V4z" />,
  "shield-alert": (
    <>
      <path d="M8 2 13 4v4c0 3-2.2 5.3-5 6-2.8-.7-5-3-5-6V4z" />
      <line x1="8" y1="5.5" x2="8" y2="9" />
      <line x1="8" y1="11" x2="8" y2="11.2" />
    </>
  ),
  "shield-x": (
    <>
      <path d="M8 2 13 4v4c0 3-2.2 5.3-5 6-2.8-.7-5-3-5-6V4z" />
      <line x1="6" y1="6" x2="10" y2="10" />
      <line x1="10" y1="6" x2="6" y2="10" />
    </>
  ),
  ban: (
    <>
      <circle cx="8" cy="8" r="5.5" />
      <line x1="4.2" y1="11.8" x2="11.8" y2="4.2" />
    </>
  ),
  info: (
    <>
      <circle cx="8" cy="8" r="5.5" />
      <line x1="8" y1="7.5" x2="8" y2="11" />
      <line x1="8" y1="5" x2="8" y2="5.2" />
    </>
  ),
  "chevron-right": <polyline points="6 4 10 8 6 12" />,
  "chevron-down": <polyline points="4 6 8 10 12 6" />,
  activity: <polyline points="1.5 8 5 8 7 3.5 9.5 12.5 11.5 8 14.5 8" />,
  database: (
    <>
      <ellipse cx="8" cy="4" rx="5" ry="2" />
      <path d="M3 4v8c0 1.1 2.2 2 5 2s5-.9 5-2V4" />
      <path d="M3 8c0 1.1 2.2 2 5 2s5-.9 5-2" />
    </>
  ),
  cpu: (
    <>
      <rect x="4" y="4" width="8" height="8" rx="1" />
      <line x1="8" y1="1.5" x2="8" y2="4" />
      <line x1="8" y1="12" x2="8" y2="14.5" />
      <line x1="1.5" y1="8" x2="4" y2="8" />
      <line x1="12" y1="8" x2="14.5" y2="8" />
    </>
  ),
  gauge: (
    <>
      <path d="M2.5 11a5.5 5.5 0 1 1 11 0" />
      <line x1="8" y1="11" x2="10.5" y2="6.5" />
    </>
  ),
  list: (
    <>
      <line x1="5" y1="4.5" x2="13" y2="4.5" />
      <line x1="5" y1="8" x2="13" y2="8" />
      <line x1="5" y1="11.5" x2="13" y2="11.5" />
      <line x1="2.5" y1="4.5" x2="2.7" y2="4.5" />
      <line x1="2.5" y1="8" x2="2.7" y2="8" />
      <line x1="2.5" y1="11.5" x2="2.7" y2="11.5" />
    </>
  ),
  sun: (
    <>
      <circle cx="8" cy="8" r="3" />
      <line x1="8" y1="1.5" x2="8" y2="3" />
      <line x1="8" y1="13" x2="8" y2="14.5" />
      <line x1="1.5" y1="8" x2="3" y2="8" />
      <line x1="13" y1="8" x2="14.5" y2="8" />
    </>
  ),
  moon: <path d="M12.5 10.2A5.5 5.5 0 0 1 6 3.6a5.5 5.5 0 1 0 6.5 6.6z" />,
  clock: (
    <>
      <circle cx="8" cy="8" r="5.5" />
      <polyline points="8 5 8 8 10.5 9.5" />
    </>
  ),
  file: (
    <>
      <path d="M4 2h5.5L12 4.5V14H4z" />
      <line x1="6" y1="7.5" x2="10" y2="7.5" />
      <line x1="6" y1="10" x2="10" y2="10" />
    </>
  ),
  // A trace waterfall: spans that start later and run for different lengths.
  waterfall: (
    <>
      <line x1="2.5" y1="4" x2="9" y2="4" />
      <line x1="5" y1="8" x2="13.5" y2="8" />
      <line x1="7.5" y1="12" x2="11" y2="12" />
    </>
  ),
  menu: (
    <>
      <line x1="2.5" y1="4.5" x2="13.5" y2="4.5" />
      <line x1="2.5" y1="8" x2="13.5" y2="8" />
      <line x1="2.5" y1="11.5" x2="13.5" y2="11.5" />
    </>
  ),
  "panel-left-close": (
    <>
      <rect x="2" y="2.5" width="12" height="11" rx="1.5" />
      <line x1="6" y1="2.5" x2="6" y2="13.5" />
      <polyline points="11.5 6.5 9.5 8 11.5 9.5" />
    </>
  ),
  "panel-left-open": (
    <>
      <rect x="2" y="2.5" width="12" height="11" rx="1.5" />
      <line x1="6" y1="2.5" x2="6" y2="13.5" />
      <polyline points="9.5 6.5 11.5 8 9.5 9.5" />
    </>
  ),
  play: <polygon points="5 3.5 12.5 8 5 12.5 5 3.5" />,
  pause: (
    <>
      <line x1="5.8" y1="3.8" x2="5.8" y2="12.2" />
      <line x1="10.2" y1="3.8" x2="10.2" y2="12.2" />
    </>
  ),
  "rotate-ccw": (
    <>
      <path d="M3.8 8.5a4.5 4.5 0 1 0 1.4-4.2L3.5 6" />
      <polyline points="3.5 2.8 3.5 6 6.7 6" />
    </>
  ),
  wrench: (
    <path d="M10.8 2.8a3.2 3.2 0 0 0-4.1 4.1L2.9 10.7a1.1 1.1 0 1 0 1.5 1.5l3.8-3.8a3.2 3.2 0 0 0 4.1-4.1l-1.9 1.9-1.5-1.5 1.9-1.9z" />
  ),
  minus: <line x1="4" y1="8" x2="12" y2="8" />,
};

export function Icon({
  name,
  size = 14,
  strokeWidth = 1.6,
}: {
  name: IconName;
  size?: number;
  strokeWidth?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      style={{ flex: "0 0 auto" }}
    >
      {PATHS[name]}
    </svg>
  );
}

/**
 * Kavach brand mark: flat protective shield housing twin recovery loop arcs.
 * Uses flat semantic accent inks, never gradients (DESIGN_SYSTEM.md §2.4).
 */
export function KavachMark({ size = 20 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      focusable="false"
      style={{ flex: "0 0 auto" }}
    >
      <path
        d="M12 2.5L4.5 5.8V11.4C4.5 16.35 7.7 20.85 12 22C16.3 20.85 19.5 16.35 19.5 11.4V5.8L12 2.5Z"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinejoin="round"
      />
      <path
        d="M9 12A3 3 0 0 1 14.5 10.2"
        stroke="var(--k-accent-cyan)"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M15 12A3 3 0 0 1 9.5 13.8"
        stroke="var(--k-accent-indigo)"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}
