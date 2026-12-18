// Rule season text is intentionally not parsed into implied openings.
export function seasonSummary(rule, archived, unavailable) {
  if (archived && rule) return { title: 'Archived season / closure', text: rule.season, missingOpening: rule.status !== 'open' }
  if (unavailable || !rule) return { title: 'Latest open season', text: 'Not available from current data' }
  if (rule.latestOpenSeason) return { title: 'Latest open season', text: rule.latestOpenSeason }
  if (rule.status === 'open' && !archived) return { title: 'Reported open season', text: rule.season }
  return { title: 'Reported season / closure', text: rule.season, missingOpening: true }
}

// Fictional UI-only scenario; never used by a real regulation request.
export function illustrativeRules(areas, fish, unknownTable) {
  const table = unknownTable(), limits = areas.map(() => fish.map(() => null))
  const snapshotRules = areas.map(() => fish.map(() => null))
  const scenarios = [
    ['9', 'Chinook', 2, 'closed', 'Closed from October 1', 'July 1 – September 30, 2026', 'No fishing for Chinook in this sample area.', null],
    ['10', 'Chinook', 1, 'restricted', 'October 1 – December 31, 2026', 'October 1 – December 31, 2026', 'Sample fishery limited to designated piers; release wild Chinook.', '2 salmon per day at designated piers.'],
    ['11', 'Chinook', 0, 'open', 'July 1 – December 31, 2026', 'July 1 – December 31, 2026', 'Sample season is open.', '2 salmon per day.'],
  ]
  for (const [area, species, index, status, season, latestOpenSeason, detail, limit] of scenarios) {
    const a = areas.indexOf(area), s = fish.indexOf(species)
    if (a < 0 || s < 0) continue
    table[a][s] = index
    limits[a][s] = limit
    snapshotRules[a][s] = { status, season, latestOpenSeason, detail }
  }
  return { table, limits, snapshotRules }
}
