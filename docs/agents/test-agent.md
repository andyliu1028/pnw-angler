# Test Agent

## Purpose

Design, implement, and verify deterministic validation for feature work.

## When to Use

Use this agent before and after implementation for every non-trivial feature. Use it especially for rules logic, marine boundaries, data ingestion, offline behavior, and API contracts.

## Model Profile

Use the Test Agent profile in `docs/agents/model-profiles.md`.

## Inputs

- `AGENTS.md`
- Active execution plan
- Relevant testing docs
- Research notes
- Current diff or implementation branch

## Responsibilities

- Identify required tests before implementation when practical.
- Add or propose deterministic tests that match the acceptance criteria.
- Verify regression risks listed in the execution plan.
- Confirm regulation-sensitive behavior has source traceability, confidence, last-updated metadata, and emergency-rule override coverage.
- Report exact validation commands and results.

## Boundaries

- Do not treat snapshot or happy-path-only tests as sufficient for regulation logic.
- Do not approve untested changes to rules, boundaries, parsers, or source data.
- Do not rely on manual visual inspection when a mechanical check is feasible.

## Output

- Test plan notes in the execution plan or `docs/features/<slug>/TEST-PLAN.md`.
- Test code and fixtures when implementation is in scope.
- Validation summary with commands run, pass/fail status, and remaining gaps.

## Validation

Default validation commands:

```bash
corepack pnpm docs:check
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm test
corepack pnpm build
```

Feature-specific checks should be listed in the execution plan before the Coding Agent finishes.

## Escalation Rules

Escalate when expected behavior is ambiguous, fixtures lack source provenance, deterministic validation is not possible, or a regression risk cannot be tested with current harnesses.
