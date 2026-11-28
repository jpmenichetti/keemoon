# Keemoon

Build "Learning Agent": a personal web app for learning one topic per month in small daily bits. Claude (the AI assistant) creates the plans and writes the content through an MCP server that we will add in a later step. This first step is: database, Google sign-in with an invite list, and a simple, mobile-friendly, mostly read-only dashboard. UI in English. Clean, calm, readable design (it's for reading short lessons on a phone).

## Auth
- Sign in with Google only (Lovable Cloud / Supabase Auth).
- Invite-only: a user can use the app only if their email is in the `invites` table. Anyone else signs in and sees a friendly "You're not invited yet" page with a sign-out button.
- Bootstrap: the very first user who ever signs in becomes the owner (role owner in a `user_roles` table, never stored on profiles) and is automatically added to invites. After that, only the owner can manage invites.

## Database (all user data protected by RLS: each user sees only their own rows)
- plans: id, user_id, topic, goal, language (text, e.g. "es" or "en" — all content of the plan is in this language), status (draft | active | completed | abandoned; only one active plan per user), research_window_months (int, nullable), start_date, end_date, final_review (text, nullable markdown), created_at.
- weeks: id, plan_id, number (1-4), title, goal.
- bits: id, week_id, plan_id, position (int, global order 1-24, serving order), day_label (e.g. "Week 1 · Day 3"), type (concept | research | practice | review), practice_format (question | reflection | challenge, nullable), title, objective, research_window_months (int, nullable), content (markdown, nullable — written on the day), reference_answer (text, nullable — hidden answer or guiding points for practice bits), status (pending | presented | done | skipped), presented_at, completed_at.
- sources: id, bit_id, title, url, publisher, published_date, why_it_matters.
- notes: id, bit_id, kind (question | answer | practice_attempt | quick_check_answer | takeaway), text, claude_response (nullable), covered_later_by (bit id, nullable), created_at.
- settings: one row per user: timezone (nullable), daily_run_time (time, nullable), default_research_window_months (int, default 3).
- invites: email (unique), invited_by, created_at. Readable/writable only by the owner (use a security-definer has_role function).
- user_roles: user_id, role (owner | member).

Learning rhythm (for display): 4 weeks × 6 sessions: Mon-Fri daily bits, Saturday review, Sunday off.

## Pages
1. Home: active plan topic and goal, progress bar (done / total bits), current streak, the next bit (first by position with status pending, presented or skipped) as a card, and a list of skipped bits. Empty state when there is no active plan: "Open Claude and say 'start a new learning month'".
2. Plan view: the 4 weeks as sections; each bit as a row with a type icon, day label, title and status badge. Tap opens the bit.
3. Bit view: content rendered as markdown, sources (title linked, publisher, date, why it matters), the user's notes, and the reference answer only when the bit is done. Small edits allowed: mark done, mark skipped, edit title or type, reorder pending bits within the plan.
4. Library: past plans (completed/abandoned) with their final review, searchable by topic.
5. Settings: timezone, daily run time, default research window (months).
6. Setup: a page explaining how to connect Claude: a placeholder for the MCP connector URL with a copy button (we'll fill it in the next step), and steps: add it as a custom connector in Claude and sign in, save the two Claude skills (placeholder download links), then say "start a new learning month" in Claude.
7. Invites (owner only): add and remove allowed emails.

Please also add a small seed/demo option for the owner (a button in Settings, "Load demo plan") that creates a sample active plan "Surgical robotics fundamentals" with 4 weeks and 24 bits (titles and objectives only, a couple of bits with sample content), so I can see the dashboard working. Make it deletable.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://keemoon.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/de0e08c5-c8fc-4886-a2b5-f3f9cf573ee7).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
