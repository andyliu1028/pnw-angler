# Map API design

[Requirements](PRD.md) · [Tests](TEST-PLAN.md) · [Workflow](../../engineering/development-workflow.md)

## Contract boundary

[OpenAPI 3.1](../../../packages/contracts/openapi.json) owns the JSON wire format. The TypeScript domain model in [regulations](../../../packages/regulations/src/types.ts) can retain richer internal evidence. The provider explicitly projects that model into the smaller v1 response.

| GET under `/api/v1` | Purpose |
| --- | --- |
| `/areas` | Supported area IDs and names |
| `/species` | Supported species IDs and names |
| `/alerts?date=YYYY-MM-DD` | Emergency changes for the query date |
| `/areas/{areaId}/regulations?date=YYYY-MM-DD` | Dated rows, dataset version, freshness and emergency verification |

Generate types with openapi-typescript. Ajv checks payloads at runtime because a TypeScript assertion cannot establish what crossed the network. The [shared client](../../../packages/api-client/index.ts) validates responses and combines the selected rule with relevant alerts. Schema validity alone cannot establish currency, source trust or legal permission.

## Stable snapshot

Stable requests `/api/v1/snapshot.json` over HTTPS. Phoenix serves a validated, dated WDFW snapshot from its local copy of the private data publication. The snapshot format carries the covered marine area IDs, species, rule details and source URLs. Stable and Preview both read marine boundaries from that publication over HTTPS. Hosted Preview reads its own dated snapshot. The snapshot uses the same format with all 16 WDFW areas. A client can display an older eight-area, six-species publication and leave areas outside its coverage blank. New shellfish cards appear when the provider includes them. The marine-area response carries general beach rules as reference text, with no area-wide harvest status or limit. The **WDFW regulation updated** label uses the data date. The snapshot path has no live-sync timestamp. After the stated Pacific date, both channels hide status badges, limits and beach harvest details. Rule cards link to official sources. Dated snapshots do not establish whether emergency alerts are active. Existing live regulation endpoints still require live provenance and current emergency-rule evidence.

The browser fetches the snapshot on load and refresh. When the request or validation fails, Stable removes the displayed rules and shows **Regulations unavailable**. The dated snapshot is published with the web artifact, so the frontend and data can be rolled back together.

## Providers and failure handling

- [Sample factories and MSW](../../../packages/mock-api/index.ts) supply reproducible scenarios. Local tests can provide a dated fixture. Hosted Preview reads its reference data from Phoenix. A configured API origin selects the separate HTTP provider for development. Live providers can return the optional `X-PNW-WDFW-Synced-At` response header after a successful WDFW sync. The page shows a timestamp when all displayed areas report the same sync. API data refreshes every five minutes and at Pacific date changes. Tests can intercept requests without shipping a service worker to the app.
- The [local HTTP service](../../../apps/api/server.ts) exercises serialization and routing against test data. Its reviewed slice has limited coverage and no live emergency feed. Unsupported species and dates must remain unknown.
- Set `VITE_API_BASE_URL` to a provider origin without `/api/v1`. Keep secrets out of public build variables. A failed HTTP request stays failed. Revert the release or show unavailable data rather than switching to fixtures.

For production, configure the client in production mode. Require `X-PNW-Data: live` on successful responses. For cross-origin calls the service must allow the app origin and expose `X-PNW-Data` and, when supplied, `X-PNW-WDFW-Synced-At`. Reserve demo, mock and reference dataset prefixes for tests. A header identifies a provider claim. Release reviewers must independently verify the origin and evidence.

No account, GPS or catch data is required for these requests. Log operation name, revision, status and validation failure category only. Do not log raw payloads. For a breaking change, introduce a versioned endpoint and migrate consumers before retiring the old schema.
