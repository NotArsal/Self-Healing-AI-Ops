/**
 * Shared interactive UI primitives for Kavach console (Phase 3B).
 *
 * Centralizes buttons, selects, operational status badges, summary triggers,
 * and header disclosure popovers so hover, focus, active, loading, disabled,
 * and error states stay visually consistent across the command bar and panels.
 */

"use client";

import { useEffect, useId, useRef, useState } from "react";

import { BREAKPOINTS } from "@/lib/tokens";
import { Icon, type IconName } from "./Icon";

const POPOVER_FOCUSABLE =
  'button:not([disabled]), [role="radio"]:not([aria-disabled="true"]), [role="switch"]:not([aria-disabled="true"]), a[href], select:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function focusablesIn(container: HTMLElement): HTMLElement[] {
  return [...container.querySelectorAll<HTMLElement>(POPOVER_FOCUSABLE)].filter(
    (el) =>
      !el.hasAttribute("disabled") &&
      el.getAttribute("aria-hidden") !== "true" &&
      el.tabIndex >= 0,
  );
}

export type ButtonVariant = "primary" | "secondary" | "trigger";
export type StatusTone = "ok" | "warn" | "error" | "muted";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  loading?: boolean;
  tone?: StatusTone;
  open?: boolean;
  ref?: React.Ref<HTMLButtonElement>;
}

export function Button({
  variant = "secondary",
  loading = false,
  tone,
  open,
  disabled,
  className,
  children,
  ref,
  ...rest
}: ButtonProps) {
  const variantClass =
    variant === "primary"
      ? "k-btn-primary"
      : variant === "trigger"
        ? "k-btn-trigger"
        : "k-btn-secondary";

  return (
    <button
      ref={ref}
      type={rest.type ?? "button"}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      data-loading={loading ? "true" : undefined}
      data-tone={tone}
      data-open={open ? "true" : undefined}
      className={className ? `k-btn ${variantClass} ${className}` : `k-btn ${variantClass}`}
      {...rest}
    >
      {children}
    </button>
  );
}

export function SelectField({
  id,
  label,
  value,
  onChange,
  options,
  ariaLabel,
  showLabel = true,
  disabled = false,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  ariaLabel?: string;
  showLabel?: boolean;
  disabled?: boolean;
}) {
  return (
    <div style={{ display: "inline-flex", alignItems: "center", gap: "var(--k-space-2)", minWidth: 0, maxWidth: "100%" }}>
      <label
        htmlFor={id}
        className={showLabel ? "k-xs k-muted" : "k-sr-only"}
        style={showLabel ? { whiteSpace: "nowrap" } : undefined}
      >
        {label}
      </label>
      <div className="k-select-wrap">
        <select
          id={id}
          aria-label={ariaLabel ?? label}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          disabled={disabled}
          className="k-select"
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <span className="k-select-chevron" aria-hidden="true">
          <Icon name="chevron-down" size={14} />
        </span>
      </div>
    </div>
  );
}

const TONE_COLOUR: Record<StatusTone, string> = {
  ok: "var(--k-risk-low)",
  warn: "var(--k-risk-med)",
  error: "var(--k-risk-high)",
  muted: "var(--k-text-muted)",
};

export function StatusIndicator({
  icon,
  label,
  detail,
  tone,
}: {
  icon: IconName;
  label: string;
  detail?: string;
  tone: StatusTone;
}) {
  const colour = TONE_COLOUR[tone];
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        color: colour,
        fontWeight: 500,
        whiteSpace: "nowrap",
      }}
    >
      <Icon name={icon} size={13} />
      <span>{label}</span>
      {detail && (
        <span
          className="k-mono-sm k-status-chip-detail"
          style={{ color: "var(--k-text-muted)", fontWeight: 400 }}
        >
          · {detail}
        </span>
      )}
    </span>
  );
}

export function PopoverDisclosure({
  open,
  onOpenChange,
  label,
  triggerLabel,
  triggerTitle,
  icon,
  tone,
  panelAriaLabel,
  children,
}: {
  open: boolean;
  onOpenChange: (next: boolean) => void;
  label: React.ReactNode;
  triggerLabel: string;
  triggerTitle?: string;
  icon: IconName;
  tone?: StatusTone;
  panelAriaLabel: string;
  children: React.ReactNode;
}) {
  const panelId = useId();
  const anchorRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const wasOpenRef = useRef(false);
  const restoreFocusRef = useRef(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const syncViewport = (): void => {
      setIsMobile(window.innerWidth <= BREAKPOINTS.mobileMax);
    };
    syncViewport();
    window.addEventListener("resize", syncViewport);
    return () => window.removeEventListener("resize", syncViewport);
  }, []);

  const setOpenState = (next: boolean, restoreOnClose: boolean): void => {
    restoreFocusRef.current = next ? false : restoreOnClose;
    onOpenChange(next);
  };

  useEffect(() => {
    if (open) {
      wasOpenRef.current = true;
      const frame = window.requestAnimationFrame(() => {
        const firstFocusable = panelRef.current
          ? focusablesIn(panelRef.current)[0]
          : undefined;
        (firstFocusable ?? panelRef.current)?.focus();
      });
      return () => window.cancelAnimationFrame(frame);
    }
    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      const shouldRestore = restoreFocusRef.current;
      restoreFocusRef.current = false;
      if (shouldRestore) {
        triggerRef.current?.focus();
      }
    }
    return undefined;
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape" && !event.defaultPrevented) {
        event.preventDefault();
        restoreFocusRef.current = true;
        onOpenChange(false);
        return;
      }
      if (event.key !== "Tab") return;
      const mobileModal =
        typeof window !== "undefined" && window.innerWidth <= BREAKPOINTS.mobileMax;
      if (!mobileModal || !panelRef.current) return;

      const items = focusablesIn(panelRef.current);
      if (items.length === 0) {
        event.preventDefault();
        panelRef.current.focus();
        return;
      }
      const first = items[0]!;
      const last = items[items.length - 1]!;
      const active = document.activeElement as HTMLElement | null;

      if (
        event.shiftKey &&
        (!active ||
          active === first ||
          active === panelRef.current ||
          !panelRef.current.contains(active))
      ) {
        event.preventDefault();
        last.focus();
      } else if (
        !event.shiftKey &&
        (!active || active === last || !panelRef.current.contains(active))
      ) {
        event.preventDefault();
        first.focus();
      }
    };

    const handleFocusIn = (event: FocusEvent): void => {
      const mobileModal =
        typeof window !== "undefined" && window.innerWidth <= BREAKPOINTS.mobileMax;
      if (!mobileModal || !panelRef.current) return;
      const target = event.target as HTMLElement | null;
      if (target && panelRef.current.contains(target)) return;
      const firstFocusable = focusablesIn(panelRef.current)[0];
      (firstFocusable ?? panelRef.current).focus();
    };

    const handlePointerDown = (event: MouseEvent): void => {
      const target = event.target as HTMLElement | null;
      if (!target) return;
      if (anchorRef.current?.contains(target)) return;
      if (panelRef.current?.contains(target)) return;
      const clickedInteractive = Boolean(
        target.closest('button, a[href], select, input, textarea, [tabindex]:not([tabindex="-1"])'),
      );
      restoreFocusRef.current = !clickedInteractive;
      onOpenChange(false);
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("focusin", handleFocusIn);
    document.addEventListener("mousedown", handlePointerDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("focusin", handleFocusIn);
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [open, onOpenChange]);

  return (
    <div ref={anchorRef} className="k-popover-anchor">
      <Button
        ref={triggerRef}
        variant="trigger"
        tone={tone}
        open={open}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={triggerLabel}
        title={triggerTitle}
        onClick={() => setOpenState(!open, true)}
      >
        <Icon name={icon} size={14} />
        <span>{label}</span>
        <Icon name="chevron-down" size={12} />
      </Button>

      {open && (
        <>
          <div
            className="k-popover-backdrop"
            aria-hidden="true"
            onClick={() => setOpenState(false, true)}
          />
          <div
            ref={panelRef}
            id={panelId}
            role="dialog"
            aria-modal={isMobile ? "true" : "false"}
            aria-label={panelAriaLabel}
            tabIndex={-1}
            className="k-popover-panel"
          >
            {children}
          </div>
        </>
      )}
    </div>
  );
}
