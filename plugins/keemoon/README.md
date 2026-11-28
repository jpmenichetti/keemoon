# Keemoon

Keemoon is a personal learning app for studying one topic per month in small daily bits. Claude helps shape a four-week plan, writes each lesson, and saves the learner's notes and progress through Keemoon's hosted remote MCP connector.

- **App:** https://keemoon.toolkas.cl
- **MCP endpoint:** https://keemoon.toolkas.cl/api/mcp
- **Privacy policy:** https://keemoon.toolkas.cl/privacy
- **Support and privacy contact:** info.toolkas@gmail.com
- **License:** Apache 2.0; see [LICENSE](LICENSE).

## What the connector does

Keemoon provides tools to read and update the signed-in user's settings, learning plans, lessons, sources, notes, practice answers, progress, preferences, final reviews, and liked or anonymously shared plans. It can create plans, save assistant-written lessons, record progress, and pause, resume, or complete plans.

The connector exchanges only the arguments and results needed for the tool the user asks their assistant to call. The chosen assistant provider receives returned tool data in that conversation under its own privacy terms. Keemoon does not read Claude memory, chat history, conversation summaries, or user files, and never receives Google passwords or assistant credentials.

Private learning data is restricted to its owner. Shared plans are anonymous snapshots created only when the owner explicitly shares them. Full-moon card images are generated privately in the browser and are not uploaded by Keemoon.

## Connect

Enable the plugin, open the Keemoon MCP connection when prompted, sign in with Google, and allow the connection. Then ask Claude to **“start a new learning month.”**

## Local code and dependencies

This plugin declares only a remote HTTP MCP server. It contains no `package.json`, lockfile, dependency installation, local launcher, `npx` command, `uvx` command, executable script, or other code that runs on the user's machine.
