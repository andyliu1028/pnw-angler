import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { createApi } from '../../apps/api/server';
import { validate, validateError } from '../../packages/contracts';
import { datasetLastUpdated, datasetVersion } from '../../packages/regulations/src';

const server = createApi();
let url: string;

beforeAll(async () => {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  url = 'http://127.0.0.1:' + (server.address() as AddressInfo).port + '/api/v1';
});
afterAll(() => new Promise<void>((resolve) => server.close(() => resolve())));

async function get(path: string, status = 200) {
  const response = await fetch(url + path);
  expect(response.status).toBe(status);
  expect(response.headers.get('x-pnw-data')).toBe('reference');
  expect(response.headers.get('content-type')).toContain('application/json');
  return response.json();
}

it('checks every historical HTTP endpoint against the shared schemas', async () => {
  const areas = validate('areas', await get('/areas'));
  const species = validate('species', await get('/species'));
  expect(areas.map(area => area.id)).toEqual(['9', '10', '11']);
  expect(species.some(item => item.id === 'salmon')).toBe(true);
  const date = '2025-07-18';
  validate('alerts', await get('/alerts?date=' + date));
  for (const area of areas) {
    const rules = validate('regulations', await get('/areas/' + area.id + '/regulations?date=' + date));
    expect(rules).toMatchObject({
      areaId: area.id, queryDate: date, datasetVersion: 'reference-' + datasetVersion,
      lastUpdated: datasetLastUpdated, cacheStatus: 'expired', emergencyVerified: false,
    });
    expect(rules.rows.map(row => row.speciesId)).toEqual(species.map(item => item.id));
    expect(rules.rows.some(row => row.sourceUrl?.startsWith('https://'))).toBe(true);
    for (const row of rules.rows) {
      expect(row).toMatchObject({ status: 'unknown', confidence: 'unknown', limit: null });
    }
  }
});

it.each([
  ['/areas/8-2/regulations?date=2026-12-16', 404],
  ['/areas/9/regulations?date=2026-02-29', 400],
  ['/alerts', 400],
  ['/alerts?date=2026-12-16&date=2026-12-17', 400],
] as const)('validates HTTP errors at %s', async (path, status) => {
  validateError(await get(path, status));
});

it('allows the local Preview to read the reference provider marker', async () => {
  const origin = 'http://127.0.0.1:4174';
  const result = await fetch(url + '/areas', { headers: { origin } });
  expect(result.headers.get('access-control-allow-origin')).toBe(origin);
  expect(result.headers.get('access-control-expose-headers')).toBe('X-PNW-Data');
  expect(result.headers.get('x-pnw-data')).toBe('reference');
});
