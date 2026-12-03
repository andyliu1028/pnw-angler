# Release Checklist: <release or feature>

## Product gate

- [ ] Major/minor classification and rationale recorded.
- [ ] Major product spec reviewed before implementation; PRD/catalog updated where needed.
- [ ] Acceptance criteria linked to tests and feature registry.
- [ ] Independent reviewer verified product behavior and test evidence.

## Required checks

- [ ] Acceptance criteria pass.
- [ ] Unit tests pass.
- [ ] Component/interaction tests pass where applicable.
- [ ] Regression tests pass.
- [ ] Typecheck passes.
- [ ] Lint passes.
- [ ] Documentation updated.
- [ ] Release note added.

## Regulation-sensitive checks

Required if the change affects rules, boundaries, emergency updates, or retain/closed decisions.

- [ ] Source trace is present.
- [ ] Dataset version is shown or carried through output.
- [ ] Safe fallback is tested.
- [ ] Unknown/missing data does not produce a confident answer.
- [ ] Official WDFW/NOAA source assumptions are documented.

## Rollback

- [ ] Rollback path is known.
- [ ] Feature can be disabled or reverted safely.
