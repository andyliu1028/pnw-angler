# Fishing regulations engineering design

[Requirements](PRD.md) · [UX](UX.md) · [Design](DESIGN.md) · [Tests](TEST-PLAN.md) · [Index](../../README.md)

## Local resolution

The [view model](../../../apps/mobile/src/mobileViewModel.ts) maps the selection to the [resolver](../../../packages/regulations/src/resolver.ts). It joins [reviewed fixtures](../../../packages/regulations/src/fixtures.ts) by area, species and date. Keep source references and dataset identifiers alongside decisions. The [storage design](../../architecture/regulations-data-store.md) describes the proposed persistent service.

## Hosted reference data

Operators maintain the dated rules snapshots and marine boundaries in the private data repository. Phoenix validates and activates each published revision. Stable and Preview use their own reviewed snapshots. The migration preserves the data date and source links, so moving a file does not make a historical rule current. See the [private reference data delivery plan](../../exec-plans/active/private-reference-data.md).

## Safety boundary

Use deterministic date cases rather than interpreting free text at request time. Require golden cases for matching and missing data. Before publishing live rules, test emergency precedence, expired overrides, conflicting sources and unavailable feeds. Reject a dataset that loses provenance. The dated snapshot map displays the validated publication with one source timestamp, rejects future dates, and does not discard publication statuses or limits simply because today is later than the publication date. Live lookups retain cache/verification and exact-date checks. See the [active plan](../../exec-plans/active/regulations-data-store.md).
