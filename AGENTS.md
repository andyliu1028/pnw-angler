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

The TPM coordinates delivery, the Product Manager defines requirements, and the Designer owns design and UX review for changes affecting users. Follow the [role assignments and handoffs](docs/agent-workflow.md#agent-roles). Record the UX impact and designer feedback on the PR. These roles work alongside the independent engineering stages below.

Every non-trivial requirement MUST pass through these distinct stages:

1. **Plan Agent** — independently interprets the requirement, inspects relevant repository context, defines scope and acceptance criteria, and produces the execution plan.
2. **Implementation Agent** — receives the approved plan and implements it. It MUST NOT author the final review/approval for its own changes.
3. **Review Agent** — independently inspects the resulting diff against the requirement, plan, architecture, security, UX, tests, and this file. It MUST be a different agent role/instance from the Implementation Agent.
4. **Fix / Iteration Agent** — addresses actionable review findings. This may be the Implementation Agent or another implementation agent, but it MUST NOT replace the independent Review Agent.
5. **Review Agent re-review** — reviews the updated changes again. Repeat the fix/re-review cycle until all actionable findings are resolved or explicitly accepted by the developer.
6. **Merge gate** — merge is permitted only after the independent Review Agent has no unresolved actionable findings and required automated validation has passed (or documented limitations are explicitly accepted by the developer).

For substantial work, an Orchestrator may coordinate these roles, but the Orchestrator MUST NOT collapse Plan, Implementation, and Review into one agent. Delegation must preserve independent review.

Every change requires a review by an independent agent. Record agent identities, reviewed commit SHA, validation evidence, and verdict using the [PR handoff](.github/pull_request_template.md). Follow the [agent workflow](docs/agent-workflow.md) for fixes and re-review.

## Mandatory product documentation gate

Read [product index](docs/product/README.md), [PRD](docs/product/prd.md), and [ROADMAP](ROADMAP.md) before non-trivial work. Follow [product documentation gate](docs/engineering/product-documentation-gate.md).

- Plan Agent MUST classify changes as major/minor with rationale. Major includes new capabilities, screens, substantial journeys, sources/coverage, rule/geo/offline/permission semantics, privacy or material scope changes.
- Before major feature code, create/update a reviewed product spec in docs/product/specs/ using docs/templates/product-spec.md; link PRD IDs, feature IDs, acceptance criteria and planned tests. Update canonical PRD/catalog if product contract changes.
- Minor fixes still require existing requirement link or rationale and regression tests. Do not divide major work to evade the gate.
- Implementation MUST stop on unresolved material product decisions. Material deviations return to planning; reviewer MUST verify product traceability and acceptance evidence before approval.
- Mechanical enforcement is an M0 deliverable; until implemented, do not claim CI enforces this rule.

## Before coding

1. Read relevant docs.
2. Have the **Plan Agent** create or update an execution plan.
3. Identify validation steps before implementation.
4. Keep changes scoped and reviewable.

## During coding

Follow the [coding standard](docs/engineering/coding-style.md) for TypeScript, React, and regression tests.

- Prefer typed interfaces and schema validation.
- Avoid hidden magic and implicit behavior.
- Add logging around rule evaluation paths.
- Add deterministic tests for regulations logic.
- Treat fishing regulations as safety-sensitive data.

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
