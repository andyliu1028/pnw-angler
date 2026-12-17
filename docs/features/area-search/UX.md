# Area search experience

[Requirements](PRD.md) · [UX](UX.md) · [Design](DESIGN.md) · [Tests](TEST-PLAN.md) · [Index](../../README.md)

[Open the phone prototype](https://pnw-angler.129-146-236-197.sslip.io/mock/) · [Design system](../../design-system/README.md)

## Walkthrough

1. Tap Search, enter Vashon and choose Marine Area 11. Verify the heading and date on Detail.
2. Return to Search. Enter 1, check the recovery message and tap Clear. Try MA 10.
3. Enter emergency in Regs and return to Search. Each tab should remember its own query.

## Empty and error states

Blank input restores the list. A query with no area match can still have publication matches. Keep the two groups separate. A missing result says nothing about which species may be retained.
