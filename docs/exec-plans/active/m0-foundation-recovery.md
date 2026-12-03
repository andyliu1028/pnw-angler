# M0 — Foundation recovery

Status: PLANNED / awaiting independent implementation agent. Do not mark complete until independent review and validation are recorded.

## Context and scope
As reviewed 2026-12-03, main contains a web map POC, projection unit tests and engineering documentation. The cross-platform-ui branch is 6 commits ahead and 4 behind main at review time; recheck before integrating. No native app was found at apps/mobile/package.json in either branch. The POC includes approximate polygons and synthetic regulations; it is not suitable for real fishing decisions. No runtime validation was performed during the review.

Goal: preserve current functionality and establish a mechanically enforced foundation before M1. No native app, real regulations, or production data ingestion in M0.

## Agent assignments
- Planning: ChatGPT repository review and this persisted plan.
- Implementation: independent Codex agent/session (not assigned yet).
- Review: separate Codex agent instance, not implementation agent (not assigned yet).
- Fix and re-review: repeat until all actionable findings resolved. Record actual agent identities/roles and evidence. If independent agents unavailable, stop before merge and report blocker.

## Tasks and acceptance criteria
### M0-P — Product definition (prerequisite to feature implementation)
- [x] Draft canonical PRD, vision, personas, journeys, UX guidelines, catalog, and proposed success metrics.
- [x] Draft product spec template and major/minor documentation gate.
- [ ] Independent review of product baseline; resolve material scope decisions and record approval.
- [ ] Implement mechanical product gate per docs/engineering/product-documentation-gate.md, including negative fixture tests and integration with required CI / pnpm verify.
- [ ] Demonstrate a major change missing a reviewed spec or criterion-to-test mapping fails validation, and a compliant change passes.
- [ ] Ensure existing non-trivial feature plans link requirements and tests before activating them.

### M0-UX — UX definition
- [x] Draft mobile experience spec with information architecture, screens, wireframes, edge states and acceptance-to-test mapping.
- [ ] Review proposed navigation and first-launch behavior with developer; record scope decisions and independent review.
- [ ] Capture deterministic web reference screenshots and document design tokens; distinguish actual reference from illustrative wireframes.
- [ ] Link UX criteria to test paths and M1 implementation plan; ensure future major UX work requires reviewed screen/state designs and visual/interaction tests.

### M0-A — Reconcile source
- [ ] Refresh branch comparison and inspect both diffs. Integrate relevant cross-platform-ui changes without losing updated AGENTS.md or agent-workflow.md.
- [ ] Preserve GitHub Pages configuration if applicable; verify asset base paths and deployment behavior. Do not force-push or merge main.
- [ ] Record baseline and integration commit IDs. Keep existing UI behavior.

### M0-B — Reproducible tooling
- [ ] Pin Node/pnpm versions; use compatible exact dependency versions; commit generated pnpm-lock.yaml.
- [ ] Fresh clone installs with pnpm install --frozen-lockfile.
- [ ] Fix TypeScript strict failures, including map color lookup if reproduced; configure TS-aware ESLint and resolve actual findings, not disable meaningful checks.
- [ ] Root lint, typecheck, test and build exit zero on a clean checkout.
- [ ] Verify Windows PowerShell instructions and CI Linux path; document any actual platform limitations.

### M0-C — Regression harness
- [ ] Retain and expand projection tests: viewport sizes, zoom scales, panning, tile positions.
- [ ] Implement all MAP feature acceptance tests listed in docs/testing/feature-registry.md.
- [ ] Browser E2E tests use deterministic local tile fixtures and no live network.
- [ ] Capture approved screenshot baselines for default map, selected area, zoomed map and overlay; fixed viewport, fonts, browser and fixtures. Do not silently regenerate baselines to pass.
- [ ] Include test for drag versus tap and map-control interactions preserving selected area; test pointer cancellation.
- [ ] Prove new tests can detect a deliberate representative regression, then revert the mutation.
- [ ] Explicitly label mock data on all affected views; no real retainable claim.

### M0-D — Mechanical gates
- [ ] Implement one root pnpm verify command: repository/plan checks, lint, typecheck, unit and interaction tests, E2E/visual checks, build. Fail on missing required checks or nonzero exit.
- [ ] GitHub Actions runs the same verification on PRs and main, frozen lockfile, least privilege, and uploads failure diagnostics.
- [ ] Configure required status checks/branch protection if authorized; otherwise document exact administrative action needed. No fake approval or skipped checks marked passed.
- [ ] Add feature/bug issue templates and PR checklist with acceptance criteria, regression risks and test evidence.
- [ ] Validate registry references and plan status; do not claim this mechanically proves independent review.

### M0-E — Documentation and handoff
- [ ] Update README status and reproducible Windows setup.
- [ ] Update bootstrap plan and feature registry to reflect only verified behavior.
- [ ] Link ROADMAP.md and active plans from AGENTS.md; keep existing independent-agent requirement.
- [ ] Document M1 package boundaries and proposed dataset ADR, without implementing unnecessary services.
- [ ] Open focused draft PR; attach actual command output, test counts, screenshot diffs, CI URL and independent review results. Record blockers and rerun after fixes.

## Validation
Run from repository root (after installing pinned Node/pnpm):
```sh
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm verify
```
Implementation agent defines browser install and E2E commands and records exact invocations. CI must fail closed. Never substitute an unexecuted command for a passing result.

## Risks and rollback
Preserve source commits and existing tests; revert the recovery PR if a regression escapes. Keep mock datasets clearly separated from production data. CI browser screenshots can be platform-sensitive; pin environment and use deterministic fixtures. Do not merge until separate review and required validation pass.

## Evidence ledger
| Gate | Status | Evidence |
|---|---|---|
| Baseline branch comparison | Reviewed | GitHub compare main...feature/cross-platform-ui (2026-12-03) |
| Clean install/build | Not run | Pending implementation |
| Existing + new tests | Not run | Pending implementation |
| CI and required checks | Not verified | Pending implementation |
| Independent review | Not performed | Pending separate review agent |
| Product baseline and policy | Drafted | docs/product/README.md and docs/engineering/product-documentation-gate.md |
| Product gate automation | Not implemented | Pending M0 implementation |
| UX baseline | Drafted, not approved | docs/product/specs/mobile-experience.md |

## Next milestone
Only after M0 exit gate, create M1 mobile mock-data plan and implement the first vertical slice without losing the verified web behavior.
