import { setupServer } from 'msw/node';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createClient, safeStatus } from '../../packages/api-client';
import { fixtures, handlers } from '../../packages/mock-api';

const server = setupServer(...handlers);
const origin = 'https://marine.example.invalid';
const date = '2026-12-16';
const sample = fixtures(date);
const rules = sample.regulations[0]!;
const chinook = rules.rows[0]!;
const closure = { ...sample.alerts[1]!, areaId: rules.areaId };

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterAll(() => server.close());

describe('OpenAPI client', () => {
  it('reads every MSW response through the same transport as HTTP', async () => {
    const client = createClient(origin);
    expect(await client.areas()).toEqual(sample.areas);
    expect(await client.species()).toEqual(sample.species);
    expect(await client.alerts(date)).toEqual(sample.alerts);
    for (const expected of sample.regulations) {
      expect(await client.regulations(expected.areaId, date)).toEqual(expected);
    }
    await expect(client.regulations('99', date)).rejects.toThrow('HTTP 404');
    const expired = await client.regulations('9', '2026-12-17');
    expect(safeStatus(expired, 'Chinook', [])).toBe('unknown');
  });

  it('rejects invalid request parameters before calling the network', async () => {
    const transport = vi.fn();
    const client = createClient(origin, transport);
    await expect(client.alerts('2026-02-30')).rejects.toThrow();
    await expect(client.regulations('..', date)).rejects.toThrow();
    expect(transport).not.toHaveBeenCalled();
  });

  it.each([
    { ...rules, rows: [{ ...chinook, status: 'allowed' }] },
    { ...rules, rows: [{ ...chinook, limit: 3 }] },
    { ...rules, rows: [{ ...chinook, sourceUrl: 'javascript:void(0)' }] },
    { ...rules, emergencyVerified: undefined },
    { ...rules, lastUpdated: '2026-02-30' },
    { ...rules, unexpected: true },
    { ...rules, areaId: '9' },
    { ...rules, queryDate: '2026-12-15' },
  ])('rejects shape or request mismatches (case %#)', async body => {
    const client = createClient(origin, async () => Response.json(body));
    await expect(client.regulations(rules.areaId, date)).rejects.toThrow();
  });

  it('propagates failures and never retries with mock data', async () => {
    const transport = vi.fn().mockRejectedValue(new Error('Offline'));
    await expect(createClient(origin, transport).areas()).rejects.toThrow('Offline');
    expect(transport).toHaveBeenCalledTimes(1);
    const broken = createClient(origin, async () => Response.json({ bad: true }, { status: 503 }));
    await expect(broken.areas()).rejects.toThrow('Invalid API error');
    const html = createClient(origin, async () => new Response('<html>'));
    await expect(html.species()).rejects.toThrow('JSON');
  });

  it('requires HTTPS, a live marker and non-demo data in production', async () => {
    expect(() => createClient('http://local.invalid', fetch, 'production')).toThrow();
    await expect(createClient(origin, fetch, 'production').species()).rejects.toThrow('live');
    const transport = async () => Response.json(rules, { headers: { 'X-PNW-Data': 'live' } });
    await expect(createClient(origin, transport, 'production').regulations(rules.areaId, date))
      .rejects.toThrow('live dataset');
  });
});

describe('display status', () => {
  it('applies a matching emergency closure before an opening, ignoring other areas', () => {
    expect(safeStatus(rules, 'Chinook', sample.alerts)).toBe('open');
    expect(safeStatus(rules, 'Chinook', [closure])).toBe('closed');
    expect(safeStatus(rules, 'Chinook', [closure, { ...closure, status: 'open' }])).toBe('unknown');
    expect(safeStatus({ ...rules, rows: [{ ...chinook, status: 'closed' }] }, 'Chinook',
      [{ ...closure, status: 'open' }])).toBe('unknown');
  });

  it('fails closed to unknown when evidence is missing or conflicting', () => {
    expect(safeStatus(rules, 'unlisted', [])).toBe('unknown');
    expect(safeStatus(rules, 'Chinook', null)).toBe('unknown');
    expect(safeStatus({ ...rules, cacheStatus: 'stale' }, 'Chinook', [])).toBe('unknown');
    expect(safeStatus({ ...rules, emergencyVerified: false }, 'Chinook', [])).toBe('unknown');
    expect(safeStatus({ ...rules, rows: [chinook, chinook] }, 'Chinook', [])).toBe('unknown');
    expect(safeStatus({ ...rules, rows: [{ ...chinook, sourceUrl: null }] }, 'Chinook', [])).toBe('unknown');
    expect(safeStatus({ ...rules, rows: [{ ...chinook, confidence: 'unknown' }] }, 'Chinook', []))
      .toBe('unknown');
  });
});
