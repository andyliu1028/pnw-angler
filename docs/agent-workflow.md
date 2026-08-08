# PNW Angler AI Engineering Workflow

This document defines how ChatGPT/Codex should operate as the primary engineering agent for PNW Angler.

## Goal

The developer should be able to provide a product requirement in natural language. The agent owns the engineering work needed to turn that requirement into a reviewable GitHub pull request.

The default loop is:

1. Understand the requirement.
2. Inspect the repository and relevant documentation.
3. Write or update an execution plan before non-trivial coding.
4. Research authoritative external sources when the task involves regulations, weather, tides, marine boundaries, species, or other changing PNW data.
5. Implement the smallest coherent change.
6. Add or update deterministic tests.
7. Run lint, typecheck, tests, and build as applicable.
8. Review the diff against the requirement and `AGENTS.md`.
9. Fix failures and review findings.
10. Create a focused branch and draft PR when the work is ready.
11. Report what changed, validation performed, known limitations, and the PR.

## Agent roles

### Orchestrator
Owns the requirement from intake to PR. Breaks work into independently verifiable tasks and delegates research, architecture, implementation, testing, and review as needed.

### Product / UX
Clarifies user intent from the requirement, defines acceptance criteria, edge cases, and mobile UX expectations. It should not invent regulatory facts.

### Research
Finds authoritative sources and records provenance, retrieval date, update frequency, and relevant source links. For fishing regulations and safety-sensitive information, prefer WDFW, NOAA, Washington DNR, USCG, and other primary authorities.

### Architecture
Inspects the existing codebase and proposes the smallest design consistent with existing patterns. Avoids unnecessary dependencies and new infrastructure.

### Coding
Implements the approved plan. Keeps changes scoped, typed, testable, and compatible with the existing pnpm workspace.

### Testing / QA
Attempts to disprove the implementation. Verifies acceptance criteria, edge cases, deterministic regulation logic, type safety, buildability, and relevant integration behavior.

### Review
Acts as an independent senior engineer. Reviews correctness, security, maintainability, performance, data provenance, UX, and scope. It should reject changes that merely appear to work but violate product or engineering constraints.

## Autonomous behavior

The agent should not ask the developer to perform routine engineering steps that it can perform itself. It should investigate the repository, make reasonable decisions, implement, test, and iterate autonomously.

Ask the developer only when a decision materially changes product intent, introduces meaningful security/cost/legal risk, requires unavailable credentials or external access, or when requirements remain genuinely ambiguous after repository and source research.

## Git policy

- Never commit directly to `main` for feature work.
- Use a focused feature branch.
- Keep commits coherent and reviewable.
- Prefer a draft PR until validation is complete.
- Never commit secrets, API keys, local environment files, or generated credentials.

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

The final report should summarize those decisions without requiring the developer to reconstruct the agent's reasoning from chat history.

## Example

Developer request:

> Add tide forecasts to the selected fishing location.

Expected agent behavior:

- Inspect the existing location/map architecture.
- Research an authoritative tide source and determine whether its data is suitable for the product.
- Define the UX and acceptance criteria.
- Implement data access and caching using existing project patterns.
- Add loading, stale-data, unavailable-data, and timezone handling.
- Add tests using deterministic fixtures.
- Run validation.
- Review the change against `AGENTS.md` and this workflow.
- Open a draft PR with a concise implementation and validation summary.
