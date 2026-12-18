# Contract and UI validation

[Requirements](PRD.md) · [Delivery record](../../exec-plans/active/api-contracts.md)

| Requirement | Action and expected result | Method |
| --- | --- | --- |
| API-001 | Check generation against committed types. Change a response property without regenerating, then remove a required response field versus the base revision. Expect drift and compatibility failures respectively. | Generation check and compatibility comparison |
| API-002 | Exercise the live routes over fixtures and local HTTP. Check the published snapshot against its response schema. Remove a required field, change an enum or supply malformed error JSON. Expect rejection. | [Contract suite](../../../tests/contract/) |
| API-003 | Select Area 10, change species and inspect the labels. Verify the map opens without a dialog. Repeat on a narrow screen with the keyboard. | [Browser suite](../../../tests/e2e/) and [walkthrough](UX.md) |
| API-004 | Compare a reviewed opening with a closure override and then unknown, duplicate, stale, unsupported, missing-source and failed-network cases. Only the first may display open. | Client tests and manual provider fault injection |
| API-005 | Build Stable with its same-origin API. Verify that its bundle excludes the Preview data, rejects HTTP API overrides, loads the dated snapshot, and shows unavailable regulations when the API fails. | Build test and release review |

Run the [workflow checks](../../engineering/development-workflow.md). Record the provider, dataset version and query date with the results. The table includes manual release checks. An HTTP test with a local fixture server does not verify staging or WDFW.
