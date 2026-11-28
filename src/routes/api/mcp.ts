import { createFileRoute } from "@tanstack/react-router";

// Public remote MCP endpoint; handlePost authenticates OAuth tokens or personal keys.
export const Route = createFileRoute("/api/mcp")({
  server: {
    handlers: {
      POST: async ({ request }) => (await import("@/lib/mcp/server")).handlePost(request),
      GET: async () => (await import("@/lib/mcp/server")).handleGet(),
      OPTIONS: async () => (await import("@/lib/mcp/server")).handleOptions(),
    },
  },
});
