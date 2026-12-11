/**
 * Operations command bar — Phase 3B (Concept C Kavach Nexus).
 *
 * Spans the full workspace above the three operational zones so view filtering,
 * configured-target connection freshness, operating mode, automatic checks, and
 * loop execution stay cleanly organized without crowding the incident heading.
 */

"use client";

import { useState } from "react";

import { AutoCheckSwitch } from "../safety/AutoCheckSwitch";
import { ModeSwitch } from "../safety/ModeSwitch";
import { Icon, type IconName } from "../ui/Icon";
import {
  Button,
  PopoverDisclosure,
  SelectField,
  StatusIndicator,
  type StatusTone,
} from "../ui/controls";
import type { Mode, ModeState, System } from "@/lib/api";
import type { AutoCheckSharedState, SocketStatus } from "@/lib/live";

export type HeaderConnectionState = {
  kind: "Connected" | "Reconnecting" | "Disconnected" | "Stale" | "Unavailable" | "Connecting";
  icon: IconName;
  tone: StatusTone;
  label: string;
  detail?: string;
  title: string;
};

/**
 * Derive honest API freshness and live WebSocket state strictly from existing
 * control-plane signals. Never conflates a retained payload or HTTP health
 * check with an active WebSocket stream.
 */
export function deriveHeaderConnectionState({
  system,
  systemError,
  systemStale,
  lastReceivedAt,
  socketStatus,
}: {
  system: System | null;
  systemError: string;
  systemStale: boolean;
  lastReceivedAt: string;
  socketStatus: SocketStatus;
}): HeaderConnectionState {
  if (systemError && !system) {
    return {
      kind: "Unavailable",
      icon: "cross",
      tone: "error",
      label: "Unavailable",
      title: "Cannot reach the Kavach control plane (/v1/system).",
    };
  }

  if (!system) {
    return {
      kind: "Connecting",
      icon: "pending",
      tone: "muted",
      label: "Connecting",
      title: "Checking control-plane availability (/v1/system).",
    };
  }

  const utcStamp = lastReceivedAt ? `${lastReceivedAt.slice(11, 19)} UTC` : undefined;

  if (systemStale) {
    return {
      kind: "Stale",
      icon: "clock",
      tone: "warn",
      label: "Stale",
      detail: utcStamp,
      title: `Latest /v1/system poll failed; showing retained control-plane snapshot${utcStamp ? ` from ${utcStamp}` : ""}.`,
    };
  }

  if (socketStatus === "connected") {
    return {
      kind: "Connected",
      icon: "check",
      tone: "ok",
      label: "Connected",
      detail: utcStamp,
      title: `Control-plane API fresh${utcStamp ? ` (${utcStamp})` : ""} and live event WebSocket connected.`,
    };
  }

  if (socketStatus === "reconnecting") {
    return {
      kind: "Reconnecting",
      icon: "pending",
      tone: "warn",
      label: "Reconnecting",
      detail: "API polling ok",
      title: "Control-plane HTTP polling active; live WebSocket dropped and is reconnecting.",
    };
  }

  if (socketStatus === "connecting") {
    return {
      kind: "Connecting",
      icon: "pending",
      tone: "muted",
      label: "Socket connecting",
      detail: utcStamp,
      title: "Control-plane HTTP polling active; opening live WebSocket event stream.",
    };
  }

  return {
    kind: "Disconnected",
    icon: "info",
    tone: "warn",
    label: "Disconnected",
    detail: "API polling ok",
    title: "Control-plane HTTP polling active; live WebSocket event stream is disconnected.",
  };
}

const MODE_LABELS: Record<Mode, string> = {
  SIMULATION: "Simulation mode",
  APPROVAL: "Approval mode",
  AUTONOMOUS: "Autonomous",
};

export function OperationsHeader({
  system,
  systemError,
  systemStale,
  lastReceivedAt,
  socketStatus,
  mode,
  onModeChanged,
  autoCheck,
  appFilter,
  appOptions,
  onAppFilterChange,
  onRunLoop,
  running,
}: {
  system: System | null;
  systemError: string;
  systemStale: boolean;
  lastReceivedAt: string;
  socketStatus: SocketStatus;
  mode: ModeState | null;
  onModeChanged: (next: ModeState) => void;
  autoCheck: AutoCheckSharedState;
  appFilter: string;
  appOptions: { value: string; label: string }[];
  onAppFilterChange: (next: string) => void;
  onRunLoop: () => void;
  running: boolean;
}) {
  const [openDisclosure, setOpenDisclosure] = useState<"mode" | "autocheck" | null>(null);

  const connection = deriveHeaderConnectionState({
    system,
    systemError,
    systemStale,
    lastReceivedAt,
    socketStatus,
  });

  const configuredTarget = system?.project?.trim() ?? "";
  const policyUnenforced = Boolean(
    (system && !system.mode_is_enforced) || (mode && !mode.enforced),
  );
  const effectiveMode: Mode =
    system && !system.mode_is_enforced
      ? (system.mode ?? mode?.mode ?? "SIMULATION")
      : (mode?.mode ?? system?.mode ?? "SIMULATION");

  const modeSummaryLabel =
    effectiveMode === "AUTONOMOUS" && policyUnenforced
      ? "Autonomous (blocked)"
      : MODE_LABELS[effectiveMode] ?? `${effectiveMode.charAt(0)}${effectiveMode.slice(1).toLowerCase()} mode`;

  const modeTone: StatusTone = policyUnenforced
    ? effectiveMode === "AUTONOMOUS"
      ? "error"
      : "warn"
    : effectiveMode === "AUTONOMOUS"
      ? "ok"
      : effectiveMode === "APPROVAL"
        ? "warn"
        : "muted";

  const autoOn = autoCheck.state?.enabled ?? false;
  let autoLabel = "Auto checks · Off";
  let autoTone: StatusTone = "muted";
  if (autoCheck.failed && !autoCheck.state) {
    autoLabel = "Auto checks · Unavailable";
    autoTone = "error";
  } else if (autoCheck.stale && autoCheck.state) {
    autoLabel = "Auto checks · Stale";
    autoTone = "warn";
  } else if (autoCheck.loading && !autoCheck.state) {
    autoLabel = "Auto checks · Loading";
    autoTone = "muted";
  } else if (autoOn) {
    autoLabel = "Auto checks · On";
    autoTone = "ok";
  }

  return (
    <header aria-label="Operations command bar" className="k-ops-header">
      <div className="k-ops-header-left">
        <div className="k-ops-header-brand">
          <span className="k-ops-title">Operations</span>
          <span className="k-divider-v" aria-hidden="true" />
        </div>

        <div className="k-ops-header-view">
          <SelectField
            id="app-filter"
            label="View"
            ariaLabel="Filter incidents by app"
            value={appFilter}
            onChange={onAppFilterChange}
            options={appOptions}
          />
        </div>
      </div>

      <div className="k-ops-header-right">
        <div
          className="k-status-chip k-ops-header-target"
          data-tone={
            connection.tone === "error"
              ? "error"
              : connection.tone === "warn"
                ? "warn"
                : undefined
          }
          title={
            configuredTarget
              ? `Configured target ${configuredTarget}. ${connection.title}`
              : connection.title
          }
        >
          <span className="k-muted" style={{ whiteSpace: "nowrap" }}>
            Target
          </span>
          <span className="k-mono-sm k-target-name">
            {configuredTarget || "Unconfigured"}
          </span>
          <span className="k-divider-v" aria-hidden="true" style={{ height: 14 }} />
          <StatusIndicator
            icon={connection.icon}
            label={connection.label}
            detail={connection.detail}
            tone={connection.tone}
          />
        </div>

        {configuredTarget && (
          <>
            <span className="k-sr-only">Applies to configured target {configuredTarget}</span>
            <span className="k-sr-only">Targets {configuredTarget}</span>
          </>
        )}

        {policyUnenforced && system && (
          <span
            role="status"
            className="k-status-chip k-ops-header-policy"
            data-tone="warn"
            title={`Target safety policy for ${system.project} could not be read. Mode ${system.mode} is a fallback and repairs are refused until policy is verified.`}
            style={{ color: "var(--k-risk-med)", fontWeight: 600 }}
          >
            <Icon name="shield-alert" size={13} />
            <span>Policy not enforced</span>
          </span>
        )}

        <div className="k-ops-header-controls">
          <PopoverDisclosure
            open={openDisclosure === "mode"}
            onOpenChange={(next) => setOpenDisclosure(next ? "mode" : null)}
            icon={policyUnenforced ? "shield-alert" : "shield"}
            tone={modeTone}
            label={modeSummaryLabel}
            triggerLabel={`Operating mode: ${modeSummaryLabel}`}
            triggerTitle={
              configuredTarget
                ? `Operating mode for configured target ${configuredTarget}`
                : "Operating mode"
            }
            panelAriaLabel="Operating mode controls"
          >
            <ModeSwitch
              state={mode}
              targetProject={system?.project}
              onChanged={onModeChanged}
            />
          </PopoverDisclosure>

          <PopoverDisclosure
            open={openDisclosure === "autocheck"}
            onOpenChange={(next) => setOpenDisclosure(next ? "autocheck" : null)}
            icon={autoCheck.failed ? "shield-alert" : "activity"}
            tone={autoTone}
            label={autoLabel}
            triggerLabel={autoLabel}
            triggerTitle={
              configuredTarget
                ? `Automatic checks for configured target ${configuredTarget}`
                : "Automatic checks"
            }
            panelAriaLabel="Automatic check controls"
          >
            <AutoCheckSwitch
              mode={effectiveMode}
              targetProject={system?.project}
              shared={autoCheck}
            />
          </PopoverDisclosure>
        </div>

        <Button
          variant="primary"
          className="k-ops-header-run"
          loading={running}
          onClick={onRunLoop}
          title={
            running
              ? "A loop run is already in flight. One writer at a time."
              : configuredTarget
                ? `Run one pass against configured target ${configuredTarget}`
                : "Run one pass of detect, diagnose, validate, repair and verify"
          }
          style={{ minWidth: 112 }}
        >
          <Icon name={running ? "pending" : "activity"} size={15} />
          <span>{running ? "Running" : "Run loop"}</span>
        </Button>
      </div>
    </header>
  );
}
