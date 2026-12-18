# Fishing trip history PRD

[Requirements](PRD.md) · [UX](UX.md) · [Design](DESIGN.md) · [Tests](TEST-PLAN.md) · [Index](../../README.md)

## User need
Record a fishing outing from the map and revisit the outing and photos. This is a private browser-local journal, not permission to fish or an official catch card.

## Acceptance criteria
- **TRIP-001** Fish it opens a trip form with selected area, species and Pacific date. Trips may be recorded regardless of current fishing status because they are historical records.
- **TRIP-002** Record optional notes, kept/released totals and bounded optional photos; support a zero-catch trip.
- **TRIP-003** Saved history (including photos) survives reload; display and allow deletion of past entries without modifying catch records.
- **TRIP-004** Retain form on save failure and explain local-only storage, including that clearing browser data removes the record. No network upload.
