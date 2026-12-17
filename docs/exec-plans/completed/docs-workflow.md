# Standardize feature documentation

## Scope
Make feature decisions discoverable from GitHub and remove contradictory workflow instructions. Preserve shipped release controls and the full product contract. Exclude project tracking and runtime changes.

## Delivery
1. Inventory product decisions, workflows and stale plans. Retain historical context and source references.
2. Link one development workflow from contributor entry points. Separate product, interaction, architecture, tests and delivery records.
3. Document the live map and search behavior with stable requirement IDs. Add mechanical checks and exercise failure cases.
4. Validate workspace and review the diff. After merge verify the root release and independent mock.

## Recovery
Revert the documentation and check changes together if navigation or validation breaks. No data migration or infrastructure changes.

## Evidence

The documentation index covers the map, area search and regulation lookup. The first local check exposed a case-only mismatch in the test template filename. Corrected the Git path and added negative tests for broken references, missing artifacts, duplicate IDs, empty cases and missing coverage. Workspace lint, typecheck, 36 tests and build passed. The documentation workflow uses a read-only checkout and no deployment environment. Check the linked PR and resulting Actions run for merge and release evidence.
