# Bootstrap Foundation Execution Plan

> Historical delivery record. See the [current index](../../README.md) for live behavior and outstanding gaps.

## Objective

Bootstrap the repository using an agent-first harness engineering workflow.

## Deliverables

- Repository structure
- AGENTS.md guidance
- Architecture overview
- Testing and validation strategy
- Initial product direction
- Execution-plan workflow

## Planned next steps

### Phase 1 — repository foundation

- [x] Initialize monorepo structure
- [x] Configure pnpm workspace
- [x] Setup Expo application
- [ ] Setup backend API service
- [ ] Setup shared TypeScript config
- [x] Setup lint/typecheck/test tooling
- [ ] Setup CI workflows

### Phase 2 — rules platform

- [ ] Define regulation schema
- [ ] Define emergency-rule override model
- [ ] Create fixture dataset
- [ ] Build deterministic rules evaluator
- [ ] Build source traceability model

### Phase 3 — mobile MVP

- [ ] Interactive marine-area map
- [ ] Today's rules screen
- [ ] Species detail pages
- [ ] Rule explanation UI
- [ ] Source citation UI

## Acceptance criteria

The bootstrap is considered complete when:

- agents can discover architecture and workflows from repository files
- validation steps are documented
- work can be split into independently executable plans
- future contributors do not need chat history to continue work

## Current local validation

Use Corepack so the repository's pinned pnpm version is used consistently:

- `corepack pnpm test`
- `corepack pnpm typecheck`
- `corepack pnpm lint`
- `corepack pnpm build`

The mobile app can be started with `corepack pnpm mobile`. Emulator validation is not required for schema, fixture, and TypeScript work, but it should be added before native map, location, deep-link, or offline-cache features are accepted.
