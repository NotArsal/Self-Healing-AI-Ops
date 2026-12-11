/**
 * Phase 3A regression suite: application shell, collapsible desktop sidebar,
 * persisted width preference, active navigation markers, accessible mobile
 * drawer (focus entry, Tab trapping, Escape close, focus restoration, backdrop
 * inerting), theme parity, and route coverage across all six console pages.
 */

import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { GET } = vi.hoisted(() => ({ GET: vi.fn() }));

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return {
    ...actual,
    api: { GET, PUT: vi.fn(), POST: vi.fn() },
  };
});

import HistoryPage from "@/app/history/page";
import LogsPage from "@/app/logs/page";
import MetricsPage from "@/app/metrics/page";
import OperationsPage from "@/app/page";
import PreflightPage from "@/app/preflight/page";
import TracesPage from "@/app/traces/page";
import { AppShell } from "@/components/ui/AppShell";

import * as fx from "./fixtures";

const originalInnerWidth = window.innerWidth;

function setViewportWidth(width: number): void {
  Object.defineProperty(window, "innerWidth", {
    configurable: true,
    writable: true,
    value: width,
  });
  act(() => {
    window.dispatchEvent(new Event("resize"));
  });
}

function mockRoutes(): void {
  GET.mockImplementation((path: string) => {
    switch (path) {
      case "/v1/system":
        return Promise.resolve({ data: fx.system, error: undefined });
      case "/v1/incidents":
        return Promise.resolve({ data: fx.summaries, error: undefined });
      case "/v1/incidents/{incident_id}":
        return Promise.resolve({ data: fx.resolvedIncident, error: undefined });
      case "/v1/incidents/{incident_id}/events":
        return Promise.resolve({ data: fx.events, error: undefined });
      case "/v1/metrics":
        return Promise.resolve({ data: fx.metrics, error: undefined });
      case "/v1/logs":
        return Promise.resolve({ data: [], error: undefined });
      case "/v1/target-logs":
        return Promise.resolve({ data: [], error: undefined });
      case "/v1/alerts":
        return Promise.resolve({ data: [], error: undefined });
      case "/v1/llm-calls":
        return Promise.resolve({ data: [], error: undefined });
      case "/v1/preflight":
        return Promise.resolve({
          data: {
            passed: true,
            app: "simple-rag",
            checked_at: "2026-10-04T10:45:12Z",
            checks: [],
          },
          error: undefined,
        });
      default:
        return Promise.resolve({ data: undefined, error: undefined });
    }
  });
}

beforeEach(() => {
  GET.mockReset();
  mockRoutes();
  window.localStorage.clear();
  document.documentElement.setAttribute("data-theme", "dark");
  setViewportWidth(1440);
});

afterEach(() => {
  setViewportWidth(originalInnerWidth);
});

describe("desktop sidebar expand and collapse", () => {
  it("defaults to expanded on wide desktop and persists manual collapse/expand", async () => {
    const user = userEvent.setup();
    setViewportWidth(1440);

    const first = render(
      <AppShell mode="SIMULATION" modeEnforced={false} current="/">
        <main>Workspace content</main>
      </AppShell>,
    );

    const aside = screen.getByRole("complementary", { name: "Sidebar" });
    await waitFor(() => expect(aside).toHaveAttribute("data-expanded", "true"));
    expect(screen.getAllByText("KAVACH").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Light theme")).toBeInTheDocument();
    expect(screen.getByText("Not gated · config")).toBeInTheDocument();

    const collapseBtn = screen.getByRole("button", { name: "Collapse navigation sidebar" });
    expect(collapseBtn).toHaveAttribute("aria-expanded", "true");
    await user.click(collapseBtn);

    expect(aside).toHaveAttribute("data-expanded", "false");
    expect(window.localStorage.getItem("kavach-sidebar")).toBe("collapsed");
    expect(
      screen.getByRole("button", { name: "Expand navigation sidebar" }),
    ).toHaveAttribute("aria-expanded", "false");

    // Remounting preserves the operator's explicit collapsed choice.
    first.unmount();
    render(
      <AppShell mode="SIMULATION" modeEnforced={false} current="/history">
        <main>History content</main>
      </AppShell>,
    );
    expect(screen.getByRole("complementary", { name: "Sidebar" })).toHaveAttribute(
      "data-expanded",
      "false",
    );
  });

  it("starts compact at 1280px projector width and expands on operator request", async () => {
    const user = userEvent.setup();
    setViewportWidth(1280);

    render(
      <AppShell mode="APPROVAL" modeEnforced={true} current="/metrics">
        <main>Metrics content</main>
      </AppShell>,
    );

    const aside = screen.getByRole("complementary", { name: "Sidebar" });
    expect(aside).toHaveAttribute("data-expanded", "false");

    await user.click(screen.getByRole("button", { name: "Expand navigation sidebar" }));
    expect(aside).toHaveAttribute("data-expanded", "true");
    expect(screen.getByText("Enforced gate")).toBeInTheDocument();
    expect(window.localStorage.getItem("kavach-sidebar")).toBe("expanded");
  });
});

describe("accessible mobile navigation drawer", () => {
  it("opens from hamburger, traps focus, closes with Escape, and restores trigger focus", async () => {
    const user = userEvent.setup();
    setViewportWidth(390);

    render(
      <AppShell mode="SIMULATION" modeEnforced={false} current="/logs">
        <main>Logs workspace</main>
      </AppShell>,
    );

    const trigger = screen.getByRole("button", { name: "Open navigation menu" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("dialog", { name: "Mobile navigation" })).not.toBeInTheDocument();

    await user.click(trigger);

    const dialog = screen.getByRole("dialog", { name: "Mobile navigation" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(trigger).toHaveAttribute("aria-expanded", "true");

    const closeBtn = within(dialog).getByRole("button", { name: "Close navigation menu" });
    await waitFor(() => expect(closeBtn).toHaveFocus());

    // Background workspace carries inert and aria-hidden while modal drawer is open.
    const bodyWrap = document.querySelector(".k-shell-body");
    expect(bodyWrap).toHaveAttribute("aria-hidden", "true");
    expect(bodyWrap).toHaveAttribute("inert");

    // Shift+Tab from the first drawer element wraps to the last focusable item (ThemeToggle).
    await user.keyboard("{Shift>}{Tab}{/Shift}");
    expect(
      within(dialog).getByRole("button", { name: /Switch to light theme/ }),
    ).toHaveFocus();

    // Pressing Escape dismisses the drawer and returns focus to the hamburger button.
    await user.keyboard("{Escape}");
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "Mobile navigation" })).not.toBeInTheDocument(),
    );
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveFocus();
  });

  it("closes on backdrop click and destination selection, and syncs theme toggles", async () => {
    const user = userEvent.setup();
    setViewportWidth(390);

    render(
      <AppShell mode="SIMULATION" modeEnforced={false} current="/history">
        <main>History workspace</main>
      </AppShell>,
    );

    const trigger = screen.getByRole("button", { name: "Open navigation menu" });
    await user.click(trigger);

    const dialog = screen.getByRole("dialog", { name: "Mobile navigation" });
    const themeBtn = within(dialog).getByRole("button", { name: /Switch to light theme/ });
    await user.click(themeBtn);
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");

    // Clicking a destination link closes the mobile drawer.
    await user.click(within(dialog).getByRole("link", { name: "Traces" }));
    expect(screen.queryByRole("dialog", { name: "Mobile navigation" })).not.toBeInTheDocument();

    // Reopen and dismiss via backdrop click -> focus returns to trigger.
    await user.click(trigger);
    const backdrop = document.querySelector(".k-drawer-backdrop");
    expect(backdrop).not.toBeNull();
    fireEvent.click(backdrop!);
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "Mobile navigation" })).not.toBeInTheDocument(),
    );
    expect(trigger).toHaveFocus();
  });
});

describe("route active indicators across all six pages", () => {
  it.each([
    ["OperationsPage", OperationsPage, "Operations"],
    ["HistoryPage", HistoryPage, "History"],
    ["LogsPage", LogsPage, "Logs"],
    ["MetricsPage", MetricsPage, "Metrics"],
    ["TracesPage", TracesPage, "Traces"],
    ["PreflightPage", PreflightPage, "Onboarding and preflight"],
  ] as const)("marks %s active link with aria-current=page", async (_name, PageComp, activeName) => {
    render(<PageComp />);
    const nav = await screen.findByRole("navigation", { name: "Primary" });
    const links = within(nav).getAllByRole("link");
    expect(links).toHaveLength(6);

    for (const link of links) {
      if (link.getAttribute("aria-label") === activeName) {
        expect(link).toHaveAttribute("aria-current", "page");
      } else {
        expect(link).not.toHaveAttribute("aria-current");
      }
    }
    await waitFor(() => expect(GET).toHaveBeenCalled());
    await act(async () => {
      await Promise.resolve();
    });
  });

  it("renders a read-only operating-mode indicator in the sticky mobile top bar across routes without opening the drawer", async () => {
    setViewportWidth(390);

    // Enforced vs unenforced mode directly in the sticky mobile topbar
    const unenforcedShell = render(
      <AppShell mode="SIMULATION" modeEnforced={false} current="/history">
        <main>History workspace</main>
      </AppShell>,
    );
    const topbar = document.querySelector(".k-mobile-topbar");
    expect(topbar).toBeInstanceOf(HTMLElement);
    const modeChip = within(topbar as HTMLElement).getByTestId("mobile-mode-indicator");
    expect(modeChip).toHaveTextContent("Simulation · not gated");
    expect(modeChip).toHaveAttribute(
      "aria-label",
      "Operating mode: Simulation. Configured default only; not an enforced safety gate.",
    );
    expect(modeChip.closest("button, a, select, input")).toBeNull();
    expect(screen.queryByRole("dialog", { name: "Mobile navigation" })).not.toBeInTheDocument();
    unenforcedShell.unmount();

    const enforcedShell = render(
      <AppShell mode="APPROVAL" modeEnforced={true} current="/traces">
        <main>Traces workspace</main>
      </AppShell>,
    );
    const topbarEnforced = document.querySelector(".k-mobile-topbar") as HTMLElement;
    const enforcedChip = within(topbarEnforced).getByTestId("mobile-mode-indicator");
    expect(enforcedChip).toHaveTextContent("Approval · gated");
    expect(enforcedChip).toHaveAttribute(
      "aria-label",
      "Operating mode: Approval. Enforced safety gate.",
    );
    enforcedShell.unmount();

    // Every secondary page exposes the same topbar mode indicator on mobile
    for (const PageComp of [HistoryPage, LogsPage, MetricsPage, TracesPage, PreflightPage]) {
      const pageView = render(<PageComp />);
      const bar = document.querySelector(".k-mobile-topbar") as HTMLElement;
      expect(await within(bar).findByTestId("mobile-mode-indicator")).toHaveTextContent(
        /not gated|gated/i,
      );
      expect(screen.queryByRole("dialog", { name: "Mobile navigation" })).not.toBeInTheDocument();
      pageView.unmount();
    }
  });
});
