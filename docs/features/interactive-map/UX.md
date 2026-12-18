# Interactive map experience

[Requirements](PRD.md) · [UX](UX.md) · [Design](DESIGN.md) · [Tests](TEST-PLAN.md) · [Index](../../README.md)

[Preview](https://pnw-angler.129-146-236-197.sslip.io/preview/) · [Design system](../../design-system/README.md)

## Selection flow

```mermaid
flowchart TD
    M[Map] -->|Tap label or polygon| A[Area sheet]
    M -->|Map layers| L[Choose a base layer]
    L --> M
    A -->|Choose species| S[Read dated result and confidence]
    A -->|Show definition| G[Area graphic and official source]
    A -->|Tap backdrop| M
    S -->|Missing coverage| U[Unknown · check official updates]
```

## Walkthrough

1. Open Map. Pan across Puget Sound and use Map layers to change the base map. Check that the labels stay attached to the same places.
2. Tap an area label or polygon. In the area sheet, choose a species and read the result for the displayed date. Check the area definition graphic and source action where available.
3. Tap outside the sheet. Confirm the prior viewport remains. Try [Search](../area-search/UX.md) if touch selection is difficult.

## Web map

In wide windows, open the hamburger menu to switch views. On the map, use the rules button to slide the side panel in or out. Hiding the panel gives the map more space and keeps the selected area and species. In narrow windows, use the bottom navigation and the resizable rules sheet.

The web map mutes roads and place labels on the OpenStreetMap base. Each marine area has its own fill color. The selected area uses a stronger shade of the same color. Badges show fishing status. OpenSeaMap sea marks appear by default.

The web map shows approximate WDFW landmark locations for the selected marine area. Zoom in to see their names.

Tap an area label or polygon on the map to switch marine areas. When you zoom or pan, labels move to visible water in their own marine area. The area sheet stays focused on the selected area. Open **Search species** to see the full species list for the current dataset. Type to filter it, or clear the field to see the full list again. Select a species to scroll its rule card to the top. Select a rule card to expand its details, then select it again to collapse them.

When the browser shares a location within the map's bounds, the map zooms in and marks the location with a blue dot labeled **Your location**. This includes inland locations. If the location is unavailable, too imprecise, or outside the map's bounds, the map starts with all supported marine areas in view.

Select **Show your location** to request a fresh position and center the map on the blue dot at city-level zoom or closer. If the browser cannot provide a usable position, the map explains why and keeps the current view. Press **Home** while the map has keyboard focus to fit all marine areas. If you move the map or select an area before a location request finishes, the dot appears without moving the view.

Find shellfish in **Search species**. Crab and spot shrimp rules follow the selected marine area. Clam, oyster and mussel details show general public-beach limits and link to the beach lookup and the state's shellfish safety map. Razor clam details link to the confirmed dig schedule.

The top bar shows **WDFW regulation updated** followed by the date of the displayed rules. The statewide snapshot covers all 16 WDFW marine areas, including 2-1, 2-2, 8-1 and 8-2. Zoom in when neighboring labels are close. Expanded species cards show supplied season details, limits and pier or subarea exceptions. The dated snapshot retains the latest validated publication’s reported statuses and limits on subsequent days, without repeated archive warnings; the top bar date is the only freshness indicator and does not independently verify present permission. A failed or invalid snapshot remains unavailable. Shellfish cards keep links to the beach lookup or confirmed digs and the health department’s safety map. For area-by-area results, the top bar shows a time only when all displayed areas report the same WDFW sync time. The map legend lists only rule statuses. Species without a result have no status badge. The rule sheet and detail omit coverage summaries and timestamps.

## States to review

Keep the selected code visible over busy tiles. Treat a missing tile as a map problem, never as an area without rules. The target design should offer a text lookup and a warning when tiles fail. Test failed tiles and pinch gestures on devices before accepting native support.

Preview includes a collapsed rule summary and a **Fish it** action that opens the [local fishing history](../trip-history/UX.md) for the selected area and species. The status badge now uses the same swatch color as the map legend. A sample view is explicitly requested by the user, not an API failure fallback.
