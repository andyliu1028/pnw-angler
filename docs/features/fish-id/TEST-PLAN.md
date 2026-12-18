# Fish ID validation

| Requirement | Scenario | Expected result |
| --- | --- | --- |
| FISHID-001 | Choose a JPEG and observe requests before and after Identify fish | The preview is local until the explicit action. The API receives the original bytes and media type. |
| FISHID-002 | Return a controlled response with multiple detections, then an empty response | Matches appear under their respective fish, and the empty response has a clear message. |
| FISHID-003 | Replace the photo during recognition and exercise invalid and unavailable responses | The prior response never appears. Errors are visible, and the manual guide stays usable. |
| FISHID-004 | Try hosted Preview with no code, a wrong code, a valid code and an exhausted allowance | Only a valid code with available allowance reaches Fishial. Stable makes no Fish ID availability request. |

Run `corepack pnpm preview:build` and `corepack pnpm preview:e2e tests/e2e/fish-id.spec.ts`. For the service, run the API checks and cover missing credentials, upload limits, provider errors and successful normalization with a stubbed Fishial API.
