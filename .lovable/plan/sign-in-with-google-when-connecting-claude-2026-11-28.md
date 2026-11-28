# Sign in with Google when connecting Claude

Today Claude connects with a private URL containing a personal key. This adds a second way: paste the plain address `https://keemoon.toolkas.cl/api/mcp` into Claude, and Claude opens a Keemoon window where you sign in with Google and click "Allow". Existing key-based connectors keep working.

## What you will see
- In Claude: add the connector with just the address (no key). Claude opens a Keemoon sign-in page.
- New consent page in Keemoon (EN/ES, moon style): "Connect Claude to Keemoon", your signed-in email, a short sentence that Claude will act as you, and Allow / Cancel buttons.
- If you're not signed in, Google sign-in happens first and you return to the same consent page (not Home).
- Not-invited accounts can sign in but Claude gets a clear "not invited" error, same as today.
- Setup page: the recommended step becomes "Add custom connector with this address, then sign in with Google". The personal-key URL moves to an "Advanced" section.

## Steps
1. Turn on the backend's built-in connection server (Lovable Cloud), which issues tokens to Claude after Google sign-in.
2. Add the consent page and make the home sign-in return to it after Google.
3. Teach `/api/mcp` to accept those sign-in tokens in addition to personal keys, and announce how to sign in so Claude discovers it automatically.
4. Update Setup page text (EN/ES).
5. Test: discovery info, invalid/expired tokens rejected, keys still work, invited check applies; consent page with missing/expired request. Then you publish and try connecting from Claude once.

## Technical details
- `supabase--configure_oauth_server` (default consent path `/.lovable/oauth/consent`); rotate signing keys to ES256 if tokens are HS256 (`supabase--migrate_signing_keys`).
- Route `src/routes/[.]lovable.oauth.consent.tsx` using `supabase.auth.oauth.getAuthorizationDetails/approve/deny` (small typed wrapper), with errorComponent.
- Sign-in: store a validated `next` path (`oauthReturnPath` helper) before `lovable.auth.signInWithOAuth` (redirect_uri stays origin), then navigate there after session hydrates.
- Keep the hand-rolled server in `src/lib/mcp/server.ts`: in auth, if the bearer is a JWT, verify it with `jose` against the issuer JWKS `https://fwwygiubntygrbilasyv.supabase.co/auth/v1` (issuer + audience "authenticated", require `client_id` claim so copied app session tokens are rejected); userId = `sub`. Otherwise fall back to the hashed-key lookup. Ownership filtering unchanged.
- 401 responses include `WWW-Authenticate: Bearer resource_metadata=...`; add `/.well-known/oauth-protected-resource` (and `/api/mcp` path variant) pointing to the issuer.
- Update AGENTS.md MCP rule (keys or OAuth tokens). Migrating to the `@lovable.dev/mcp-js` SDK is out of scope to avoid touching 20+ tools.
