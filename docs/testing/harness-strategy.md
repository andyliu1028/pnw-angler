# Harness Strategy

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
- schema validation with Zod
- API contract validation

### Rules-engine validation

Every rule decision should support:

- input fixture
- expected output fixture
- source citation
- override precedence checks

Example:

```json
{
  "date": "2026-07-10",
  "marineArea": "MA10",
  "species": "chinook",
  "expected": {
    "retentionAllowed": true,
    "dailyLimit": 2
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

## Required CI checks

Planned required checks:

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
