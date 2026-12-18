import { describe, expect, it } from 'vitest';
import { createSnapshot } from '../../apps/api/snapshot';
import { validate } from '../../packages/contracts';

describe('published WDFW snapshot', () => {
  it('covers every supported marine area and species once', () => {
    const snapshot = createSnapshot();
    expect(snapshot.date).toBe('2026-12-17');
    expect(snapshot.areas.map(area => area.id)).toEqual([
      '1', '2', '2-1', '2-2', '3', '4', '5', '6', '7', '8-1', '8-2', '9', '10', '11', '12', '13',
    ]);
    expect(snapshot.species.slice(6).map(species => species.id)).toEqual([
      'Red Rock Crab', 'Tanner Crab', 'Clams', 'Horse Clams', 'Geoduck', 'Razor Clams', 'Oysters', 'Mussels',
    ]);
    const chinook = snapshot.rules.find(rule => rule.areaId === '13' && rule.speciesId === 'Chinook');
    expect(chinook?.additionalSourceUrls).toContain('https://app.leg.wa.gov/wac/default.aspx?cite=220-313-010');
    for (const areaId of ['7', '9', '12']) {
      const crab = snapshot.rules.find(rule => rule.areaId === areaId && rule.speciesId === 'Crab');
      expect(crab).toMatchObject({
        season: 'Oct 10–Dec 31, 2026',
        additionalSourceUrls: expect.arrayContaining(['https://lawfilesext.leg.wa.gov/law/wsr/2026/21/26-21-018.htm']),
      });
    }
    const pairs = snapshot.areas.flatMap(area => snapshot.species.map(species => [area.id, species.id]));
    expect(snapshot.rules.map(rule => [rule.areaId, rule.speciesId])).toEqual(pairs);
    const payload = JSON.parse(JSON.stringify(snapshot));
    expect(validate('snapshot', payload)).toEqual(payload);
  });

  it('includes beach harvest details without an area-wide status or limit', () => {
    const { areas, rules } = createSnapshot();
    const beachSpecies = ['Clams', 'Horse Clams', 'Geoduck', 'Razor Clams', 'Oysters', 'Mussels'];
    const beachRules = rules.filter(rule => beachSpecies.includes(rule.speciesId));
    expect(beachRules).toHaveLength(areas.length * beachSpecies.length);
    for (const rule of beachRules) {
      expect(rule.status).toBe('unknown');
      expect(rule.limit).toBeUndefined();
      expect(rule.additionalSourceUrls).toEqual(expect.arrayContaining([
        expect.stringMatching(/^https:\/\/doh\.wa\.gov\//),
      ]));
    }
    expect(rules.find(rule => rule.areaId === '12' && rule.speciesId === 'Tanner Crab')).toMatchObject({
      status: 'restricted',
      detail: expect.stringContaining('Ayock Point'),
    });
    expect(rules.find(rule => rule.areaId === '2-1' && rule.speciesId === 'Red Rock Crab')?.limit).toBeUndefined();
  });

  it('keeps split-area rules and unresolved shellfish status scoped to their waters', () => {
    const { rules } = createSnapshot();
    const rule = (areaId: string, speciesId: string) =>
      rules.find(entry => entry.areaId === areaId && entry.speciesId === speciesId);
    expect(rule('4', 'Spot Shrimp')).toMatchObject({
      status: 'restricted',
      detail: expect.stringContaining('Bonilla–Tatoosh'),
      limit: expect.stringMatching(/^West only:/),
    });
    expect(rule('2-2', 'Chinook')).toMatchObject({
      status: 'restricted',
      detail: expect.stringContaining('boat basins'),
    });
    expect(rule('2-2', 'Chinook')?.limit).toBeUndefined();
    for (const bay of ['2-1', '2-2']) {
      for (const species of ['Crab', 'Spot Shrimp']) {
        expect(rule(bay, species)?.status).toBe('unknown');
        expect(rule(bay, species)?.limit).toBeUndefined();
      }
    }
  });

  it('rejects invalid publication dates and insecure source URLs', () => {
    const snapshot = createSnapshot();
    expect(() => validate('snapshot', { ...snapshot, date: '2026-02-31' })).toThrow('Invalid snapshot response');
    const rules = snapshot.rules.map(rule => ({ ...rule, sourceUrl: 'http://wdfw.wa.gov/' }));
    expect(() => validate('snapshot', { ...snapshot, rules })).toThrow('Invalid snapshot response');
  });
});
