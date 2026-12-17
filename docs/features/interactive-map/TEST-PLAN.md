# Interactive map validation

[Requirements](PRD.md) · [UX](UX.md) · [Design](DESIGN.md) · [Tests](TEST-PLAN.md) · [Index](../../README.md)

Run `corepack pnpm test` from the root. Record actual results by commit in the execution plan. A manual case below is a test instruction, not evidence of a pass.

| Requirement | Check and expected outcome | Method |
| --- | --- | --- |
| MAP-001 | At 390 × 844 check three polygons, their labels and loaded tiles. | Browser |
| MAP-002 | Check center projection, drag direction, base-layer URLs and adjacent polygon boundaries. | Unit + visual |
| MAP-003 | Tap MA11, change species and close the sheet. Confirm the same viewport and selected area. | Interaction |
| MAP-004 | Check demo metadata and confirm an unsupported species/date shows unknown. | Fixtures |
| MAP-005 | Block tile requests and verify text search and a visible warning. | Pending resilience test |

See [projection tests](../../../packages/shared/src/mapProjection.test.ts), [geometry tests](../../../packages/shared/src/mockMarineData.test.ts) and [mobile tests](../../../apps/mobile/src/mobileViewModel.test.ts). The root web release smoke test does not exercise the Expo sheet.
