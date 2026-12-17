# Reporting incorrect rules and product feedback

Proposed intake model. Follow the [development workflow](../engineering/development-workflow.md) after triage. Collect only context needed to reproduce the issue and keep contact details optional.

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
