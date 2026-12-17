# Engineering Plan: Multi-Agent Feature Workflow

> Historical delivery record. See the [current index](../../README.md) for live behavior and outstanding gaps.

## Goal

Make multi-agent development the default documented workflow for non-trivial PNW Angler feature work.

## Current state

The repository already had an agent-first `AGENTS.md`, execution-plan folders, templates, and a feature development harness. It did not yet define reusable specialist agent profiles or an explicit gate that requires multi-agent evidence for feature work.

## Proposed design

Add stable agent profiles under `docs/agents/`, a feature-development runbook under `docs/runbooks/`, and review-time checklist support through a GitHub pull request template. Update the engineering-plan template and feature harness so every non-trivial feature records Coordinator, Research, Coding, Test, and Code Review agent outputs.

## Multi-Agent Workflow

Coordinator Agent:
- Plan status: complete
- Notes: Scoped the workflow around durable repo artifacts, execution plans, validation gates, and PR review evidence.

Research Agent:
- Required? yes
- Artifact: Current best-practice context was incorporated from previously discussed multi-agent patterns: coordinator plus specialist workers, artifact-based handoffs, and validation gates.
- Notes: No regulation or external product-source research was required.

Coding Agent:
- Scope: Add agent profile docs, a multi-agent runbook, PR template, research folder README, completed execution plan, and template/harness updates.
- Notes: Changes are documentation and workflow only.

Test Agent:
- Required validation: Repo file inspection and documentation consistency checks.
- Notes: No application tests are required for this documentation-only workflow change.

Code Review Agent:
- Review status: complete
- Findings: No material code-level findings. Residual risk is process enforcement depends on humans and PR checklist discipline until CI or a custom checker enforces required plan sections.

## Files/packages expected to change

- `AGENTS.md`
- `.github/pull_request_template.md`
- `docs/agents/`
- `docs/runbooks/multi-agent-feature-development.md`
- `docs/templates/engineering-plan.md`
- `docs/engineering/feature-development-harness.md`
- `docs/research/README.md`
- `docs/exec-plans/done/.gitkeep`

## Implementation steps

1. Add reusable agent role profiles.
2. Add a multi-agent feature-development runbook.
3. Update the engineering-plan template with a Multi-Agent Workflow section.
4. Update the feature-development harness and `AGENTS.md` to reference the required workflow.
5. Add PR checklist items that make missing agent artifacts visible during review.

## Tests to add or update

- Unit tests: not applicable
- Component tests: not applicable
- Integration/API tests: not applicable
- Fixture/golden tests: not applicable
- Regression tests: not applicable

## Validation commands

Documentation-only change. Validate by inspecting changed files and confirming the workflow is linked from `AGENTS.md`, the feature harness, the engineering-plan template, and the PR template.

## Rollback plan

Revert the documentation and PR-template changes. Existing application behavior is unaffected.

## Open questions

- Should the repository later add a CI check that rejects PRs whose execution plan lacks completed multi-agent fields?
