# Feature Development Harness

This harness defines how PNW Angler work should move from idea to tested release.

## Continuous integration and deployment

Follow the [Phoenix CI/CD runbook](../runbooks/ci-cd.md) for validation, release checks and recovery. Record Expo results separately from the public web release. Verify the downstream publisher and served commit before reporting deployment.

## Core rule

Every feature must include tests, and every change must prove it did not regress existing behavior.

```text
Feature request
  -> feature brief
  -> acceptance criteria
  -> multi-agent execution plan
  -> test plan
  -> implementation
  -> regression validation
  -> release checklist
```

## Agent/Codex workflow

When implementing a feature:

1. Read `AGENTS.md` and the active feature plan.
2. Read `docs/agents/README.md` and `docs/runbooks/multi-agent-feature-development.md`.
3. Use the Coordinator Agent profile to create or update the execution plan.
4. Use the Research Agent profile when the feature depends on source regulations, external APIs, platform behavior, or unresolved product context.
5. Confirm the acceptance criteria are specific and testable.
6. Identify regression risks before editing code.
7. Use the Coding Agent profile to implement the smallest vertical slice.
8. Use the Test Agent profile to add or verify deterministic validation.
9. Run validation commands.
10. Update docs and release note if behavior changes.
11. Use the Code Review Agent profile to review the final diff before marking the feature done.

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

## Regression gate

A pull request should not merge unless:

```bash
pnpm lint
pnpm typecheck
pnpm test
```

pass locally or in CI.

## Multi-agent gate

A non-trivial feature should not move to review unless its execution plan includes:

- Coordinator Agent plan notes.
- Research Agent notes or an explicit "not required" decision.
- Coding Agent scope summary.
- Test Agent validation summary.
- Code Review Agent findings or explicit no-findings statement.

Treat missing agent artifacts as review findings.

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
