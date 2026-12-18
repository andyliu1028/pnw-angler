# API contracts and preview integration

[Requirements](../../features/api-contracts/PRD.md) · [UX](../../features/api-contracts/UX.md) · [Design](../../features/api-contracts/DESIGN.md) · [Coverage](../../features/api-contracts/TEST-PLAN.md)

## Delivery sequence

The user requested repository integration and merge on 2026-12-17. The coordinator separated contract generation (API-001), provider and client work (API-002 and API-004), browser integration (API-003), and build safeguards (API-005). Independent review covers the combined diff.

1. Check the OpenAPI document and regenerate types. Validate deterministic scenarios and local HTTP reads against the same contract.
2. Run `corepack pnpm api:check`, `corepack pnpm preview:build`, `corepack pnpm preview:e2e` and the [workspace checks](../../engineering/development-workflow.md). Verify unknown and emergency behavior before accepting the map.
3. Record the revision, QA results, review findings and resolutions on the PR. Keep failures and skipped checks visible. Verify the [OCI channels](../../runbooks/ci-cd.md).

## Release and recovery

The target is repository source for Preview and the local provider. No live provider or new deployment target is provisioned. If contract drift or unsafe results escape, stop promotion and revert the affected client, schema, generated types, provider and fixtures together. Repeat contract and browser tests. Preserve the last reviewed Stable artifact.

Follow-up gates include a verified staging origin, dated source evidence, agreement between deployed provider and client, independent release approval and verification of the served revision. Archive this record after verification.

## Integration evidence

[PR 15](https://github.com/andyliu1028/pnw-angler/pull/15) includes the user-requested direct map startup and removal of the cache badge and preset toolbar. No synthetic rules ship in the Preview build. Reviewed the five tabs, preserved the draggable sheet and verified the Stable checksum independently of Preview. Local checks passed for workspace lint, type checking, builds, 36 workspace tests, 20 API tests and six browser tests. The browser suite supplies controlled responses and tests unavailable data and Pacific date rollover. The HTTP provider suite exercises the historical source. Neither suite verifies a live upstream. The independent review found dependency drift and an expired-data risk. We retained existing workspace resolutions, clear old decisions on refresh, and dismiss stale alerts and rule details.


## Stable promotion

Promote the map and inline rule cards once the HTTPS snapshot endpoint, the Stable bundle and the locked release checks pass together. Keep Preview under `/preview/` for development. Test network and validation failures with no locally supplied rule fallback. Verify that the public root and snapshot return the approved release and that rollback restores both. The snapshot date identifies the published data so it can be updated independently of a future live WDFW ingestion feed.
