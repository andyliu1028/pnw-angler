# PNW Angler roadmap

Status reviewed 2026-12-03. Completion requires evidence, not just source files. The original prototype is a UI reference, not a verified fishing-regulation product.

| ID | Milestone | Status | Exit gate |
|---|---|---|---|
| M0 | Foundation recovery | Planning | Reviewed product baseline; mechanical product gate; reproducible install; CI; all existing behaviors tested; independent review |
| M1 | Mobile mock-data app | Pending | Expo builds; iOS/Android device smoke tests; approved UI parity |
| M2 | Authoritative marine boundaries | Pending | MA1–13 source provenance, legal-description validation, spatial tests and GPS uncertainty |
| M3 | Deterministic regulations | Pending | Independently verified MA9/10/11 salmon and lingcod fixtures; traceable decisions and safe unknown |
| M4 | Dataset ingestion and offline sync | Pending | Validated versioned publication, integrity checks, atomic updates, stale warnings and rollback drills |
| M5 | Favorites, alerts and feedback | Pending | Offline favorites, emergency watches, report submission and triage; regression suite passes |
| M6 | Beta readiness | Pending | Device testing, privacy review, monitoring, freshness alarms, release and rollback checklist |
| M7 | Expansion | Ongoing after beta | New fishery/feature meets its own acceptance criteria and all existing regression gates |

## Execution
Start with [M0 recovery](docs/exec-plans/active/m0-foundation-recovery.md). Follow AGENTS.md and docs/agent-workflow.md. Do not claim a milestone done without recording test output, review evidence, and outstanding limitations.

## Product contract
Read [PRD](docs/product/prd.md) and [product documentation gate](docs/engineering/product-documentation-gate.md). Major feature specs are reviewed before implementation; requirement and acceptance IDs must trace to tests. M0-P precedes further feature implementation.

## Scope decisions
- Keep the web prototype as a UI reference; avoid rewriting it unnecessarily.
- Use Expo/React Native for native mobile, shared typed domain and deterministic rules packages.
- Offline regulation access is required before real-data beta; offline does not imply current verification.
- Proposed distribution architecture: immutable dataset artifacts and manifest, with client-side evaluation. Defer general-purpose databases and APIs until a concrete feature requires them. Validate this in an ADR before implementation.
- All new requests enter the backlog with acceptance criteria and feature IDs; continuous feature development is not deferred until M7.
