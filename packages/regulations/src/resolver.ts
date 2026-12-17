import {
  areaSpeciesRules,
  areas,
  datasetLastUpdated,
  datasetVersion,
  emergencyRules,
  healthAdvisories,
  sourceLocations,
  species,
} from './fixtures';
import type { AreaId, AreaSpeciesRule, MapSelectionRules, ResolvedSpeciesRule, RuleStatus, SpeciesId } from './types';

function inDateRange(date: string, rule: AreaSpeciesRule): boolean {
  return date >= rule.dateRange.start && date <= rule.dateRange.end;
}

function byArea(id: AreaId) {
  const area = areas.find((item) => item.id === id);
  if (!area) throw new Error(`Unknown area: ${id}`);
  return area;
}

function bySpecies(id: SpeciesId) {
  const item = species.find((entry) => entry.id === id);
  if (!item) throw new Error(`Unknown species: ${id}`);
  return item;
}

function sourceFor(rule: AreaSpeciesRule) {
  const location = sourceLocations.find((item) => item.id === rule.sourceLocationId);
  if (!location) throw new Error(`Missing source location: ${rule.sourceLocationId}`);
  return [location];
}

function unknownRule(areaId: AreaId, speciesId: SpeciesId, date: string): ResolvedSpeciesRule {
  return {
    area: byArea(areaId),
    species: bySpecies(speciesId),
    status: 'unknown',
    dateRangeLabel: date,
    limit: null,
    possessionLimit: null,
    annualLimit: null,
    sizeRule: null,
    retentionRule: 'No reviewed source-backed rule is available for this species/date in the current local dataset.',
    releaseRule: null,
    gear: [],
    catchRecordRequirement: null,
    healthAdvisories: [],
    emergencyOverride: null,
    sourceLocations: [],
    confidence: 'unknown',
    lastUpdated: datasetLastUpdated,
    datasetVersion,
  };
}

function statusRank(status: RuleStatus) {
  const rank: Record<RuleStatus, number> = {
    closed: 0,
    catch_and_release: 1,
    restricted: 2,
    open: 3,
    unknown: 4,
  };
  return rank[status];
}

export function resolveAreaSpeciesRule(areaId: AreaId, speciesId: SpeciesId, date: string): ResolvedSpeciesRule {
  const matchingRules = areaSpeciesRules.filter((rule) => rule.areaId === areaId && rule.speciesId === speciesId && inDateRange(date, rule));
  const baseRule = matchingRules.sort((a, b) => statusRank(a.status) - statusRank(b.status))[0];
  if (!baseRule) return unknownRule(areaId, speciesId, date);

  const emergencyOverride =
    emergencyRules.find((rule) => rule.areaId === areaId && rule.speciesId === speciesId && date >= rule.effectiveStart && date <= rule.effectiveEnd) ?? null;

  return {
    area: byArea(areaId),
    species: bySpecies(speciesId),
    status: emergencyOverride ? 'restricted' : baseRule.status,
    dateRangeLabel: emergencyOverride ? `Emergency rule: ${emergencyOverride.effectiveStart} to ${emergencyOverride.effectiveEnd}` : baseRule.dateRange.label,
    limit: baseRule.limit ?? null,
    possessionLimit: baseRule.possessionLimit ?? null,
    annualLimit: baseRule.annualLimit ?? null,
    sizeRule: baseRule.sizeRule ?? null,
    retentionRule: emergencyOverride?.ruleText ?? baseRule.retentionRule ?? null,
    releaseRule: baseRule.releaseRule ?? null,
    gear: baseRule.gearRestrictions,
    catchRecordRequirement: baseRule.catchRecordRequirement ?? null,
    healthAdvisories: healthAdvisories.filter((advisory) => baseRule.healthAdvisoryIds.includes(advisory.id)),
    emergencyOverride,
    sourceLocations: sourceFor(baseRule),
    confidence: baseRule.confidence,
    lastUpdated: datasetLastUpdated,
    datasetVersion,
  };
}

export function resolveMapSelection(areaId: AreaId, date: string): MapSelectionRules {
  return {
    queryDate: date,
    area: byArea(areaId),
    cacheStatus: 'fresh',
    datasetVersion,
    lastUpdated: datasetLastUpdated,
    rows: species.map((item) => resolveAreaSpeciesRule(areaId, item.id, date)),
  };
}

export function searchAreas(query: string) {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return areas;
  return areas.filter((area) => [area.code, area.name, area.subtitle].some((value) => value.toLowerCase().includes(normalized)));
}

export function searchSpecies(query: string) {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return species;
  return species.filter((item) => item.commonName.toLowerCase().includes(normalized));
}
