# Address the remaining plugin submission warnings

## Confirmed state
- The icon is currently `plugins/keemoon/icon.png`, and the manifest points to `./icon.png`.
- The repository's top-level README links to that current icon location.
- Strict local plugin validation passes, but it does not perform all of Anthropic's directory safety and policy checks.
- The generic field warning you supplied does not identify a specific field, so it does not justify removing an arbitrary manifest property.

## Changes
1. Move the existing PNG unchanged to `plugins/keemoon/.claude-plugin/icon.png`.
2. Set the manifest's `icon` value to `./.claude-plugin/icon.png`, relative to the plugin root.
3. Update the top-level README's icon link to the new location. Keep the submission path `plugins/keemoon` unchanged.
4. Keep `icon` and `privacyPolicyUrl`: your warnings explicitly identify them as directory listing fields. Retain the other existing listing metadata unless an identified field is confirmed to be misspelled or unsupported by the directory; do not add speculative fields or remove required connector information.

## Informational warnings
- Claude Code ignoring `icon` at load time needs no change: the directory uses it for the listing.
- The note about a well-formed image being screened without being read as code needs no change to the image.
- Do not add installation instructions merely to satisfy local validator advice; that would conflict with the earlier submission rejection.

## Verification
- Confirm the old icon path is gone, the new file matches the original bytes, and the manifest and README both resolve to it.
- Parse the manifest and rerun strict local validation.
- Inspect every file in the submission folder, including hidden files, and repeat the earlier rejected-text checks.
- Report local validation separately from directory acceptance. Resubmit with the same plugin path; if the generic field warning persists, its named field is needed to determine whether to correct it, remove it, or keep it as listing metadata.

## Scope
Only the submission icon location, its manifest reference, and the repository README link will change. No app changes or publication are needed.
