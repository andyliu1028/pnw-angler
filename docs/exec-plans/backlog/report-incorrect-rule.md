# Feature Brief: Report Incorrect Rule

## Status

Backlog

## Problem statement

Users need a fast way to report rules that appear incorrect, stale, confusing, or inconsistent with official WDFW information.

## User impact

High. Incorrect regulation answers are compliance-sensitive and can erode trust quickly.

## Priority

P1 initially; P0 if a known wrong retain/closed answer is reported.

## Scope

### In scope

- Add `Report issue` entry point from Rule Detail.
- Capture current area, species, date, rule decision, source URL, and dataset version.
- Let user describe what looks wrong.
- Store feedback for triage.
- Mark report type as `data_quality` by default.

### Out of scope

- Official WDFW reporting integration.
- Automated correction of rules.
- Public issue visibility.

## Acceptance criteria

- [ ] Rule Detail screen has a clear `Report issue` action.
- [ ] Report form includes optional user description and optional contact email.
- [ ] Report payload includes app version, dataset version, area, species, date, rule id, and source URL when available.
- [ ] User can submit the report successfully.
- [ ] Failed submission preserves user-entered text and shows a retry path.
- [ ] Submitted report appears in backend/admin triage storage.
- [ ] Tests cover successful submit, validation error, and failed network retry.

## Test plan summary

- Component test for opening report flow from Rule Detail.
- Unit test for feedback payload creation.
- API test for feedback submission.
- Regression test that Rule Detail still renders source trace.

## Regression risks

- Rule Detail UI clutter.
- Missing source context in feedback payload.
- Accidental collection of sensitive user data.

## Release note

Users can report rule issues directly from the rule detail screen, including the relevant rule context for faster review.
