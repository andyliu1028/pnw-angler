# Preview walkthrough

[Requirements](PRD.md) · [Design system](../../design-system/README.md) · [Tests](TEST-PLAN.md)

Stable gets its dated WDFW snapshot from the API. Verify the date above the map, open two areas and check their rule cards. Block the snapshot request and confirm the map still opens with **Regulations unavailable**.

Use `corepack pnpm preview:dev` and open the local `/preview/` route for the current source. Check [Preview](https://pnw-angler.129-146-236-197.sslip.io/preview/) on OCI after routing is verified.

1. Open the map directly, select Area 10 and change species. Check that the map label, area sheet and detail agree. Use the map labels to select an area by pointer or keyboard. Use text search to find a species.
2. Switch views and return to the map. Check that the selection survives. Expand and collapse a species card, and check that it stays in the same position in the list. At phone width, the map stays visible above the sheet. On desktop, use **Rules** to hide and reopen the side panel. The snapshot label stays visible above the map.
3. With an HTTP provider configured, interrupt a rule request, remove a species row or return stale evidence. During loading, offline operation or failure, confirm no sample opening appears. Check that unavailable statuses are blank and closed species keep their status.

Boundaries are approximate. Fish ID includes a manual comparison guide and [photo identification](../fish-id/UX.md). Reviewers should identify which provider they exercised. Approval of a screen does not establish regulatory accuracy.

Open **License** and select **Sign in to WDFW** to open the official WILD portal in a new tab. Use that tab to manage your WDFW account and licenses.

## Catch Record

Open **Catch** and select **Add catch**. Use the **Species** and **Area** dropdowns. For salmon, also choose a **Clip type** (**Wild** or **Hatchery**) and **Life stage** (**Juvenile** or **Adult**). Length is optional. The newest catches appear first. Expand a row to view more details or delete it.

Catch notes stay in this browser and survive a reload. In **Settings**, open **Catch length** to choose **Inches** or **Centimeters**. To clear the log, select **Delete saved catches** and confirm. The browser keeps your length preference. Catch Record is a personal log. Anglers still use their official WDFW catch record cards where required.
