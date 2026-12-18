# Engineering Plan: Regulations Data Store

[Requirements](../../features/fishing-regulations/PRD.md) · [Engineering design](../../features/fishing-regulations/DESIGN.md) · [Coverage](../../features/fishing-regulations/TEST-PLAN.md)

## Goal

Create the first source-traceable data model and query layer for Washington fishing regulations, starting from the downloaded 2025-2026 pamphlet PDF and mock reviewed data for both marine and freshwater rules.

## Current state

The app has mock MA9/MA10/MA11 map geometry in `@pnw-angler/shared`. The downloaded PDF is stored at `docs/research/sources/25WAFW_LR9.pdf`.

The first reviewed regulation slice now exists in `@pnw-angler/regulations`. It covers source-traceable MA9/MA10/MA11 marine-area rules from the Washington 2025-2026 pamphlet for common bottomfish/food-fish categories, steelhead/sturgeon CRC metadata, Pacific halibut status, salmon date windows, and the MA10 fish consumption advisory. The mobile app reads this resolver output for Map selection, Rule Detail, Search, Alerts, and Settings.

Still not implemented: full pamphlet ingestion, freshwater fixtures, live emergency-rule fetching, backend API storage, mobile delta sync, official boundary geometry import, and species images.

## Washington web Preview snapshot

The December 17, 2026 snapshot covers all 16 areas in the [WDFW marine area catalog](https://wdfw.wa.gov/fishing/locations/marine-areas). Salmon sources include the permanent [Puget Sound and Strait rule](https://app.leg.wa.gov/wac/default.aspx?cite=220-313-060), [harbor and bay rule](https://app.leg.wa.gov/wac/default.aspx?cite=220-313-070), [Pacific Ocean rule](https://app.leg.wa.gov/wac/default.aspx?cite=220-313-075), and [size rule](https://app.leg.wa.gov/wac/default.aspx?cite=220-313-010). Shellfish sources include [WDFW crab seasons](https://wdfw.wa.gov/fishing/shellfishing-regulations/crab), the [winter crab order](https://lawfilesext.leg.wa.gov/law/wsr/2026/21/26-21-018.htm), the [permanent shrimp rule](https://app.leg.wa.gov/wac/default.aspx?cite=220-330-070), and [WDFW shrimp seasons](https://wdfw.wa.gov/fishing/shellfishing-regulations/shrimp/areas).

Check the [emergency rule list](https://wdfw.wa.gov/fishing/regulations/emergency-rules) when updating the snapshot. The December records leave shellfish status and limits blank in Willapa Bay and Grays Harbor because the shellfish listings and the wording of the emergency closures conflict.

Preview simplifies polygons from the [WDFW Marine Area Code layer](https://geodataservices.wdfw.wa.gov/arcgis/rest/services/FP_Projects/Recreational_Marine_Area/MapServer/2). Check desktop and mobile map selection, the Area 4 shrimp split, and the Area 12 crab and Area 13 salmon limits. Verify the snapshot stays out of the Stable bundle.

## Proposed design

Use the design in `docs/architecture/regulations-data-store.md`: canonical PostgreSQL/PostGIS-oriented entities, TypeScript schema types first, source-document/source-location traceability, normalized waterbodies/areas/species/rules, versioned marine and freshwater boundaries, emergency-rule overrides, future-ready licensing/CRC/advisory/shellfish/protected-species fields, deterministic read models for app queries, map-selection Today responses, and server-managed sync manifests/deltas for mobile local cache updates.

## Multi-Agent Workflow

Coordinator Agent:
- Model profile: gpt-5.5, high
- Plan status: created
- Notes: This is regulation-sensitive work. The first slice must preserve source traceability and return unknown rather than overconfident answers.

Research Agent:
- Required? yes
- Model profile: gpt-5.5, high
- Artifact: `docs/architecture/regulations-data-store.md`
- Notes: PDF downloaded and sampled. WDFW emergency-rule source identified at `https://wdfw.wa.gov/fishing/regulations/emergency-rules` with advanced search filters for effective dates, rule category, freshwater/saltwater species group, marine area, river, county, lake, shellfish, and razor clam area.

Coding Agent:
- Model profile: gpt-5.5, high
- Scope: schema types, waterbody types, boundary version types, future regulation dimensions, map-selection read model, mock reviewed seed data, resolver, parser spike, sync manifest/delta types, tests
- Notes: Do not parse PDF text into trusted rules without review status and citations.

Test Agent:
- Model profile: gpt-5.5, high
- Required validation: unit tests for resolver, fixture tests for source trace, emergency precedence, unknown fallback
- Notes: Add fixtures before connecting mobile UI to resolved rules.

Code Review Agent:
- Model profile: gpt-5.5, high
- Review status: manual final pass completed for first local slice
- Findings: The first slice intentionally returns `unknown` when no reviewed source-backed rule exists for the selected date/species. React Native Web emits development warnings about responder props from dependency internals; the loaded browser page did not report page console errors.

## Files/packages expected to change

- `docs/architecture/regulations-data-store.md`
- `docs/research/sources/25WAFW_LR9.pdf`
- `packages/shared/src/` or a new `packages/regulations/`
- `apps/mobile/src/`
- `docs/features/fishing-regulations/TEST-PLAN.md`

## Implementation steps

1. Done: add TypeScript schema types for source documents, source locations, areas, species, species media placeholders, area-species rules, rule conditions, gear restrictions, license requirements, catch record requirements, health advisories, exceptions, emergency rules, resolved rules, and map-selection responses.
2. Done: add reviewed marine fixtures for MA9/MA10/MA11 from pamphlet pages 125, 126, and 129 with source locations and reviewed confidence.
3. Done: implement a pure resolver: date + marine area + species -> resolved status, limit, retention rule, gear requirements, licensing/CRC requirements, health advisories, source citations, confidence, and last updated.
4. Done: add unknown fallback behavior when no reviewed rule exists.
5. Done: add emergency-rule override fields and resolver precedence hooks with an empty fixture set; live emergency ingestion remains deferred.
6. Deferred: add species-group inheritance behavior and protected/prohibited species override behavior.
7. Deferred: add versioned boundary fixture behavior using synthetic reviewed geometries before official boundary parsing.
8. Deferred: add an emergency-rule fetcher spike for the WDFW search endpoint and detail pages, storing raw source traces before trusting parsed fields.
9. Deferred: add sync manifest and sync change schema types for backend-to-mobile deltas, including marine boundary and freshwater reach deltas.
10. In progress: add local-cache read model interfaces through resolver output; backend and persisted mobile cache remain deferred.
11. Deferred: add a parser spike that extracts PDF page text and page numbers into raw source-location JSON only.
12. Done: connect mobile screens to the resolver read model after tests pass, starting with map selection -> Today rules for all species.

## Tests to add or update

- Unit tests: schema guards, resolver date matching, search normalization.
- Component tests: mobile result rendering once resolver output is connected.
- Integration/API tests: deferred until backend service exists.
- Fixture/golden tests: MA10 salmon today, freshwater lake trout, freshwater river reach salmon/steelhead, closed species, unknown species, emergency override.
- Map-selection tests: selecting a marine area, river reach, and lake returns all applicable species rows for the selected date.
- Precedence tests: overlapping closure zone beats broader marine/freshwater area; emergency rule beats base pamphlet rule.
- Gear tests: barbless hooks, bait prohibition, selective gear, night closure, motor/floating-device restrictions, and descending-device requirements are preserved in app-facing output.
- Regression tests: no resolved answer may omit source trace, confidence, or last-updated metadata.
- Source tests: WDFW emergency-rule detail parsing must preserve title, URL, effective date text, species affected text, location text, rule text, and raw source checksum.
- Sync tests: manifest deltas must be ordered, idempotent, checksum-backed, and able to force full sync when a cursor is unsupported.
- Boundary tests: reviewed geometries must include source trace, version, coordinate system, checksum, display/hit-test flags, and textual-only fallback behavior.
- Freshwater tests: reach-specific rules must not be applied to an entire river unless explicitly sourced.
- Cache tests: app-facing cached results expose dataset version, cache freshness, and last successful sync timestamp; expired cache cannot produce a confident answer.
- Future-field tests: license/CRC requirements, health advisories, species group inheritance, protected/prohibited species overrides, and shellfish-specific method/tool/count/weight fields survive schema validation and resolver output.

## Validation commands

```bash
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm test
corepack pnpm build
```

Latest validation:

- `corepack pnpm --filter @pnw-angler/mobile test`
- `corepack pnpm --filter @pnw-angler/mobile typecheck`
- `corepack pnpm --filter @pnw-angler/regulations test`
- `corepack pnpm lint`
- `corepack pnpm test`
- `corepack pnpm typecheck`
- `corepack pnpm build`
- `corepack pnpm --dir apps/mobile exec expo install --check`
- Expo web preview verified at `http://localhost:8081/`

## Rollback plan

Keep the current mock mobile app and shared data intact. If schema/resolver work fails, remove the new package or resolver module without changing the mobile demo screens.

## Open questions

- Should live emergency-rule ingestion scrape the Drupal HTML search/detail pages directly, or should we first look for an official JSON feed/API behind the search page?
- Which source should provide species images and licenses?
- Should canonical storage start as Postgres migrations now, or TypeScript schemas plus JSON fixtures until the backend API package exists?
