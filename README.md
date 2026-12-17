# PNW Angler

A mobile-first prototype for exploring Washington marine areas and checking source-linked fishing information.

[Try the mobile prototype](https://pnw-angler.129-146-236-197.sslip.io/mock/) · [Open the reference map](https://pnw-angler.129-146-236-197.sslip.io/) · [Review the product and designs](docs/README.md)

## Current scope

The Expo app and Vite demo share map logic. The mobile client includes search, area details and a small local rules dataset. Boundaries are approximate. Live emergency checks, comprehensive rules and a production backend are still pending. This is an unofficial prototype. Check current WDFW rules before fishing.

## Run locally

Use Node 24 and Corepack with the pnpm version pinned in [package.json](package.json).

```sh
corepack pnpm install --frozen-lockfile
corepack pnpm dev
```

For the mobile experience run `corepack pnpm --filter @pnw-angler/mobile web` or `corepack pnpm mobile`.

For the contract-driven map, run `corepack pnpm preview:dev` and open [local Preview](http://localhost:4174/preview/). See [API development](docs/engineering/development-workflow.md#api-development) to switch from samples to the local HTTP provider and run contract tests. This is separate from the two Phoenix apps above.

## Contribute

Start with the [workflow](docs/engineering/development-workflow.md) and [agent responsibilities](AGENTS.md). Run `corepack pnpm docs:check` for documentation and the workspace checks before merge. The [CI/CD runbook](docs/runbooks/ci-cd.md) distinguishes automatic web releases from the separate mobile prototype. The [full specification](SPEC.md) describes the intended system.
