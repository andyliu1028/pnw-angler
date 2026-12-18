# Fishing regulations experience

[Requirements](PRD.md) · [UX](UX.md) · [Design](DESIGN.md) · [Tests](TEST-PLAN.md) · [Index](../../README.md)

[Preview](https://pnw-angler.129-146-236-197.sslip.io/preview/) · [Design system](../../design-system/README.md)

## Walkthrough

Open a map area and select a species, or open Detail from Search. Check the date and species before reading the summary. Review confidence and source information. Regs displays a publication outline, not a complete rule book.

## Safety states

A missing date window must show unknown. Keep health advisories separate from fishing permissions. Show a prominent stale or unavailable warning if current emergency information cannot be verified. That warning and live update handling require further acceptance testing. Refer to the current official source before fishing.

## Preview summary

The collapsed species card shows the current supported status, supplied season wording, and a short extract of rule details or the reported limit. When the latest open interval is not explicitly supplied, display its unavailability rather than guess. Expanded details remain available with full exceptions; an archived snapshot is labeled and cannot establish today's status. The optional sample-rules link intentionally switches to a fictional scenario and cannot be mistaken for the live view.
