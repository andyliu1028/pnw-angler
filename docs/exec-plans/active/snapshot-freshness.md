# Simplify regulation snapshot freshness

## Scope

[Rule requirements](../../features/fishing-regulations/PRD.md) RULE-002, RULE-005 and RULE-006, and [API requirements](../../features/api-contracts/PRD.md) API-004. Show one source update timestamp. Retain the contents of the latest valid publication, including statuses and limits, across ordinary calendar-day rollover. Remove age-only archive suppression and per-card warning copy. Do not infer an open interval, change rules themselves or independently claim present permission. Keep future-date rejection, validation, source and beach rules, failed-data handling, and live date/verified-evidence/emergency protections unchanged.

## Steps and evidence

- Independent planner defined scope and checks; implementation follows the plan. No API contract changes.
- Test archived-date replacement behavior for both compiled clients, Pacific midnight reload and in-flight snapshot crossing midnight, future and missing/invalid data rejection, and explicit live provider guard behavior.
- Separate implementation and independent review agents completed code and review. Reviewer approved the final receipt-time snapshot check and retained live and data-integrity protections.
- Local validation: docs:check, API contracts (61 passed), Preview production build, stable-build isolation, and full browser suite (63 passed). Includes both channel builds, missing data, future dates, midnight and in-flight query rollover, emergency checks and existing map/catch/Fish ID regressions.

## Release and recovery

Latest source behavior is shared by both compiled clients; deploy only Preview, leaving published Stable byte-pinned until explicitly approved. The previous archive policy remains in the pinned Stable bundle. Verify public Preview revision/status and compare Stable hashes, reverting the Preview change if delivery checks fail. Publication and user approval for Stable promotion pending.
