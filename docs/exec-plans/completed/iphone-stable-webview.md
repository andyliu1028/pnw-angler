# Open Stable in the iPhone app

The [iOS entry point](../../../apps/mobile/App.ios.tsx) displays [Stable](https://pnw-angler.129-146-236-197.sslip.io/) in a persistent WebView. Stable owns the iPhone map, tabs, rule cards, and journal interface. The app offers a retry if loading fails and opens external HTTPS links in the system browser.

Website data uses the WebView's storage for the Stable origin. Each installation has its own data. Published website changes appear when the app reloads Stable. Changes to the iOS shell require a new build.

## Verification and rollback

Metro selected the iOS entry point. Mobile tests cover navigation to Stable and rejection of unexpected destinations. A signed development build from the original worktree installed over the existing iPhone app with the same bundle ID. The phone was locked during launch verification, so confirm page loading and persistence on the device. The local iOS 27 development build also needed temporary Expo and Xcode compatibility workarounds.

Restore the previous signed development build over the same installation for a device rollback. Revert this change and build again to restore the previous iOS entry point from source.
