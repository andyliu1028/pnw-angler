# Product requirements

The [specification](../../SPEC.md) defines shared data and behavior contracts. Feature PRDs own individual acceptance criteria. The [feature index](../README.md) reports implementation status.

## Across all features

- Start with location, date and species. Show the relevant area explicitly and allow correction before acting on a result.
- Show provenance, confidence, last update and the effective date for rule decisions. Offer an official-source path and make the unofficial status clear.
- Apply applicable emergency changes before base rules. Missing, conflicting, stale or unsupported evidence must lead to a visible warning and a safe fallback. A missing match cannot authorize fishing.
- Keep sample boundaries and demonstration content distinguishable from official data. If a screen cannot establish a boundary, offer a source check.
- Keep precise locations and personal license or catch information out of public prototypes, telemetry and sample fixtures.

## Scope

Start with [the map](../features/interactive-map/PRD.md), [search](../features/area-search/PRD.md) and [rule details](../features/fishing-regulations/PRD.md). Freshwater coverage, full offline synchronization and official license integration need separate designs. See [favorite areas](ideas/favorite-areas.md) and [incorrect rule reporting](ideas/report-incorrect-rule.md) for early briefs. Follow [issue #33](https://github.com/andyliu1028/pnw-angler/issues/33) for fishing rule change notifications.
