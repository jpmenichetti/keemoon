# Delete account and data

## What the user gets
- A new "Delete account" section at the bottom of Settings (EN/ES), visually marked as a danger zone.
- Clicking it opens a confirmation dialog explaining what will be removed and that it cannot be undone. The user must type `DELETE` / `ELIMINAR` to enable the final button.
- After deletion the user is signed out and sent to the landing page with a short "Your account was deleted" notice.

## What gets deleted
- All plans, weeks, bits, sources and notes
- Settings, personal preferences, likes
- Plans they shared to Explore (removed from Explore for everyone)
- Their personal connector key, so Claude/ChatGPT lose access immediately
- Their role and the sign-in account itself

Owner account: if the person deleting is the app owner (the one who edits Rules), the deletion is blocked with a message, so the app is never left without an owner.

## Privacy policy
- Update the EN/ES policy: account deletion is self-service in Settings; the support email stays as an alternative.
- Note that data already returned to Claude/ChatGPT stays in those services.

## Technical details
- New server function `deleteAccount` (in `src/lib/account.functions.ts`) with `requireSupabaseAuth`; verifies the caller, refuses owners (checked via `has_role` through the caller's client), then loads the admin client inside the handler and deletes child-to-parent: notes, sources, bits, weeks (by user's plan ids), plan_likes (own + likes on own shared plans), shared_plans, plans, user_preferences, settings, mcp_keys, user_roles, then `auth.admin.deleteUser(userId)`.
- Client calls it, then `supabase.auth.signOut()` and navigates to `/`.
- Translations added to the typed dictionary (both languages).
- Test: a small unit test for the confirmation-word rule (EN `DELETE`, ES `ELIMINAR`).
- E2E check with a throwaway test user: create demo plan, delete account, confirm rows and auth user are gone.
