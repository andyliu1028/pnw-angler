# Preview walkthrough

[Requirements](PRD.md) · [Design system](../../design-system/README.md) · [Tests](TEST-PLAN.md)

Use `corepack pnpm preview:dev` and open the local `/preview/` route for the current source. The [existing Expo prototype](https://pnw-angler.129-146-236-197.sslip.io/mock/) is a separate interaction reference. It does not exercise this client.

1. Open the map directly, select Area 10 and change species. Check that the map label, area sheet and detail agree. Use keyboard focus and text search as alternatives to tapping a polygon.
2. Switch tabs and return. Check that the selection survives. At phone width, check the sheet and source action. On desktop, collapse the inspector and reopen it.
3. With an HTTP provider configured, interrupt a rule request, remove a species row or return stale evidence. During loading, offline operation or failure, confirm no sample opening appears. Check that unknown remains distinct from closed and [WDFW](https://wdfw.wa.gov/fishing/regulations) is reachable.

Boundaries are approximate. Fish ID is a manual comparison guide. Catch notes are session-only. The license screen links to WDFW. Reviewers should identify which provider they exercised. Approval of a screen does not establish regulatory accuracy.
