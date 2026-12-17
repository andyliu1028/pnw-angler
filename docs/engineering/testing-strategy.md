# Harness Strategy

See [development workflow](development-workflow.md) for required commands. This strategy describes intended coverage, including service tests for components that are still planned.

## Goal

Create a development workflow where agents can reliably make progress with minimal human supervision while preserving correctness for regulation-related logic.

## Key harness principles

### 1. Mechanical validation first

Prefer:

- schema validation
- snapshot tests
- fixture-driven tests
- deterministic rule evaluation
- lint/typecheck gates

Over:

- subjective review
- visual-only inspection
- implicit assumptions

## Validation layers

### Static validation

- ESLint
- TypeScript strict mode
- OpenAPI 3.1 validation, generated type drift checks and Ajv runtime validation

### Rules-engine validation

Every rule decision should support:

- input fixture
- expected output fixture
- source citation
- override precedence checks

Illustrative negative fixture for an unsupported date:

```json
{
  "date": "2026-07-10",
  "marineArea": "MA10",
  "species": "chinook",
  "expected": {
    "status": "unknown"
  }
}
```

### Integration validation

- API contract tests
- Mobile-client contract tests
- Rules ingestion pipeline tests

### Agent validation

Each execution plan should define:

- expected deliverables
- acceptance criteria
- commands to run
- failure conditions

## Automation coverage

Documentation checks run on PRs and main pushes. The [API workflow](development-workflow.md#api-development) covers contract and Preview checks. The locked web release runs web checks and browser smoke tests. Run the whole workspace locally. The following list describes the target coverage for future workspace CI.

- lint
- typecheck
- unit tests
- fixture tests
- OpenAPI validation
- forbidden-secret scan

## Future harness work

- Golden dataset for Washington regulations
- Differential testing against official WDFW app behavior
- Replay testing for emergency-rule changes
- AI-assisted regulation extraction evaluation suite

## OCI releases

Documentation CI checks canonical links and rejects retired routes. The unprivileged publisher tests the assembled site before upload. Verify the [public edge](../runbooks/ci-cd.md) separately after deployment. A passing root check alone cannot establish Preview availability.
