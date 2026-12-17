import { describe, expect, it } from 'vitest';
import { resolveAreaSpeciesRule, resolveMapSelection, searchAreas, searchSpecies } from './resolver';

describe('regulations resolver', () => {
  it('resolves MA10 year-round steelhead with source trace and CRC metadata for today', () => {
    const rule = resolveAreaSpeciesRule('ma10', 'steelhead', '2026-05-27');
    expect(rule.status).toBe('restricted');
    expect(rule.limit).toBe('Daily limit 2 hatchery steelhead.');
    expect(rule.catchRecordRequirement?.required).toBe(true);
    expect(rule.sourceLocations[0]?.pageNumber).toBe(126);
    expect(rule.confidence).toBe('reviewed');
  });

  it('resolves MA10 salmon season for a reviewed date range', () => {
    const rule = resolveAreaSpeciesRule('ma10', 'salmon', '2025-08-15');
    expect(rule.status).toBe('restricted');
    expect(rule.limit).toContain('Daily limit 2');
    expect(rule.releaseRule).toBe('Release Chinook and chum.');
    expect(rule.catchRecordRequirement?.text).toContain('Catch Record Card');
  });

  it('returns unknown instead of guessing when no reviewed date range applies', () => {
    const rule = resolveAreaSpeciesRule('ma10', 'salmon', '2026-05-27');
    expect(rule.status).toBe('unknown');
    expect(rule.sourceLocations).toHaveLength(0);
    expect(rule.confidence).toBe('unknown');
  });

  it('returns every species row for a map selection today', () => {
    const selection = resolveMapSelection('ma11', '2026-05-27');
    expect(selection.area.code).toBe('MA11');
    expect(selection.rows.length).toBeGreaterThan(5);
    expect(selection.rows.find((row) => row.species.id === 'pacific_halibut')?.status).toBe('closed');
    expect(selection.rows.every((row) => row.datasetVersion === selection.datasetVersion)).toBe(true);
  });

  it('keeps MA10 fish consumption advisory separate from legal status', () => {
    const rule = resolveAreaSpeciesRule('ma10', 'trout', '2026-05-27');
    expect(rule.status).toBe('catch_and_release');
    expect(rule.healthAdvisories[0]?.type).toBe('fish_consumption');
  });

  it('supports area and species search', () => {
    expect(searchAreas('bremerton').map((area) => area.code)).toEqual(['MA10']);
    expect(searchSpecies('halibut').map((item) => item.id)).toEqual(['pacific_halibut']);
  });
});
