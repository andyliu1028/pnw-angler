# Development workflow

Use one feature folder per capability and one execution plan per non-trivial delivery. The [index](../README.md) links current designs.

## Track work in GitHub Issues

1. Use [GitHub Issues](https://github.com/andyliu1028/pnw-angler/issues) for the backlog. Use a feature request for new behavior or a bug report for an observed problem. Track priority, ownership, status and dependencies on the issue. Triage incorrect regulation answers ahead of ordinary feature work.
2. Start agent work by sharing the issue URL and asking for planning or implementation. The coordinator uses the issue and relevant feature docs to scope the work. Link the issue from the execution plan and link the plan from the issue or PR.
3. Reference the issue in each PR. Use `Refs #123` for partial work or when completion depends on deployment verification. Use `Closes #123` when merging to `main` completes the issue. If completion requires Preview or Stable, record the verified revision and close the issue after that check. [GitHub issue linking](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/linking-a-pull-request-to-an-issue)

## Choose the smallest sufficient record

| Change | Product and UX | Engineering and tests | Delivery |
| --- | --- | --- | --- |
| Small, such as fixing alignment | Describe expected behavior in the PR | Regression check or reason automated coverage does not apply | PR checklist and review |
| Medium, such as adding a search filter | Update existing requirements or use a [brief](../templates/brief.md). Include UI states if changed | Short design and test cases in the plan, linked to any existing feature docs | Execution plan |
| Major, such as introducing offline sync | PRD, plus UX and an interactive preview for user-facing work | Design and test plan in the feature folder | Execution plan with release and rollback |

Treat a new user journey, storage contract or system boundary as major. Escalate uncertain scope during planning. Apply the regulation checks at every size. Documentation-only changes can use link and content validation in place of behavior tests when no code changed.

## From idea to release

1. **Frame the change.** Product and the coordinator identify the user problem, current limitations, non-goals and testable outcomes. Choose an existing feature or use the [templates](../templates/README.md). Record research and source dates when needed.
2. **Review the experience.** UX documents navigation, loading, empty, error and accessibility states. For a major UI change, review Preview with controlled test data and record product feedback and approval before full implementation. Exploration can precede approval. Revisit the decision if scope changes.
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

Documentation CI runs the first command on PRs and main pushes. It checks local inline Markdown file links, indexed feature folders, required files, canonical OCI links and acceptance IDs. It cannot assess product approval, external URL health, test quality or live behavior. Review these explicitly. The existing release workflow checks the web target separately.

## API development

[Contract and provider design](../features/api-contracts/DESIGN.md) · [Acceptance checks](../features/api-contracts/TEST-PLAN.md)

| Stage | Data source | Gate |
| --- | --- | --- |
| Design and UI development | Deterministic validated fixtures | Review normal, empty, unavailable and emergency states |
| Backend and integration | Local HTTP service with historical data | Same schema and semantic checks as simulated responses |
| Preview acceptance | Staging API for each ready feature | Verify provider, source date and failure behavior before sign-off |
| Production | Approved live provider | No sample fallback, trusted origin, current evidence, explicit approval |
| Regression | Both mocks and HTTP | Repeat contract, failure and browser tests on every relevant change |

Start with [OpenAPI](../../packages/contracts/openapi.json). Run `corepack pnpm api:generate` after editing and commit the generated changes. Keep deterministic factories for rule scenarios. Add seeded Faker generation only when additional coverage justifies it.

From the repository root after a frozen install, run the checks below. Install Chromium once where needed.

```sh
corepack pnpm api:check
corepack pnpm preview:build
corepack pnpm exec playwright install chromium
corepack pnpm preview:e2e
```

Preview shows the bundled WDFW snapshot and its date by default. For the local reference API, start `corepack pnpm api:serve` in one terminal. In another set `VITE_API_BASE_URL=http://127.0.0.1:8787` in the process environment before starting Preview. Open [the map](http://localhost:4174/preview/). The local service uses historical records and cannot verify current emergency rules. Preview leaves unverified species statuses blank.

### Promotion policy

[Phoenix](../runbooks/ci-cd.md) publishes main to [Preview](https://pnw-angler.129-146-236-197.sslip.io/preview/). Keep [Stable](https://pnw-angler.129-146-236-197.sslip.io/) pinned. Expo is a separate local client. Search all tracked references on every route change and update docs, harness and tests in the same PR.

Require the API contracts check, independent review and explicit approval before promotion. Reject invalid schemas, stale generated output, incompatible v1 changes, mock or HTTP mismatches, failing integration tests and production sample configuration. Configure branch protection separately. Use feature branches and PRs today. Route hotfixes through Preview too.

Set `RELEASE_CHANNEL=stable` for a production build. Stable fetches its same-origin snapshot by default. A cross-origin override requires an approved HTTPS `VITE_API_BASE_URL`. Preview and Stable use different base paths and build settings. Test the resulting production artifact privately against its configured origin, then promote those exact bytes. Record the source revision, artifact digest and rollback version. Phoenix serves the published snapshot as part of the release archive.

## Regulation safety

For rules, boundaries, emergency changes or user-facing interpretations, verify authoritative sources and effective dates, test dataset version and provenance, and add golden fixtures for a known answer, a negative case and missing evidence. Exercise emergency precedence and safe fallback. Review confidence, last-updated metadata, plain-language warnings and source access. Never mark a pending safety check as passed.
