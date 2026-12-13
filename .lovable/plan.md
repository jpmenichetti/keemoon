# Clean up the Anthropic plugin submission

## Findings
- The submitted folder is `plugins/keemoon`, containing only its README, license, icon, and manifest.
- Its README explicitly names `package.json`, `npx`, and `uvx`, and includes wording about installation and commands. These are candidate triggers even though the text says they are absent.
- The manifest contains an author email address outside a link field.
- The manifest also contains the remote connector address, homepage, documentation link, and privacy-policy link. The rejection permits web addresses in link fields; these are needed to preserve the connection and listing information.

## Changes
1. Replace the plugin README's “Local code and dependencies” section with plain language: “Keemoon runs as a hosted service. This plugin connects Claude to that service; it does not run code on your device.” Remove references to package managers, commands, installation, and configuration filenames throughout that README.
2. Preserve the README's description of the connector, data exchanged, privacy protections, and Google sign-in. Keep web addresses and the public support contact only in the top-level READMEs and license, where the rejection explicitly permits them; do not name manifest link fields in prose.
3. Remove `author.email` from the manifest. Keep the author name, icon, license, and permitted link fields, including the working remote MCP address and privacy-policy link.
4. Keep the Apache license and icon unchanged. Keep the submission path as `plugins/keemoon`; do not modify the app, authentication, server tools, or repository development setup.

## Validation and resubmission
- Inspect every file in the plugin folder, including hidden files, for the rejected words, commands, variables, configuration-file references, and addresses outside allowed locations.
- Parse the manifest and verify that the connector address, icon reference, and privacy-policy link remain intact.
- Run the available local plugin validator. Report its result separately from Anthropic's directory review: local validation cannot guarantee acceptance by the directory's word-matching check.
- Ask you to validate again with the same plugin path. If a necessary link field is still rejected, provide a short appeal explaining that it identifies the hosted connection or required privacy policy—not an installation instruction.

## Technical scope
Only submission documentation and manifest metadata will change. No publication is needed for these edits, and no application behavior will change.
