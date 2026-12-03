# Product documentation gate

## Classification
Major = any new user-facing capability, screen or substantial journey change; new external data source or supported fishery/geography; regulation interpretation, boundary, freshness, offline or permission semantics; privacy/account/monetization change; breaking behavior or material change to product scope. When uncertain classify as major. Small bug fixes restoring documented behavior, cosmetic adjustments and internal refactors may be minor; still need linked requirement or rationale, tests and regression validation. Never split a major feature into small PRs to evade gate.

## Mandatory sequence
1. Planning agent reads product index, PRD, relevant spec and roadmap.
2. Record major/minor classification and rationale. For major work create/update docs/product/specs/<feature>.md using product-spec template BEFORE app code changes; update PRD and catalog if contract changes. Record stable requirement/feature/acceptance IDs, journey, edge states, scope, metrics, risks and source/privacy obligations. Product approval means developer-approved scope or documented delegated decision; unresolved material decisions block implementation.
For major user-facing changes, include navigation, screen wireframes or equivalent interaction descriptions, loading/empty/error/offline states, accessibility, and planned visual and behavioral tests. Review UX before implementation; document N/A for non-UI features. 
3. Link approved spec and requirements from active engineering plan; map acceptance criteria to planned tests. Add/update feature registry. Minor work may reference existing spec or PRD and explain why no product change.
4. Implementation agent follows plan, updates product docs if behavior changes (material deviation returns to planning), adds tests and runs regression suite.
5. Independent review verifies classification, actual product behavior, test coverage and traceability. No merge with missing documentation, unresolved decisions, failed tests or actionable review findings. Documentation-only work can be reviewed without fake app test evidence.

## Mechanical enforcement (M0 implementation task)
Add a machine-readable per-change record (e.g. .json under docs/changes) with classification, rationale, product spec path, requirement IDs, feature IDs, criterion-to-test mapping, plan path and status. CI must validate required fields, paths, IDs, major-spec presence and meaningful requirement/criterion mapping; use PR diff to flag unclassified app/data behavior changes and require explicit minor rationale. Require evidence that approved major spec predates implementation (reviewed planning commit or separate planning PR); independent reviewer verifies semantics, not just presence. Do not infer approval from a text flag alone. Add negative fixture tests for missing spec, invalid ID/path, missing test mapping, unclassified change and minor bypass. Integrate into pnpm verify and required PR check; fail closed. Do not claim automation can determine major/minor semantics or verify independent reviewer identity by itself.

## Current status
Policy and templates are documentation in the M0 planning branch. Mechanical checker, CI and branch protection remain implementation tasks; no gate is represented as active until demonstrated by passing positive and failing negative checks.
