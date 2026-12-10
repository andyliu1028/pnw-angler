# Feature Development Harness

This harness defines how PNW Angler work should move from idea to tested release.

## Core rule

Every feature must include tests, and every change must prove it did not regress existing behavior.

```text
Feature request
  -> product classification / major product spec
  -> feature brief
  -> acceptance criteria
  -> test plan
  -> implementation
  -> regression validation
  -> release checklist
```

## Agent/Codex workflow

When implementing a feature:

1. Read `AGENTS.md`, the [PRD](../product/prd.md), the [product gate](product-documentation-gate.md), and active plan. Major features require a reviewed product spec before coding; minor changes require classification and rationale.
2. Confirm the acceptance criteria are specific and testable.
3. Identify regression risks before editing code.
4. Add or update tests first where practical.
5. Implement the smallest vertical slice.
6. Run validation commands.
7. Update docs and release note if behavior changes.
8. Mark the feature done only when all acceptance criteria pass.

## Test expectations by feature type

| Feature type | Required test coverage |
|---|---|
| UI behavior | Component/interaction tests |
| Rules logic | Unit tests and golden fixtures |
| Marine boundaries | GeoJSON validation and point-in-polygon tests |
| Data updates | Parser tests and dataset diff tests |
| Backend API | Contract and integration tests |
| Mobile sync | Offline/online sync tests |
| Feedback intake | API, validation, and persistence tests |

## Product and regression gate

The independent reviewer must reject missing product traceability or unresolved material decisions. Implement the mechanical product gate as part of M0; until then this is a mandatory review requirement, not an active CI check.


A pull request should not merge unless:

```bash
pnpm lint
pnpm typecheck
pnpm test
```

pass locally or in CI.

## Regulation-sensitive gate

For changes affecting rule decisions or boundaries, also require:

- Golden fixture tests.
- Source trace assertions.
- Safe fallback assertions.
- Dataset version assertions.
- Manual review of changed source assumptions.

## Feature plan locations

```text
docs/exec-plans/backlog/   Ideas not yet active
docs/exec-plans/active/    Current implementation plans
docs/exec-plans/done/      Completed plans with final notes
```

## Recommended branch naming

```text
feature/<short-name>
fix/<short-name>
data/<short-name>
docs/<short-name>
```
