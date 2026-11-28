import { describe, expect, it } from "vitest";
import { isDeleteConfirmed } from "./account";

describe("account deletion confirmation", () => {
  it("requires DELETE in English", () => {
    expect(isDeleteConfirmed("DELETE", "en")).toBe(true);
    expect(isDeleteConfirmed("delete", "en")).toBe(false);
    expect(isDeleteConfirmed("ELIMINAR", "en")).toBe(false);
  });
  it("requires ELIMINAR in Spanish", () => {
    expect(isDeleteConfirmed("ELIMINAR", "es")).toBe(true);
    expect(isDeleteConfirmed("DELETE", "es")).toBe(false);
  });
});
