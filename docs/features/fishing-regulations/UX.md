# Fishing regulations experience

[Requirements](PRD.md) · [UX](UX.md) · [Design](DESIGN.md) · [Tests](TEST-PLAN.md) · [Index](../../README.md)

[Preview](https://pnw-angler.129-146-236-197.sslip.io/preview/) · [Design system](../../design-system/README.md)

## Walkthrough

Open a map area and select a species, or open Detail from Search. Check the date and species before reading the summary. Review confidence and source information. Regs displays a publication outline, not a complete rule book.

## Safety states

For a date-specific live rules query, show a status only when the date window is verified. Keep health advisories separate from fishing permissions. The top bar shows the publication date of a valid snapshot. Both channels omit the timestamp and rule fields when the snapshot fails validation or cannot be loaded. Refer to the current official source before fishing.

## Rule summary

Open, Closed, and Restricted cards pair the status with its reported season. Restricted cards keep any qualifiers that identify a closure or explain where the dates apply. Open **Show rule details** for supplied conditions, limits, opening dates, and sources. The **WDFW regulation updated** timestamp identifies the dated publication behind the cards. The snapshot retains its reported status, season, and limits after midnight.

Beach-dependent cards show **Status varies by beach – Check details**. **Show rule details** links to the beach season or confirmed razor clam digs and shows harvest limits with their conditions. Cards with an unresolved area-wide status show any reported season and source in the expanded details. Open and Restricted cards highlight any reported limit.
