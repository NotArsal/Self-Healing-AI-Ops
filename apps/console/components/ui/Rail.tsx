/**
 * Navigation rail and expandable sidebar — Phase 3A shell foundation.
 *
 * Renders the branded Kavach shield mark, the six primary routes, the persisted
 * theme switcher, and the operational mode indicator. Accessible names and
 * tooltips stay attached to every destination in both expanded and compact
 * widths, and the collapse control keeps Tab/keyboard parity cleanly intact.
 */

"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { Icon, KavachMark, type IconName } from "./Icon";
import { ModeIndicator } from "../safety/ModeIndicator";

const THEME_KEY = "kavach-theme";
const THEME_CHANGE_EVENT = "kavach:theme-change";

/**
 * Theme preference is kept guarded in browser storage so private windows or
 * blocked storage fall back cleanly to the primary dark theme.
 */
const readTheme = (): "dark" | "light" | null => {
  try {
    const stored = window.localStorage?.getItem(THEME_KEY);
    return stored === "light" || stored === "dark" ? stored : null;
  } catch {
    return null;
  }
};

const writeTheme = (value: "dark" | "light"): void => {
  try {
    window.localStorage?.setItem(THEME_KEY, value);
  } catch {
    // Preference is not persisted. The theme still applies for this session.
  }
};

export function ThemeToggle({ compact = true }: { compact?: boolean }) {
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    const sync = (): void => {
      const attr = document.documentElement.getAttribute("data-theme");
      if (attr === "light" || attr === "dark") {
        setTheme(attr);
      }
    };
    const stored = readTheme();
    if (stored) {
      setTheme(stored);
      document.documentElement.setAttribute("data-theme", stored);
    } else {
      sync();
    }
    window.addEventListener(THEME_CHANGE_EVENT, sync);
    return () => window.removeEventListener(THEME_CHANGE_EVENT, sync);
  }, []);

  const toggle = (): void => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    writeTheme(next);
    window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
  };

  const nextLabel = `Switch to ${theme === "dark" ? "light" : "dark"} theme`;

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={nextLabel}
      title={nextLabel}
      className="k-icon-btn"
      style={
        compact
          ? { width: 40, height: 40 }
          : {
              width: "100%",
              minHeight: 40,
              padding: "0 10px",
              justifyContent: "flex-start",
              fontSize: 13,
              fontWeight: 500,
            }
      }
    >
      <Icon name={theme === "dark" ? "sun" : "moon"} size={16} />
      {!compact && <span>{theme === "dark" ? "Light theme" : "Dark theme"}</span>}
    </button>
  );
}

export interface NavDestination {
  href: string;
  label: string;
  accessibleLabel: string;
  icon: IconName;
}

// One page per question (ADR 0029): what is happening now, what happened,
// what did the control plane log, how is it doing overall, where did a run
// spend its time, and is the target ready to be watched.
export const NAV_ITEMS: NavDestination[] = [
  { href: "/", label: "Operations", accessibleLabel: "Operations", icon: "activity" },
  { href: "/history", label: "History", accessibleLabel: "History", icon: "clock" },
  { href: "/logs", label: "Logs", accessibleLabel: "Logs", icon: "file" },
  { href: "/metrics", label: "Metrics", accessibleLabel: "Metrics", icon: "gauge" },
  { href: "/traces", label: "Traces", accessibleLabel: "Traces", icon: "waterfall" },
  { href: "/preflight", label: "Preflight", accessibleLabel: "Onboarding and preflight", icon: "list" },
];

export function NavLinks({
  current,
  expanded,
  onNavigate,
}: {
  current: string;
  expanded: boolean;
  onNavigate?: () => void;
}) {
  return (
    <div className="k-nav-list">
      {NAV_ITEMS.map((item) => {
        const active = item.href === current;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-label={item.accessibleLabel}
            title={item.accessibleLabel}
            aria-current={active ? "page" : undefined}
            className="k-nav-link"
            data-compact={expanded ? "false" : "true"}
            onClick={onNavigate}
          >
            {active && <span className="k-nav-indicator" aria-hidden="true" />}
            <span className="k-nav-icon">
              <Icon name={item.icon} size={16} />
            </span>
            {expanded && (
              <span className="k-nav-label" aria-hidden="true">
                {item.label}
              </span>
            )}
          </Link>
        );
      })}
    </div>
  );
}

export function Rail({
  mode,
  modeEnforced,
  current,
  expanded = false,
  animated = false,
  onToggleExpand,
}: {
  mode: string;
  modeEnforced: boolean;
  current: string;
  expanded?: boolean;
  animated?: boolean;
  onToggleExpand?: () => void;
}) {
  return (
    <aside
      aria-label="Sidebar"
      className="k-sidebar"
      data-expanded={expanded ? "true" : "false"}
      data-animated={animated ? "true" : "false"}
    >
      <div className="k-sidebar-header">
        <div className="k-brand-row" title="Kavach">
          {/* Flat ink and accent strokes only, never --k-loop-gradient (§2.4). */}
          <span className="k-brand-badge" aria-hidden="true">
            <KavachMark size={20} />
          </span>
          {expanded && (
            <span aria-hidden="true" className="k-brand-wordmark">
              KAVACH
            </span>
          )}
        </div>
        {onToggleExpand && (
          <button
            type="button"
            onClick={onToggleExpand}
            className="k-icon-btn"
            aria-label={
              expanded ? "Collapse navigation sidebar" : "Expand navigation sidebar"
            }
            title={expanded ? "Collapse sidebar" : "Expand sidebar"}
            aria-expanded={expanded}
            aria-controls="kavach-primary-nav"
            style={{
              width: expanded ? 36 : 40,
              height: expanded ? 36 : 40,
              minWidth: expanded ? 36 : 40,
              minHeight: expanded ? 36 : 40,
            }}
          >
            <Icon
              name={expanded ? "panel-left-close" : "panel-left-open"}
              size={15}
            />
          </button>
        )}
      </div>

      <nav id="kavach-primary-nav" aria-label="Primary" style={{ width: "100%" }}>
        <NavLinks current={current} expanded={expanded} />
      </nav>

      <div className="k-sidebar-footer">
        <ThemeToggle compact={!expanded} />
        <ModeIndicator
          mode={mode}
          enforced={modeEnforced}
          variant={expanded ? "expanded" : "compact"}
        />
      </div>
    </aside>
  );
}
