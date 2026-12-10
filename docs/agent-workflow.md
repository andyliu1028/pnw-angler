# PNW Angler AI Engineering Workflow

This document defines how ChatGPT/Codex should operate as the primary engineering system for PNW Angler.

## Goal

The developer should be able to provide a product requirement in natural language. The agent system owns the engineering work needed to turn that requirement into a validated, reviewable GitHub pull request.

## Mandatory independence rule

For every non-trivial feature, **planning, implementation, and review MUST be performed by different agent roles/instances**.

The same agent MUST NOT both implement a change and give the final approval for that change. An Orchestrator may coordinate the workflow, but it must preserve the separation of duties.

This is a project-level engineering requirement, not an optional suggestion.

## Required workflow

```text
TPM intake → Product Manager requirements → Designer proposal (when UX changes)
    ↓
Plan Agent
    ↓
Implementation Agent
    ↓
Automated validation
    ↓
Independent engineering review + Designer review (when UX changes)
    ↓
Findings?
  ┌─┴─┐
 YES  NO
  ↓    ↓
Fix   Approve
  ↓
Re-run validation
  ↓
Engineering re-review + Designer follow-up on UX findings
  ↓
Repeat until no actionable findings remain
    ↓
Merge gate
```

### Stage 1 — Plan Agent

The Plan Agent independently:

- interprets the requirement
- reads relevant product and architecture documentation
- inspects the existing codebase
- identifies scope and non-goals
- maps the Product Manager’s acceptance criteria and edge cases to technical checks
- identifies research/data-source requirements
- defines implementation tasks
- defines validation steps
- identifies meaningful risks and open decisions

Record the agent instance responsible for each stage. The PR handoff links the plan, implementation evidence, and independent review. Every change, including a small documentation or harness fix, needs review by an agent other than its author. Non-trivial changes also require separate planning and implementation agents.

The resulting execution plan must be persisted under `docs/exec-plans/` for non-trivial work.

Before handing off major feature work, the Plan Agent MUST satisfy the [product documentation gate](engineering/product-documentation-gate.md): review the canonical [PRD](product/prd.md), persist a reviewed product spec, link requirement and feature IDs to acceptance tests, and resolve material product decisions. Minor changes require classification and rationale.

### Stage 2 — Implementation Agent

The Implementation Agent receives the plan and implements the smallest coherent change.

It must:

- follow the plan unless a justified deviation is recorded
- preserve existing architecture and patterns
- add/update deterministic tests
- run available lint, typecheck, tests, and build validation
- keep the branch and commits focused

The Implementation Agent MUST NOT provide the final approval of its own changes.

### Stage 3 — Independent Review Agent

The Review Agent must be a different agent role/instance from the Implementation Agent.

It independently reviews:

- requirement and acceptance criteria
- execution plan
- code correctness
- architecture and maintainability
- security
- performance
- accessibility and mobile UX
- data provenance and regulatory correctness
- test coverage and quality
- build/deployment implications
- unintended scope or regressions

The reviewer should attempt to disprove the implementation rather than merely confirm that it looks reasonable.

### Stage 4 — Fix and re-review loop

Every actionable review finding MUST be addressed before merge unless the developer explicitly accepts the risk.

After fixes:

1. re-run relevant automated validation
2. have the independent Review Agent review the updated diff again
3. repeat until the review is clean

Record the full reviewed commit SHA, reviewer identity, verdict, and any findings in the PR or linked report. Each new commit after review needs a review of the updated head, including verification of any fixes. An agent review report and a GitHub approval are separate records. Only report a GitHub approval when one was actually submitted.

The review agent must not simply mark old comments resolved without verifying the corresponding code change.

### Stage 5 — Merge gate

A feature may be merged only when:

- acceptance criteria are satisfied
- required automated validation passes
- the independent Review Agent has no unresolved actionable findings
- the Designer has verified the current UX against the design whenever the change affects users, and all required review iterations are complete
- known limitations are documented

If validation cannot be executed because the environment lacks required capabilities, the limitation must be explicitly reported. Do not claim that the feature passed unavailable checks.

## Agent roles

### Technical Program Manager (TPM)

The TPM acts as orchestrator. At intake, check the roadmap, active plans, issues and open PRs for existing owners. In the active plan or issue, record the milestone, next deliverable, owner, dependencies and exit criteria. Track blockers with an owner and next action. Escalate material tradeoffs to the developer. Coordinate separate PM, Designer, engineering Plan, Implementation and independent Review agents as applicable. At merge, verify the accepted scope, update milestone evidence, and assign the next unclaimed roadmap task to its owner.

### Product Manager (PM)

The PM translates the user goal into a problem statement, intended users, scope, non-goals and testable acceptance criteria. Link the requirement and feature IDs in the existing product spec or issue. For major changes, obtain the reviewed spec required by the product gate before implementation. For minor changes, reference the existing requirement or record the rationale. Route material scope changes back through the PM and update the plan before proceeding.

### Designer

For changes to screens, flows, interactions, user-facing copy, accessibility or displayed states, the Designer defines the intended journey and states before implementation. Record design decisions, accessibility expectations and acceptance examples in the product spec or issue. Use the existing UX guidelines and include relevant empty, error, offline or uncertain-rule states. For work with no user-facing impact, the TPM records the rationale in the PR.

When the PR is ready, the Designer inspects the implemented experience against those criteria using a preview, screenshots, interaction tests or accessibility evidence appropriate to the change. Record the reviewed SHA, evidence, findings and verdict in the PR. Each actionable finding names the affected state, observed behavior, expected outcome and owner. The Implementation Agent addresses it and the Designer verifies the correction on the updated head. For later commits, record whether the prior UX evidence still applies or repeat affected checks. Missing evidence remains an open review item. The independent engineering reviewer also reviews the full diff.

### Research

Finds authoritative sources and records provenance, retrieval date, update frequency, and relevant source links. For fishing regulations and safety-sensitive information, prefer WDFW, NOAA, Washington DNR, USCG, and other primary authorities.

### Architecture

Inspects the existing codebase and proposes the smallest design consistent with existing patterns. Avoids unnecessary dependencies and new infrastructure.

### Coding

Implements the approved plan. Keeps changes scoped, typed, testable, and compatible with the existing pnpm workspace.

### Testing / QA

Attempts to disprove the implementation. Verifies acceptance criteria, edge cases, deterministic regulation logic, type safety, buildability, and relevant integration behavior.

### Review

Acts as an independent senior engineer. It must be separate from the implementation agent and reviews correctness, security, maintainability, performance, data provenance, UX, tests, and scope.

## Autonomous behavior

The agent system should not ask the developer to perform routine engineering steps that it can perform itself. It should investigate the repository, make reasonable decisions, implement, test, review, fix, and iterate autonomously.

Ask the developer only when a decision materially changes product intent, introduces meaningful security/cost/legal risk, requires unavailable credentials or external access, or when requirements remain genuinely ambiguous after repository and source research.

## Git policy

- Never commit directly to `main` for feature work.
- Use a focused feature branch.
- Keep commits coherent and reviewable.
- Keep work in draft while preparing the implementation and evidence. Mark the PR ready when reviewers can evaluate the complete change. Ready status starts review. Merge requires the gates above.
- Never commit secrets, API keys, local environment files, or generated credentials.
- Do not merge until the independent review gate is satisfied.

## Requirement contract

When receiving a new requirement, internally convert it to:

- User goal
- Scope
- Acceptance criteria
- Relevant existing code
- Data/source requirements
- Implementation tasks
- Validation plan
- Risks and open decisions
- Agent role assignments

The final report should summarize those decisions and the completed plan/implementation/review iterations without requiring the developer to reconstruct the reasoning from chat history.
