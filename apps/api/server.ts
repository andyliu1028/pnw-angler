import { createServer } from 'node:http';
import { validate, validateDate, validateError } from '../../packages/contracts';
import {
  areas, emergencyRules, resolveMapSelection, sourceDocuments, species,
} from '../../packages/regulations/src';

const areaCode = (id: string) => id.replace(/^ma/, '');

function queryDate(url: URL) {
  const dates = url.searchParams.getAll('date');
  try {
    return dates.length === 1 ? validateDate(dates[0]) : null;
  } catch {
    return null;
  }
}

// Local HTTP contract target. The bundled publication is historical and has
// no live emergency feed. Keep provenance but suppress all actionable advice.
export function createApi() {
  return createServer((request, response) => {
    const origin = request.headers.origin;
    if (origin === 'http://127.0.0.1:4174' || origin === 'http://localhost:4174') {
      response.setHeader('Access-Control-Allow-Origin', origin);
      response.setHeader('Access-Control-Expose-Headers', 'X-PNW-Data');
      response.setHeader('Vary', 'Origin');
    }
    const send = (status: number, data: unknown) => {
      const json = JSON.stringify(data);
      response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-PNW-Data': 'reference' });
      response.end(json);
    };
    const fail = (status: number, error: string) => send(status, validateError({ error }));
    try {
      if (request.method !== 'GET') return fail(405, 'GET required');
      const url = new URL(request.url ?? '/', 'http://localhost');
      if (url.pathname === '/api/v1/areas') {
        return send(200, validate('areas', areas.map(area => ({ id: areaCode(area.id), name: area.subtitle }))));
      }
      if (url.pathname === '/api/v1/species') {
        return send(200, validate('species', species.map(({ id, commonName }) => ({ id, name: commonName }))));
      }
      const match = /^\/api\/v1\/areas\/([^/]+)\/regulations$/.exec(url.pathname);
      if (!match && url.pathname !== '/api/v1/alerts') return fail(404, 'Unknown endpoint');
      const date = queryDate(url);
      if (!date) return fail(400, 'Invalid date');
      if (!match) {
        const alerts = emergencyRules
          .filter(rule => rule.effectiveStart <= date && date <= rule.effectiveEnd)
          .map(rule => ({
            id: rule.id, areaId: areaCode(rule.areaId), speciesId: rule.speciesId,
            title: rule.title, status: 'unknown',
          }));
        return send(200, validate('alerts', alerts));
      }
      const area = areas.find(item => areaCode(item.id) === match[1]);
      if (!area) return fail(404, 'Unknown area');
      const result = resolveMapSelection(area.id, date);
      return send(200, validate('regulations', {
        areaId: areaCode(area.id), queryDate: date, lastUpdated: result.lastUpdated,
        datasetVersion: 'reference-' + result.datasetVersion, cacheStatus: 'expired', emergencyVerified: false,
        rows: result.rows.map(row => ({
          speciesId: row.species.id, status: 'unknown', confidence: 'unknown', limit: null,
          sourceUrl: sourceDocuments.find(doc => doc.id === row.sourceLocations[0]?.sourceDocumentId)?.url ?? null,
        })),
      }));
    } catch {
      return fail(500, 'Provider response unavailable');
    }
  });
}
