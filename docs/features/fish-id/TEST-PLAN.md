# Fish ID validation

| Requirement | Scenario | Expected result |
| --- | --- | --- |
| FISHID-001 | Choose a JPEG and observe requests before and after Identify fish | The preview is local until the explicit action. The API receives the original bytes and media type. |
| FISHID-002 | Return a controlled response with multiple detections, then an empty response | Each fish shows at most three matches in confidence order. The highest-confidence result is highlighted and selected by default. The empty response has a clear message. |
| FISHID-003 | Replace the photo during recognition and exercise invalid and unavailable responses | The prior response never appears. Errors are visible, and the manual guide stays usable. |
| FISHID-004 | Open Fish ID from Map and Catch, cancel, enter a wrong code, then enter a valid code | Fish ID opens with both photo controls locked until the invite and availability checks pass. Unlocking sends no photos or Fishial requests. A saved invite opens Fish ID without a prompt. A protected request that rejects the invite clears it and opens the dialog. An outage locks both photo controls until Fish ID is reopened and passes its availability check. Stable does not call the Fish ID API. |
| FISHID-004 | Alternate wrong codes between the modal and photo upload, then exhaust the allowance | Both paths share the cooldown. Only an authorized upload with allowance reaches Fishial. Each account uses its own token and persistent counter, and the server can use another configured account when one runs out of credits. |
| FISHID-005 | Return a rockfish as the highest-confidence match and serve a catalog from the API | The matching WDFW profile appears automatically. Selecting another result by mouse or keyboard updates the profile and keeps the top-match label in place. The active match remains highlighted and exposes its pressed state to assistive technology. Rainbow trout shows its WDFW reference illustration and profile link. Manual browsing uses the API entries and an unknown species receives a WDFW index link. Salmon profiles show the WDFW full-body, jaw, and tail photos and their notes. |

Run `corepack pnpm preview:build` and `corepack pnpm preview:e2e tests/e2e/fish-id.spec.ts`. For the service, run the API checks and cover missing credentials, upload limits, provider errors and successful normalization with a stubbed Fishial API.
