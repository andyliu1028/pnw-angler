# Multi-Agent Feature Development Runbook

This runbook makes multi-agent development the default workflow for PNW Angler feature work.

## Applies To

Use this workflow for every non-trivial feature, bug fix, data pipeline change, regulation logic change, API change, or user-facing behavior change.

Trivial changes may skip the full workflow when they are limited to typo fixes, formatting-only edits, or dependency metadata with no behavior change. Note the reason in the PR or final change summary.

## Required Gates

```text
1. Coordinator Gate
   Create or update docs/exec-plans/active/<feature>.md.

2. Research Gate
   Required when the feature depends on regulations, source data, platform behavior, third-party APIs, or product ambiguity.

3. Coding Gate
   Implement only the scoped plan.

4. Test Gate
   Add or verify deterministic validation.

5. Review Gate
   Review the final diff against the plan, tests, docs, and product constraints.
```

## Feature Start Checklist

- Read `AGENTS.md`.
- Read `docs/agents/README.md`.
- Read `docs/agents/model-profiles.md`.
- Read the relevant agent profiles in `docs/agents/`.
- Create or update an execution plan using `docs/templates/engineering-plan.md`.
- Fill out the Multi-Agent Workflow section in the execution plan.
- Identify validation commands before editing code.

## Prompt To Start Work

```text
Use the PNW Angler multi-agent workflow.
Read AGENTS.md, docs/agents/README.md, docs/agents/model-profiles.md, docs/runbooks/multi-agent-feature-development.md, and the relevant docs for this task.
Create or update an execution plan first.
Then run the Coordinator, Research if needed, Coding, Test, and Code Review gates.
Feature: <describe the feature>.
```

## How To Enforce The Workflow

- Keep feature plans under `docs/exec-plans/active/` while work is in progress.
- Require the execution plan to include a completed Multi-Agent Workflow section before PR review.
- Require validation output from the Coding or Test Agent before Review Agent signoff.
- Treat missing agent artifacts as a review finding.
- Move completed plans to `docs/exec-plans/done/` with final notes after merge.

## Minimum Evidence For Completion

Every completed feature should have:

- Product intent and acceptance criteria.
- Architecture or implementation notes.
- Research notes when source context was needed.
- Tests or a documented reason tests could not be added.
- Validation command results.
- Code Review Agent findings or explicit no-findings statement.
