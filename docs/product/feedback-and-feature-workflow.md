# Feedback and Feature Workflow

PNW Angler should evolve through a repeatable product and engineering loop, not one-off changes. Every bug, rule-data concern, or feature idea should be captured, triaged, planned, tested, and released through the same harness.

## Workflow

```text
Feedback or feature idea
  -> triage
  -> classify major/minor and review product spec if major
  -> feature brief
  -> engineering plan
  -> test plan
  -> implementation
  -> validation
  -> release notes
  -> measurement
```

## Feedback categories

- Bug
- Incorrect regulation data
- Boundary or map issue
- Feature request
- UX confusion
- Performance issue
- Data-source issue
- Compliance or safety concern

## Priority model

| Priority | Meaning | Examples |
|---|---|---|
| P0 | Compliance/safety critical | Wrong retain/closed answer, wrong emergency override |
| P1 | Core flow broken | Map cannot select area, app cannot load rules |
| P2 | Important feature | Favorites, watch alerts, feedback submission |
| P3 | UX polish | Better copy, animations, visual layout |
| P4 | Backlog idea | Social sharing, leaderboards |

Regulation correctness issues always outrank normal feature work.

## Required context for user feedback

Feedback reports should automatically include available app context so we can reproduce and triage issues quickly.

```text
app_version
platform
dataset_version
selected_area_id
selected_species_id
selected_date
rule_id
source_url
screen_name
user_description
optional_contact_email
```

## Data model draft

```text
feedback_reports
- id
- type
- title
- description
- user_email_optional
- app_version
- platform
- dataset_version
- area_id
- species_id
- rule_id
- source_url
- screenshot_url
- status
- priority
- created_at
- updated_at
```

## Definition of ready

A feature or bug is ready to implement only when it satisfies the [product documentation gate](../engineering/product-documentation-gate.md) and has:

1. Clear problem statement.
2. User impact.
3. Acceptance criteria.
4. Test plan.
5. Regression-risk notes.
6. Data/source assumptions if applicable.
7. Rollback or safe-fallback plan if applicable.
8. Stable PRD and feature IDs (or documented minor rationale); major features require a reviewed product spec and acceptance-to-test mapping.

## Definition of done

A feature is not complete unless:

1. Acceptance criteria pass.
2. Unit/component tests are added or updated.
3. Regression tests pass.
4. Data-source assumptions are documented.
5. Edge cases are covered.
6. User-facing copy and disclaimers are updated if needed.
7. Release note is added.

## Extra rule for regulation-sensitive changes

Any feature that affects regulation answers, boundaries, emergency rules, or retain/closed decisions must include:

- Source trace tests.
- Safe fallback tests.
- Dataset-version assertions.
- At least one negative/unknown case.
- Clear official-source link in user output.

The app must never return a confident retainable answer without source-backed rule data.
