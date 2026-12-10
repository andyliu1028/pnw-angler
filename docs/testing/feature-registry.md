# Feature registry

Initial planning inventory; status reflects source inspection, not runtime verification. Each feature has stable ID and must link to actual automated tests before being declared verified. Add new IDs via a feature brief; preserve existing tests unless an explicitly approved behavior change updates them.

| ID | Acceptance criterion | Required test | Status |
|---|---|---|---|
| MAP-001 | Default map shows boundaries, no selection or detail card | Browser/component default state | Unverified |
| MAP-002 | Tapping/clicking polygon or marker selects correct area and shows detail | Pointer and keyboard/accessibility interaction | Unverified |
| MAP-003 | Selected area visually highlights; changing area removes old highlight | Selected polygon style and screenshot | Unverified |
| MAP-004 | Zoom buttons and wheel change zoom within supported bounds without clearing selection | Browser zoom controls and wheel | Unverified |
| MAP-005 | Mouse/touch drag pans map; drag is not mistaken for selection | Browser pointer sequences incl. cancellation | Unverified |
| MAP-006 | Boundaries and tiles remain aligned after pan, zoom, resize | Projection unit and deterministic visual tests | Partial source tests only |
| MAP-007 | Empty map tap dismisses details; controls/card interaction does not | Browser background/card/control interaction | Unverified |
| MAP-008 | Species overlay toggles on/off and updates selected area details | Component/browser state and screenshot | Unverified |
| MAP-009 | Demo location marker toggles; does not claim actual GPS | Component/browser interaction | Unverified |
| DATA-001 | Mock regulation and boundary data clearly labeled; no real compliance claim | UI content test | Unverified |
| RULE-001 | Identical inputs and dataset produce identical source-backed decisions | Golden fixtures | Planned M3 |
| RULE-002 | Emergency rule precedence and date boundaries evaluated correctly | Golden fixtures | Planned M3 |
| RULE-003 | Missing, conflicting or unsupported rules produce unknown, not permission | Negative fixtures | Planned M3 |
| SYNC-001 | Stale offline data explicitly identified; verified freshness not falsely asserted | Offline/failure integration tests | Planned M4 |
| SYNC-002 | Corrupt or incompatible update never replaces last valid dataset | Integrity and rollback tests | Planned M4 |

## Planned mobile UX coverage
| ID | Acceptance criterion | Required test | Status |
|---|---|---|---|
| UX-001 | Neutral map first launch without login or GPS gate | Onboarding E2E | Planned M1 |
| UX-002 | Preserve navigation context; invalidate old results after area/date change | Navigation/context E2E | Planned M1 |
| UX-003 | Manual search with denied GPS; ambiguity handling | Search and GPS fixtures | Planned M1/M2 |
| UX-004 | Separate targeting and retention, conditions, source | Rule detail contract | Planned M1/M3 |
| UX-005 | Stale, offline and unknown states never imply current permission | Failure-state E2E | Planned M4 |
| UX-006 | Accessible, scalable and outdoor-readable core screens | Accessibility/device and screenshot tests | Planned M1/M6 |
| UX-007 | Favorites, alert links and feedback retry preserve context | Persistence and flow E2E | Planned M5 |

See [mobile UX spec](../product/specs/mobile-experience.md) for criterion IDs and requirement mappings.

## Evidence contract
For each verified feature record test file and case name, passing CI run/commit, supported platform and known limitations. Screenshot-only tests do not replace behavioral assertions. A passing suite reduces regression risk but cannot prove absence of all defects.
