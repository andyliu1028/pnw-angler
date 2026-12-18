# PNW Angler documentation

[Stable](https://pnw-angler.129-146-236-197.sslip.io/) · [Preview](https://pnw-angler.129-146-236-197.sslip.io/preview/) (OCI routing pending verification) · [Start a change](engineering/development-workflow.md)

## Feature reviews

Open the requirements to review scope, UX to try a flow, design to inspect implementation choices, or tests to see the evidence. Status describes what a user can try.

| Feature | Status | Requirements | UX | Engineering | Tests |
| --- | --- | --- | --- | --- | --- |
| Interactive map | Approximate boundaries | [PRD](features/interactive-map/PRD.md) | [Walkthrough](features/interactive-map/UX.md) | [Design](features/interactive-map/DESIGN.md) | [Coverage](features/interactive-map/TEST-PLAN.md) |
| Area search | Search across three marine areas | [PRD](features/area-search/PRD.md) | [Walkthrough](features/area-search/UX.md) | [Design](features/area-search/DESIGN.md) | [Coverage](features/area-search/TEST-PLAN.md) |
| Fishing regulations | Local fixtures and incomplete coverage | [PRD](features/fishing-regulations/PRD.md) | [Walkthrough](features/fishing-regulations/UX.md) | [Design](features/fishing-regulations/DESIGN.md) | [Coverage](features/fishing-regulations/TEST-PLAN.md) |
| API contracts | Stable snapshot API and Preview provider options | [PRD](features/api-contracts/PRD.md) | [Walkthrough](features/api-contracts/UX.md) | [Design](features/api-contracts/DESIGN.md) | [Coverage](features/api-contracts/TEST-PLAN.md) |
| Fish ID | WDFW guide and invite-only photo recognition | [PRD](features/fish-id/PRD.md) | [Walkthrough](features/fish-id/UX.md) | [Design](features/fish-id/DESIGN.md) | [Coverage](features/fish-id/TEST-PLAN.md) |
| Fishing history | Preview local trip journal | [PRD](features/trip-history/PRD.md) | [Walkthrough](features/trip-history/UX.md) | [Design](features/trip-history/DESIGN.md) | [Coverage](features/trip-history/TEST-PLAN.md) |

Alerts, License and Settings have partial screens only. Live emergency ingestion, official boundaries, persistent sync and the production backend remain open. Give each its own folder when design begins.

## Where decisions live

| Question | Start here |
| --- | --- |
| Who is the product for? | [Vision and users](product/vision.md) · [Product requirements](product/product-requirements.md) · [Feedback](product/feedback.md) |
| What are the detailed shared contracts? | [Specification](../SPEC.md) · [System overview](architecture/system-overview.md) · [Regulation storage](architecture/regulations-data-store.md) · [Decisions](architecture/decisions/README.md) |
| How should a screen behave? | [Design system](design-system/README.md) and the feature UX above |
| How do we deliver a change? | [Workflow](engineering/development-workflow.md) · [Roles](agents/README.md) · [Testing](engineering/testing-strategy.md) · [CI/CD](runbooks/ci-cd.md) |
| Where is the evidence? | [Execution records](exec-plans/README.md) · [Research](research/README.md) |

Use [templates](templates/README.md) for new features. Keep prioritization, assignments and scheduling in project management.
