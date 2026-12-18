# Fish ID walkthrough

The release target is [Preview](https://pnw-angler.129-146-236-197.sslip.io/preview/). The Fish ID Playwright tests enable `VITE_FISH_ID_PREVIEW` and supply deterministic responses for local review.

Choose a photo to preview it, then select **Identify fish** to send it for analysis. Before upload, the screen explains that Fishial receives the original photo and any embedded metadata, which can include location. Results group possible species by detected fish and show model confidence. The manual salmon guide and its existing Map and Catch actions remain available.

Review the loading, no-match, invalid-photo and unavailable states. Use the file control and Identify fish button with a keyboard. Status changes are announced to assistive technology. Check that the results fit a phone screen and disappear when the photo changes.

The user approved the phone-width preview on December 17, 2026.

## Try live recognition locally

Create an API Key ID and API Secret Key in the [Fishial developer portal](https://portal.fishial.ai/developers). In the repo root, add the Key ID as `FISHIAL_CLIENT_ID` and the Secret Key as `FISHIAL_CLIENT_SECRET` in the Git-ignored `.env.fishial.local` file. Set file permissions to `600`. The API can also read these values from its process environment. Start the API with `corepack pnpm api:serve`. In another terminal, run `VITE_FISH_ID_PREVIEW=true corepack pnpm preview:dev` and open the local `/preview/` route. Use Fish ID to select and identify a photo.

For a live smoke test, send the northern pike photo from the [Fishial V2 tutorial](https://docs.fishial.ai/api/api_tutorial) once. Use the Playwright suite for repeatable checks without submitting photos to Fishial.

## Hosted Preview

Hosted recognition is for invited testers. When the service is ready, Fish ID asks for the invite code before sending the photo. Enter the code exactly as the operator shared it. The code stays in the current page session. The operator shares it privately and can rotate it in the GitHub release environment. If the service is down or out of requests, use the manual guide.
