import { createFileRoute } from "@tanstack/react-router";

// Public MCP endpoint; authentication is the personal key, checked in handlePost.
export const Route = createFileRoute("/api/mcp")({
  server: {
    handlers: {
      POST: async ({ request }) => (await import("@/lib/mcp/server")).handlePost(request),
      GET: async () => (await import("@/lib/mcp/server")).handleGet(),
      OPTIONS: async () => (await import("@/lib/mcp/server")).handleOptions(),
    },
  },
});
