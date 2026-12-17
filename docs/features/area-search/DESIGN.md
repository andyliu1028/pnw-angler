# Area search engineering design

[Requirements](PRD.md) · [UX](UX.md) · [Design](DESIGN.md) · [Tests](TEST-PLAN.md) · [Index](../../README.md)

## Query path

[App](../../../apps/mobile/App.tsx) keeps the two inputs in separate state and reuses a labeled search field. [Search logic](../../../apps/mobile/src/mobileViewModel.ts) trims input and recognizes area-number aliases before consulting the general name search. Numeric lookup uses equality so 1 cannot match 10 or 11. A result passes its ID to Detail.

## Trade-offs

Local filtering is deterministic and avoids sending place queries to a service. It does not cover locations missing from fixtures. If a remote index is introduced, specify cancellation, privacy and offline behavior before replacing the local lookup. A regression can be isolated by restoring the previous preset controls.
