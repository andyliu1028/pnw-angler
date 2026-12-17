# PNW Angler Mobile and Backend Service Specification

Status: Draft v1. Start with the [documentation index](docs/README.md) for feature designs and shipped status. This document defines cross-feature contracts and target behavior.

Purpose: Define the mobile application, backend service, data synchronization, and regulation-answering contract for PNW Angler.

## Normative Language

The key words `MUST`, `MUST NOT`, `REQUIRED`, `SHOULD`, `SHOULD NOT`, `RECOMMENDED`, `MAY`, and `OPTIONAL` in this document are to be interpreted as described in RFC 2119.

`Implementation-defined` means the behavior is part of the implementation contract, but this specification does not prescribe one universal policy. Implementations MUST document the selected behavior.

## 1. Problem Statement

PNW Angler helps anglers understand Washington fishing regulations by converting source-backed regulation data into clear mobile answers.

The service solves five product and operational problems:

- It lets a user select a marine area, river, lake, reach, or closure zone on a map and see the current rules for that place.
- It answers date-specific questions about species status, retention rules, limits, gear restrictions, catch record requirements, advisories, and emergency rules.
- It preserves source traceability so every confident rule answer can be traced to WDFW, NOAA, DOH, or another reviewed source.
- It keeps the mobile app usable from a local cache while allowing the backend to publish annual updates and smaller emergency-rule deltas.
- It separates regulation ingestion/review from mobile display so the mobile app does not scrape, parse, or infer legal rules on device.

Important boundary:

- PNW Angler is not an official WDFW application.
- The backend prepares reviewed regulation datasets and sync packages.
- The mobile app displays and locally queries server-produced data.
- A confident open, retainable, or limit-bearing answer MUST NOT be shown unless the resolved answer has source traceability, confidence metadata, and dataset version metadata.
- When data is missing, stale, unsupported, or unreviewed, the app MUST return an `unknown` or warning state instead of guessing.

## 2. Goals and Non-Goals

### 2.1 Goals

- Provide a mobile-native iOS and Android app using Expo and React Native.
- Support the core mobile screens: Map, Rule Detail, Search, Regulations, Alerts, Catch Log, License, and Settings.
- Support marine areas, freshwater rivers, freshwater lakes, river reaches, lake zones, shellfish areas, closure zones, and future special management areas.
- Support map selection as the primary discovery path.
- Support search by species, marine area, river, lake, county, and waterbody alias.
- Resolve rules by date, selected area, species, boundary overlap, and emergency-rule precedence.
- Preserve source document, source location, page/section, URL, raw text, review status, confidence, last-updated timestamp, and dataset version for every rule answer.
- Support annual base-rule updates and smaller backend-driven delta syncs.
- Support mobile local cache freshness, manual refresh, app-start refresh, and periodic refresh.
- Support future species images, license requirements, catch record card requirements, health advisories, protected/prohibited species, shellfish and seaweed rules, and freshwater textual-boundary handling.
- Provide deterministic tests for rule resolution, source traceability, cache behavior, map selection, and API contracts.

### 2.2 Non-Goals

- Claiming official WDFW status.
- Letting the mobile app parse PDFs, scrape WDFW pages, or infer legal rules directly.
- Returning legal advice or replacing official regulations.
- AI-only ingestion without human or deterministic review gates.
- Full real-time license integration for the MVP.
- Social networking, leaderboards, or public catch sharing for the MVP.
- Fully automated conversion of every textual freshwater boundary into geometry without review.

## 3. System Overview

### 3.1 Main Components

1. `Mobile App`
   - Runs on iOS, Android, and web preview during development.
   - Stores server-published datasets in a local cache.
   - Resolves common user queries from local read models.
   - Shows confidence, dataset version, cache status, and source links.

2. `Backend API`
   - Serves app bootstrap data, sync manifests, deltas, rule query endpoints, source metadata, species media metadata, feedback submission, and health/status endpoints.
   - Does not expose unreviewed parser output as confident rules.

3. `Rules Engine`
   - Resolves base rules, emergency overrides, overlapping boundaries, species-group inheritance, protected/prohibited species overrides, and unknown fallbacks.
   - MUST be deterministic and testable outside of the mobile UI.

4. `Regulation Data Store`
   - Canonical PostgreSQL/PostGIS-oriented store for sources, datasets, species, areas, boundaries, rules, advisories, emergency rules, and sync changes.
   - Mobile cache MAY use SQLite or another platform storage layer, but the logical model MUST preserve the same identifiers and metadata.

5. `Ingestion and Review Pipeline`
   - Downloads and fingerprints source documents.
   - Extracts raw text, page locations, tables, and geometry candidates.
   - Produces reviewed normalized records only after validation.

6. `Admin and Validation Tools`
   - Support source review, parser diffs, emergency-rule review, boundary review, fixture generation, and release approval.
   - MAY start as scripts and checked-in fixtures before a full admin console exists.

7. `Observability`
   - Emits structured logs and metrics for sync publishing, emergency-rule ingestion, API requests, resolver decisions, cache freshness, and data-quality gates.

### 3.2 Architecture

```text
-------------------------+
| WDFW / NOAA / DOH      |
| Source Documents       |
+-----------+-------------+
            |
            v
+-------------------------+       +-------------------------+
| Ingestion + Review      +------>+ Source Trace Store      |
| Pipeline                |       | Raw + normalized data   |
+-----------+-------------+       +-----------+-------------+
            |                                 |
            v                                 v
+-------------------------+       +-------------------------+
| Rules Engine            +<------+ PostgreSQL + PostGIS    |
| Read Model Builder      |       | Canonical Data Store    |
+-----------+-------------+       +-----------+-------------+
            |                                 |
            v                                 v
+-------------------------+       +-------------------------+
| Sync Manifest + Delta   +------>+ Backend API             |
| Publisher               |       | Query + Sync + Feedback |
+-----------+-------------+       +-----------+-------------+
                                              |
                                              v
                                  +-------------------------+
                                  | Mobile App Local Cache  |
                                  | Map + Regulations UX    |
                                  +-------------------------+
```

### 3.3 External Dependencies

- WDFW annual pamphlet, emergency-rule pages, WAC references, and official geospatial sources when available.
- NOAA sources when relevant to marine boundaries or federal seasons.
- Washington Department of Health fish consumption advisories when relevant.
- Species imagery source with license/attribution metadata.
- Map tile provider and geospatial SDK chosen by implementation.
- Push notification provider if watch alerts are implemented.

## 4. Core Domain Model

### 4.1 Source Trace

`SourceDocument` represents an authoritative or reviewed source.

Fields:

- `id`
- `source_type`: `pamphlet_pdf`, `emergency_rule`, `wac`, `noaa`, `doh_advisory`, `manual_review`
- `title`
- `url`
- `local_path`
- `effective_start`
- `effective_end`
- `published_at`
- `last_retrieved_at`
- `checksum_sha256`
- `version_label`

`SourceLocation` identifies where a normalized fact came from.

Fields:

- `id`
- `source_document_id`
- `page_number`
- `printed_page`
- `section_label`
- `table_label`
- `bbox_json`
- `raw_text`
- `checksum_sha256`

Rules:

- Every confident user-facing regulation answer MUST include at least one source location.
- Raw source text MUST be retained for audit and regression tests.
- If a rule is manually corrected, the correction MUST point to both the source material and the manual review record.

### 4.2 Dataset Versioning

`Dataset` groups a regulatory period, such as Washington 2025-2026 fishing rules.

Fields:

- `id`
- `dataset_key`
- `jurisdiction`
- `effective_start`
- `effective_end`
- `status`: `draft`, `published`, `superseded`
- `base_source_document_id`
- `created_at`
- `published_at`

`DatasetVersion` identifies a published syncable state.

Fields:

- `id`
- `dataset_id`
- `version_number`
- `version_label`
- `change_reason`: `annual_base_rules`, `emergency_rule_delta`, `manual_correction`, `boundary_update`, `species_media_update`
- `created_at`
- `published_at`
- `supersedes_version_id`
- `manifest_checksum`
- `min_supported_app_version`

Rules:

- The mobile app MUST display the active dataset version near rule answers.
- The backend MUST keep enough metadata for the app to determine whether a cached dataset is fresh, stale, expired, or unsupported.
- The backend MAY force full sync when a client cursor is too old, invalid, or incompatible.

### 4.3 Geography

`Area` represents a selectable regulation geography.

Fields:

- `id`
- `area_type`: `marine_area`, `freshwater_region`, `river`, `river_reach`, `lake`, `lake_zone`, `shellfish_area`, `closure_zone`
- `code`
- `name`
- `description`
- `parent_area_id`
- `county`
- `waterbody_id`
- `selection_priority`
- `contains_rules`
- `requires_manual_boundary_confirmation`

`AreaBoundaryVersion` represents map geometry or textual boundary data.

Fields:

- `id`
- `area_id`
- `version_label`
- `effective_start`
- `effective_end`
- `source_document_id`
- `source_location_id`
- `geometry`
- `geometry_format`: `postgis`, `geojson`
- `coordinate_system`
- `boundary_text`
- `boundary_kind`: `polygon`, `line`, `point_buffer`, `river_reach`, `lake_zone`, `textual_description`
- `review_status`: `machine_extracted`, `reviewed`, `source_verified`
- `is_map_displayable`
- `is_hit_testable`
- `official_graphic_asset_id`
- `official_graphic_url`
- `official_graphic_source_location_id`
- `official_graphic_alt_text`
- `checksum`

Rules:

- Marine boundaries SHOULD be stored as reviewed polygons when official coordinates or official GIS data are available.
- Reviewed selectable marine areas SHOULD NOT overlap. If official source geometry contains overlap or ambiguity, the implementation MUST define explicit `selection_priority` and expose the chosen feature in resolver/debug metadata.
- Freshwater textual reaches MUST preserve the original text even when normalized geometry exists.
- Textual-only boundaries MUST be stored with `geometry = null`, `is_map_displayable = false`, and `is_hit_testable = false` until reviewed geometry exists.
- Map hit testing MUST be deterministic and MUST prefer more specific overlapping areas using `selection_priority`; closure zones and special reaches beat broader parent areas.
- Users MUST be able to select a map feature by tapping anywhere inside its visible hit-testable polygon, not only its label, marker, or centroid.
- Map selections SHOULD render the official source graphic for the selected marine area in-app when one exists, with alt text, source URL, source location, and a link to the official regulation page.

### 4.4 Species

`Species` represents a fish, shellfish, seaweed, or rule category.

Fields:

- `id`
- `common_name`
- `scientific_name`
- `aliases`
- `category`
- `species_group_ids`
- `protected_status`: `none`, `prohibited`, `protected`, `advisory_only`
- `image_status`
- `image_url`
- `image_credit`
- `image_license`
- `source_document_id`

Rules:

- Species images MUST include attribution and license metadata before display.
- Species groups MAY be used for broad rules, but final resolved output MUST identify whether the answer came from a species-specific rule or an inherited group rule.
- Protected or prohibited species overrides MUST take precedence over broader open rules.

### 4.5 Rules

`AreaSpeciesRule` represents a base rule for an area and species or species group.

Fields:

- `id`
- `dataset_version_id`
- `area_id`
- `species_id`
- `species_group_id`
- `status`: `open`, `closed`, `restricted`, `catch_and_release`, `unknown`
- `effective_start`
- `effective_end`
- `weekday_condition`
- `time_condition`
- `limit`
- `possession_limit`
- `annual_limit`
- `size_rule`
- `retention_rule`
- `release_rule`
- `gear_restrictions`
- `catch_record_requirement`
- `license_requirements`
- `health_advisory_ids`
- `source_location_ids`
- `confidence`
- `review_status`

Rules:

- Emergency rules MUST override base pamphlet rules when their area, species, and date conditions match.
- More specific areas MUST override broader areas.
- More restrictive statuses SHOULD be selected when equally specific overlapping rules apply and no explicit precedence record exists.
- The resolver MUST return `unknown` when required source-backed data is unavailable.
- Rule summaries MUST prefer clarity, but detailed source text MUST remain available.

### 4.6 Emergency Rules

`EmergencyRule` represents a temporary source-backed override.

Fields:

- `id`
- `title`
- `source_url`
- `source_location_id`
- `action`
- `effective_start`
- `effective_end`
- `species_affected_text`
- `location_text`
- `rule_text`
- `reason_text`
- `area_ids`
- `species_ids`
- `review_status`
- `confidence`
- `raw_checksum`

Rules:

- Emergency rules MUST preserve raw title, URL, effective date text, species affected text, location text, rule text, reason text, contact text, and retrieval timestamp.
- Emergency-rule parsing MAY produce draft records, but draft records MUST NOT produce confident mobile answers.
- If an emergency rule cannot be normalized to a map area safely, the backend SHOULD store it as an alert with textual location and `requires_manual_boundary_confirmation = true`.

### 4.7 Resolved Rule Output

`ResolvedSpeciesRule` is the app-facing output for one area/species/date.

Fields:

- `query_date`
- `area`
- `species`
- `status`
- `date_range_label`
- `limit`
- `possession_limit`
- `annual_limit`
- `size_rule`
- `retention_rule`
- `release_rule`
- `gear`
- `catch_record_requirement`
- `license_requirements`
- `health_advisories`
- `emergency_override`
- `source_locations`
- `confidence`
- `last_updated`
- `dataset_version`
- `cache_status`

Rules:

- `source_locations` MUST be non-empty when `confidence` is `reviewed` or `source_verified`.
- `confidence = unknown` MUST NOT include retainable or limit-bearing claims.
- `last_updated`, `dataset_version`, and `cache_status` MUST be visible or reachable from every rule screen.

### 4.8 Regulation Publication Content

`RegulationPublication` represents a browsable source publication, such as the Washington fishing eRegulations content or annual pamphlet.

Fields:

- `id`
- `dataset_version_id`
- `title`
- `jurisdiction`
- `effective_start`
- `effective_end`
- `source_document_ids`
- `canonical_url`
- `download_url`
- `last_updated`

`RegulationSection` represents one browsable page or section within the publication.

Fields:

- `id`
- `publication_id`
- `parent_section_id`
- `section_type`: `how_to`, `general_rules`, `freshwater_rules`, `freshwater_species_rules`, `freshwater_special_rules`, `marine_area_rules`, `shellfish_seaweed_rules`, `license_crc`, `advisory`, `source_download`, `appendix`
- `slug`
- `title`
- `sort_order`
- `summary`
- `body_blocks`
- `source_location_ids`
- `related_area_ids`
- `related_species_ids`
- `last_updated`

`RegulationContentBlock` represents structured display content inside a section.

Fields:

- `id`
- `section_id`
- `block_type`: `paragraph`, `heading`, `table`, `list`, `image`, `map`, `callout`, `source_link`
- `sort_order`
- `content_json`
- `source_location_ids`

Rules:

- Regulation browsing content MUST preserve source text separately from app-authored explanatory summaries.
- Tables SHOULD be stored structurally instead of as plain text when they drive search, filters, or rule-resolution tests.
- Images and maps MUST include attribution, alt text, and source metadata.
- Sections MAY link to resolved rule queries, but browsing a section MUST NOT by itself imply that every listed rule is current for the user's selected date.

## 5. Mobile App Specification

### 5.1 Runtime

- The mobile app SHOULD be implemented with Expo, React Native, and TypeScript.
- The development web preview MAY run through Expo web at `http://localhost:8081/`.
- Shared rule and API types SHOULD come from repository packages rather than duplicated app-local definitions.

### 5.2 App Startup

On startup, the app MUST:

1. Load the local cache.
2. Determine cache status for the active dataset.
3. Attempt a lightweight sync manifest check when network is available and refresh policy allows.
4. Apply available deltas or full sync packages before producing confident current-day answers when the cached dataset is expired.
5. Fall back to cached data with visible stale/expired warnings when offline.

The app MUST NOT block all navigation solely because sync is unavailable. It SHOULD show cached data with appropriate confidence and freshness warnings.

### 5.3 Screens

`Map`

- Supports selecting marine areas, lakes, rivers, reaches, and closure zones.
- SHOULD use the full available mobile screen for the map-first experience, with navigation and controls overlaid instead of shrinking the map into a small card.
- MUST support direct map manipulation: one-finger drag on touch devices, two-finger pinch zoom on touch devices, mouse drag on web, and mouse-wheel zoom on web.
- SHOULD expose map layer selection through an icon control instead of always-visible layer rows.
- The map layer control SHOULD use a recognizable modern layers icon and SHOULD contain base-map choices only; species/rule selection belongs in the selected-area detail view.
- SHOULD NOT require dedicated zoom-in, zoom-out, or GPS toggle buttons for core map navigation when gestures are available.
- MUST visually distinguish selectable reviewed geometry from approximate or unavailable geometry.
- MUST allow users to select any hit-testable area by tapping inside the visible area shape.
- MUST avoid ambiguous selectable overlap for peer marine areas; if overlap exists between different specificity levels, the UI and resolver MUST use documented precedence.
- SHOULD make the official area definition graphic available directly in the app when source metadata exists, but SHOULD NOT show it by default in the selected-area detail view.
- SHOULD provide a direct action from a selected marine area graphic to the official regulation source page.
- Selecting a map feature MUST produce a date-specific rule response for all applicable species rows.
- Selecting a map feature SHOULD open a dismissible slide-out detail view that covers most, but not all, of the map and closes when the user taps outside it.
- The map slide-out detail view MUST allow species selection and MUST show the current-day resolved rule for the selected area and species.
- The selected feature panel SHOULD be the fastest path to "can I fish here today?" without requiring a standalone Today's Rules tab.

`Rule Detail`

- Shows one selected area/species/date answer.
- MUST expose limits, size rules, retention/release rules, gear restrictions, CRC/license requirements, advisories, emergency override, and source trace.

`Search`

- Supports species, area, waterbody, marine area code, county, and aliases.
- Search results SHOULD clearly identify result type.

`Regulations`

- Provides a full regulation browsing experience similar in information architecture to the Washington eRegulations fishing publication.
- MUST support a browsable table of contents for major publication sections, including how to use the regulations, statewide general rules, statewide freshwater rules, statewide freshwater species rules, special freshwater rules, marine area rules and definitions, shellfish/seaweed rules, license/CRC information, advisory content, and source/download links when available.
- MUST support section pages with headings, body blocks, tables, images/maps, source metadata, and in-section search.
- SHOULD support deep links from resolved rule answers into the relevant regulation section and from regulation sections back into map/search queries when an area or species is recognized.
- SHOULD support bookmarking or recently viewed sections.
- MUST clearly distinguish source text from app-generated summaries.
- MUST preserve source URL, source document ID, source location, dataset version, and last updated metadata for each browsed section.
- MAY include a PDF/source-document viewer, but structured section browsing SHOULD be the primary mobile experience.

`Alerts`

- Shows active emergency rules and important source-backed advisories for saved or selected areas.
- MUST distinguish emergency rules from health advisories and app/system notices.

`Catch Log`

- MAY store local catch records.
- MUST NOT imply legal compliance unless tied to the active resolved rule.
- SHOULD preserve dataset version and selected area/species at time of logging.

`License`

- Shows license and CRC educational information.
- MAY support user-entered reminders.
- MUST NOT claim to issue or validate official WDFW licenses unless official integration exists.

`Settings`

- Shows dataset version, cache status, last successful sync, sync policy, manual refresh, source disclaimers, and app version.

### 5.4 Mobile Cache

The mobile cache MUST support:

- Active dataset metadata.
- Areas and boundary versions.
- Species and species media metadata.
- Current resolved read models or enough normalized data to resolve offline.
- Emergency rules.
- Source trace metadata.
- Sync cursor and manifest checksums.
- Last successful sync timestamp.

The mobile cache SHOULD be idempotent under repeated delta application.

### 5.5 Mobile Sync Policy

The app SHOULD check for updates:

- During app start when the last manifest check is older than the configured interval.
- When the user manually refreshes.
- Periodically while the app is active, subject to platform and battery constraints.

The app MUST:

- Verify manifest and payload checksums before applying changes.
- Apply changes transactionally when the storage layer supports transactions.
- Keep the old usable cache when a sync fails.
- Mark cache status as stale or expired based on backend-provided policy.

## 6. Backend Service Specification

### 6.1 Runtime

- The backend SHOULD be implemented with Node.js, TypeScript, and a framework such as NestJS.
- PostgreSQL with PostGIS SHOULD be the canonical store.
- Redis MAY be used for API caching, job coordination, and rate limiting.
- OpenAPI SHOULD define the public mobile API contract.

### 6.2 API Responsibilities

The backend MUST provide:

- Dataset bootstrap metadata.
- Sync manifests.
- Delta and full-sync payloads.
- Rule query endpoints for server-side verification and diagnostics.
- Area, boundary, species, source, and advisory metadata.
- Emergency-rule alert data.
- Feedback intake.
- Health and version endpoints.

The backend MUST NOT publish unreviewed parser output as confident production rules.

### 6.3 Required Endpoints

Endpoint names are logical and MAY be adapted by implementation.

`GET /v1/bootstrap`

- Returns app configuration, active dataset key, latest dataset version, sync policy, minimum supported app version, and source disclaimers.

`GET /v1/sync/manifest?datasetKey=&cursor=&appVersion=`

- Returns latest manifest, full-sync requirement, stale/expired thresholds, and change summary.

`GET /v1/sync/deltas?datasetKey=&cursor=`

- Returns ordered, checksum-backed sync changes.

`GET /v1/sync/full?datasetKey=`

- Returns full compact dataset payload when required.

`GET /v1/rules/resolve?areaId=&speciesId=&date=`

- Returns `ResolvedSpeciesRule`.
- Primarily used for diagnostics, server-side tests, and future online verification.

`GET /v1/rules/map-selection?featureId=&date=`

- Returns all applicable species rows for the selected feature.

`GET /v1/search?q=&type=`

- Returns areas, waterbodies, species, and aliases.

`GET /v1/regulations/publications`

- Returns available browsable regulation publications and active dataset linkage.

`GET /v1/regulations/publications/{id}/toc`

- Returns a nested table of contents for the publication.

`GET /v1/regulations/sections/{id}`

- Returns one structured regulation section with content blocks, source trace, related areas, related species, and last-updated metadata.

`GET /v1/regulations/search?q=&publicationId=`

- Returns matching sections, headings, tables, areas, species, and source snippets.

`GET /v1/areas/{id}/boundary`

- Returns active boundary version and source trace.

`GET /v1/sources/{id}`

- Returns source document metadata and source locations.

`POST /v1/feedback`

- Accepts app feedback, incorrect-rule reports, boundary reports, and UX feedback with app context.

### 6.4 Sync Manifest Shape

```json
{
  "datasetKey": "wa-2025-2026",
  "version": 18,
  "generatedAt": "2026-05-27T06:00:00Z",
  "fullSyncRequired": false,
  "minSupportedAppVersion": "0.1.0",
  "cachePolicy": {
    "freshForSeconds": 21600,
    "staleForSeconds": 604800
  },
  "changes": [
    {
      "entity": "emergency_rules",
      "cursor": "er-2026-05-27-001",
      "operation": "upsert",
      "count": 2,
      "checksum": "sha256:..."
    }
  ]
}
```

Rules:

- Changes MUST be ordered and idempotent.
- Delete operations MUST include entity type and stable entity ID.
- Replace-partition operations MUST include partition key and replacement checksum.
- The backend MUST return `fullSyncRequired = true` when it cannot safely produce a delta from the provided cursor.

## 7. Rule Resolution

The resolver MUST evaluate rules in this order:

1. Validate date, area, species, dataset version, and cache status.
2. Identify selected feature and parent/overlapping areas.
3. Apply area precedence from most specific to broadest.
4. Apply protected/prohibited species overrides.
5. Apply emergency rules over base rules.
6. Apply species-specific rules over species-group rules unless a broader closure explicitly overrides.
7. Apply date, weekday, time, gear, and method conditions.
8. Attach advisories, CRC/license requirements, source trace, confidence, and last-updated metadata.
9. Return `unknown` if the answer cannot be safely resolved.

Resolver outputs MUST be deterministic for the same dataset version and query.

## 8. Data Quality and Safety

### 8.1 Confidence Levels

- `unknown`: no reviewed answer is available.
- `machine_extracted`: extracted but not reviewed; MUST NOT produce confident user-facing answers.
- `reviewed`: reviewed against source document by deterministic or human process.
- `source_verified`: reviewed against official source and approved for confident display.

### 8.2 Required User-Facing Metadata

Every rule answer MUST expose:

- Dataset version.
- Last updated timestamp.
- Cache status.
- Confidence.
- Source trace or explicit unknown state.
- Emergency-rule override indicator when applicable.

### 8.3 Disclaimers

The app MUST communicate:

- PNW Angler is not an official WDFW app.
- Users should verify current official regulations before fishing.
- Emergency rules may override annual pamphlet rules.
- Unknown or stale answers are not permission to fish or retain.

## 9. Freshwater Boundary Handling

Freshwater regulations may define reaches using textual references such as bridges, roads, tributary mouths, hatchery markers, property lines, or distance-based descriptions.

The system MUST support three boundary maturity levels:

- `textual_only`: source text is stored, but no safe geometry exists.
- `approximate_geometry`: geometry exists for orientation only and is not authoritative.
- `reviewed_geometry`: geometry is source-traced and approved for display and hit testing.

Rules:

- Textual-only reaches MUST appear in search and rule results even when not selectable on the map.
- Approximate geometry MUST be visually labeled as approximate and MUST NOT be used for confident legal boundary claims.
- Reviewed geometry MAY be used for map selection and hit testing.
- A reach-specific rule MUST NOT be applied to an entire river unless the source explicitly says the rule applies to the entire river.

## 10. Feedback and Incorrect Rule Reports

Feedback reports SHOULD include:

- `app_version`
- `platform`
- `dataset_version`
- `cache_status`
- `selected_area_id`
- `selected_species_id`
- `selected_date`
- `rule_id`
- `source_url`
- `screen_name`
- `user_description`
- `optional_contact_email`
- `screenshot_url`

Incorrect regulation data, boundary issues, and emergency-rule conflicts MUST be treated as compliance-sensitive feedback and prioritized above ordinary feature requests.

## 11. Observability

The backend SHOULD emit structured logs for:

- Source retrieval.
- Parser extraction.
- Review state transitions.
- Dataset publishing.
- Manifest generation.
- Delta generation.
- Rule resolver decisions.
- API errors.
- Feedback submissions.

The mobile app SHOULD log local diagnostics for:

- Sync start, success, failure, and rollback.
- Cache freshness transitions.
- Rule unknown fallbacks.
- Map selection failures.
- Feedback submission failures.

Logs MUST NOT include secrets, precise user location history, or personally identifiable information unless explicitly required and consented to.

## 12. Validation Requirements

Repository validation SHOULD include:

```bash
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm test
corepack pnpm build
```

Regulation-sensitive changes MUST include:

- Golden fixture tests.
- Source trace assertions.
- Dataset version assertions.
- Unknown fallback tests.
- Emergency-rule precedence tests.
- Boundary precedence tests when map behavior changes.
- Map hit-test tests that verify tapping inside a visible selectable polygon selects that feature.
- Geometry ambiguity tests that verify peer marine areas do not overlap unless an explicit precedence rule exists.
- Source-graphic tests that verify selected marine areas render the saved official graphic with alt text and can navigate to the official source page when source metadata exists.
- Map gesture tests or manual validation for one-finger drag, pinch zoom, mouse drag, and mouse-wheel zoom.
- Map slide-out tests that verify outside-tap dismissal, species selection, and current-day rule rendering.
- Cache freshness tests when sync behavior changes.

Backend changes SHOULD include:

- OpenAPI contract tests.
- Resolver integration tests.
- Sync idempotency tests.
- Checksum validation tests.
- Regulation publication table-of-contents and section-content contract tests.
- Regulation search tests covering headings, tables, areas, species, and source snippets.
- Migration tests when schema changes.

Mobile changes SHOULD include:

- View-model tests.
- Component tests for rule rendering.
- Component tests for regulation table-of-contents browsing, section rendering, and source metadata display.
- Deep-link tests between map/search rule answers and regulation sections.
- Offline/stale cache tests.
- Manual or automated preview validation for core screens.

## 13. Current Implementation Snapshot

The current repository contains:

- `apps/web-demo`: Vite React reference demo.
- `apps/mobile`: Expo React Native mobile scaffold and web preview.
- `apps/preview` and `apps/api`: browser map and local HTTP reference provider.
- `packages/contracts`, `packages/api-client` and `packages/mock-api`: [v1 wire contract, validated client and test providers](docs/features/api-contracts/DESIGN.md).
- `packages/shared`: shared mock map data and projection helpers.
- `packages/regulations`: first reviewed MA9/MA10/MA11 regulation slice and resolver.
- `docs/architecture/regulations-data-store.md`: detailed canonical storage design.
- `docs/exec-plans/active/regulations-data-store.md`: active data-store execution plan.

Current limitations:

- The Expo prototype opens on Map and includes Search, Rule Detail and a regulation section outline. See the [map UX](docs/features/interactive-map/UX.md) for interactions and limitations.
- The reviewed data slice is intentionally narrow.
- Freshwater rules are not yet seeded.
- Live emergency-rule ingestion is not yet implemented.
- The reference API serves historical test data. Staging, a production provider and live ingestion remain open.
- Mobile persistent cache and delta sync are not yet implemented.
- Full regulation browsing is not yet implemented.
- Official boundary imports and species images are not yet implemented.

## 14. Open Questions

- Which verified data source will replace historical fixtures in staging, and when should PostgreSQL migrations start?
- Which official or license-compatible source should provide species images?
- Does WDFW expose an official structured emergency-rule API behind the search page, or should ingestion start with reviewed HTML extraction?
- Which map SDK should be used for the first native map implementation: MapLibre, Mapbox, or another provider?
- What cache freshness thresholds should be used for emergency-rule checks?
- What review workflow is required before a parsed rule moves from `machine_extracted` to `reviewed`?
