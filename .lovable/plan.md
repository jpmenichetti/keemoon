# Request manual review for the hosted Keemoon connector

## Assessment
This rejection is a manual-review requirement, not another wording or icon problem. The supplied message allows an appeal when the behavior is necessary.

The current implementation confirms that Keemoon:
- Declares a hosted HTTP MCP connection in its manifest.
- Authenticates callers using OAuth or existing personal keys, and checks that OAuth accounts still exist.
- Reads and saves learning data for the authenticated user, with ownership filters in its plan and lesson helpers.
- Returns learning instructions through initialization, `get_guide`, and daily-lesson results. The guides come from server-stored rules and user preferences.

The rejection does not identify which of these triggered the check. All are relevant to the review request; none should be hidden or described as absent.

## Recommended action
1. Keep the working connector, sign-in, data exchange, and learning guides unchanged. Removing them would eliminate essential functionality or undermine private account access.
2. Prepare a concise appeal explaining each necessary behavior and asking for manual review of the hosted connector.
3. Keep review evidence limited to the existing public README, privacy policy, plugin folder, and relevant source. Do not include credentials or private user data.
4. Submit the appeal through Anthropic's rejection flow. This step requires your access to that submission; no repository push or app publication is needed for an appeal-only response.

## Proposed appeal
> Please manually review Keemoon as a hosted remote MCP connector. The flagged behaviors are necessary to its purpose: helping a signed-in user create learning plans, save lessons and notes, track progress, and retrieve their learning content.
>
> Account sign-in is required to identify the user and protect their private learning data. OAuth with Google sign-in is the recommended connection method; existing personal connector keys remain supported for compatibility. The server verifies authentication and restricts private plan and lesson access to their owner.
>
> The connector sends tool arguments to Keemoon's hosted service and returns the requested results to Claude. These can include settings, learning plans, lessons, sources, notes, practice answers, progress, preferences, and completed-plan articles. This exchange is the connector's core function, not an incidental transfer. Our README and privacy policy describe the data flow. Keemoon does not receive the user's entire conversation, Claude memory, chat history, or user files.
>
> Keemoon also returns server-maintained learning guides and the user's saved learning preferences so Claude can consistently write plans, lessons, reviews, and articles. These are learning instructions, not code executed on the user's device.
>
> The submitted plugin declares only the hosted HTTP MCP connection and listing metadata; it contains no local executable code or dependency packages. Removing authentication, remote data exchange, or learning guides would prevent it from providing the service being submitted. Please review these disclosed behaviors rather than require their removal.
>
> Plugin path: plugins/keemoon
> Service: https://keemoon.toolkas.cl
> Privacy policy: https://keemoon.toolkas.cl/privacy
> Contact: info.toolkas@gmail.com

## Scope and outcome
No code changes are proposed. The result is a ready-to-submit appeal, not a claim that local validation clears this rejection or that Anthropic will approve it. If Anthropic requires a specific behavioral change after manual review, assess that requirement separately before changing the app.
