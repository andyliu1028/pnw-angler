# Feature Brief: Interactive Map POC

> Historical delivery record. See the [current index](../../README.md) for live behavior and outstanding gaps.

## Status

Prototype delivered. See the [map requirements](../../features/interactive-map/PRD.md) for current scope.

## Problem statement

Users need to browse a real map, see marine-area boundaries, select an area, and optionally turn fishery overlays on/off.

## User impact

High. The map is the primary way users understand where they are fishing.

## Priority

P1

## Acceptance criteria

- [ ] Map renders without crashing.
- [ ] Map shows marine-area boundaries by default.
- [ ] No area is selected by default.
- [ ] User can drag the map with mouse/finger.
- [ ] User can zoom with buttons.
- [ ] User can zoom with mouse wheel.
- [ ] User can select MA9/MA10/MA11.
- [ ] Selected area highlights the full polygon.
- [ ] Details card appears only after area selection.
- [ ] Tapping empty map space dismisses details.
- [ ] Fishery overlays can be toggled on/off.
- [ ] Boundaries stay aligned after zoom/pan.

## Tests to add

- Render test for map screen.
- Default state test: no selected area and no details card.
- Interaction test: selecting MA10 shows details and selected styling.
- Interaction test: empty map click closes details.
- Interaction test: overlay toggle on/off.
- Interaction test: zoom buttons update zoom state.
- Interaction test: wheel event updates zoom state.
- Interaction test: drag updates map center.

## Regression risks

- Pointer events for dragging can conflict with polygon selection.
- Zoom controls can accidentally trigger map click dismissal.
- Boundary projection can drift if viewport size is hard-coded.

## Release note

Map prototype supports drag, zoom, marine-area selection, and optional fishery overlays.
