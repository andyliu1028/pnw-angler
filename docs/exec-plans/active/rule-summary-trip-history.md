# Preview rule summaries and fishing history

## Scope

Preview only: [rule requirements](../../features/fishing-regulations/PRD.md) RULE-006 and [trip requirements](../../features/trip-history/PRD.md) TRIP-001–004. Preserve map, catch records and Fish ID. Do not promote Stable. No API changes, account sync or official catch card submission.

## Steps

1. Retain rule card summary, exact status colors, existing expandable details, and supplied season wording (never infer an open interval from a closed period). Explicitly label the optional sample scenario; unavailable real data stays unavailable.
2. Add a Fish it action for the selected area/species that opens a local trip form. Dates and photos persist separately from the existing catch log.
3. Exercise normal, older publication, missing-data and illustrative-rule modes; verify phone layout, map and catch navigation and trip persistence after reload.
4. Run `corepack pnpm docs:check`, `corepack pnpm api:check`, `corepack pnpm preview:build`, and `corepack pnpm preview:e2e`; independently review diffs and do not claim rollout without checking the served revision.

## Evidence

- Planning: independent planner reviewed the current map, dated snapshot, safety constraints, and deployment requirements.
- Product: Preview is for design approval, not a Stable release.
- Engineering: use separate browser-local record namespace, bounded image size and count, no external requests or schema changes.
- Implementation: a separate implementation agent completed the scoped Preview changes and six browser cases.
- Independent review: a third agent identified the restriction-summary ordering and example labeling issues; the implementer corrected them, and independent re-review approved the candidate conditional on final tests.
- QA: documentation checks, API contract checks (61 tests), Preview build, stable-build isolation, and the existing 51 browser regressions passed. Manually inspected 390 × 844 mobile-width map and trip screens; no horizontal overflow. Final suite: 56/57 passed; sole failure was an exact label locator. After correcting the test locator without changing product code, all six focused browser tests passed, including photo upload, reload and deletion, storage errors, sample rules and Stable isolation.

## Release and recovery

Publish only Preview through the canonical publisher after checks/review. Keep Stable pinned; revert Preview changes if smoke checks fail. Preview publication requested; user approval for Stable promotion and live verification remain pending.

The later [snapshot freshness follow-up](snapshot-freshness.md) supersedes the former per-card archive warnings and calendar-age suppression.
