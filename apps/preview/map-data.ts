import { createClient, safeStatus } from '../../packages/api-client/index'
import { validate, type Alert, type Area, type Payloads, type Rules, type Species, type Status } from '../../packages/contracts/index'

import { washingtonMarineAreas } from '../../packages/regulations/src/washington-marine-areas'
import { isBeachSpecies, originalSnapshotSpecies, snapshotSpecies } from '../../packages/regulations/src/snapshot-species'

declare const __API_ORIGIN__: string
declare const __STABLE__: boolean

export const channel = __STABLE__ ? 'Stable' : 'Preview'
export const usingSnapshot = __STABLE__ || !__API_ORIGIN__
export const areas = usingSnapshot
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

async function fetchMapJson(path: string, origin = location.origin): Promise<unknown> {
  const response = await fetch(new URL(path, origin), {
    signal: AbortSignal.timeout(12000), cache: 'no-store', redirect: 'error',
  })
  if (!response.ok || response.headers.get('content-type')?.split(';')[0]?.trim() !== 'application/json') {
    throw new Error('Map dataset unavailable')
  }
  return response.json()
}

type Point = [number, number]
type MarineBoundaries = { bounds: [number, number, number, number]; areas: Record<string, Point[][][]> }

export async function loadMarineBoundaries() {
  const data = await fetchMapJson('/api/v1/marine-boundaries.json') as Partial<MarineBoundaries> | null
  if (!data || !Array.isArray(data.bounds) || data.bounds.length !== 4 || !data.areas) {
    throw new Error('Missing marine boundaries')
  }
  const [west, south, east, north] = data.bounds
  if (!data.bounds.every(Number.isFinite) ||
      !(west >= -180 && east <= 180 && west < east && south >= -85 && north <= 85 && south < north)) {
    throw new Error('Invalid marine bounds')
  }
  const insideBounds = (point: unknown): point is Point =>
    Array.isArray(point) && point.length === 2 && point.every(Number.isFinite) &&
    point[0] >= west && point[0] <= east && point[1] >= south && point[1] <= north
  if (Object.keys(data.areas).length !== washingtonMarineAreas.length ||
      !washingtonMarineAreas.every(({ id }) => {
        const polygons = data.areas?.[id]
        return Array.isArray(polygons) && polygons.length > 0 && polygons.every(polygon =>
          Array.isArray(polygon) && polygon.length > 0 && polygon.every(ring =>
            Array.isArray(ring) && ring.length >= 4 && ring.every(insideBounds) &&
            ring[0][0] === ring.at(-1)?.[0] && ring[0][1] === ring.at(-1)?.[1]))
      })) {
    throw new Error('Invalid marine boundaries')
  }
  return { bounds: data.bounds, areas: data.areas }
}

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
  if (usingSnapshot) {
    const path = __STABLE__ ? '/api/v1/snapshot.json' : '/api/v1/preview-snapshot.json'
    const snapshot = validate('snapshot', await fetchMapJson(path, __API_ORIGIN__ || location.origin))
    if (queryDate !== pacificDate()) throw new Error('Query date changed')
    const presented = presentSnapshot(snapshot)
    return __STABLE__ ? presented : { ...presented, alerts: [] }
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
