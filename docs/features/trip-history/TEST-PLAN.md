# Fishing trip history TEST-PLAN

[Requirements](PRD.md) · [UX](UX.md) · [Design](DESIGN.md) · [Tests](TEST-PLAN.md) · [Index](../../README.md)

| Requirement | Check |
| --- | --- |
| TRIP-001 | On mobile, select an area and species on Map, then open **Catch** and choose **New trip**. Check the prefilled area, species, and Pacific date. |
| TRIP-002 | Add a photo, enter counts, note and save; record a zero-catch trip. |
| TRIP-003 | Reload, revisit Catch, verify photo and notes, delete and ensure older Catch records still exist. |
| TRIP-004 | Inject storage failure, confirm user-visible error and retain form; verify no upload. |

Run `corepack pnpm preview:e2e`. Record actual evidence in the execution plan.
