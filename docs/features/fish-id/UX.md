# Fish ID walkthrough

The release target is [Preview](https://pnw-angler.129-146-236-197.sslip.io/preview/). The Fish ID Playwright tests enable `VITE_FISH_ID_PREVIEW` and supply deterministic responses for local review.

Choose a photo to preview it, then select **Identify fish** to send it for analysis. The button is visible when Fish ID opens and activates when recognition is ready and the photo meets the upload requirements. Before upload, the screen explains that Fishial receives the original photo and any embedded metadata, which can include location. **Possible matches** shows up to three candidates per detected fish in confidence order. Each fish’s highest-confidence result is highlighted and labeled **Top match**. The guide opens to the highest-confidence result across all fish. Select any match to compare its guide. The **Top match** highlights stay in place as you compare. Open **WDFW species guide** and choose **Salmon** or **Rockfish** to browse that group. **Lingcod** opens its profile directly. **More Species…** opens the full catalog in the same picker used on the map. Salmon profiles show full-body, jaw, and tail photos from the WDFW marine-phase ID card. Each view explains the markings to check and links to the official card. Rockfish profiles show photos and identification notes from the 2025 WDFW rockfish ID card. Choose **Trout** for rainbow trout and other trout. **More Species…** also includes bass, perch, and additional freshwater fish. Profiles use WDFW identification notes and link to the agency source. Where available, their reference images are sourced from WDFW and credit the photographer or illustrator.

Review the loading, no-match, invalid-photo and unavailable states. Use the file control, Identify fish button, and match choices with a keyboard. Status changes are announced to assistive technology. Check that the results fit a phone screen and disappear when the photo changes.

The user approved the phone-width preview on December 17, 2026.

## Try live recognition locally

Create an API Key ID and API Secret Key in the [Fishial developer portal](https://portal.fishial.ai/developers). In the repo root, add the Key ID as `FISHIAL_CLIENT_ID` and the Secret Key as `FISHIAL_CLIENT_SECRET` in the Git-ignored `.env.fishial.local` file. Set file permissions to `600`. The API can also read these values from its process environment. Start the API with `corepack pnpm api:serve`. In another terminal, run `VITE_FISH_ID_PREVIEW=true corepack pnpm preview:dev` and open the local `/preview/` route. Use Fish ID to select and identify a photo.

For a live smoke test, send the northern pike photo from the [Fishial V2 tutorial](https://docs.fishial.ai/api/api_tutorial) once. Use the Playwright suite for repeatable checks without submitting photos to Fishial.

## Hosted Preview

Hosted recognition is for invited testers. Select **Fish ID** and enter the code exactly as the operator shared it. **Continue** checks the code before opening the view. **Cancel** or Escape returns to the current view. If the code is invalid, the dialog stays open so you can try again. The browser remembers the verified invite across visits and checks it again when you open Fish ID. The current view stays visible during the check. The dialog opens if the saved invite needs to be retried or replaced. Enter the code again after clearing site data or when the server rejects the saved invite. Stable keeps the manual salmon guide.
