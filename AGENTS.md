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

- `docs/agents/` → reusable agent role profiles and workflow ownership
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
3. Follow `docs/runbooks/multi-agent-feature-development.md` for non-trivial feature work.
4. Identify validation steps before implementation.
5. Keep changes scoped and reviewable.

### Multi-agent feature workflow

Non-trivial feature work should use the repository agent profiles:

1. Coordinator Agent creates or updates the execution plan.
2. Research Agent gathers authoritative context when needed.
3. Coding Agent implements the scoped change.
4. Test Agent adds or verifies deterministic validation.
5. Code Review Agent reviews the final diff.

Record agent outputs in the execution plan or durable docs under `docs/`.

### During coding

- Prefer typed interfaces and schema validation.
- Avoid hidden magic and implicit behavior.
- Add logging around rule evaluation paths.
- Add deterministic tests for regulations logic.
- Treat fishing regulations as safety-sensitive data.

### Continuous integration and deployment

Follow the [Phoenix CI/CD runbook](docs/runbooks/ci-cd.md) for validation, release checks and recovery. Record Expo results separately from the public web release. Verify the downstream publisher and served commit before reporting deployment.

## Before PR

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
