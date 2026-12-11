/**
 * Shared responsive application shell across all six console routes.
 *
 * Manages hydration-safe desktop sidebar expand/collapse persistence and the
 * accessible mobile top bar + drawer (focus entry, Tab trapping, Escape close,
 * background inerting, and focus restoration to the hamburger trigger).
 */

"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { BREAKPOINTS } from "@/lib/tokens";
import { Icon, KavachMark } from "./Icon";
import { NAV_ITEMS, NavLinks, Rail, ThemeToggle } from "./Rail";
import { ModeIndicator } from "../safety/ModeIndicator";

const SIDEBAR_KEY = "kavach-sidebar";

const readSidebarPreference = (): "expanded" | "collapsed" | null => {
  try {
    const stored = window.localStorage?.getItem(SIDEBAR_KEY);
    return stored === "expanded" || stored === "collapsed" ? stored : null;
  } catch {
    return null;
  }
};

const writeSidebarPreference = (value: "expanded" | "collapsed"): void => {
  try {
    window.localStorage?.setItem(SIDEBAR_KEY, value);
  } catch {
    // Preference applies for this session only when storage is unavailable.
  }
};

function focusableInside(container: HTMLElement): HTMLElement[] {
  const nodes = container.querySelectorAll<HTMLElement>(
    'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
  );
  return [...nodes].filter(
    (el) => !el.hasAttribute("disabled") && el.getAttribute("aria-hidden") !== "true",
  );
}

export function AppShell({
  mode,
  modeEnforced,
  current,
  children,
}: {
  mode: string;
  modeEnforced: boolean;
  current: string;
  children: React.ReactNode;
}) {
  const [expanded, setExpanded] = useState(false);
  const [animated, setAnimated] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  const drawerRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const restoreFocusRef = useRef(false);
  const wasMobileOpenRef = useRef(false);

  useEffect(() => {
    const stored = readSidebarPreference();
    const initialExpanded =
      stored !== null
        ? stored === "expanded"
        : window.innerWidth >= BREAKPOINTS.desktopExpanded;
    setExpanded(initialExpanded);

    const frame = window.requestAnimationFrame(() => setAnimated(true));

    const handleResize = (): void => {
      if (window.innerWidth > BREAKPOINTS.mobileMax) {
        restoreFocusRef.current = false;
        setMobileOpen(false);
      }
      if (readSidebarPreference() === null) {
        setExpanded(window.innerWidth >= BREAKPOINTS.desktopExpanded);
      }
    };

    window.addEventListener("resize", handleResize);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  const toggleExpanded = useCallback((): void => {
    setExpanded((prev) => {
      const next = !prev;
      writeSidebarPreference(next ? "expanded" : "collapsed");
      return next;
    });
  }, []);

  const openMobileDrawer = useCallback((): void => {
    restoreFocusRef.current = true;
    setMobileOpen(true);
  }, []);

  const closeMobileDrawer = useCallback((restoreFocus: boolean): void => {
    restoreFocusRef.current = restoreFocus;
    setMobileOpen(false);
  }, []);

  useEffect(() => {
    if (mobileOpen && !wasMobileOpenRef.current) {
      const frame = window.requestAnimationFrame(() => {
        closeButtonRef.current?.focus();
      });
      wasMobileOpenRef.current = true;
      return () => window.cancelAnimationFrame(frame);
    }

    if (!mobileOpen && wasMobileOpenRef.current) {
      wasMobileOpenRef.current = false;
      if (restoreFocusRef.current) {
        restoreFocusRef.current = false;
        menuButtonRef.current?.focus();
      }
    }
    return undefined;
  }, [mobileOpen]);

  useEffect(() => {
    if (!mobileOpen) return undefined;

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeMobileDrawer(true);
        return;
      }
      if (event.key !== "Tab" || !drawerRef.current) return;

      const items = focusableInside(drawerRef.current);
      if (items.length === 0) return;

      const first = items[0]!;
      const last = items[items.length - 1]!;
      const active = document.activeElement as HTMLElement | null;

      if (event.shiftKey && (!active || active === first || !drawerRef.current.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (!active || active === last || !drawerRef.current.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen, closeMobileDrawer]);

  const currentNav = NAV_ITEMS.find((item) => item.href === current) ?? NAV_ITEMS[0]!;
  const modeLabel = mode.charAt(0) + mode.slice(1).toLowerCase();

  return (
    <div
      className="k-app-shell"
      data-sidebar-expanded={expanded ? "true" : "false"}
    >
      <div
        className="k-sidebar-wrap"
        aria-hidden={mobileOpen || undefined}
        inert={mobileOpen ? true : undefined}
      >
        <Rail
          mode={mode}
          modeEnforced={modeEnforced}
          current={current}
          expanded={expanded}
          animated={animated}
          onToggleExpand={toggleExpanded}
        />
      </div>

      <div
        className="k-shell-body"
        aria-hidden={mobileOpen || undefined}
        inert={mobileOpen ? true : undefined}
      >
        <header className="k-mobile-topbar">
          <div style={{ display: "flex", alignItems: "center", gap: "var(--k-space-2)", minWidth: 0 }}>
            <button
              ref={menuButtonRef}
              type="button"
              className="k-icon-btn"
              onClick={openMobileDrawer}
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
              aria-controls="kavach-mobile-drawer"
              style={{ width: 44, height: 44 }}
            >
              <Icon name="menu" size={18} />
            </button>
            <div className="k-brand-row" title="Kavach">
              <span
                className="k-brand-badge"
                aria-hidden="true"
                style={{ width: 30, height: 30, flex: "0 0 30px" }}
              >
                <KavachMark size={17} />
              </span>
              <span aria-hidden="true" className="k-brand-wordmark">
                KAVACH
              </span>
            </div>
          </div>

          <div className="k-mobile-topbar-meta">
            <span
              data-testid="mobile-mode-indicator"
              aria-label={`Operating mode: ${modeLabel}. ${
                modeEnforced
                  ? "Enforced safety gate."
                  : "Configured default only; not an enforced safety gate."
              }`}
              title={
                modeEnforced
                  ? `Mode ${mode} is enforced by the safety engine.`
                  : `Mode ${mode} is configured only and does not gate any action.`
              }
              className="k-xs k-mobile-mode-chip"
              data-enforced={modeEnforced ? "true" : "false"}
            >
              <Icon name={modeEnforced ? "shield" : "info"} size={12} />
              <span>
                {modeLabel} · {modeEnforced ? "gated" : "not gated"}
              </span>
            </span>

            <span
              className="k-xs"
              style={{
                padding: "4px 8px",
                borderRadius: "var(--k-radius-sm)",
                border: "1px solid var(--k-border)",
                background: "var(--k-surface-raised)",
                color: "var(--k-text)",
                whiteSpace: "nowrap",
              }}
            >
              {currentNav.label}
            </span>
          </div>
        </header>

        {children}
      </div>

      {mobileOpen && (
        <div
          className="k-drawer-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              closeMobileDrawer(true);
            }
          }}
        >
          <div
            ref={drawerRef}
            id="kavach-mobile-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            className="k-drawer"
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "var(--k-space-2)",
              }}
            >
              <div className="k-brand-row" title="Kavach">
                <span className="k-brand-badge" aria-hidden="true">
                  <KavachMark size={20} />
                </span>
                <span className="k-brand-wordmark">KAVACH</span>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                className="k-icon-btn"
                onClick={() => closeMobileDrawer(true)}
                aria-label="Close navigation menu"
                title="Close navigation"
                style={{ width: 44, height: 44 }}
              >
                <Icon name="cross" size={16} />
              </button>
            </div>

            <nav aria-label="Mobile navigation" style={{ width: "100%" }}>
              <NavLinks
                current={current}
                expanded={true}
                onNavigate={() => closeMobileDrawer(false)}
              />
            </nav>

            <div className="k-sidebar-footer">
              <ThemeToggle compact={false} />
              <ModeIndicator mode={mode} enforced={modeEnforced} variant="expanded" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
