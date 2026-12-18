# Fishing trip history PRD

[Requirements](PRD.md) · [UX](UX.md) · [Design](DESIGN.md) · [Tests](TEST-PLAN.md) · [Index](../../README.md)

## User need
Record fishing outings and revisit their notes and photos in a private journal saved in the browser. Use WDFW's official catch card and current regulations for reporting and fishing decisions.

## Acceptance criteria
- **TRIP-001** **New trip** in Catch opens a form with the selected area, species, and Pacific date. Trip logging is available regardless of current fishing status.
- **TRIP-002** Record optional notes, kept/released totals and bounded optional photos; support a zero-catch trip.
- **TRIP-003** Saved history (including photos) survives reload; display and allow deletion of past entries without modifying catch records.
- **TRIP-004** Retain form on save failure and explain local-only storage, including that clearing browser data removes the record. No network upload.
