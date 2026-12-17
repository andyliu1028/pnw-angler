# Regulations Data Store Design

## Source

- Downloaded source PDF: `docs/research/sources/25WAFW_LR9.pdf`
- Source URL: `https://www.eregulations.com/assets/docs/resources/WA/25WAFW_LR9.pdf`
- Observed PDF metadata: 152 pages, created/modified October 7, 2025.
- Effective period shown in the pamphlet: July 1, 2025 through June 30, 2026.

This pamphlet is a WDFW regulation summary. Emergency rules can supersede the pamphlet and must be stored as a higher-precedence source layer.

Emergency-rule source:

- WDFW current emergency rules page: `https://wdfw.wa.gov/fishing/regulations/emergency-rules`
- WDFW advanced search page: `https://wdfw.wa.gov/fishing/regulations/emergency-rules/search`
- Observed search filters: `eff_from`, `eff_to`, `type`, `fw_group`, `sw_group`, `shellfish`, `river`, `county`, `lake`, `ma`, `rc`.
- Observed saltwater taxonomy IDs include `type=26729` for saltwater fishing, `sw_group=26749` for salmon, and `ma=22102` for Marine Area 10.
- Emergency-rule detail pages expose semi-structured fields such as `Action`, `Effective date`, `Species affected`, `Location`, rule text, reason, additional information, and contact.

## Product Queries To Support

- Search species by common name, aliases, category, and image-backed profile.
- Search by marine area, freshwater river, freshwater lake, county, and named water body.
- Select a feature on the map and resolve the applicable area, waterbody, reach, closure zone, and overlapping exception zones.
- Given date + marine area, list fish/species groups that are open, closed, or restricted.
- Given date + freshwater water body or river reach, list fish/species groups that are open, closed, or restricted.
- Given date + marine area + species, return season, limit, retention rule, size rule, gear constraints, exceptions, confidence, last-updated date, and citations.
- Given date + freshwater water body/reach + species, return season, limit, retention rule, size rule, gear constraints, exceptions, confidence, last-updated date, and citations.
- Given date + selected map feature, return all applicable species rows for the current day, including closed/unknown rows that matter for user safety.
- Show source trace for every user-facing regulation answer.
- Apply emergency rules over the base pamphlet rules.
- Warn when the local cache is stale or when the selected boundary is approximate/textual-only.
- Preserve future app support for license requirements, catch record cards, protected/prohibited species, health advisories, shellfish/seaweed rules, and species-group inheritance even if the MVP does not expose every field.

## Storage Recommendation

Use PostgreSQL with PostGIS as the canonical backend store. For mobile, expose a compact API response and optionally cache normalized read models in SQLite/Expo storage later.

Postgres is preferred because the app needs structured date/rule queries, text search, source traceability, and future geospatial lookup by marine-area geometry.

The mobile app should not scrape WDFW or parse PDFs directly. The backend owns ingestion, review status, emergency-rule precedence, and sync packaging. The mobile app receives server-produced datasets and deltas, stores them in a local cache, and resolves user queries from that local cache.

## Core Tables

### Source Trace

`source_documents`
- `id`
- `source_type`: `pamphlet_pdf`, `emergency_rule`, `wac`, `manual_review`
- `title`
- `url`
- `local_path`
- `effective_start`
- `effective_end`
- `published_at`
- `last_retrieved_at`
- `checksum_sha256`
- `version_label`

`source_locations`
- `id`
- `source_document_id`
- `page_number`
- `section_label`
- `table_label`
- `bbox_json`
- `raw_text`

### Dataset Versioning And Sync

`datasets`
- `id`
- `dataset_key`: for example `wa-2025-2026`
- `jurisdiction`: `WA`
- `effective_start`
- `effective_end`
- `status`: `draft`, `published`, `superseded`
- `base_source_document_id`
- `created_at`
- `published_at`

`dataset_versions`
- `id`
- `dataset_id`
- `version_number`
- `version_label`
- `change_reason`: `annual_base_rules`, `emergency_rule_delta`, `manual_correction`, `species_media_update`
- `created_at`
- `published_at`
- `supersedes_version_id`
- `manifest_checksum`
- `min_supported_app_version`

`sync_manifests`
- `id`
- `dataset_version_id`
- `manifest_json`
- `manifest_checksum`
- `created_at`

The manifest tells the app exactly what has changed. It should include entity groups, version cursors, checksums, byte sizes, and whether a full resync is required.

Example manifest shape:

```json
{
  "datasetKey": "wa-2025-2026",
  "version": 18,
  "generatedAt": "2026-05-27T06:00:00Z",
  "fullSyncRequired": false,
  "changes": [
    { "entity": "emergency_rules", "cursor": "er-2026-05-27-001", "operation": "upsert", "count": 2 },
    { "entity": "current_area_species_rules", "cursor": "readmodel-18", "operation": "replace_partition", "partition": "MA10" },
    { "entity": "area_boundary_versions", "cursor": "geo-2026-05-27-001", "operation": "upsert", "partition": "MA10" }
  ]
}
```

`sync_changes`
- `id`
- `dataset_version_id`
- `entity_type`: `area`, `area_boundary_version`, `boundary_point`, `boundary_segment`, `species`, `species_media`, `area_species_rule`, `emergency_rule`, `current_rule`
- `entity_id`
- `operation`: `upsert`, `delete`, `replace_partition`
- `partition_key`: for example `MA10`, `salmon`, or `statewide`
- `change_cursor`
- `payload_json`
- `payload_checksum`
- `created_at`

`sync_cursors`
- `id`
- `client_id`
- `dataset_key`
- `last_dataset_version`
- `last_change_cursor`
- `last_synced_at`

The server can generate deltas from `sync_changes` for any client cursor. If the cursor is too old, incompatible, or the annual ruleset changed in a way that invalidates old partitions, the server returns `fullSyncRequired: true`.

### Geography

`areas`
- `id`
- `area_type`: `marine_area`, `freshwater_region`, `freshwater_river`, `freshwater_lake`, `river_reach`, `lake_zone`, `shellfish_area`, `closure_zone`
- `code`: `MA10`
- `name`
- `description`
- `parent_area_id`
- `county`
- `waterbody_id`
- `geometry`
- `geometry_source_document_id`
- `geometry_confidence`
- `selection_priority`
- `contains_rules`
- `requires_manual_boundary_confirmation`

`selection_priority` lets the resolver handle overlapping map features. For example, a marine preserve or closed-water zone should be evaluated before the broader Marine Area 10 polygon.

`area_aliases`
- `area_id`
- `alias`

`waterbodies`
- `id`
- `waterbody_type`: `river`, `creek`, `lake`, `reservoir`, `pond`, `marine_area`, `shellfish_beach`
- `name`
- `county`
- `state`
- `aliases`
- `source_document_id`

Freshwater rules frequently apply to named rivers/lakes or specific reaches rather than broad polygons. Represent each named water body once, then attach one or more `areas` or `river_reach` records to it.

`area_boundary_versions`
- `id`
- `area_id`
- `version_label`
- `effective_start`
- `effective_end`
- `source_document_id`
- `source_location_id`
- `geometry`
- `geometry_format`: `postgis`, `geojson`
- `coordinate_system`: usually `EPSG:4326`
- `boundary_text`
- `boundary_kind`: `polygon`, `line`, `point_buffer`, `river_reach`, `lake_zone`, `textual_description`
- `review_status`: `machine_extracted`, `reviewed`, `source_verified`
- `is_map_displayable`
- `is_hit_testable`
- `checksum`
- `created_at`

Marine-area and closure boundaries may be defined as coordinates, named points, true east-west lines, shore-to-shore lines, or textual exceptions. Freshwater boundaries may be defined as river mouths, tributary junctions, bridges, dams, hatchery markers, lake zones, or reach descriptions. Store both the normalized geometry and the original boundary text. If a boundary cannot be safely normalized yet, store it as `textual_description` with `geometry = null`, `is_map_displayable = false`, and `is_hit_testable = false`.

`boundary_points`
- `id`
- `area_boundary_version_id`
- `label`
- `latitude`
- `longitude`
- `source_text`
- `source_location_id`
- `review_status`

`boundary_segments`
- `id`
- `area_boundary_version_id`
- `segment_order`
- `segment_type`: `straight_line`, `shoreline_follow`, `river_centerline`, `tributary_to_tributary`, `bridge_to_bridge`, `dam_to_mouth`, `true_east_west`, `true_north_south`, `point_buffer`, `text_reference`
- `start_boundary_point_id`
- `end_boundary_point_id`
- `description`
- `source_location_id`

These tables preserve coordinate-level provenance and support future map rendering from reviewed geometry while still tracking less precise legal boundary language.

### Species

`species`
- `id`
- `common_name`
- `scientific_name`
- `category`: `salmon`, `bottomfish`, `shellfish`, `forage_fish`, `other_food_fish`
- freshwater categories should also include `trout`, `steelhead`, `sturgeon`, `bass`, `walleye`, `shad`, `smelt`, `other_freshwater_fish`
- `is_species_group`
- `parent_species_id`
- `protected_status`: `none`, `protected`, `endangered`, `invasive`, `prohibited`
- `identification_notes`
- `description`

`species_aliases`
- `species_id`
- `alias`

`species_group_memberships`
- `id`
- `species_group_id`
- `species_id`
- `effective_start`
- `effective_end`
- `source_location_id`

Use group memberships so rules for `salmon`, `bottomfish`, `other food fish`, or `all other fish` can be inherited by concrete species while preserving exceptions.

`species_media`
- `id`
- `species_id`
- `media_type`: `image`
- `url`
- `local_asset_path`
- `alt_text`
- `attribution`
- `license`
- `source_document_id`

Do not extract species pictures from the pamphlet into app assets until image rights and attribution are verified. Prefer WDFW/NOAA/public-domain or licensed assets with explicit attribution.

### Rules

`rulesets`
- `id`
- `jurisdiction`: `WA`
- `rule_domain`: `marine`, `freshwater`, `shellfish`
- `source_document_id`
- `effective_start`
- `effective_end`
- `status`: `draft`, `reviewed`, `published`, `superseded`

`area_species_rules`
- `id`
- `ruleset_id`
- `area_id`
- `species_id`
- `source_location_id`
- `rule_status`: `open`, `closed`, `restricted`, `catch_and_release`, `unknown`
- `season_start`
- `season_end`
- `is_year_round`
- `daily_limit`
- `possession_limit`
- `annual_limit`
- `min_size`
- `max_size`
- `size_unit`
- `retention_rule`
- `release_rule`
- `gear_rule`
- `license_requirement_id`
- `catch_record_requirement_id`
- `health_advisory_id`
- `notes`
- `confidence`: `machine_extracted`, `reviewed`, `source_verified`

`rule_conditions`
- `id`
- `area_species_rule_id`
- `condition_type`: `weekday`, `time_of_day`, `gear`, `vessel`, `shore_based`, `hatchery_origin`, `wild_origin`, `sex`, `marking`, `depth`, `subarea`, `license_or_card`
- `operator`
- `value_json`
- `condition_text`
- `source_location_id`

Use `rule_conditions` for structured constraints that affect whether a rule applies today or for a selected user context. Keep the original text even when a structured condition is extracted.

Origin/marking conditions such as hatchery, wild, clipped adipose fin, unclipped, adult/jack, sex, or species-specific release requirements should be represented here and promoted into app-facing retention summaries.

`gear_restrictions`
- `id`
- `area_species_rule_id`
- `restriction_type`: `barbless_hooks`, `single_point_hook`, `bait_prohibited`, `selective_gear`, `anti_snagging`, `night_closure`, `motor_prohibited`, `floating_device_prohibited`, `descending_device_required`, `two_pole_allowed`
- `required`
- `restriction_text`
- `source_location_id`

`license_requirements`
- `id`
- `requirement_type`: `fishing_license`, `shellfish_license`, `endorsement`, `catch_record_card`, `two_pole_endorsement`, `salmon_conservation_stamp`, `other`
- `label`
- `requirement_text`
- `source_location_id`

`catch_record_requirements`
- `id`
- `species_id`
- `area_id`
- `required`
- `recording_trigger`: `upon_retention`, `upon_return_to_shore`, `end_of_trip`, `other`
- `requirement_text`
- `source_location_id`

`health_advisories`
- `id`
- `advisory_type`: `fish_consumption`, `biotoxin`, `pollution`, `beach_closure`, `other`
- `area_id`
- `species_id`
- `source_document_id`
- `source_url`
- `effective_start`
- `effective_end`
- `advisory_text`
- `issuing_agency`: `DOH`, `WDFW`, `other`
- `last_checked_at`

Health advisories do not determine whether fishing is legally open. Store and display them separately from regulation status.

`shellfish_rules`
- `id`
- `area_species_rule_id`
- `harvest_method`
- `min_shell_size`
- `daily_limit_count`
- `daily_limit_weight`
- `container_rule`
- `tide_or_beach_status_rule`
- `biotoxin_warning_required`
- `tool_rule`
- `source_location_id`

Shellfish and seaweed rules often include beach status, method/tool limits, count/weight limits, and biotoxin warnings. Keep these fields separate from finfish rules so future shellfish UX can be precise.

`rule_exceptions`
- `id`
- `base_rule_id`
- `exception_area_id`
- `species_id`
- `season_start`
- `season_end`
- `rule_text`
- `source_location_id`

`emergency_rules`
- `id`
- `area_id`
- `species_id`
- `source_document_id`
- `source_location_id`
- `wdfw_rule_url`
- `wdfw_title`
- `action_text`
- `species_affected_text`
- `location_text`
- `effective_start`
- `effective_end`
- `override_type`: `closure`, `opening`, `limit_change`, `gear_change`, `notice`
- `priority`
- `rule_text`
- `parsed_patch_json`
- `status`: `active`, `expired`, `superseded`

## Read Model For App Queries

Build a derived table or API view:

`current_area_species_rules`
- `query_date`
- `area_id`
- `species_id`
- `resolved_status`
- `resolved_limit`
- `resolved_retention_rule`
- `resolved_size_rule`
- `resolved_gear_rule`
- `resolved_license_requirements`
- `resolved_catch_record_requirements`
- `health_advisory_ids`
- `protected_species_warning`
- `source_document_ids`
- `source_location_ids`
- `emergency_rule_ids`
- `confidence`
- `last_updated`
- `cache_ttl_hint`
- `boundary_precision`: `verified`, `approximate`, `textual_only`
- `requires_manual_boundary_confirmation`

This read model should be generated deterministically from base pamphlet rules plus active emergency-rule overrides.

The read model should be partitionable by area and species so deltas can update a small slice, such as only Marine Area 10 salmon, instead of forcing a full annual sync.

Also build a map-selection read model:

`current_map_selection_rules`
- `query_date`
- `selected_feature_id`
- `selected_feature_type`: `marine_area`, `river_reach`, `lake`, `closure_zone`
- `display_name`
- `applicable_area_ids`
- `overlapping_closure_area_ids`
- `species_rows_json`
- `active_emergency_rule_ids`
- `source_location_ids`
- `boundary_precision`
- `cache_status`: `fresh`, `stale`, `expired`
- `last_updated`

The mobile app should use this read model after a user taps a marine area, river reach, lake, or closure zone. The response is already resolved for the selected date and should include every species row needed for the Today view.

Example app-facing response shape:

```json
{
  "selectedFeature": { "id": "ma10", "name": "Marine Area 10", "type": "marine_area" },
  "date": "2026-05-27",
  "cacheStatus": "fresh",
  "boundaryPrecision": "verified",
  "rows": [
    {
      "speciesId": "salmon",
      "label": "Salmon",
      "status": "restricted",
      "limit": "Daily limit 2",
      "retention": "Release Chinook and chum",
      "gear": ["barbless_hooks"],
      "license": ["catch_record_card"],
      "healthAdvisories": [],
      "emergencyOverride": true,
      "confidence": "source_verified",
      "sourceLocations": ["..."]
    }
  ]
}
```

## Mobile Local Cache

The mobile app should cache server-produced data in local storage. Prefer SQLite once query volume grows; AsyncStorage is acceptable only for a very small prototype manifest/cache.

Recommended local tables:

`local_sync_state`
- `dataset_key`
- `dataset_version`
- `last_change_cursor`
- `last_synced_at`
- `last_successful_sync_at`
- `next_recommended_sync_at`

`local_areas`
- mirrors the app-facing `areas` fields needed for search and display.

`local_area_boundaries`
- stores simplified app-facing GeoJSON or encoded geometry by area and boundary version.
- includes `is_map_displayable`, `is_hit_testable`, checksum, coordinate system, and source trace fields.

`local_boundary_points`
- stores named coordinate points used for map labels, diagnostics, and boundary explanations.

`local_species`
- mirrors species search/display fields.

`local_species_media`
- stores media metadata and local asset/cache URI.

`local_current_rules`
- app-facing resolved rules by `date_range`, `area_id`, and `species_id`.

`local_map_selection_rules`
- stores app-facing resolved Today responses by `date`, selected feature, and dataset version.
- includes all species rows, overlapping closures, emergency overrides, source traces, cache status, and boundary precision.

`local_source_traces`
- compact source citation records used by rule detail screens.

`local_emergency_rules`
- active and recently expired emergency rules needed for explanation and audit views.

The mobile app should query local tables first. Network sync should update the cache, then UI state should refresh from local data.

If local data is stale, the app may still display cached rules only with a visible stale-data warning and the last successful sync timestamp. If local data is expired or missing source traces, the app should not show a confident rule answer.

## Sync API Contract

Backend endpoints:

`GET /sync/manifest?datasetKey=wa-2025-2026&clientVersion=...`
- Returns latest dataset version, manifest checksum, recommended sync interval, and whether full sync is required.

`GET /sync/changes?datasetKey=wa-2025-2026&sinceVersion=17&cursor=...`
- Returns ordered delta operations after the client cursor.

`GET /sync/full?datasetKey=wa-2025-2026`
- Returns a full app-facing snapshot when the client has no cache or must reset.

`POST /sync/ack`
- Optional. Records successful client sync cursor for diagnostics.

Delta response requirements:

- Operations must be ordered and idempotent.
- Every payload must include `datasetVersion`, `changeCursor`, and `payloadChecksum`.
- Deletes must be explicit tombstones, not missing records.
- Server must indicate `fullSyncRequired` when a safe delta cannot be produced.
- Emergency-rule deltas must include enough source trace for the app to explain the override offline.
- Boundary deltas must include geometry version, coordinate system, source trace, checksum, and whether the geometry is safe for map display and hit testing.
- Freshwater deltas should be partitionable by county, waterbody, or reach, for example `county:Yakima`, `waterbody:Yakima River`, or `reach:yakima-river-cle-elum-to-roza`.

## Mobile Sync Triggers

The mobile app should support these sync paths:

- App start: check manifest if `next_recommended_sync_at` has passed or local cache is missing.
- Periodic foreground refresh: check after a configured TTL, such as every 6-12 hours for normal rules.
- Emergency-rule priority refresh: server may recommend a shorter TTL when active emergency rules exist.
- Manual refresh: user can force a manifest check and delta fetch.
- Annual rollover: server can require full sync or partition replacement for the new ruleset.
- Boundary refresh: server can ship small geometry deltas when a marine-area, closure-zone, preserve, or coordinate definition changes.
- Freshwater refresh: server can ship small deltas when a single river, reach, lake, or county-specific rule changes.

The server, not the app, should decide whether a delta or full sync is required.

## Query Shape

Map selection query:

```sql
SELECT *
FROM current_map_selection_rules
WHERE selected_feature_id = $1
  AND query_date = $2;
```

Area query:

```sql
SELECT *
FROM current_area_species_rules
WHERE area_id = $1
  AND query_date = $2
ORDER BY resolved_status, species_id;
```

Species query:

```sql
SELECT *
FROM current_area_species_rules
WHERE species_id = $1
  AND query_date = $2
ORDER BY area_id;
```

Area + species query:

```sql
SELECT *
FROM current_area_species_rules
WHERE area_id = $1
  AND species_id = $2
  AND query_date = $3;
```

## Ingestion Pipeline

1. Store raw source document with checksum.
2. Extract PDF page text and table candidates into `source_locations`.
3. Segment pages by domain: statewide, freshwater, marine area, shellfish, definitions.
4. Detect area headers, species rows, season ranges, limits, size rules, release rules, and exception text.
5. Produce normalized candidate records with `machine_extracted` confidence.
6. Require manual review before records become `reviewed` or `source_verified`.
7. Fetch emergency rules separately and apply them as overrides.
8. Generate read-model fixtures for known area/species/date examples and map-selection examples.
9. Run regression tests comparing generated outputs to reviewed fixtures.

## Rule Resolution Precedence

When a user selects a map feature, the resolver should evaluate rules in this order:

1. Closed waters, preserves, conservation areas, and other specific closure zones.
2. Active emergency rules whose date, area, species, and subarea match.
3. Area-specific special rules from the base pamphlet.
4. Statewide domain rules for marine, freshwater, or shellfish.
5. Species-group inherited rules, unless a more specific species rule or exception overrides them.
6. Unknown fallback when no reviewed/source-backed rule exists.

More specific geography wins over broader geography. A pier, creek mouth closure, hatchery buffer, or marine preserve should override the broader area rule when applicable.

Dates must be resolved in Washington local time. The resolver should preserve date-range text when source language is ambiguous, and should not infer a season boundary that is not present in the reviewed source.

Species resolution should move from broad group to specific species carefully. A rule for `salmon` can apply to Chinook or coho only when group membership is reviewed and no species-specific exception applies. A protected/prohibited species rule always wins over a broad open group rule.

## Emergency Rule Ingestion

Use WDFW emergency rules as a separate ingest source with higher precedence than the pamphlet.

1. Fetch current emergency rules from `https://wdfw.wa.gov/fishing/regulations/emergency-rules`.
2. Fetch historical and date-filtered rules from `/fishing/regulations/emergency-rules/search` using query params:
   - `eff_from` and `eff_to` for date range.
   - `type=26729` for saltwater rules.
   - `sw_group=26749` for saltwater salmon.
   - `ma=22101`, `22102`, `22103`, etc. for marine-area filters.
3. Persist every result URL and list-page date range before parsing details.
4. Fetch each detail page and extract semi-structured fields:
   - title
   - posted date
   - action
   - effective date
   - species affected
   - location
   - rule text
   - reason
   - additional information
5. Normalize extracted records into `emergency_rules` with `machine_extracted` confidence.
6. Require review before changing app-facing resolved rules to `source_verified`.
7. Apply emergency rules by `(date overlap, area match, species match, priority)` over base `area_species_rules`.
8. Keep raw HTML/text snapshots or checksums so changed WDFW pages can be detected.

Example WDFW query for Marine Area 10 saltwater salmon:

```text
https://wdfw.wa.gov/fishing/regulations/emergency-rules/search?type=26729&sw_group=26749&ma=22102
```

## Boundary Ingestion And Map Use

Boundary data must be versioned separately from rule text because it changes less often but still needs source trace and sync support.

1. Extract boundary descriptions, coordinates, named points, and map references into `source_locations`.
2. Store original boundary language in `area_boundary_versions.boundary_text`.
3. Normalize coordinates and named points into `boundary_points`.
4. Normalize lines and polygons into `boundary_segments` and reviewed `geometry`.
5. Mark geometry as map-safe only after review.
6. Generate simplified mobile geometry for offline map rendering and hit testing.
7. Sync boundary changes by area or waterbody partition, for example `MA10`, `Yakima River`, or a specific river reach, instead of requiring a full dataset refresh.

The app should draw only reviewed or source-verified geometry. For machine-extracted or textual-only boundaries, the app can show the area name and source text but should avoid precise boundary claims.

## Freshwater Rule Ingestion

Freshwater rules must use the same rule/source/sync system as marine rules, with different geography shapes.

1. Extract statewide freshwater rules and freshwater special rules into `source_locations`.
2. Normalize named rivers, creeks, lakes, reservoirs, and ponds into `waterbodies`.
3. Normalize specific river reaches, lake zones, mouths, dams, bridges, hatchery markers, and tributary references into `areas` plus `area_boundary_versions`.
4. Store species-specific freshwater rules in `area_species_rules`.
5. Apply freshwater emergency rules from WDFW search filters:
   - `type=26746` for freshwater fishing.
   - `fw_group` for freshwater species groups such as salmon, trout, steelhead, sturgeon, bass, walleye, shad, and smelt.
   - `river`, `county`, and `lake` for waterbody filters.
6. Generate read models by date + waterbody/reach + species.
7. Sync deltas by waterbody/reach/county partitions.

Freshwater examples should be treated as regulation-sensitive because reach descriptions can be legally significant. A rule for one river segment must not be applied to the whole river unless the source explicitly says so.

## Validation Requirements

- Every resolved user-facing rule must include at least one source location.
- Emergency rules must override base pamphlet rules when date ranges overlap.
- Unknown or unparsed cases must return `unknown`, not a confident rule.
- Tests must cover open, closed, restricted, catch-and-release, emergency override, and unknown cases.
- Tests must cover map selection with overlapping closure zones and broader areas.
- Species image records must include attribution and license metadata.
- Map geometries must include source trace, version, coordinate system, checksum, and review status.
- Boundary changes must be syncable as deltas and must invalidate affected area/species read-model partitions when needed.
- Freshwater reach rules must not fall back from a specific reach to the whole river unless the resolver marks the result as `unknown` or the source explicitly supports that fallback.
- Cached results must expose freshness, dataset version, and last successful sync time.
- Gear, retention, size, daily limit, possession limit, annual limit, release, and closure text must be visible in the app-facing result when applicable.
- License and catch-record-card requirements must be source-traced and available in the app-facing result even if the MVP only displays a placeholder.
- Health advisories must remain separate from legal open/closed status.
- Protected/prohibited species rules must override broad group openings.
- Species-group inheritance must be tested with at least one exception case.
- Shellfish/seaweed rules must preserve method/tool, count/weight, beach status, and biotoxin-warning fields when parsed.

## First Implementation Slice

1. Add schema package types for documents, waterbodies, areas, species, media, and rules.
2. Add schema package types for boundary versions, boundary points, and boundary segments.
3. Add schema package types for license requirements, catch record requirements, health advisories, shellfish rules, species group memberships, and protected species warnings.
4. Seed mock reviewed data for MA9/MA10/MA11 from the existing demo, still marked `demo-only`.
5. Seed a small freshwater mock fixture with one lake and one river reach, still marked `demo-only`.
6. Add fixture-driven rule resolver tests for date + area/waterbody/reach + species.
7. Add boundary fixture tests for reviewed geometry and textual-only fallback.
8. Add freshwater reach tests to prevent accidental whole-river overreach.
9. Add future-field tests that ensure license/CRC, health advisory, group inheritance, and protected-species fields survive resolver output.
10. Add a parser spike that extracts raw page text from the downloaded PDF into source-location JSON, without trusting it as parsed rules or geometry yet.
11. Add mobile queries against the mock resolver read model.
