# Feature Brief — Fishing Rule Change Notifications

## Status

Backlog

## Problem statement

Anglers may plan a trip before an emergency order changes salmon fishing rules or an updated razor clam schedule changes when they can dig. They need an alert for the places and species they follow.

## Acceptance criteria

- [ ] Anglers can follow and unfollow a species in a fishing area or at a named beach, and opt in to device notifications. Matching updates also appear in Alerts.
- [ ] A verified emergency order that opens, reopens, closes, or restricts salmon fishing triggers an alert for matching watches. Partial-area changes name the affected waters and show the effective date and time when provided.
- [ ] A confirmed razor clam dig that is added, rescheduled, or canceled triggers an alert for the affected beach. The alert shows the previous and updated date or time when available. Tentative schedules are labeled and do not trigger an opening alert.
- [ ] Each alert summarizes what changed and when it takes effect, identifies the affected species and place, and links to the official notice. Opening the alert shows the rule details for that place and effective date.
- [ ] Repeated imports and delivery retries do not create duplicate alerts. A verified correction or cancellation generates a new alert for the affected watches.
- [ ] Missing, stale, or conflicting source data suppresses opening and reopening alerts. A failed source refresh or a notice disappearing from a feed cannot trigger a reopening.

## Dependency

The first release needs verified ingestion of official emergency rules and razor clam schedule updates, with effective dates and reliable area or beach matching. [Regulations data store](../../exec-plans/active/regulations-data-store.md).

## Test plan summary

Use controlled fixtures for a partial-area salmon closure and reopening, a revised and canceled razor clam dig, and a tentative schedule. Verify watch matching, opt-out, official-source links, repeated imports, and a source outage during an active closure.
