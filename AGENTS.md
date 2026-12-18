# PNW Angler contributor instructions

Start at the [documentation index](docs/README.md). The [development workflow](docs/engineering/development-workflow.md) defines change sizes, required artifacts, independent review, release and recovery. Use [agent profiles](docs/agents/README.md) for role-specific guidance.

- Inspect the current implementation and preserve unrelated changes. Update the relevant feature documents before changing behavior.
- When asked to work on a GitHub issue, read it with the relevant feature docs. Carry its URL into the execution plan and PR when those records apply. Follow the issue tracking and completion guidance in the development workflow.
- For non-trivial changes, use different agents for planning, implementation and final review. The implementer cannot approve their own work. Record results and resolve findings before merge.
- Prefer typed interfaces, explicit schemas, deterministic tests and reproducible builds. Keep secrets and personal data out of code, test output and deployment logs.
- Store credentials required by GitHub Actions as secrets in the GitHub Environment used by the authorized workflow. Scope access to the intended branch and job. Document the environment, secret name and purpose without recording the value. Follow the [Phoenix credential guidance](tools/phx/README.md#credentials) for deployment and VM administration.
- Preserve source traceability, confidence, freshness and uncertainty. Emergency rules take precedence. Never infer permission from missing data. PNW Angler is unofficial.
- For API work, change [OpenAPI](packages/contracts/openapi.json) first. Regenerate and commit types, validate fixtures and HTTP responses with the shared client, and run the [API checks](docs/engineering/development-workflow.md#api-development). Do not hand-edit generated files or mask service failures with samples.
- OCI Phoenix is canonical. Publish main to [Preview](https://pnw-angler.129-146-236-197.sslip.io/preview/). Keep [Stable](https://pnw-angler.129-146-236-197.sslip.io/) pinned until explicit approval, independent review and release checks. Never revive the retired Expo route.
- For every route or deployment change, search all tracked references, update both indexes, feature UX, templates, automation, smoke tests and runbooks together. Run docs:check and verify public routes and revision before claiming delivery.
- Follow the [testing strategy](docs/engineering/testing-strategy.md) and [release runbook](docs/runbooks/ci-cd.md). Verify the intended deployment target before reporting completion.
