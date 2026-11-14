import { describe, expect, it } from "vitest";
import { resolveLanguage } from "./translations";

describe("UI language selection", () => {
  it("uses a saved Spanish choice before an English browser preference", () => {
    expect(resolveLanguage("es", "en-US")).toBe("es");
  });
  it("uses a saved English choice before a Spanish browser preference", () => {
    expect(resolveLanguage("en", "es-CL")).toBe("en");
  });
  it("defaults es browser languages to Spanish", () => {
    expect(resolveLanguage(null, "es-MX")).toBe("es");
  });
  it("defaults other browser languages to English", () => {
    expect(resolveLanguage(null, "fr-FR")).toBe("en");
  });
});