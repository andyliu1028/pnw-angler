# Fishing regulations requirements

[Requirements](PRD.md) · [UX](UX.md) · [Design](DESIGN.md) · [Tests](TEST-PLAN.md) · [Index](../../README.md)

## User need

An angler needs to distinguish a sourced restriction, an advisory and an unknown result for a specific place, date and species. A successful lookup makes the supporting source and gaps clear.

## Scope and limits

The current resolver uses a small local slice from the 2025–26 publication, which covered July 1, 2025 through June 30, 2026. It cannot establish current rules after that period. Treat this as a prototype. The full database, live emergency ingestion and statewide coverage are pending.

The web Preview has a separate bundled Puget Sound snapshot based on rules for December 17, 2026. It covers Marine Areas 7 through 13, including both Area 8 subdivisions. It demonstrates general rules and selected exceptions for Chinook, coho, pink and chum salmon, Dungeness crab and spot shrimp. The snapshot date is visible in Preview. Live updates require a configured provider.

## Acceptance criteria

- **RULE-001** Preserve provenance for a reviewed result.
- **RULE-002** Avoid affirmative guidance outside supported dates.
- **RULE-003** Separate advisories from legal status.
- **RULE-004** Honor applicable emergency restrictions before base rules.
- **RULE-005** Make data freshness visible.
