# Interactive map engineering design

[Requirements](PRD.md) · [UX](UX.md) · [Design](DESIGN.md) · [Tests](TEST-PLAN.md) · [Index](../../README.md)

## Data flow

[MapScreen](../../../apps/mobile/App.tsx) keeps selection and viewport in the client. [Projection helpers](../../../packages/shared/src/mapProjection.ts) convert geographic coordinates to screen pixels at the same zoom as the tiles. SVG polygons, labels and markers use that projection. A tap selects a region ID and opens the species sheet. [Rule lookup](../fishing-regulations/DESIGN.md) uses the ID rather than a guessed GPS location.

## Web Preview shoreline geometry

The local Preview fixture uses the [WDFW Marine Area Code layer](https://geodataservices.wdfw.wa.gov/arcgis/rest/services/FP_Projects/Recreational_Marine_Area/MapServer/2). The December 17, 2026 export used GeoJSON, WGS 84 (`outSR=4326`), six decimal places, and a maximum generalization offset of `0.00035` degrees. Preserve polygon parts and interior rings, keep the app's 16 Washington area codes, and compute the enclosing extent from the exported vertices. The finer geometry follows the source shoreline through inlets and around islands.

The hosted channels read the reviewed private reference-data publication. Updating the local fixture makes the new geometry available for testing before a [reference data release](../../runbooks/ci-cd.md#private-reference-data).

## Decisions and risks

Shared projection math keeps both clients consistent while the mobile interaction layer remains independent. A native map SDK would add platform integration and needs a separate evaluation. [Fixture geometry](../../../packages/shared/src/mockMarineData.ts) is suitable for interaction tests only. Replacing it requires source versioning, overlap and edge fixtures, and a safe ambiguous-boundary state. Preserve attribution. Revert geometry and its fixtures together if a selection changes unexpectedly.
