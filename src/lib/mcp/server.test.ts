import { describe, expect, it } from "vitest";
import { toolMetadata } from "./server";

describe("MCP directory metadata", () => {
  it("gives every tool a title and the applicable read-only or write hint", () => {
    const tools = toolMetadata();

    expect(tools).toHaveLength(24);
    for (const tool of tools) {
      expect(tool.title.length, tool.name).toBeGreaterThan(0);
      expect(tool.name.length, tool.name).toBeLessThanOrEqual(64);
      if (tool.annotations.readOnlyHint) {
        expect(tool.annotations.destructiveHint, tool.name).toBe(false);
      } else {
        expect(tool.annotations.destructiveHint, tool.name).toBe(true);
      }
    }
  });
});
