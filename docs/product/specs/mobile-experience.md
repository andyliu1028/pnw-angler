# Mobile experience — proposed UX baseline

Status: Draft for product review; no implementation or approved screenshot evidence yet.
Owner: project developer. Milestone: M0 UX definition, M1 mock implementation, M2–M6 real-data behavior.
Requirements: PRD-MAP-001, PRD-MAP-002, PRD-SEARCH-001, PRD-RULE-001, PRD-RULE-002, PRD-DATA-001, PRD-SYNC-001, PRD-UX-001, PRD-FAV-001, PRD-ALERT-001, PRD-FEEDBACK-001.

## Design intent
Map-first for exploration, Today for quick lookup, minimal interactions outdoors. Preserve existing web demo map behavior and teal/navy visual direction. Do not require an account or location permission. First launch uses map with no selected polygon or overlay; subsequent launch can restore last tab but must show selection/date explicitly and not silently reuse stale context. Proposed navigation: Today | Map | Alerts | More. Search is accessible from Today and Map; favorites live on Today, not a separate tab. Alerts appears once functional (M5); M1 may show clearly labeled demo alerts. More houses data/offline settings, feedback, official licensing link and later optional catch log. Avoid dead-end tabs in release builds.

## Screens and interactions
| Screen | Primary experience | Empty/error behavior |
|---|---|---|
| First launch | Brief explanation of coverage and unofficial status; enter Map without login; request GPS only on Locate | Skip permission and use manual search; demo banner remains in M1 |
| Today | Area/date selector, search, recent/favorite areas when available, rule summary grouped by species; explicit targeting vs retention | No area: choose area; unsupported: show coverage, not closed/open; last cached state visible |
| Map | Full-bleed basemap; compact search/date header, optional Salmon/Bottomfish/Crab/Alerts filters, locate and zoom controls; neutral boundaries until overlay selected | No selected area by default; tap polygon selects/highlights, opens bottom sheet; tap background dismisses; pan/pinch/wheel and controls preserve selection; no redundant Puget Sound/Map only box |
| Area sheet | Area name, date, coverage, freshness, view species/rules; favorite action once implemented; expandable sheet | Unsupported areas still identifiable; uncertainty/stale visible; no inferred fishing permission |
| Search | Search by area, place or species, with date; manual area always available; result returns to selected area or details | No results and unsupported results differentiated; preserve query and filters |
| Rule detail | Area/species/date context; targeting and retention separately; conditions, size, daily/aggregate limits, gear, exceptions, emergency changes, source and freshness; report issue | Missing inputs prompt for conditions; unresolved/stale/unsupported state never represented as current permission |
| Alerts | Changes grouped by watched area/species; effective date and source; open affected rule detail | Empty watchlist vs no known changes vs unable to verify shown separately; opt-in push |
| More | Download/update regulations, last check, coverage, permissions, feedback, official licensing links | Failed download keeps last valid dataset; no misleading license wallet or official reporting |
| Feedback | Report issue from rule detail or suggest feature; preview context and optional contact; confirmation | Preserve draft on network failure; no automatic precise GPS transmission |

## Core flows
Explore: Map → tap MA10 → area sheet → choose species → rule detail → original source.
Plan: Today → area/date → species → conditional answer and exceptions.
On water: Locate → reliable area or ambiguity chooser → cached rules → freshness warning if needed.
Repeat: Today → favorite → date/species. Change: Alerts → change detail → affected rule.
Back navigation preserves map camera, selected area, date and filters. Selecting a new area invalidates old rule results. Date changes refresh results and overlays; loading never presents previous results as current.

## State and visual system
Use ocean teal/navy for navigation, off-white surfaces, dark high-contrast text, semantic statuses with text/icons, not color alone. Green only for verified or visibly mock positive status; amber for conditional, red for explicit closure/prohibition, gray for unknown/unsupported, distinct stale banner that qualifies all cached results. Do not use a generic green area overlay as proof a fish is retainable. Proposed touch targets at least 44pt iOS / 48dp Android, scalable type, safe-area handling, screen reader focus and labels, accessible list alternative to polygons. Map attribution visible; distinguish actual location from demo marker. Use shared design tokens across platforms; dark mode deferred until contrast tests.

## Low-fidelity wireframes (illustrative, not current screens)
```text
MAP / default                  MAP / selected
[ Search area      Today v ]   [ Search area      Today v ]
[Salmon][Bottomfish][Crab]      [Salmon][Bottomfish][Crab]
| neutral boundaries       |   | highlighted MA10       |
|                   [+][-] |   |                  [+][-] |
|                   Locate |   |                  Locate |
|                          |   | Marine Area 10          |
|                          |   | Demo / coverage status  |
|                          |   | View species & rules  > |
[Today] [Map] [Alerts] [More]   [Today] [Map] [Alerts] [More]

TODAY                          RULE DETAIL
Today’s rules                  < MA10 / Chinook / date
[ Choose area       v ]        [ DEMO — not actual rules ]
[ Today             v ]        Targeting: example status
Search species                 Retention: example status
[Recent / favorites]           Conditions / limits / gear
[Species list / coverage]      Exceptions / emergency rules
[Data freshness]               Sources / last verified
[Today] [Map] [Alerts] [More]   [Report issue]
```

## Acceptance and planned evidence
Existing MAP-001–009 and DATA-001 registry entries remain mandatory. The following UX acceptance IDs extend coverage; test names are planned, not executed.
| Criterion | Requirement / feature | Planned test |
|---|---|---|
| UX-AC-01 First launch opens neutral map; no permission/login gate | PRD-MAP-001, PRD-UX-001 / UX-001 | mobile onboarding E2E; default screenshot |
| UX-AC-02 Select, highlight, dismiss, pan/zoom and overlay interactions match web reference | PRD-MAP-001 / MAP-001–008 | web/mobile map E2E and deterministic visual cases |
| UX-AC-03 Context survives back/tab navigation; new area/date invalidates old decisions | PRD-SEARCH-001 / UX-002 | navigation and date context E2E |
| UX-AC-04 Search works with denied GPS; boundary ambiguity offers manual selection | PRD-MAP-002, PRD-SEARCH-001 / UX-003 | search and GPS failure fixture |
| UX-AC-05 Rule detail separates targeting/retention, conditions and official provenance | PRD-RULE-001, PRD-DATA-001 / UX-004 | rule UI contract fixtures (mock in M1, verified M3) |
| UX-AC-06 Offline/stale/unsupported/conflicting states never imply current permission | PRD-SYNC-001, PRD-RULE-002 / UX-005 | offline and unknown-state E2E (real M4) |
| UX-AC-07 Native touch targets, readable layout, scalable text, accessible labels/status | PRD-UX-001 / UX-006 | accessibility and real-device review, screenshots |
| UX-AC-08 Favorites, alert deep links and report retry preserve context | PRD-FAV-001, PRD-ALERT-001, PRD-FEEDBACK-001 / UX-007 | M5 persistence/alert/feedback E2E |

## Design review and rollout
Before M1 coding: review navigation and wireframes, resolve first-launch default and alert tab staging, approve screen/state inventory and capture reference screenshots from web demo. M1 produces native mock screens, deterministic screenshots, device usability walkthroughs and test evidence. M2–M4 replace data behavior without changing approved interaction contracts; M5 enables engagement workflows; M6 tests core task completion on real devices in poor connectivity. Each major UX feature updates product spec and test mappings before coding. No independent approval yet; record developer/independent reviewer decisions in the execution plan. No application changes in this proposal.
