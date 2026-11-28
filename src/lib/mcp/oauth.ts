import { createRemoteJWKSet, jwtVerify } from "jose";

// Direct issuer (not the proxy URL): OAuth discovery and token `iss` use it.
const projectRef = import.meta.env["VITE_SUPABASE_PROJECT_ID"] ?? "project-ref-unset";
export const OAUTH_ISSUER = `https://${projectRef}.supabase.co/auth/v1`;

let jwks: ReturnType<typeof createRemoteJWKSet> | undefined;

export function looksLikeJwt(token: string) {
  return token.split(".").length === 3;
}

// Returns the user id for a valid OAuth access token issued to an MCP client, or null.
// Requiring `client_id` rejects ordinary app session tokens copied from a browser.
export async function verifyOAuthToken(token: string): Promise<string | null> {
  jwks ??= createRemoteJWKSet(new URL(`${OAUTH_ISSUER}/.well-known/jwks.json`));
  try {
    const { payload } = await jwtVerify(token, jwks, { issuer: OAUTH_ISSUER, audience: "authenticated", algorithms: ["ES256", "RS256", "EdDSA"] });
    if (typeof payload.sub !== "string" || typeof payload["client_id"] !== "string") return null;
    return payload.sub;
  } catch {
    return null;
  }
}

export function protectedResourceMetadata(request: Request) {
  const origin = new URL(request.url).origin;
  return new Response(JSON.stringify({
    resource: `${origin}/api/mcp`,
    authorization_servers: [OAUTH_ISSUER],
    bearer_methods_supported: ["header"],
    resource_name: "Keemoon",
  }), { headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=300" } });
}
