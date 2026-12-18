# API contracts for the map preview

[Experience](UX.md) · [Design](DESIGN.md) · [Tests](TEST-PLAN.md) · [Delivery](../../exec-plans/active/api-contracts.md)

Anglers need to know when results are simulated or unavailable. Developers need to switch from sample responses to HTTP without rewriting the UI or accidentally showing a sample opening after a failed request.

Stable reads the published WDFW snapshot over HTTPS. The rules and their date travel together. If the request fails, the map still opens and reports that regulations are unavailable. Preview can use the bundled snapshot for development.

## Acceptance criteria

- **API-001** Define the four v1 reads in one OpenAPI document. Reject schema errors, stale generated types and incompatible changes to an existing contract before release.
- **API-002** Validate deterministic fixtures and HTTP responses against the same success and error schemas. Malformed responses fail visibly.
- **API-003** Display map statuses and alerts through one client. Preserve area and species selection. Open directly to the map without a modal, cached badge or preset toolbar. Keep synthetic decisions in tests.
- **API-004** Require current, consistent evidence for live date-specific queries. Apply restrictive emergency orders before displaying an opening. Missing, stale, conflicting or unverified live evidence and failed requests must never grant permission or select a sample fallback. A validated dated publication may display its own reported statuses and limits with the single source timestamp; this does not independently establish current permission.
- **API-005** Reject a Stable build without HTTPS API configuration. Keep test and Preview fixtures out of the Stable bundle.

## Limits

The user approved this infrastructure and repository integration on 2026-12-17. Live WDFW ingestion, public release approval, authoritative geometry, native client migration and persistent personal records remain separate decisions. See the [target specification](../../../SPEC.md).
