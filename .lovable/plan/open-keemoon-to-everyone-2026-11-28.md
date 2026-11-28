# Open Keemoon to everyone

Anyone with a Google account can sign in and use Keemoon right away. Each person still sees only their own plans, notes and settings. Claude connections work for every signed-in user.

## What changes for people
- **Sign-in page:** the "Invite-only" note becomes "Your lessons are private to you." / "Tus lecciones son privadas." The footer becomes: EN "You'll need a Claude account. Once in, the Setup page connects Claude in a few minutes." / ES "Necesitas una cuenta de Claude. Una vez dentro, la página de Configuración conecta Claude en pocos minutos."
- **"You're not invited yet" page:** removed. New users go straight to Home.
- **Invites page and its header icon:** removed. The saved list of invited emails is kept as it is, unused, so it can come back later if needed.
- **Claude connector:** stops rejecting people who aren't on the list. The "not invited" error goes away.
- **Owner role:** stays the same (you keep Rules and moderation in Explore). New users join as regular members.

## Technical details
- Database: redefine `is_invited()` so it returns true for any signed-in user (`auth.uid() is not null`). Every owner-only policy and function that uses it (plans, settings, mcp_keys, user_preferences, plan_likes, owns_plan/owns_bit, plan_lifecycle, activate_queued_plan, share/explore functions) keeps checking ownership, so nobody can see anyone else's rows. `invites` table and its owner-only policies stay as they are.
- `src/lib/mcp/server.ts`: remove the invites lookup and the `not_invited` 403 branch. Ownership filtering stays.
- `src/routes/_authenticated/route.tsx`: remove the invite gate and the Invites nav link. Delete `src/routes/_authenticated/invites.tsx` and the invite functions in `src/lib/api.ts`.
- Update the EN/ES dictionary strings, `AGENTS.md` (drop `is_invited()` as a security boundary) and the related tests.
- Check: run the tests and sign in as a fresh test user who isn't on the list. That user should reach Home, connect a personal key and call get_settings, and should not be able to read another user's plans.
