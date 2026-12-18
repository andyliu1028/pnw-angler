# Fishing regulations experience

[Requirements](PRD.md) · [UX](UX.md) · [Design](DESIGN.md) · [Tests](TEST-PLAN.md) · [Index](../../README.md)

[Preview](https://pnw-angler.129-146-236-197.sslip.io/preview/) · [Design system](../../design-system/README.md)

## Walkthrough

Open a map area and select a species, or open Detail from Search. Check the date and species before reading the summary. Review confidence and source information. Regs displays a publication outline, not a complete rule book.

## Safety states

For a date-specific live rules query, a missing or unverified date window must show unknown. Keep health advisories separate from fishing permissions. A published snapshot is informational, not independent verification of current emergency rules; its freshness is shown once in the top bar. Failed or invalid snapshots still show regulations unavailable. Refer to the current official source before fishing.

## Preview summary

The collapsed species card shows the latest reported status, supplied season wording, and a short extract of rule details or the reported limit. When the latest open interval is not explicitly supplied, display its unavailability rather than guess. Expanded details remain available with full exceptions; the single **WDFW regulation updated** timestamp identifies the publication. A later calendar date does not blank the snapshot status, season or limits, and no per-card archive warning is shown. This does not establish today's status independently of the dated source. The optional sample-rules link intentionally switches to a fictional scenario and cannot be mistaken for the live view.
