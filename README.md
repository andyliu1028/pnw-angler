# PNW Angler

PNW Angler is a mobile-first fishing regulations assistant for Washington anglers. The product goal is to turn location, date, species, and rule sources into a clear answer: what can I fish for, what can I retain, which gear is allowed, and what limits apply today.

This repository is intentionally structured for agent-first development. Start with `AGENTS.md`, then follow the linked product, architecture, quality, security, and execution-plan documents under `docs/`.

## Current status

Harness bootstrap only. The app implementation is not started yet.

## Near-term MVP

- Cross-platform mobile app for iOS and Android.
- Washington marine-area rule lookup by date, area, and species.
- Plain-English rule summaries with source links and disclaimers.
- Structured rules data model and validator before any user-facing rule decision.
- License-wallet placeholder that deep-links to official WDFW/MyWDFW flows until an official integration exists.

## Agent workflow

1. Read `AGENTS.md`.
2. Read `docs/agents/README.md` and `docs/runbooks/multi-agent-feature-development.md`.
3. Pick or create an execution plan under `docs/exec-plans/active/` for non-trivial work.
4. Record Coordinator, Research if needed, Coding, Test, and Code Review agent outputs in the plan.
5. Keep product and architecture decisions in `docs/`.
6. Add or update mechanical checks whenever adding new behavior.
7. Run the validation checklist before opening a PR.
