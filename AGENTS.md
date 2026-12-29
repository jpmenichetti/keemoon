<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Data access goes through `src/lib/api.ts` from the browser client; RLS (own rows; `is_invited()` now just means signed in, the app is open to all) is the security boundary, so every new table needs owner-scoped policies.
- Child tables (weeks, bits, sources, notes) are authorized through `owns_plan`/`owns_bit` security-definer helpers rather than their own user_id column.
- Roles live only in `user_roles`; the first auth user becomes owner via the `handle_new_user` trigger.
- The MCP endpoint (`/api/mcp`, logic in `src/lib/mcp/server.ts`) is hand-rolled stateless JSON-RPC authenticated by either a managed-OAuth access token (verified with jose against the direct issuer JWKS, `client_id` claim required) or a hashed per-user key (`mcp_keys`); it uses the service-role client, so every query must filter by the caller's user_id or go through `ownedPlan`/`ownedBit`.
- Claude instructions live in the `rules` table (owner-edited) plus per-user `user_preferences`; the MCP server serves them via `initialize.instructions`, `get_guide` and `get_next_bit.writing_rules`, so no client-side skills are shipped.
- UI localization uses a typed dictionary and a root language provider; browser detection runs after hydration, and owner-scoped settings override the local choice after sign-in so language follows the account across devices.
- All plan lifecycle mutations use the caller-scoped plan_lifecycle transaction through transitionPlan; its shared activate_queued_plan helper and per-user lock keep queue activation and replacement atomic across MCP and UI paths.
- Share SVG branding and accessible moon progress in the app moon module; derive illumination from the tested moon-phase helper so Home and Plan use the same completion ratio.
- Full moon cards are private browser-generated canvases with bundled fonts and one PNG shared by preview/download/share; persist only owner-scoped highlights, never the temporary display name or image.
- Shared plans are anonymous snapshots: app users reach `shared_plans` only through security-definer RPCs (explore_plans, explore_plan, share_plan, my_shared_plans, unshare_plan, set_shared_plan_hidden) and MCP selects explicit columns, so owner_id/source_plan_id and any like/take counts never leave the database.
- Account deletion runs in the `deleteAccount` server function: it verifies the caller, refuses the owner, then uses the admin client to delete every user-owned row child-to-parent before deleting the auth user; add any new user-owned table there.
- Blog posts are public snapshots in `blog_posts`: authors publish, update in place (the slug never changes) and remove them through the shared `publishBlogPost`/`updateBlogPost`/`unpublishBlogPost` helpers (app under owner-scoped RLS, MCP scoped by user id), while anonymous readers get them only from public server functions calling the `blog_posts_public`/`blog_post_public` security-definer RPCs, so owner_id/source_plan_id never leave the database.
