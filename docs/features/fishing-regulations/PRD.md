# Fishing regulations requirements

[Requirements](PRD.md) · [UX](UX.md) · [Design](DESIGN.md) · [Tests](TEST-PLAN.md) · [Index](../../README.md)

## User need

An angler needs to distinguish a sourced restriction, an advisory and an unknown result for a specific place, date and species. A successful lookup makes the supporting source and gaps clear.

## Scope and limits

The current resolver uses a small local slice from the 2025–26 publication, which covered July 1, 2025 through June 30, 2026. It cannot establish current rules after that period. Treat this as a prototype. The full database, live emergency ingestion and statewide coverage are pending.

The web Preview has a separate bundled Washington marine snapshot based on rules for December 17, 2026. It covers all 16 WDFW marine areas, including the Area 2 and Area 8 subdivisions. It identifies exceptions for river boundaries, individual bays and the two sides of the Bonilla–Tatoosh line. The snapshot includes Chinook, coho, pink and chum salmon, Dungeness, red rock and Tanner crab, and spot shrimp. It also shows public-beach harvest rules for clams, geoduck, oysters and mussels. Beach rules include general limits and carry no area-wide opening status. Harvest requires both an open WDFW season and an open Washington Department of Health status for the specific beach and species. The snapshot date is visible in Preview. Live updates require a configured provider. The map retains the latest successfully fetched, validated publication as reported, with one visible publication timestamp; age alone does not invalidate its supplied statuses or limits.

## Acceptance criteria

- **RULE-001** Preserve provenance for a reviewed result.
- **RULE-002** Avoid affirmative guidance outside supported dates; a dated publication reports its own contents, not verified present permission.
- **RULE-003** Separate advisories from legal status.
- **RULE-004** Honor applicable emergency restrictions before base rules.
- **RULE-005** Make data freshness visible.
- **RULE-006** Preview shows a compact status, a color matching the legend, reported season/open interval and brief summary without expanding. Never interpret closure dates as opening dates, invent missing opening dates, or represent a published status as independently verified permission for today. An optional clearly labeled, explicit sample view illustrates the design independently of real regulations.
