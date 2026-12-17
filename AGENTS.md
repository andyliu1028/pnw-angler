# AGENTS.md

This repository follows an agent-first engineering workflow inspired by OpenAI harness-engineering practices.

## Core principles

- Keep prompts short; move durable knowledge into versioned docs.
- Prefer mechanical validation over subjective review.
- Make tasks decomposable and independently verifiable.
- Preserve context in files, not chat history.
- Every non-trivial feature should have product intent, architecture notes, an execution plan, and a validation strategy.
- **Use multiple independent agents for non-trivial feature work. Planning, implementation, and review MUST be performed by different agent roles/instances.**
- **An implementation agent MUST NOT be the final reviewer or approver of its own changes.**

## Repository map

- `docs/agents/` → agent roles and review responsibilities
- `docs/product/` → product requirements and UX decisions
- `docs/architecture/` → system design and ADRs
- `docs/exec-plans/` → active implementation plans
- `docs/runbooks/` → operational and developer workflows
- `docs/testing/` → validation and harness strategy
- `apps/mobile/` → React Native / Expo app
- `services/api/` → backend API and rules engine
- `packages/` → shared packages
- `tools/` → scripts and data tooling

## Mandatory multi-agent workflow

Every non-trivial requirement MUST pass through these distinct stages:

1. **Plan Agent** — independently interprets the requirement, inspects relevant repository context, defines scope and acceptance criteria, and produces the execution plan.
2. **Implementation Agent** — receives the approved plan and implements it. It MUST NOT author the final review/approval for its own changes.
3. **Review Agent** — independently inspects the resulting diff against the requirement, plan, architecture, security, UX, tests, and this file. It MUST be a different agent role/instance from the Implementation Agent.
4. **Fix / Iteration Agent** — addresses actionable review findings. This may be the Implementation Agent or another implementation agent, but it MUST NOT replace the independent Review Agent.
5. **Review Agent re-review** — reviews the updated changes again. Repeat the fix/re-review cycle until all actionable findings are resolved or explicitly accepted by the developer.
6. **Merge gate** — merge is permitted only after the independent Review Agent has no unresolved actionable findings and required automated validation has passed (or documented limitations are explicitly accepted by the developer).

For substantial work, an Orchestrator may coordinate these roles, but the Orchestrator MUST NOT collapse Plan, Implementation, and Review into one agent. Delegation must preserve independent review.

The agent workflow must record which role performed each stage in the execution plan or PR summary when practical.

## Before coding

1. Read relevant docs.
2. Have the **Plan Agent** create or update an execution plan.
3. Follow `docs/runbooks/multi-agent-feature-development.md` and identify validation steps before implementation.
4. Keep changes scoped and reviewable.

## During coding

- Prefer typed interfaces and schema validation.
- Avoid hidden magic and implicit behavior.
- Add logging around rule evaluation paths.
- Add deterministic tests for regulations logic.
- Treat fishing regulations as safety-sensitive data.

## Continuous integration and deployment

Follow the [Phoenix CI/CD runbook](docs/runbooks/ci-cd.md) for validation, release checks and recovery. Record Expo results separately from the public web release. Verify the downstream publisher and served commit before reporting deployment.

## Before PR / merge

- Run lint/typecheck/tests/build as applicable.
- Validate generated rule outputs against fixtures.
- Update docs if architecture or workflow changed.
- Ensure no hardcoded secrets or credentials.
- Have the **independent Review Agent** review the complete diff.
- Resolve all actionable review findings and re-review after fixes.
- **Do not merge while actionable review findings remain unresolved.**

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
6. **Prefer independent verification over self-review.**
