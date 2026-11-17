import { describe, expect, it } from "vitest";
import { fitText, wrapText, recentCompletion, CARD_WIDTH, CARD_HEIGHT } from "./full-moon-card";

describe("full moon layout", () => {
  it("wraps words without losing content", () => {
    const lines = wrapText("One topic each moon", 10, s => s.length);
    expect(lines).toEqual(["One topic", "each moon"]);
  });
  it("breaks unspaced long words within the available width", () => {
    const lines = wrapText("abcdefghijklmnop", 5, s => s.length);
    expect(lines).toEqual(["abcde", "fghij", "klmno", "p"]);
  });
  it("fits a long Spanish topic within its reserved area", () => {
    const topic = "Fundamentos avanzados de robótica quirúrgica y sus aplicaciones en hospitales: seguridad, autonomía y transformación de la práctica clínica";
    const result = fitText(topic, 864, 232, 66, (s, size) => s.length * size * 0.6);
    expect(result.height).toBeLessThanOrEqual(232);
    expect(result.lines.every(s => s.length * result.size * 0.6 <= 864)).toBe(true);
    expect(result.lines.join(" ")).toBe(topic);
    expect([CARD_WIDTH, CARD_HEIGHT]).toEqual([1080, 1350]);
  });
  it("shows celebration only for completed plans in the last seven days", () => {
    const now = new Date("2026-11-17T08:00:00Z");
    expect(recentCompletion({ status: "completed", completed_at: "2026-11-10T08:00:00Z" }, now)).toBe(true);
    expect(recentCompletion({ status: "completed", completed_at: "2026-11-10T07:59:59Z" }, now)).toBe(false);
    expect(recentCompletion({ status: "active", completed_at: "2026-11-17T07:00:00Z" }, now)).toBe(false);
    expect(recentCompletion({ status: "completed", completed_at: null }, now)).toBe(false);
  });
});