import { describe, expect, it } from 'vitest';
import { getDefaultRegion, getRegionSummary, marineRegions } from './mockMarineData';

describe('mock marine data', () => {
  it('keeps all mock regions explicitly demo-only with trace metadata', () => {
    expect(marineRegions).toHaveLength(3);
    expect(marineRegions.map((region) => region.label)).toEqual(['MA9', 'MA10', 'MA11']);
    expect(marineRegions.every((region) => region.sourceTrace.confidence === 'demo-only')).toBe(true);
    expect(marineRegions.every((region) => region.sourceTrace.datasetVersion)).toBe(true);
    expect(marineRegions.every((region) => region.sourceTrace.sourceUrl === null)).toBe(true);
    expect(marineRegions.every((region) => region.officialRegulationUrl.includes('eregulations.com/washington/fishing/marine-area'))).toBe(true);
    expect(marineRegions.every((region) => region.officialGraphic.assetName.endsWith('.png'))).toBe(true);
    expect(marineRegions.every((region) => region.officialGraphic.sourceUrl.includes('eregulations.com/assets/images/books/wafw'))).toBe(true);
    expect(marineRegions.every((region) => region.officialGraphic.altText.length > 40)).toBe(true);
  });

  it('does not expose official-sounding summaries without demo language', () => {
    for (const region of marineRegions) {
      for (const status of Object.values(region.statusByLayer)) {
        expect(status.summary.toLowerCase()).toMatch(/demo|mock|official source trace|legal decisions/);
      }
    }
  });

  it('builds region summaries with confidence and timestamps', () => {
    expect(getRegionSummary(getDefaultRegion(), 'salmon')).toMatchObject({
      id: 'MA10',
      confidence: 'demo-only',
      datasetVersion: 'mock-2026-05-26',
      lastUpdated: '2026-05-26',
    });
  });

  it('keeps adjacent demo polygons on shared boundaries instead of overlapping', () => {
    const byId = Object.fromEntries(marineRegions.map((region) => [region.id, region])) as Record<
      (typeof marineRegions)[number]['id'],
      (typeof marineRegions)[number]
    >;
    const latitudes = (id: keyof typeof byId) => byId[id].polygon.map(([lat]) => lat);
    const minLat = (id: keyof typeof byId) => Math.min(...latitudes(id));
    const maxLat = (id: keyof typeof byId) => Math.max(...latitudes(id));

    expect(minLat('ma9')).toBe(maxLat('ma10'));
    expect(minLat('ma10')).toBe(maxLat('ma11'));
    expect(byId.ma9.polygon).toContainEqual([47.78, -122.64]);
    expect(byId.ma10.polygon).toContainEqual([47.78, -122.64]);
    expect(byId.ma10.polygon).toContainEqual([47.49, -122.28]);
    expect(byId.ma11.polygon).toContainEqual([47.49, -122.28]);
  });
});
