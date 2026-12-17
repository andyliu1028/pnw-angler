# Interactive map engineering design

[Requirements](PRD.md) · [UX](UX.md) · [Design](DESIGN.md) · [Tests](TEST-PLAN.md) · [Index](../../README.md)

## Data flow

[MapScreen](../../../apps/mobile/App.tsx) keeps selection and viewport in the client. [Projection helpers](../../../packages/shared/src/mapProjection.ts) convert geographic coordinates to screen pixels at the same zoom as the tiles. SVG polygons, labels and markers use that projection. A tap selects a region ID and opens the species sheet. [Rule lookup](../fishing-regulations/DESIGN.md) uses the ID rather than a guessed GPS location.

## Decisions and risks

Shared projection math keeps both clients consistent while the mobile interaction layer remains independent. A native map SDK would add platform integration and needs a separate evaluation. [Fixture geometry](../../../packages/shared/src/mockMarineData.ts) is suitable for interaction tests only. Replacing it requires source versioning, overlap and edge fixtures, and a safe ambiguous-boundary state. Preserve attribution. Revert geometry and its fixtures together if a selection changes unexpectedly.
