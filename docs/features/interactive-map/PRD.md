# Interactive map requirements

[Requirements](PRD.md) · [UX](UX.md) · [Design](DESIGN.md) · [Tests](TEST-PLAN.md) · [Index](../../README.md)

## User need

An angler near Puget Sound wants to identify a likely marine area and check the source before relying on a rule. Success means they can open a named area, inspect a species and return to the same map without mistaking a demo polygon for a legal boundary.

## Scope and limits

The mobile prototype shows approximate areas 9, 10 and 11. Official boundary ingestion, GPS enforcement and a complete emergency feed remain out of scope. The [reference map](https://pnw-angler.129-146-236-197.sslip.io/) has different controls.

## Acceptance criteria

- **MAP-001** Render labeled areas 9, 10 and 11 on the initial map.
- **MAP-002** Keep overlays aligned while moving the viewport.
- **MAP-003** Open the selected area and dismiss without losing context.
- **MAP-004** Retain source uncertainty when displaying a selection.
- **MAP-005** Keep lookup usable when tiles fail.
