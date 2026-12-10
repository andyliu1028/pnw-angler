# User journeys

## J1 — Plan a trip (PRD-MAP-001, PRD-SEARCH-001, PRD-RULE-001)
Open Today/map → select area manually or search → choose date/species → see targeting and retention conditions → inspect official source. Unsupported selections show unknown, not open.

## J2 — On the water (PRD-MAP-002, PRD-SYNC-001)
Opt into GPS → detect area with confidence → inspect locally cached rules → show last successful verification and connectivity state. If location overlaps a boundary, prompt manual choice without asserting area. Permission denial leaves manual search available.

## J3 — Rule changes (PRD-RULE-002, PRD-ALERT-001)
Select watched area/species → see effective emergency change and original source → view updated decision. Missed push notifications do not imply no changes.

## J4 — Report a concern (PRD-FEEDBACK-001)
Open rule detail → report issue → review minimal context and optionally add contact → submit or retain draft on failure. Do not automatically transmit precise GPS.

## J5 — Repeat a trip (PRD-FAV-001)
Save area → reopen app offline → select favorite → view current cached status with freshness. Removed favorites stay removed after restart.
