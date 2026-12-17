# Mobile design system

Use the [live prototype](https://pnw-angler.129-146-236-197.sslip.io/mock/) and [Expo implementation](../../apps/mobile/App.tsx) as references. The following are review criteria. Verify them on each surface before claiming compliance.

## Navigation and components

Map opens first. Label destinations with short words. Preserve selection when moving between Search, Map and Detail. A sheet can show one area and its species without losing map context. Keep overlays dismissible and map attribution visible. Provide a text alternative to selecting a polygon.

## Color and type

Use dark ink on light cards, dark teal for navigation, and a clear accent for selected controls. Pair each status color with a text label. Keep unknown distinct from closed. Use a heading for the place, a readable summary, then source and date metadata. Let long labels wrap and support larger text.

## Interaction checks

Check a narrow phone, a wider screen and keyboard navigation. Provide accessible names, visible focus and generous touch targets. Test long place names, an open keyboard, unavailable tiles, no results and unavailable rule data. Keep the source action reachable at larger text sizes.
