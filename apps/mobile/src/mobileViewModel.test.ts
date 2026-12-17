import { describe, expect, it } from 'vitest';
import {
  defaultScreen,
  getAlerts,
  getBaseMapLayerOptions,
  getLayerOptions,
  getMapMarkers,
  getRegulationSections,
  getResolvedSelection,
  getSelectedRegion,
  getVisibleScreenIds,
  searchMarineAreas,
} from './mobileViewModel';

describe('mobile view model', () => {
  it('covers every first-milestone mobile screen', () => {
    expect(defaultScreen).toBe('map');
    expect(getVisibleScreenIds()).toEqual(['map', 'detail', 'search', 'regulations', 'alerts', 'catchLog', 'license', 'settings']);
  });

  it('exposes a browsable regulation publication outline', () => {
    const sections = getRegulationSections();
    expect(sections.map((section) => section.id)).toContain('marine-area-rules');
    expect(sections.map((section) => section.id)).toContain('statewide-freshwater');
    expect(getRegulationSections('emergency').map((section) => section.id)).toContain('emergency-rules');
  });

  it('returns all species rows for a selected marine area', () => {
    const selection = getResolvedSelection('ma10', '2026-05-27');
    expect(selection.area.code).toBe('MA10');
    expect(selection.rows.length).toBeGreaterThan(5);
    expect(selection.rows.find((row) => row.species.id === 'salmon')?.status).toBe('unknown');
  });

  it('filters marine areas by label and place name', () => {
    expect(searchMarineAreas('MA10').map((region) => region.label)).toEqual(['MA10']);
    expect(searchMarineAreas('vashon').map((region) => region.label)).toEqual(['MA11']);
  });

  it.each([
    ['10', 'MA10'],
    [' ma 10 ', 'MA10'],
    ['Marine Area 10', 'MA10'],
    ['area 9', 'MA9'],
  ])('matches the exact marine area for "%s"', (query, expected) => {
    expect(searchMarineAreas(query).map((region) => region.label)).toEqual([expected]);
  });

  it('shows all demo areas for a blank search', () => {
    expect(searchMarineAreas('   ').map((region) => region.label)).toEqual(['MA9', 'MA10', 'MA11']);
  });

  it.each(['unknown', '1'])('returns no areas for an unmatched name or number "%s"', (query) => {
    expect(searchMarineAreas(query)).toEqual([]);
  });

  it('builds projected map markers inside the mobile viewport', () => {
    const markers = getMapMarkers(340, 360);
    expect(markers).toHaveLength(3);
    expect(markers.every((marker) => Number.isFinite(marker.x) && Number.isFinite(marker.y))).toBe(true);
  });

  it('exposes alert and layer state without inventing emergency rules', () => {
    expect(getAlerts()).toEqual([]);
    expect(getLayerOptions().map((layer) => layer.id)).toEqual(['salmon', 'bottomfish', 'crab', 'alerts']);
    expect(getBaseMapLayerOptions().map((layer) => layer.id)).toEqual(['standard', 'topographic', 'satellite', 'nautical']);
  });

  it('falls back to the default region for missing selection', () => {
    expect(getSelectedRegion(null).label).toBe('MA10');
  });
});
