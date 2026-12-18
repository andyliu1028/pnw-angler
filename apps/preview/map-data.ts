import { createClient, safeStatus } from '../../packages/api-client/index'
import { validate, type Alert, type Area, type Payloads, type Rules, type Species, type Status } from '../../packages/contracts/index'

import { washingtonMarineAreas } from '../../packages/regulations/src/washington-marine-areas'
import { isBeachSpecies, originalSnapshotSpecies, snapshotSpecies } from '../../packages/regulations/src/snapshot-species'

declare const __API_ORIGIN__: string
declare const __STABLE__: boolean

export const channel = __STABLE__ ? 'Stable' : 'Preview'
export const usingBundledRules = !__STABLE__ && !__API_ORIGIN__
export const areas = __STABLE__ || usingBundledRules
  ? washingtonMarineAreas.map(area => area.id)
  : ['8-2', '9', '10', '11']
export const areaNames = Object.fromEntries(washingtonMarineAreas.map(({ id, name }) => [id, name]))
export const fish = snapshotSpecies.map(({ id }) => id)
export const defaultSpeciesNames = snapshotSpecies.map(({ name }) => name)
export const originalSpeciesCount = originalSnapshotSpecies.length
export const statusCodes: Status[] = ['open', 'restricted', 'closed', 'unknown', 'catch_and_release']

export const pacificDate = () =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Los_Angeles' }).format(new Date())

export let queryDate = pacificDate()

const transport = (input: string) => {
  const url = new URL(input)
  return fetch(url, { signal: AbortSignal.timeout(12000), cache: 'no-store' })
}
const client = createClient(__API_ORIGIN__ || location.origin, transport)

export const unknownTable = () => areas.map(() => fish.map(() => statusCodes.indexOf('unknown')))

const hasUnique = (list: { id: string }[], id: string) => list.filter(row => row.id === id).length === 1

function mapResults(locations: Area[], species: Species[], rules: (Rules | null)[], alerts: Alert[] | null) {
  const resolved = rules.map(response => fish.map(id => {
    // A generic "salmon" rule must not imply coverage for Chinook.
    const status = response && !isBeachSpecies(id) && hasUnique(species, id)
      ? safeStatus(response, id, alerts)
      : 'unknown'
    const hasAlert = alerts?.some(alert => alert.areaId === response?.areaId && alert.speciesId === id)
    const limit = !hasAlert && (status === 'open' || status === 'restricted')
      ? response?.rows.find(row => row.speciesId === id)?.limit ?? null : null
    return { status: statusCodes.indexOf(status), limit }
  }))
  const table = resolved.map(area => area.map(rule => rule.status))
  const limits = resolved.map(area => area.map(rule => rule.limit))
  const areaNames = areas.map(id => locations.find(area => area.id === id)?.name)
  const speciesNames = fish.map(id => species.find(specimen => specimen.id === id)?.name)
  return { alerts, table, limits, areaNames, speciesNames }
}

function presentSnapshot(snapshot: Payloads['snapshot']) {
  if (snapshot.date > queryDate) throw new Error('Future rules snapshot')
  const archived = __STABLE__ && snapshot.date < queryDate
  if (!snapshot.areas.some(({ id }) => areas.includes(id)) ||
      !originalSnapshotSpecies.every(({ id }) => hasUnique(snapshot.species, id))) {
    throw new Error('Incomplete or ambiguous rules snapshot')
  }
  const declaredSpecies = new Set(snapshot.species.map(({ id }) => id))
  if (declaredSpecies.size !== snapshot.species.length) throw new Error('Ambiguous snapshot species')
  const snapshotRules = areas.map(areaId => {
    if (!snapshot.areas.some(area => area.id === areaId)) return fish.map(() => null)
    if (!hasUnique(snapshot.areas, areaId)) throw new Error('Ambiguous snapshot area')
    return fish.map(speciesId => {
      if (!declaredSpecies.has(speciesId)) return null
      const matches = snapshot.rules.filter(rule => rule.areaId === areaId && rule.speciesId === speciesId)
      if (matches.length !== 1) throw new Error('Incomplete or ambiguous rules snapshot')
      const [rule] = matches
      if (!isBeachSpecies(speciesId)) return rule
      if (rule.status !== 'unknown' || rule.limit !== undefined) {
        throw new Error('Beach harvest requires beach-specific rules')
      }
      return archived ? null : rule
    })
  })
  return {
    table: archived ? unknownTable() : snapshotRules.map(rows => rows.map(rule => statusCodes.indexOf(rule?.status ?? 'unknown'))),
    limits: archived ? [] : snapshotRules.map(rows => rows.map(rule => rule?.limit ?? null)),
    snapshotRules, snapshotDate: snapshot.date, archived,
    areaNames: areas.map(id => snapshot.areas.find(area => area.id === id)?.name),
    speciesNames: fish.map(id => snapshot.species.find(species => species.id === id)?.name),
    alerts: null, syncedAt: null,
  }
}

export async function loadMap() {
  queryDate = pacificDate()
  if (__STABLE__) {
    const url = new URL('/api/v1/snapshot.json', __API_ORIGIN__ || location.origin)
    const response = await fetch(url, { signal: AbortSignal.timeout(12000), cache: 'no-store', redirect: 'error' })
    if (!response.ok || response.headers.get('content-type')?.split(';')[0]?.trim() !== 'application/json') {
      throw new Error('Rules snapshot unavailable')
    }
    const snapshot = validate('snapshot', await response.json())
    if (queryDate !== pacificDate()) throw new Error('Query date changed')
    return presentSnapshot(snapshot)
  }

  if (!__API_ORIGIN__) {
    const { createSnapshot } = await import('../api/snapshot')
    return { ...presentSnapshot(createSnapshot()), alerts: [] }
  }

  const [locations, species, alerts] = await Promise.all([
    client.areas(), client.species(), client.alerts(queryDate).catch(() => null),
  ])
  const snapshots = await Promise.all(areas.map(async areaId => {
    if (!hasUnique(locations, areaId)) return null
    return client.regulationsSnapshot(areaId, queryDate).catch(() => null)
  }))
  if (queryDate !== pacificDate()) throw Error("Query date changed")
  const rules = snapshots.map(snapshot => snapshot?.rules ?? null)
  const first = snapshots[0]?.syncedAt
  const syncedAt = first != null && snapshots.every(snapshot => snapshot?.syncedAt === first)
    ? new Date(first).toISOString() : null
  return { ...mapResults(locations, species, rules, alerts), syncedAt, snapshotRules: null, snapshotDate: null, archived: false }
}
