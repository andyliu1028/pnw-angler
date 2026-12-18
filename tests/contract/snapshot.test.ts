import { describe, expect, it } from 'vitest';
import { createSnapshot } from '../../apps/api/snapshot';
import { validate } from '../../packages/contracts';

describe('published WDFW snapshot', () => {
  it('covers every supported marine area and species once', () => {
    const snapshot = createSnapshot();
    expect(snapshot.date).toBe('2026-12-17');
    expect(snapshot.areas.map(area => area.id)).toEqual(['7', '8-1', '8-2', '9', '10', '11', '12', '13']);
    expect(snapshot.species).toHaveLength(6);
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

  it('rejects invalid publication dates and insecure source URLs', () => {
    const snapshot = createSnapshot();
    expect(() => validate('snapshot', { ...snapshot, date: '2026-02-31' })).toThrow('Invalid snapshot response');
    const rules = snapshot.rules.map(rule => ({ ...rule, sourceUrl: 'http://wdfw.wa.gov/' }));
    expect(() => validate('snapshot', { ...snapshot, rules })).toThrow('Invalid snapshot response');
  });
});
