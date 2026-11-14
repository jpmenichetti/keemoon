import { describe, it, expect } from "vitest";
import { computeStreak, nextBit } from "./streak";

// 2026-11-14 is a Saturday
const sat = new Date(2026, 10, 14, 10);
const day = (d: number) => new Date(2026, 10, d, 9);

describe("streak", () => {
  it("counts consecutive days ending today", () => {
    expect(computeStreak([day(14), day(13), day(12)], sat)).toBe(3);
  });
  it("does not break when today is not done yet", () => {
    expect(computeStreak([day(13), day(12)], sat)).toBe(2);
  });
  it("Sunday off does not break the streak", () => {
    // Mon 16 and Sat 14 done, Sun 15 rest
    expect(computeStreak([day(16), day(14)], new Date(2026, 10, 16, 20))).toBe(2);
  });
  it("a missed weekday breaks the streak", () => {
    expect(computeStreak([day(14), day(12)], sat)).toBe(1);
  });
});

describe("next bit", () => {
  it("is the first by position that is pending, presented or skipped", () => {
    const bits = [
      { position: 3, status: "pending" },
      { position: 1, status: "done" },
      { position: 2, status: "skipped" },
    ];
    expect(nextBit(bits)?.position).toBe(2);
  });
});
