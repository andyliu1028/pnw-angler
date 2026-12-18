# Fish ID delivery

The [requirements](../../features/fish-id/PRD.md) cover explicit photo upload, candidate display and safe failure. The [design](../../features/fish-id/DESIGN.md) documents the Fishial boundary.

- [x] Map the existing Fish ID flow and check the Fishial V2 documentation.
- [x] Build a controlled Preview and inspect the photo flow at phone width.
- [x] Record product feedback and approval on the controlled Preview.
- [x] Review the integration design independently and address findings in the design.
- [x] Implement the API and verify it against stubbed Fishial responses.
- [x] Review the Fish ID diff independently and address the findings.
- [x] Verify one rendered detection against the live Fishial API in local Preview.
- [x] Build the hosted invite-only runtime, Preview readiness check, and persistent attempt allowance.
- [ ] Merge the reviewed app and credential-handoff changes, then install the Phoenix runtime and credentials.
- [ ] Verify hosted Fish ID and the pinned Stable release.

The first review uses the photo from the [Fishial tutorial](https://docs.fishial.ai/api/api_tutorial) and deterministic responses served by a browser test. The new action is behind an opt-in flag on the local Preview dev server. The normal build continues to show the local photo guide. The user approved the phone-width preview on December 17, 2026. If recognition is unavailable, anglers can continue using the manual guide.

The independent design review identified embedded photo metadata, local proxy routing, actual byte limits, timeouts and hosted quota controls. The design and upload disclosure cover those findings.

The default and opt-in Preview builds succeeded. The API baseline passed 20 contract tests. The documentation validator passed with the new files included, along with its five regression tests.

Playwright passed all 15 tests, including five Fish ID tests for explicit upload, grouped matches, provider failure, photo replacement, navigation cancellation, and the default manual guide. Independent UI re-review confirmed flag gating and stable live announcements after those fixes.

The local API passed 31 contract tests, including nine Fish ID cases. All 18 Preview and Stable browser tests passed after the proxy and flag fixes. A loopback smoke check sent a photo through the Vite proxy and verified the normalized response from a stubbed Fishial service. The independent recheck also verified that a client disconnect after upload cancels the upstream request, and that static builds keep recognition disabled.

A browser smoke test selected the tutorial photo, sent it through Vite and the local API, and rendered the pike match returned by a stubbed Fishial provider. The check skipped browser request interception and used no account credits. The local API startup script loads the optional private `.env.fishial.local` file.

On December 17, 2026, local Preview submitted Fishial’s tutorial photo through Vite and the Node API to the live Fishial V2 service. Two recognition requests succeeded. The first browser harness could not read the response body from Chrome’s inspection cache. The second verified HTTP 200 from the local API, one detection, and the rendered top match of Northern pike (Esox lucius) at 92% confidence. Both temporary test keys were revoked. The hosted GitHub credential was outside this test.

The hosted slice runs on Preview behind an invite code. The user approved this audience and a scoped outbound HTTPS change if needed. Review exact-route proxying, credential delivery from the locked publisher, and an operator-controlled allowance before enabling recognition.

Independent review and local checks verified the standalone Node bundle, exact paths, invite rejection, and a restart-safe attempt allowance. The app delivers a manual comparison guide when the hosted readiness check fails.

The follow-up covers [invite revalidation and the WDFW guide](../../features/fish-id/PRD.md#requirements). Independent planning defined the entry gate and its release order. Separate implementation added the invite check, the guide API and 13 WDFW entries. Independent review found no blocking issues and identified the need to clarify invite retention and public availability in the docs.

The 42 contract tests verify authorization, guide overrides and the provider allowance. The 10 Fish ID browser tests cover the modal, browser reload, code rotation, server-supplied profiles and automatic selection across detections. Both builds and the docs checks passed.

Install the reviewed API bundle on the Phoenix VM before publishing the Preview client. Check the guide and verification routes without sending a photo, and confirm the allowance is unchanged. If the runtime health check fails, restore the previous bundle before publishing the client. If the client rollout fails, roll Preview back before rolling back the API.

## Publish the same experience on both channels

- Share the Fish ID screen and the existing hosted invite flow. Both channels use the same server validation and recognition allowance.
- The dated rules archive policy is superseded by the [snapshot freshness follow-up](snapshot-freshness.md): preserve the single publication timestamp and display the latest validated reported values, without claiming verification of present emergency rules.
- Run the hosted invite, grouped results, and dated rules checks against both channels. Rehearse restoring the previous Stable pin before promoting the approved manifest. Verify both public bundles and use intercepted responses to check the interface without spending Fishial credits.
