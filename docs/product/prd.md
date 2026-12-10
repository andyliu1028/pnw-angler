# PNW Angler — Product requirements

Version: 0.1 | Date: 2026-12-03 | Status: initial baseline proposed for review

## Problem and audience
Regulations vary by location, species, date, gear and emergency orders. Anglers need a fast, trustworthy answer before and during a trip, including limited connectivity. See [personas](user-personas.md) and [journeys](user-journeys.md).

## Scope
M1 is a mock-data mobile prototype. M2 validates Washington marine boundaries (MA1–13 including official subdivisions where applicable). M3–M6 real-data beta targets MA9/10/11 salmon and lingcod only, subject to verified source coverage; other areas/species must show unsupported rather than an inferred answer. Expand only after the beta gate. Existing demo overlays are illustrative, not legal advice.

## Requirements
| ID | Priority | Requirement and acceptance outcome |
|---|---|---|
| PRD-MAP-001 | P0 | Map starts without selected area; tap selects and highlights polygon, shows details; empty map tap dismisses; pan/zoom/resize preserves alignment; overlays independently toggle; controls do not clear selection. |
| PRD-MAP-002 | P0 | Display validated boundaries with provenance; opt-in GPS identifies area only when reliable; show uncertainty near boundaries and allow manual selection. No location permission required for manual lookup. |
| PRD-RULE-001 | P0 | Given area, local date/time, species and relevant catch conditions, distinguish targeting permission from retention permission; show applicable limits, size, gear, hatchery and exceptions; request missing inputs or show conditional/unknown. |
| PRD-RULE-002 | P0 | Apply effective emergency changes over baseline within their actual scope; resolve precedence explicitly; unresolved conflicts yield unknown. |
| PRD-DATA-001 | P0 | Every real answer includes official source link, applicable rule references, dataset version, verification/freshness information and unofficial-app disclosure. Mock data visibly identified; unsupported areas/species never imply permission. |
| PRD-SYNC-001 | P0 | Cache verified datasets locally; show last successful check and stale/unverified status when offline or update fails. Never imply stale data is current. Validate integrity and schema before atomic replacement; preserve last valid dataset and support rollback. |
| PRD-SEARCH-001 | P0 | Find supported area/species/date without GPS; results clearly distinguish supported and unsupported coverage. Today defaults to Washington local date; user can change date. |
| PRD-UX-001 | P0 | Core flows work on iOS and Android, readable outdoors, accessible labels and non-color status indicators; loading, permission denial, empty and error states tested. Web demo stays functional as reference. |
| PRD-FAV-001 | P1 | Save/remove favorite areas; persist locally across restart and offline. |
| PRD-ALERT-001 | P1 | Watch area/species changes; show effective date, source and what changed; distinguish notification delivery from verified data freshness. Push opt-in. |
| PRD-FEEDBACK-001 | P1 | Report incorrect rules and request features; capture minimal app/dataset/rule context, optional contact; submission failure retains draft; triage severe correctness issues first. |
| PRD-TRIP-001 | Future | Plan fishing opportunities by location and date with explicit coverage and uncertainty; not a guarantee of future openings. |
| PRD-MARINE-001 | Future | Display source-backed weather/tide/current/wave information, timestamps and availability; not a navigation or safety guarantee. |
| PRD-LAUNCH-001 | Future | Show boat launches and verified access/facilities with source/freshness. |
| PRD-LOG-001 | Future | Private, optional personal catch log; no claim of official reporting. |
| PRD-LICENSE-001 | Future | Link to official WDFW licensing; never request WILD credentials or present an unofficial copy as valid proof. |
| PRD-ID-001 | Future | Optional species identification assistance with uncertainty; never use a guess as the sole basis for retention advice. |
| PRD-COMMUNITY-001 | Future | Optional community reports clearly distinct from official rules; moderation and privacy design required before implementation. |

P0/P1 here denote product release priority, not incident severity. P0 core capabilities are real-data beta prerequisites; P1 is planned engagement/feedback scope, with rule reporting required for beta. See [roadmap](../../ROADMAP.md) and [catalog](feature-catalog.md).

## Trust, privacy and release gates
- Use authoritative WDFW sources for regulations and validated geographic data. Verify redistribution terms and legal boundary descriptions before publishing. NOAA and other appropriate authorities may supply marine conditions.
- No unsupported positive legal determination; stale, ambiguous or missing evidence must be explicit. Do not treat an area overlay as a complete rule answer.
- Precise location is opt-in, prefer on-device processing; do not include exact fishing spots in telemetry/feedback without explicit consent. No credentials in logs; minimize data retention.
- All covered requirements have acceptance tests, negative cases and full regression validation. Real rule answers must pass independent source-backed golden fixtures. Beta needs real-device tests, data freshness monitoring, rollback drill and feedback intake.
- [Success metrics](success-metrics.md) defines proposed targets; no production metrics yet.

## Open decisions
Mapping provider and offline basemap rights; authoritative source endpoints and update cadence; how to validate complex subareas and catch limits; whether and when to add accounts, monetization and community. Resolve in scoped specs/ADRs before dependent work.

## Change control
Stable IDs are never reused. Major feature changes require a dedicated product spec, PRD/catalog updates where contract changes, a linked execution plan and tests; follow [product gate](../engineering/product-documentation-gate.md). Proposed requirements are not evidence of implementation.
