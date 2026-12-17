# Area search validation

[Requirements](PRD.md) · [UX](UX.md) · [Design](DESIGN.md) · [Tests](TEST-PLAN.md) · [Index](../../README.md)

Run `corepack pnpm test` from the root. Record actual results by commit in the execution plan. A manual case below is a test instruction, not evidence of a pass.

| Requirement | Check and expected outcome | Method |
| --- | --- | --- |
| SEARCH-001 | 10, MA 10 and Marine Area 10 return only MA10. Vashon returns MA11. | Unit |
| SEARCH-002 | 1 returns no area. Clear restores three choices. | Unit + interaction |
| SEARCH-003 | Search Vashon, filter Regs by emergency and revisit Search. Expect Vashon. | Interaction |
| SEARCH-004 | Select MA11 and confirm the heading shows Tacoma / Vashon. | Browser |

[Mobile tests](../../../apps/mobile/src/mobileViewModel.test.ts) cover normalization and fixture lookup. The [delivery record](../../exec-plans/completed/mobile-search-release.md) distinguishes browser checks from native testing.
