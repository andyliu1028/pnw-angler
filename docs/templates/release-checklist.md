# Release Checklist: <release or feature>

## Required checks

- [ ] Design, UX review and execution evidence linked where applicable.
- [ ] Documentation checks pass.
- [ ] Acceptance criteria pass.
- [ ] Unit tests pass.
- [ ] Component/interaction tests pass where applicable.
- [ ] Regression tests pass.
- [ ] Typecheck passes.
- [ ] Lint and build pass.
- [ ] Documentation updated.
- [ ] Release note added.

## Regulation-sensitive checks

Required if the change affects rules, boundaries, emergency updates, or retain/closed decisions.

- [ ] Source trace is present.
- [ ] Dataset version is shown or carried through output.
- [ ] Safe fallback is tested.
- [ ] Unknown/missing data does not produce a confident answer.
- [ ] Official WDFW/NOAA source assumptions are documented.

## Live checks

- [ ] Intended client and revision verified on the release target.
- [ ] Smoke checks and temporary access cleanup recorded.

## Rollback

- [ ] Rollback path is known.
- [ ] Feature can be disabled or reverted safely.

- [ ] Verify OCI Stable integrity, Preview assets and revision, and retired route denial with the [public smoke check](../runbooks/ci-cd.md).
