import { createClient, safeStatus } from '../../packages/api-client/index'
import type { Alert, Rules, Status } from '../../packages/contracts/index'

declare const __API_ORIGIN__: string
declare const __STABLE__: boolean

// This is the order of the illustrative polygons, independent of API order.
export const areas = ['8-2', '9', '10', '11']
export const fish = ['Chinook', 'Coho', 'Pink', 'Crab', 'Chum', 'Spot Shrimp']
export const statusCodes: Status[] = ['open', 'restricted', 'closed', 'unknown', 'catch_and_release']
export const channel = __STABLE__ ? 'Stable' : 'Preview'
export const demo = !__API_ORIGIN__
export const pacificDate = () =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Los_Angeles' }).format(new Date())

export let queryDate = demo ? '2026-12-16' : pacificDate()

const transport = (input: string) => {
  const url = new URL(input)
  if (demo) {
    if (url.search && url.searchParams.get('date') !== queryDate) throw Error('Unsupported demo date')
    url.pathname = url.pathname.replace(/^\/api\/v1\//, '/preview/fixtures/') + '.json'
    url.search = ''
  }
  return fetch(url, { signal: AbortSignal.timeout(12000), cache: 'no-store' })
}
const client = createClient(__API_ORIGIN__ || location.origin, transport, __STABLE__ ? 'production' : 'preview')

export const unknownTable = () => areas.map(() => fish.map(() => statusCodes.indexOf('unknown')))

export async function loadMap() {
  if (!demo) queryDate = pacificDate()
  const [locations, species, alerts] = await Promise.all([
    client.areas(), client.species(), client.alerts(queryDate).catch(() => null),
  ])
  const hasUnique = (list: { id: string }[], id: string) => list.filter(row => row.id === id).length === 1
  const rules = await Promise.all(areas.map(async areaId => {
    if (!hasUnique(locations, areaId)) return null
    return client.regulations(areaId, queryDate).catch(() => null)
  }))
  if (!demo && queryDate !== pacificDate()) throw Error("Query date changed")
  const table = rules.map((response: Rules | null) => fish.map(id => {
    // A generic "salmon" rule must not imply coverage for Chinook.
    const status = response && hasUnique(species, id)
      ? safeStatus(response, id, alerts)
      : 'unknown'
    return statusCodes.indexOf(status)
  }))
  const areaNames = areas.map(id => locations.find(area => area.id === id)?.name)
  const speciesNames = fish.map(id => species.find(specimen => specimen.id === id)?.name)
  return { rules, alerts, table, areaNames, speciesNames }
}

export function warning(rules: Rules | null, alerts: Alert[] | null) {
  if (!rules) return 'No verified coverage'
  if (rules.cacheStatus !== 'fresh') return 'Rules ' + rules.cacheStatus
  if (alerts === null || !rules.emergencyVerified) return 'Emergency updates unverified'
  return demo ? 'Sample rules' : 'API rules'
}
