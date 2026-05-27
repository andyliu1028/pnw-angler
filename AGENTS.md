# AGENTS.md

This repository follows an agent-first engineering workflow inspired by OpenAI harness-engineering practices.

## Core principles

- Keep prompts short; move durable knowledge into versioned docs.
- Prefer mechanical validation over subjective review.
- Make tasks decomposable and independently verifiable.
- Preserve context in files, not chat history.
- Every non-trivial feature should have:
  - product intent
  - architecture notes
  - execution plan
  - validation strategy

## Repository map

- `docs/product/` → product requirements and UX decisions
- `docs/architecture/` → system design and ADRs
- `docs/exec-plans/` → active implementation plans
- `docs/runbooks/` → operational and developer workflows
- `docs/testing/` → validation and harness strategy
- `apps/mobile/` → React Native / Expo app
- `services/api/` → backend API and rules engine
- `packages/` → shared packages
- `tools/` → scripts and data tooling

## Agent workflow

### Before coding

1. Read relevant docs.
2. Create or update an execution plan.
3. Identify validation steps before implementation.
4. Keep changes scoped and reviewable.

### During coding

- Prefer typed interfaces and schema validation.
- Avoid hidden magic and implicit behavior.
- Add logging around rule evaluation paths.
- Add deterministic tests for regulations logic.
- Treat fishing regulations as safety-sensitive data.

### Before PR

- Run lint/typecheck/tests.
- Validate generated rule outputs against fixtures.
- Update docs if architecture or workflow changed.
- Ensure no hardcoded secrets or credentials.

## Product constraints

- The app is not an official WDFW application.
- All rules must preserve traceability to source regulations.
- Emergency rule changes must override cached base rules.
- User-facing summaries should prefer clarity over legal jargon.
- Rule confidence and last-updated timestamps should always be visible.

## Decision-making guidance

When uncertain:

1. Prefer correctness over feature count.
2. Prefer explainability over cleverness.
3. Prefer explicit schemas over freeform parsing.
4. Prefer reproducible pipelines over manual editing.
5. Prefer smaller composable services over large coupled systems.
