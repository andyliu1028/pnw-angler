# Fish ID walkthrough

Fish ID works the same on [Stable](https://pnw-angler.129-146-236-197.sslip.io/) and [Preview](https://pnw-angler.129-146-236-197.sslip.io/preview/). The Fish ID Playwright tests enable `VITE_FISH_ID_PREVIEW` and supply deterministic responses for local review. For manual invite testing against the hosted service, run the local Preview on loopback with `PNW_PREVIEW_HOSTED_FISH_ID=true`. Use the same invite as hosted Preview.

Choose a photo to preview it, then select **Identify fish** to send it for analysis. The button is visible when Fish ID opens and activates when recognition is ready and the photo meets the upload requirements. Fishial receives the original photo and any embedded metadata. **Possible matches** shows up to three candidates per detected fish in confidence order. Each fish’s highest-confidence result is highlighted and labeled **Top match**. The **WDFW species guide** expands to the highest-confidence result across all fish. Select any match or browse the catalog to change the profile in that same panel. The **Top match** highlights stay in place as you compare. Open **WDFW species guide** and choose **Salmon**, **Rockfish**, **Trout**, or **Other**. The panel below points to the selected category. Select a species to open its profile, or swipe or scroll horizontally to see more options. Salmon profiles show full-body, jaw, and tail photos from the WDFW marine-phase ID card. Each view explains the markings to check and links to the official card. Rockfish profiles show photos and identification notes from the 2025 WDFW rockfish ID card. **Other** includes lingcod, bass, perch, and the rest of the catalog outside the first three categories. Profiles use WDFW identification notes and link to the agency source. Reference images credit the photographer or illustrator. Open **WDFW source notice** on an illustrated profile to read the reproduction notice.

**Recent identifications** keeps up to 50 results and small photo previews in this browser, including after a refresh. The list starts with the five newest. Select **Show more** to reveal the next five, or select an entry to see its preview and matches. **Identify fish** stays disabled while you view a completed result. Choose a photo to start another identification. Clearing site data or losing invite access clears the saved history.

Review the loading, no-match, invalid-photo and unavailable states. Use the file control, Identify fish button, and result choices with a keyboard. Status changes are announced to assistive technology.

The user approved the phone-width preview on December 17, 2026.

## Try live recognition locally

Create an API Key ID and API Secret Key in the [Fishial developer portal](https://portal.fishial.ai/developers). In the repo root, add the Key ID as `FISHIAL_CLIENT_ID` and the Secret Key as `FISHIAL_CLIENT_SECRET` in the Git-ignored `.env.fishial.local` file. Set file permissions to `600`. The API can also read these values from its process environment. Start the API with `corepack pnpm api:serve`. In another terminal, run `VITE_FISH_ID_PREVIEW=true corepack pnpm preview:dev` and open the local `/preview/` route. Use Fish ID to select and identify a photo.

For a live smoke test, send the northern pike photo from the [Fishial V2 tutorial](https://docs.fishial.ai/api/api_tutorial) once. Use the Playwright suite for repeatable checks without submitting photos to Fishial.

## Hosted Preview

Hosted recognition is for invited testers. Photo controls require an invite and a successful availability check. After a service error, Fish ID checks availability again without resending the photo. If ready, select **Identify fish** to retry. For a usage limit or continued outage, reopen Fish ID later. **Continue** checks the code before enabling access. **Cancel** or Escape closes the dialog. To reopen it, select **Enter invite code**. The browser reuses a saved invite when you return, and the server checks it on protected requests. If the server rejects the saved invite, enter the current code.
