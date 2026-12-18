# Fishing regulations validation

[Requirements](PRD.md) · [UX](UX.md) · [Design](DESIGN.md) · [Tests](TEST-PLAN.md) · [Index](../../README.md)

Run `corepack pnpm test` from the root. Record actual results by commit in the execution plan. A manual case below is a test instruction, not evidence of a pass.

| Requirement | Check and expected outcome | Method |
| --- | --- | --- |
| RULE-001 | Check MA10 steelhead fixture source and catch record metadata. | Unit |
| RULE-002 | Test a reviewed salmon window and an uncovered date. Expect unknown for the gap. | Unit |
| RULE-003 | Confirm the MA10 consumption advisory does not change the retention result. | Unit |
| RULE-004 | Add cases for active, expired and absent updates and assert version and source. | Pending integration |
| RULE-005 | Check the publication date, confidence, and official link at phone width. Both channels omit missing fields and keep supplied values and the publication date for an older valid snapshot. | Pending acceptance |
| RULE-006 | At phone width, inspect the collapsed and expanded rule card. Check that the status badge matches the legend and that closure dates retain their qualifiers. Verify that older and next-day snapshots retain reported statuses and limits, including across midnight during a request. Future, failed, and invalid snapshots leave rule fields empty. The retired sample URL loads the same publication as the regular map. | Browser |

[Resolver tests](../../../packages/regulations/src/resolver.test.ts) exercise the local cases. Review each change against the [source PDF](../../research/sources/25WAFW_LR9.pdf). The PDF alone cannot establish current emergency status.
