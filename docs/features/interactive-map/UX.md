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

The web map marks approximate WDFW landmark locations for the selected marine area and shows their names as you zoom in. Open **WDFW boundary markers** in the area rules panel to read the names at any zoom and open the official boundary definition.

Tap an area label or polygon on the map to switch marine areas. The area sheet stays focused on the selected area. Select a species card to expand its rule details in place. Select it again to collapse the details. Search filters species.

When the browser shares a location near the map's coverage, the map starts zoomed in around it. Otherwise the map starts with all supported marine areas in view. Use **Reset map** to return to that overview. Select a marine area on the map to see its rules.

Find shellfish in species search or **More Species**. Crab and spot shrimp rules follow the selected marine area. Clam, oyster and mussel details show general public-beach limits and link to the beach lookup and the state's shellfish safety map. Razor clam details link to the confirmed dig schedule.

The page shows **WDFW snapshot** and its date above the map when Preview uses the bundled rules. The statewide snapshot covers all 16 WDFW marine areas, including 2-1, 2-2, 8-1 and 8-2. Use Reset map to fit the coast and inland waters, or zoom in when neighboring labels are close. Expanded species cards show supplied season details, limits and pier or subarea exceptions. When the provider reports a WDFW sync time for all displayed areas, the page shows **Synced on** with that time in Pacific time. The map legend lists only rule statuses. Species without a result have no status badge. The rule sheet and detail omit coverage summaries and timestamps.

## States to review

Keep the selected code visible over busy tiles. Treat a missing tile as a map problem, never as an area without rules. The target design should offer a text lookup and a warning when tiles fail. Test failed tiles and pinch gestures on devices before accepting native support.
