import {
  getDefaultRegion,
  baseMapLayers,
  latLonToPixel,
  layerLabels,
  marineRegions,
  mobileScreens,
} from '@pnw-angler/shared';
import type { BaseMapLayerId, LayerId, MarineRegion, MobileScreenId } from '@pnw-angler/shared';
import { resolveAreaSpeciesRule, resolveMapSelection, searchAreas, searchSpecies } from '@pnw-angler/regulations';
import type { AreaId, SpeciesId } from '@pnw-angler/regulations';

export const defaultLayer: LayerId = 'salmon';
export const defaultBaseMapLayer: BaseMapLayerId = 'standard';
export const defaultScreen: MobileScreenId = 'map';

export const speciesOptions = searchSpecies('').map((species) => species.commonName);

export type RegulationSection = {
  id: string;
  title: string;
  category: string;
  summary: string;
  sourceLabel: string;
  related: string[];
};

export const regulationSections: RegulationSection[] = [
  {
    id: 'how-to-use',
    title: 'How to use these regulations',
    category: 'Start here',
    summary: 'Read statewide rules, then the freshwater, marine area, or shellfish section, then any special area/species rules and emergency updates.',
    sourceLabel: 'WA 2025-2026 pamphlet and eRegulations structure',
    related: ['General rules', 'Emergency rules'],
  },
  {
    id: 'statewide-general',
    title: 'Statewide general rules',
    category: 'Statewide',
    summary: 'License, possession, transport, prohibited species, field identification, and other rules that can apply across fisheries.',
    sourceLabel: 'Statewide General Rules',
    related: ['License', 'CRC', 'Protected species'],
  },
  {
    id: 'statewide-freshwater',
    title: 'Statewide freshwater rules',
    category: 'Freshwater',
    summary: 'Baseline freshwater seasons, tackle rules, lake/river defaults, and freshwater-specific definitions before special rules are applied.',
    sourceLabel: 'Statewide Freshwater Regulations',
    related: ['Lakes', 'Rivers', 'Special rules'],
  },
  {
    id: 'freshwater-species',
    title: 'Statewide freshwater species rules',
    category: 'Freshwater',
    summary: 'Species-specific freshwater rules for trout, game fish, salmon, steelhead, sturgeon, forage fish, and prohibited species.',
    sourceLabel: 'Statewide Freshwater Species Rules',
    related: ['Trout', 'Salmon', 'Steelhead'],
  },
  {
    id: 'marine-area-rules',
    title: 'Marine area rules and definitions',
    category: 'Saltwater',
    summary: 'Marine area boundaries, area definitions, and species tables for Puget Sound, coastal, and Columbia River marine fisheries.',
    sourceLabel: 'Marine Area Rules',
    related: ['MA9', 'MA10', 'MA11'],
  },
  {
    id: 'shellfish-seaweed',
    title: 'Shellfish and seaweed',
    category: 'Shellfish',
    summary: 'Shellfish, crab, clam, oyster, shrimp, and seaweed rules that need separate methods, gear, count, and advisory fields.',
    sourceLabel: 'Shellfish/Seaweed Rules',
    related: ['Crab', 'Clams', 'Shrimp'],
  },
  {
    id: 'emergency-rules',
    title: 'Emergency rule changes',
    category: 'Updates',
    summary: 'Current emergency rules can override the annual pamphlet and must be checked before fishing or retaining catch.',
    sourceLabel: 'WDFW emergency rules',
    related: ['Alerts', 'Sync'],
  },
  {
    id: 'source-downloads',
    title: 'Source documents and downloads',
    category: 'Sources',
    summary: 'Official pamphlet, source URLs, effective dates, checksums, and reviewed section metadata used by the app.',
    sourceLabel: 'Source trace index',
    related: ['PDF', 'Dataset version'],
  },
];

export function getTodayIso(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const byType = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${byType.year}-${byType.month}-${byType.day}`;
}

export function areaIdFromRegion(id: MarineRegion['id']): AreaId {
  return id;
}

export function speciesIdFromLayer(layer: LayerId): SpeciesId {
  const byLayer: Record<LayerId, SpeciesId> = {
    salmon: 'salmon',
    bottomfish: 'other_food_fish',
    crab: 'all_other_fish',
    alerts: 'salmon',
  };
  return byLayer[layer];
}

export function getSelectedRegion(id: MarineRegion['id'] | null) {
  return id ? marineRegions.find((region) => region.id === id) ?? getDefaultRegion() : getDefaultRegion();
}

export function getTodayCards(layer: LayerId = defaultLayer, date = getTodayIso()) {
  const speciesId = speciesIdFromLayer(layer);
  return marineRegions.map((region) => {
    const resolved = resolveAreaSpeciesRule(areaIdFromRegion(region.id), speciesId, date);
    return {
      id: region.label,
      name: region.name,
      status: resolved.status,
      summary: resolved.retentionRule ?? resolved.releaseRule ?? 'No reviewed rule summary is available for this date.',
      confidence: resolved.confidence,
      lastUpdated: resolved.lastUpdated,
      datasetVersion: resolved.datasetVersion,
      sourceCount: resolved.sourceLocations.length,
    };
  });
}

export function getRegulationSections(query = '') {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return regulationSections;
  return regulationSections.filter((section) =>
    [section.title, section.category, section.summary, section.sourceLabel, ...section.related].some((value) => value.toLowerCase().includes(normalized)),
  );
}

export function getResolvedSelection(regionId: MarineRegion['id'], date = getTodayIso()) {
  return resolveMapSelection(areaIdFromRegion(regionId), date);
}

export function getAlerts(date = getTodayIso()) {
  return marineRegions.flatMap((region) => {
    const resolved = resolveMapSelection(areaIdFromRegion(region.id), date);
    return resolved.rows
      .filter((row) => row.emergencyOverride)
      .map((row) => ({
        areaId: resolved.area.code,
        areaName: resolved.area.name,
        speciesName: row.species.commonName,
        title: row.emergencyOverride?.title ?? 'Emergency rule',
        summary: row.emergencyOverride?.ruleText ?? '',
        confidence: row.confidence,
        datasetVersion: row.datasetVersion,
      }));
  });
}

export function searchMarineAreas(query: string) {
  const normalized = query.trim().replace(/\s+/g, ' ');
  const number = /^(?:ma|marine area|area)?\s*(\d+)$/i.exec(normalized)?.[1];
  if (number) return marineRegions.filter((region) => region.label === `MA${number}`);
  const matchingCodes = new Set(searchAreas(normalized).map((area) => area.code));
  return marineRegions.filter((region) => matchingCodes.has(region.label));
}

export function getMapMarkers(width: number, height: number, zoom = 9) {
  const center = { lat: 47.62, lon: -122.45 };
  return marineRegions.map((region) => {
    const [x, y] = latLonToPixel(region.center[0], region.center[1], center, zoom, width, height);
    return {
      id: region.id,
      label: region.label,
      x,
      y,
    };
  });
}

export function getLayerOptions() {
  return Object.entries(layerLabels).map(([id, label]) => ({
    id: id as LayerId,
    label,
  }));
}

export function getBaseMapLayerOptions() {
  return baseMapLayers.map(({ id, label, attribution }) => ({
    id,
    label,
    attribution,
  }));
}

export function getVisibleScreenIds() {
  return mobileScreens.map((screen) => screen.id);
}
