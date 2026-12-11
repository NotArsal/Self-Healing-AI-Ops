/**
 * The projector constraint, as arithmetic.
 *
 * UX-06 requires the console to be legible at 1280x720. That is a visual
 * claim, but the part that silently breaks it is not visual: it is the sum of
 * the fixed column widths, the rail, the gaps and the padding exceeding the
 * viewport, which turns into horizontal page scroll.
 *
 * This caught a real defect — a 300px health column with a
 * `minmax(480px, 1fr)` centre needed 1288px — so it stays as a guard. A
 * screenshot would not have failed CI; this does.
 */

// @vitest-environment node

import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

// Resolved from the vitest root (apps/console) rather than `import.meta.url`,
// which is not a file URL once vite has transformed the module.
const css = readFileSync(resolve("app/globals.css"), "utf8");

const RAIL = 64;
const SPACE = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 24, 6: 32, 7: 48, 8: 64 } as const;

/** Pull `grid-template-columns` and `gap` out of a grid rule block. */
function gridRule(blockMatcher: RegExp): {
  columns: string;
  gap: number;
} {
  const block = css.match(blockMatcher);
  if (!block?.[0]) throw new Error(`no grid block for ${blockMatcher}`);
  const body = block[0];

  const columns = /grid-template-columns:\s*([^;]+);/.exec(body)?.[1]?.trim();
  if (!columns) throw new Error("no grid-template-columns");

  const foundGap = /gap:\s*var\(--k-space-(\d)\)/.exec(body);
  const gap = foundGap?.[1] ? SPACE[Number(foundGap[1]) as keyof typeof SPACE] : 16;

  return { columns, gap };
}

describe("1280x720 projector constraint", () => {
  it("fits the asymmetric 7/12 + 5/12 workspace split inside 1280px with ample investigation width", () => {
    const { columns, gap } = gridRule(/\.k-workspace-split \{[^}]+\}/);
    expect(columns).toBe("minmax(0, 7fr) minmax(0, 5fr)");

    const scrollBlock = css.match(/\.k-ops-scroll \{[^}]+\}/)?.[0] ?? "";
    const horizontalPadding = scrollBlock.includes("var(--k-space-5)") ? SPACE[5] * 2 : SPACE[4] * 2;
    const available = 1280 - RAIL - horizontalPadding - gap;
    const leftWidth = (available * 7) / 12;
    const rightWidth = (available * 5) / 12;

    expect(available).toBeGreaterThan(1000);
    expect(leftWidth).toBeGreaterThanOrEqual(480);
    expect(rightWidth).toBeGreaterThanOrEqual(400);
  });

  it("uses minmax(0, ...) for workspace columns, never a px floor", () => {
    expect(css).toMatch(/\.k-workspace-split \{[^}]*minmax\(0,\s*7fr\)\s+minmax\(0,\s*5fr\)/);
    expect(css).not.toMatch(/grid-template-columns:[^;]*minmax\(\s*\d+px/);
  });

  it("stacks below 1024px so mobile and narrow viewports never clip", () => {
    const { columns } = gridRule(
      /@media \(max-width: 1023px\) \{[\s\S]*?\.k-workspace-split[^{]*\{[^}]+\}/,
    );
    expect(columns).toBe("minmax(0, 1fr)");
  });

  it("declares every breakpoint the design system names", () => {
    for (const bp of ["1600px", "1279px", "1023px"]) {
      expect(css).toContain(bp);
    }
  });

  it("gives the page an explicit background, so no theme shows white", () => {
    expect(css).toMatch(/body \{[^}]*background:\s*var\(--k-bg\)/);
  });

  it("defines every token in both themes", () => {
    const dark = css.slice(css.indexOf('data-theme="dark"'), css.indexOf('data-theme="light"'));
    const light = css.slice(css.indexOf('data-theme="light"'));
    const names = (block: string): Set<string> =>
      new Set([...block.matchAll(/(--k-[a-z0-9-]+):/g)].map((m) => m[1] as string));

    const darkNames = names(dark);
    const lightNames = names(light.slice(0, light.indexOf("}")));
    // Light remaps the same names; it must not invent new ones (§2.6).
    for (const name of lightNames) expect(darkNames).toContain(name);
  });

  it("never removes the focus ring", () => {
    expect(css).toMatch(/:focus-visible \{[^}]*outline:\s*2px solid/);
    expect(css).not.toMatch(/outline:\s*(none|0)\s*;/);
  });

  it("honours prefers-reduced-motion", () => {
    expect(css).toContain("prefers-reduced-motion: reduce");
  });

  // Screen-reader text is absolutely positioned. Inside a static scroll box it
  // escapes the box, and the history caption made the whole page 4206px tall.
  it("keeps hidden text inside its scroll box, so the page itself never scrolls", () => {
    const block = /\.k-scroll \{[^}]+\}/.exec(css)?.[0] ?? "";
    expect(block).toMatch(/position:\s*relative/);
  });
});
