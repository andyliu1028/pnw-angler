# Interactive map experience

[Requirements](PRD.md) · [UX](UX.md) · [Design](DESIGN.md) · [Tests](TEST-PLAN.md) · [Index](../../README.md)

[Open the phone prototype](https://pnw-angler.129-146-236-197.sslip.io/mock/) · [Design system](../../design-system/README.md)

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

## States to review

Keep the selected code visible over busy tiles. Treat a missing tile as a map problem, never as an area without rules. The target design should offer a text lookup and a warning when tiles fail. Test failed tiles and pinch gestures on devices before accepting native support.
