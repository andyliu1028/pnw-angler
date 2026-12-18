# Fishing regulations validation

[Requirements](PRD.md) · [UX](UX.md) · [Design](DESIGN.md) · [Tests](TEST-PLAN.md) · [Index](../../README.md)

Run `corepack pnpm test` from the root. Record actual results by commit in the execution plan. A manual case below is a test instruction, not evidence of a pass.

| Requirement | Check and expected outcome | Method |
| --- | --- | --- |
| RULE-001 | Check MA10 steelhead fixture source and catch record metadata. | Unit |
| RULE-002 | Test a reviewed salmon window and an uncovered date. Expect unknown for the gap. | Unit |
| RULE-003 | Confirm the MA10 consumption advisory does not change the retention result. | Unit |
| RULE-004 | Add cases for active, expired and absent updates and assert version and source. | Pending integration |
| RULE-005 | Check last update, confidence, official link and unavailable-feed warning at phone width. For a valid snapshot older than today, show the supplied status and one update date, not repeated archive warnings. | Pending acceptance |
| RULE-006 | At phone width, inspect the collapsed and expanded rule card, confirm status swatch color equals the matching legend swatch, closure dates are not called opening dates, and sample mode is clearly labeled. Test older and next-day snapshots (including in-flight request crossing midnight) with unchanged reported statuses/limits, reject future, failed and invalid snapshots, and never substitute sample rules automatically. The sample scenario illustrates a known closed status and its previous opening dates. | Browser |

[Resolver tests](../../../packages/regulations/src/resolver.test.ts) exercise the local cases. Review each change against the [source PDF](../../research/sources/25WAFW_LR9.pdf). The PDF alone cannot establish current emergency status.
