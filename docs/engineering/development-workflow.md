# Development workflow

Use one feature folder per capability and one execution plan per non-trivial delivery. The [index](../README.md) links current designs. Keep scheduling, priorities and task assignments in the project tracker.

## Choose the smallest sufficient record

| Change | Product and UX | Engineering and tests | Delivery |
| --- | --- | --- | --- |
| Small, such as fixing alignment | Describe expected behavior in the PR | Regression check or reason automated coverage does not apply | PR checklist and review |
| Medium, such as adding a search filter | Update existing requirements or use a [brief](../templates/brief.md). Include UI states if changed | Short design and test cases in the plan, linked to any existing feature docs | Execution plan |
| Major, such as introducing offline sync | PRD, plus UX and an interactive preview for user-facing work | Design and test plan in the feature folder | Execution plan with release and rollback |

Treat a new user journey, storage contract or system boundary as major. Escalate uncertain scope during planning. Apply the regulation checks at every size. Documentation-only changes can use link and content validation in place of behavior tests when no code changed.

## From idea to release

1. **Frame the change.** Product and the coordinator identify the user problem, current limitations, non-goals and testable outcomes. Choose an existing feature or use the [templates](../templates/README.md). Record research and source dates when needed.
2. **Review the experience.** UX documents navigation, loading, empty, error and accessibility states. For a major UI change, publish a safe mock with sample data and record product feedback and approval before full implementation. Prototype work can precede approval. Revisit the decision if scope changes.
3. **Design the solution.** Engineering documents contracts, alternatives, data integrity, security, observability, failure modes and recovery. Link cross-feature decisions in [architecture](../architecture/decisions/README.md). Obtain independent technical review before building a major change.
4. **Plan and test.** An independent planner links the requirement IDs, test cases, commands, risks and release target in an [execution plan](../templates/execution-plan.md). QA maps each criterion to a check with an expected result. Record unresolved design questions and defer dependent work.
5. **Implement and verify.** A separate implementer delivers the smallest coherent slice. QA exercises failures and the affected client. Follow the [testing strategy](testing-strategy.md) and record results, limitations and release notes. Check the [release checklist](../templates/release-checklist.md).
6. **Review and merge.** Use a focused branch and PR. A reviewer independent of planning and coding reviews the complete diff for correctness, safety and regressions. Resolve actionable findings and request re-review. Merge only when authorized, findings are closed and required checks pass or limitations are explicitly accepted. Never represent self-review as independent approval.
7. **Verify delivery.** Follow the [CI/CD runbook](../runbooks/ci-cd.md). Verify the served revision and affected flows. Record the release link, result and any rollback. Update feature status and archive completed plans. Reopen the relevant feature documents for follow-up changes.

## Checks

```sh
corepack pnpm docs:check
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm test
corepack pnpm build
```

Documentation CI runs the first command on PRs and main pushes. It checks local inline Markdown file links, indexed feature folders, required files, prototype references and acceptance IDs. It cannot assess product approval, external URL health, test quality or live behavior. Review these explicitly. The existing release workflow checks the web target separately.

## Regulation safety

For rules, boundaries, emergency changes or user-facing interpretations, verify authoritative sources and effective dates, test dataset version and provenance, and add golden fixtures for a known answer, a negative case and missing evidence. Exercise emergency precedence and safe fallback. Review confidence, last-updated metadata, plain-language warnings and source access. Never mark a pending safety check as passed.
