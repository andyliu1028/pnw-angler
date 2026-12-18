# Start a feature

For a major feature create `docs/features/<slug>/` using lowercase words separated by hyphens. Add a row to the [index](../README.md) with links to each file. Use [Interactive Map](../features/interactive-map/PRD.md) as a filled example.

| Copy | Destination | Owner |
| --- | --- | --- |
| [Product requirements](PRD.md) | PRD.md | Product |
| [UX walkthrough](UX.md) | UX.md for user-facing changes | UX |
| [Engineering design](DESIGN.md) | DESIGN.md | Engineering |
| [Test plan](TEST-PLAN.md) | TEST-PLAN.md | QA |
| [Execution plan](execution-plan.md) | docs/exec-plans/active/slug-change.md | Planner |

For a service-only feature include the exact line `Surface: internal` in the PRD and explain why UX is inapplicable. Otherwise link [Preview](https://pnw-angler.129-146-236-197.sslip.io/preview/) from UX. Store supporting visuals in a feature-local mockups folder when used. Give each requirement a permanent, globally unique uppercase prefix and three-digit number. Use the PRD bullet format `- **MAP-001** Expected behavior` and put the same ID in the first test table column with a nonempty check in the second. Stage new paths before running `corepack pnpm docs:check`. Replace all prompts before review.

See [smaller changes](../engineering/development-workflow.md), [brief](brief.md) and [release checklist](release-checklist.md).
