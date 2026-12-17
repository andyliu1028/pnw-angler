# Engineering Plan: Mobile Map Milestone

> Historical delivery record. See the [current index](../../README.md) for live behavior and outstanding gaps.

## Goal

Build the first mobile-native PNW Angler milestone from the runnable web demo: a real Expo app with shared mock marine-area data, shared projection logic, and core mock screens for Today’s Rules, Map, Rule Detail, Search, Alerts, Catch Log, License, and Settings.

## Current state

`apps/web-demo` is a Vite React reference implementation with OSM raster tiles, drag/zoom map behavior, mock MA9/MA10/MA11 polygons, overlay toggles, and projection tests. `apps/mobile` exists as an Expo shell with a basic Today’s Rules card. Regulation ingestion, official WDFW/NOAA GeoJSON, and source-backed rule decisions are not implemented.

## Proposed design

Create a shared package for mock data and map projection helpers so the web demo and mobile app do not drift. Keep all rule/boundary content explicitly marked `demo-only` with source assumptions and last-updated metadata. Implement mobile screens with React Native primitives and local state rather than adding navigation dependencies for this milestone.

## Multi-Agent Workflow

Coordinator Agent:
- Model profile: gpt-5.5, medium
- Plan status: created for this milestone
- Notes: Scope is mock-data mobile UI and shared code extraction only; no official regulation interpretation or data ingestion.

Research Agent:
- Required? no
- Model profile: gpt-5.5, high when needed
- Artifact: not required for this milestone
- Notes: No new regulation claims or official boundary imports are introduced. WDFW/NOAA assumptions remain documented as mock/demo placeholders.

Coding Agent:
- Model profile: gpt-5.5, medium
- Scope: `packages/shared`, `apps/web-demo`, `apps/mobile`, validation/doc updates
- Notes: Preserve web-demo behavior while enabling mobile to reuse map data and projection code.

Test Agent:
- Model profile: gpt-5.5, medium
- Required validation: root lint, typecheck, test, build; shared data/projection tests; mobile screen model tests
- Notes: Tests must assert demo-only source trace metadata remains visible and each requested mobile screen is represented.

Code Review Agent:
- Model profile: gpt-5.5, high
- Review status: completed
- Findings: No blocking findings. Residual risk: mobile map uses mock polygons and OSM raster tiles only; official WDFW/NOAA GeoJSON and native emulator validation remain future milestones.

## Files/packages expected to change

- `packages/shared/`
- `apps/web-demo/src/App.tsx`
- `apps/web-demo/src/mapProjection.ts`
- `apps/web-demo/src/mapProjection.test.ts`
- `apps/web-demo/package.json`
- `apps/mobile/App.tsx`
- `apps/mobile/src/`
- `apps/mobile/package.json`
- `docs/exec-plans/completed/mobile-map-milestone.md`

## Implementation steps

1. Add `@pnw-angler/shared` with mock marine-area data, source assumptions, screen definitions, and map projection helpers.
2. Update the web demo to import shared data/projection while preserving current UI behavior.
3. Replace the mobile shell with mobile-native mock screens and a map screen faithful to the web demo’s core state model.
4. Add deterministic tests for shared data/projection and mobile screen/view-model behavior.
5. Run validation and update this plan with results and review notes.

## Tests to add or update

- Unit tests: shared projection round trips, tile URL generation, source metadata, mobile screen model.
- Component tests: deferred until a React Native testing harness is stable for Expo UI rendering.
- Integration/API tests: not applicable; no backend API in this milestone.
- Fixture/golden tests: mock data metadata checks for demo-only source trace.
- Regression tests: web-demo projection tests continue to pass through shared exports.

## Validation commands

```bash
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm test
corepack pnpm build
corepack pnpm --dir apps/mobile exec expo install --check
```

## Rollback plan

Revert the mobile app changes and shared package extraction together. The web demo can be restored by moving the projection and mock data back into `apps/web-demo/src/`.

## Open questions

- Which native map library should be used for the first emulator-backed map milestone: Mapbox or MapLibre?
- Which official WDFW/NOAA boundary source should be treated as authoritative for marine-area GeoJSON?

## Validation results

Completed locally on 2026-05-26:

- `corepack pnpm test` passed.
- `corepack pnpm typecheck` passed.
- `corepack pnpm lint` passed.
- `corepack pnpm build` passed.
- `corepack pnpm --dir apps/mobile exec expo install --check` passed.
- `http://localhost:8081/` returned 200 and rendered the mobile preview with Today, Map, and demo-only copy.
- `http://localhost:5173/` returned 200 for the preserved web demo.

## Completion notes

- Added `@pnw-angler/shared` for mock marine-area data, source-trace metadata, screen definitions, and map projection helpers.
- Updated `apps/web-demo` to reuse shared projection/data while preserving the Vite reference app.
- Replaced the mobile placeholder with an Expo React Native app shell covering Today’s Rules, Map, Rule Detail, Search, Alerts, Catch Log, License, and Settings.
- Kept all rule and boundary content marked as `demo-only`; no real regulation claim or official boundary source was introduced.
