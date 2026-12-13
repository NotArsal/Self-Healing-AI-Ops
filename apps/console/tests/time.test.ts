import { describe, expect, it } from "vitest";
import { istClock } from "@/lib/time";

describe("istClock", () => {
  it("shows UTC timestamps as India time (+05:30), across midnight", () => {
    expect(istClock("2026-12-13T05:14:34+00:00")).toBe("10:44:34");
    expect(istClock("2026-12-13T20:00:00Z", false)).toBe("01:30");
  });
  it("returns empty for missing or bad input", () => {
    expect(istClock("")).toBe("");
    expect(istClock(null)).toBe("");
    expect(istClock("not a time")).toBe("");
  });
});
