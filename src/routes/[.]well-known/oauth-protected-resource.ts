import { createFileRoute } from "@tanstack/react-router";

// OAuth protected-resource metadata so Claude discovers Google sign-in for /api/mcp.
export const Route = createFileRoute("/.well-known/oauth-protected-resource")({
  server: {
    handlers: {
      GET: async ({ request }) => (await import("@/lib/mcp/oauth")).protectedResourceMetadata(request),
    },
  },
});
