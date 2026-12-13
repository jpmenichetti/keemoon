# Clean up the Anthropic plugin submission

## Findings
- The submitted folder is `plugins/keemoon`, containing only its README, license, icon, and manifest.
- Its README explicitly names `package.json`, `npx`, and `uvx`, and includes wording about installation and commands. These are candidate triggers even though the text says they are absent.
- The manifest contains an author email address outside a link field.
- The manifest also contains the remote connector address, homepage, documentation link, and privacy-policy link. The rejection permits web addresses in link fields; these are needed to preserve the connection and listing information.
- A targeted scan of the plugin's text files found no occurrences of the second check's named hooks, agent filenames, Claude Code options, configuration interpolation, numeric character entities, `window.top`, or Markdown link targets containing spaces. The README's existing command wording remains a candidate trigger. No specific flagged-file list was included in your message, so start with the README and manifest, then inspect the entire submission folder.

## Changes
1. Replace the plugin README's “Local code and dependencies” section with plain language: “Keemoon runs as a hosted service. This plugin connects Claude to that service; it does not run code on your device.” Remove references to package managers, commands, installation, and configuration filenames throughout that README.
2. Preserve the README's description of the connector, data exchanged, privacy protections, and Google sign-in. Keep web addresses and the public support contact only in the top-level READMEs and license, where the rejection explicitly permits them; do not name manifest link fields in prose.
3. Remove `author.email` from the manifest. Keep the author name, icon, license, and permitted link fields, including the working remote MCP address and privacy-policy link.
4. Keep the Apache license and icon unchanged. Keep the submission path as `plugins/keemoon`; do not modify the app, authentication, server tools, or repository development setup.
5. Apply the second check throughout the submission: remove any hook names, agent-file references, Claude Code options, instructions to start another AI agent, and configuration placeholders if found. Use literal punctuation rather than encoded characters, avoid address-like expressions in prose, and use only plain `[text](target)` Markdown links with no spaces in targets. Preserve the permitted structured link fields in the manifest.

## Validation and resubmission
- Inspect every file in the plugin folder, including hidden files, for the rejected words, commands, variables, configuration-file references, and addresses outside allowed locations.
- Repeat the second-check scan for `SessionStart`, `CLAUDE.md`, `--allowedTools`, `${user_config.name}`-style placeholders, `&#39;`-style entities, `window.top`-style expressions, agent-launch instructions, and malformed or non-plain Markdown links. Review prose as well as exact matches because Anthropic may flag harmless wording.
- Parse the manifest and verify that the connector address, icon reference, and privacy-policy link remain intact.
- Run the available local plugin validator. Report its result separately from Anthropic's directory review: local validation cannot guarantee acceptance by the directory's word-matching check.
- Ask you to validate again with the same plugin path. If a necessary link field is still rejected, provide a short appeal explaining that it identifies the hosted connection or required privacy policy—not an installation instruction.

## Technical scope
Only submission documentation and manifest metadata will change. No publication is needed for these edits, and no application behavior will change.
