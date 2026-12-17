# Agent Profiles

This directory defines reusable agent roles for PNW Angler. Keep stable role behavior here so feature prompts can stay short and task-specific.

## Required Feature Workflow

Every non-trivial feature should use this sequence:

```text
Coordinator Agent
  -> Research Agent, when product or source-regulation context is needed
  -> Coding Agent
  -> Test Agent
  -> Code Review Agent
```

The workflow is intentionally artifact-driven. Agents should write or update repo files instead of relying on chat history.

## Profiles

- `model-profiles.md` - recommended model, reasoning-effort, and verbosity defaults.
- `coordinator-agent.md` - decomposes feature requests into execution plans.
- `research-agent.md` - gathers authoritative source and product context.
- `coding-agent.md` - implements scoped changes from an execution plan.
- `test-agent.md` - designs and verifies deterministic validation.
- `code-review-agent.md` - reviews diffs for defects, regressions, and missing tests.

## Durable Artifacts

- Stable agent behavior lives in `docs/agents/`.
- Active feature plans live in `docs/exec-plans/active/`.
- Research findings live in `docs/research/` when needed.
- Validation strategy lives in `docs/testing/`.
- Developer workflow runbooks live in `docs/runbooks/`.

## Lightweight Prompt Pattern

Use this shape when starting a feature:

```text
Use the PNW Angler multi-agent workflow.
Read AGENTS.md, docs/agents/README.md, and docs/runbooks/multi-agent-feature-development.md.
For this feature: <brief task>.
Create or update the execution plan first, then follow the agent gates.
```
