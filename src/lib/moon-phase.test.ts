import { describe, expect, it } from "vitest";
import { moonFraction, moonLitPath } from "./moon-phase";

describe("plan moon progress", () => {
  it("starts at a new moon with no completed bits", () => {
    expect(moonFraction(0, 24)).toBe(0);
    expect(moonLitPath(moonFraction(0, 24))).toBe("");
  });
  it("shows a half illuminated moon at 50%", () => {
    expect(moonFraction(12, 24)).toBe(0.5);
    expect(moonLitPath(moonFraction(12, 24))).toBe("M 32 4 A 28 28 0 0 1 32 60 L 32 4 Z");
  });
  it("reaches a full moon at 100%", () => {
    expect(moonFraction(24, 24)).toBe(1);
    expect(moonLitPath(moonFraction(24, 24))).toBe("M 32 4 A 28 28 0 1 1 32 60 A 28 28 0 1 1 32 4 Z");
  });
  it("uses crescent, quarter, gibbous and full phases for weekly markers", () => {
    expect(moonLitPath(0.25)).toContain("A 14 28 0 0 0");
    expect(moonLitPath(0.5)).toContain("L 32 4");
    expect(moonLitPath(0.75)).toContain("A 14 28 0 0 1");
    expect(moonFraction(24, 24)).toBe(1);
  });
  it("keeps empty and out-of-range progress bounded", () => {
    expect(moonFraction(0, 0)).toBe(0);
    expect(moonFraction(-1, 24)).toBe(0);
    expect(moonFraction(30, 24)).toBe(1);
  });
});