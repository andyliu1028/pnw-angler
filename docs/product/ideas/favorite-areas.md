# Feature Brief: Favorite Areas

## Status

Backlog

## Problem statement

Many anglers repeatedly fish the same marine areas and should not need to search or browse every time.

## User impact

Medium-high. Favorites improve daily app usefulness and make watch alerts easier later.

## Priority

P2

## Scope

### In scope

- Favorite/unfavorite a marine area.
- Show favorite areas on Today screen.
- Persist favorites locally.
- Work offline.

### Out of scope

- Cloud sync across devices.
- Sharing favorites.
- Automatic favorites from location history.

## Acceptance criteria

- [ ] User can favorite a marine area from Map or Area Detail.
- [ ] User can remove a favorite.
- [ ] Favorite areas appear on Today screen.
- [ ] Favorites persist after app reload.
- [ ] Favorites work offline.
- [ ] Tests cover add, remove, persistence, and empty state.

## Test plan summary

- Unit test favorite storage reducer/service.
- Component test favorite button state.
- Component test Today screen favorite list.
- Regression test map area selection still works.

## Regression risks

- Local storage schema migration later.
- Favorite state becoming inconsistent with deleted/renamed area ids.

## Release note

Users can save frequently used marine areas and access them quickly from the Today screen.
