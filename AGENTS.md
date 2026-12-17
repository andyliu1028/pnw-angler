# PNW Angler contributor instructions

Start at the [documentation index](docs/README.md). The [development workflow](docs/engineering/development-workflow.md) defines change sizes, required artifacts, independent review, release and recovery. Use [agent profiles](docs/agents/README.md) for role-specific guidance.

- Inspect the current implementation and preserve unrelated changes. Update the relevant feature documents before changing behavior.
- For non-trivial changes, use different agents for planning, implementation and final review. The implementer cannot approve their own work. Record results and resolve findings before merge.
- Prefer typed interfaces, explicit schemas, deterministic tests and reproducible builds. Keep secrets and personal data out of code, test output and deployment logs.
- Preserve source traceability, confidence, freshness and uncertainty. Emergency rules take precedence. Never infer permission from missing data. PNW Angler is unofficial.
- For API work, change [OpenAPI](packages/contracts/openapi.json) first. Regenerate and commit types, validate fixtures and HTTP responses with the shared client, and run the [API checks](docs/engineering/development-workflow.md#api-development). Do not hand-edit generated files or mask service failures with samples.
- Default new UI work to `/preview/`. Keep the private site's retired `/mock/` route absent. Promote to `/` only after explicit approval, independent review and release checks. The [Phoenix publisher](docs/runbooks/ci-cd.md) remains separate.
- Follow the [testing strategy](docs/engineering/testing-strategy.md) and [release runbook](docs/runbooks/ci-cd.md). Verify the intended deployment target before reporting completion.
