# Mobile search and release instructions

> Historical delivery record. See the [current index](../../README.md) for live behavior and outstanding gaps.

## Goal
Make area and publication lookup usable beyond preset buttons. Keep the existing web publisher working.

## Current state and proposed design
Search and Regulations share one query and offer only presets. Give each screen independent state in App.tsx and reuse one labeled input. Normalize numbered area aliases in the mobile view model before existing fixture lookup. Keep rules, source confidence, alerts and map geometry unchanged.

## Multi-Agent Workflow
- Coordinator selected mobile search from the local mobile milestone. Preserve pending workspace changes.
- Research uses repository fixtures and the locked Phoenix workflow. No new regulatory claims or external data.
- Coding adds inputs, empty states, alias handling and a release runbook linked from the harness.
- Test covers aliases, blank, unmatched and existing names. Check Expo web at phone width and run workspace gates.
- Review checks search isolation, fixture uncertainty, CI commands and deploy boundaries.

## Validation commands
Run corepack pnpm lint, corepack pnpm typecheck, corepack pnpm test and corepack pnpm build. In Expo web, type a number, open a result, clear an unmatched query and switch between tabs.

## Rollback plan
Revert only the search changes. No schema or workflow changes.

## Gate results
The test agent added seven lookup cases. Workspace lint, typecheck, tests (36 passed) and build passed. Review flagged Clear contrast and the difference between standalone npm and workspace dependencies. Darkened Clear and exported Expo web. Chrome at 390 × 844 verified independent searches, unmatched text, clearing, and selection of MA11 with unknown status preserved. Native devices were not tested. This slice was later merged in [PR 13](https://github.com/andyliu1028/pnw-angler/pull/13). The Expo preview is deployed separately from the root release.
