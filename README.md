# Keemoon

Keemoon is a personal learning app for studying one topic per month in small daily bits. Claude or ChatGPT helps shape a four-week plan, writes each lesson, and saves the learner's notes and progress through Keemoon's remote MCP connector.

- **App:** https://keemoon.toolkas.cl
- **MCP endpoint:** `https://keemoon.toolkas.cl/api/mcp`
- **Privacy policy:** https://keemoon.toolkas.cl/privacy
- **Support and privacy contact:** info.toolkas@gmail.com
- **License:** [Apache 2.0](LICENSE)

## What it does

- Creates one active four-week learning plan, with an optional queued next plan.
- Serves short lessons in order: Monday–Friday bits and a Saturday review.
- Saves assistant-written lessons, sources, practice answers, notes, preferences, progress, and final reviews.
- Supports pausing, resuming, abandoning, and completing plans.
- Shows progress as a moon filling from new to full.
- Creates private, browser-rendered full-moon PNG cards for completed plans.
- Offers anonymous shared-plan snapshots in Explore, with private likes and no public counters.
- Provides an English and Latin American Spanish interface; authored lesson content stays in its original language.

## Remote MCP connector

Keemoon is a **hosted remote MCP server**, not a local server or a Claude plugin bundle. It uses stateless Streamable HTTP with JSON-RPC 2.0 at `/api/mcp`.

Users connect with OAuth and Google sign-in. Claude discovers the authorization server through:

```text
https://keemoon.toolkas.cl/.well-known/oauth-protected-resource/api/mcp
```

Existing personal connector keys remain supported for compatibility. A personal key is a bearer secret; Keemoon stores only its SHA-256 hash. OAuth is the recommended connection method.

### Data sent to and from the connector

Keemoon exchanges only the arguments and results needed by the tool the user asks their assistant to use.

| Data | Direction and purpose |
| --- | --- |
| Settings | The assistant reads or updates time zone, preferred daily time, research window, and interface language as supported by each tool. |
| Plans and progress | Topics, goals, status, dates, completion, streaks, week outlines, and final reviews are read or saved. |
| Lessons and sources | Titles, objectives, Markdown lesson content, hidden reference answers, and source metadata are read or saved. |
| Notes and practice | Questions, answers, practice attempts, quick-check answers, takeaways, and saved assistant responses are read or recorded. |
| Preferences and writing rules | Lasting user preferences and Keemoon's writing rules are returned so the assistant can write the requested lessons. Preferences can be added or removed. |
| Explore plans | Anonymous shared-plan summaries and outlines, the user's liked plans, and optional highlights are returned. Owner identifiers, source-plan identifiers, and like/take counts are not exposed. |
| Authentication | OAuth access tokens are verified by Keemoon. Personal keys are matched by hash. Google passwords and assistant credentials are never sent to Keemoon. |

The connector does **not** read Claude or ChatGPT memory, chat history, conversation summaries, or user files. It does not receive an entire conversation. The chosen assistant provider receives the data returned by tool calls in that conversation, under that provider's own privacy terms.

Private learning data is owner-scoped. Shared plans become visible to other Keemoon users only when the owner explicitly shares an anonymous snapshot. Full-moon card images and the temporary display name are generated in the browser and are not uploaded by Keemoon; an image leaves the device only if the user downloads or shares it.

## Tools

Read-only tools:

- `get_settings`
- `list_plans`
- `get_next_bit`
- `get_progress`
- `get_history`
- `list_liked_plans`
- `list_shared_plans`
- `get_shared_plan`
- `get_guide`
- `list_preferences`

Write tools:

- `update_settings`
- `create_plan`
- `save_bit_content`
- `log_note`
- `complete_bit`
- `skip_bit`
- `save_final_review`
- `cancel_queued_plan`
- `pause_plan`
- `resume_plan`
- `add_preference`
- `remove_preference`

Every tool has a title and an explicit `readOnlyHint` or `destructiveHint`. Inputs are validated, and plan and bit access is restricted to the authenticated owner.

## Connect as a user

1. Open https://keemoon.toolkas.cl and continue with Google.
2. In Claude, open **Settings → Connectors → Add custom connector**.
3. Name it **Keemoon**, paste `https://keemoon.toolkas.cl/api/mcp`, and choose OAuth.
4. Sign in with Google and allow the connection.
5. Tell Claude: **“start a new learning month.”**

ChatGPT also supports the same remote endpoint through its Apps/Connectors interface.

## Repository and submission materials

This repository contains the source for the hosted Keemoon app and remote MCP server.

- Plugin folder: [`plugins/keemoon`](plugins/keemoon). Set Anthropic's **plugin path** to `plugins/keemoon`, not the repository root.
- Plugin manifest: [`plugins/keemoon/.claude-plugin/plugin.json`](plugins/keemoon/.claude-plugin/plugin.json), with the remote MCP endpoint and directory metadata.
- Documentation: this README and the standalone plugin [`README.md`](plugins/keemoon/README.md).
- Privacy policy URL: https://keemoon.toolkas.cl/privacy
- Directory icon: [`plugins/keemoon/.claude-plugin/icon.png`](plugins/keemoon/.claude-plugin/icon.png), a 512×512 PNG referenced by the manifest.
- License: [`LICENSE`](LICENSE), Apache 2.0, with a copy in the plugin folder.

The standalone plugin folder contains no `package.json` or lockfile. Its manifest connects directly to the hosted remote MCP server, with **no local launcher, dependency installation, `npx` command, or `uvx` command**. No connector code is installed or executed on the user's machine, so Verified-organization review for local code and launcher version pinning do not apply.

Before submitting, publish the current app revision and exercise every tool through MCP Inspector and as a custom connector in Claude. Repository checks are not a substitute for that end-to-end test.

## Development

Keemoon uses TanStack Start, React, Tailwind CSS, and Lovable Cloud for authentication, hosting, and the database.

```sh
bun install
bun run dev
bun run test
```

Copy `.env.example` to `.env` and fill in the public configuration for your own connected backend. Never add private server keys to source control. Keemoon's tracked `.env` contains only public configuration required by Lovable's published builds. The deployed MCP server also needs its managed server-only backend credentials; public browser configuration alone cannot run privileged MCP operations.

Application data access is protected by row-level security. The MCP server uses a privileged server client, so every query must explicitly filter by the authenticated user's ID or use the existing ownership helpers.

## Privacy Policy

The current bilingual policy is available at **https://keemoon.toolkas.cl/privacy**. It covers account and learning data, connector data flow, anonymous sharing, third-party services, analytics, cookies, retention, and privacy requests.

## License

Copyright 2026 Juan Pablo Menichetti. Licensed under the [Apache License, Version 2.0](LICENSE).
