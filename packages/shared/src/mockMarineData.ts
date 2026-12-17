export type LayerId = 'salmon' | 'bottomfish' | 'crab' | 'alerts';
export type Tone = 'emerald' | 'rose' | 'amber' | 'sky' | 'slate';
export type SourceConfidence = 'demo-only';

export type LayerStatus = {
  tone: Tone;
  status: string;
  open: number | string;
  closed: number | string;
  alert: number | string;
  summary: string;
};

export type SourceTrace = {
  confidence: SourceConfidence;
  datasetVersion: string;
  lastUpdated: string;
  sourceLabel: string;
  sourceUrl: string | null;
  assumption: string;
};

export type MarineRegion = {
  id: 'ma9' | 'ma10' | 'ma11';
  label: 'MA9' | 'MA10' | 'MA11';
  name: string;
  subtitle: string;
  center: [number, number];
  polygon: Array<[number, number]>;
  officialRegulationUrl: string;
  officialGraphic: {
    assetName: string;
    sourceUrl: string;
    altText: string;
  };
  statusByLayer: Record<LayerId, LayerStatus>;
  sourceTrace: SourceTrace;
};

export const demoSourceTrace: SourceTrace = {
  confidence: 'demo-only',
  datasetVersion: 'mock-2026-05-26',
  lastUpdated: '2026-05-26',
  sourceLabel: 'Mock demo data; not official WDFW regulation data',
  sourceUrl: null,
  assumption: 'MA9/MA10/MA11 polygons and rule summaries are approximate placeholders pending official WDFW/NOAA GeoJSON and source-backed rules.',
};

export const marineRegions: MarineRegion[] = [
  {
    id: 'ma9',
    label: 'MA9',
    name: 'Marine Area 9',
    subtitle: 'Admiralty Inlet',
    center: [47.91, -122.55],
    officialRegulationUrl: 'https://www.eregulations.com/washington/fishing/marine-area-9',
    officialGraphic: {
      assetName: 'marine-area-9.png',
      sourceUrl: 'https://www.eregulations.com/assets/images/books/wafw/25wafw/Marine_-_Area08-1_and_08-2.png',
      altText: 'Map of Washington Marine Areas 8-1 and 8-2, including Area 9 boundaries around Admiralty Inlet and Apple Cove Point.',
    },
    polygon: [
      [48.18, -122.82],
      [48.14, -122.36],
      [47.96, -122.18],
      [47.78, -122.24],
      [47.78, -122.64],
      [47.88, -122.82],
    ],
    statusByLayer: {
      salmon: { tone: 'emerald', status: 'Open', open: 3, closed: 0, alert: 0, summary: 'Demo salmon status only; official source-backed rules are not loaded.' },
      bottomfish: { tone: 'emerald', status: 'Open', open: 4, closed: 0, alert: 0, summary: 'Demo bottomfish status only; depth restrictions require official source trace.' },
      crab: { tone: 'amber', status: 'Limited', open: 1, closed: 1, alert: 1, summary: 'Demo crab status only; retention days require official source trace.' },
      alerts: { tone: 'emerald', status: 'No alerts', open: 0, closed: 0, alert: 0, summary: 'No mock emergency alerts are active for this demo area.' },
    },
    sourceTrace: demoSourceTrace,
  },
  {
    id: 'ma10',
    label: 'MA10',
    name: 'Marine Area 10',
    subtitle: 'Seattle / Bremerton',
    center: [47.62, -122.43],
    officialRegulationUrl: 'https://www.eregulations.com/washington/fishing/marine-area-10/',
    officialGraphic: {
      assetName: 'marine-area-10.png',
      sourceUrl: 'https://www.eregulations.com/assets/images/books/wafw/25wafw/Marine_-_Area10_4-28-21.png',
      altText: 'Map of Washington Marine Area 10 around central Puget Sound, Elliott Bay, Bainbridge Island, Vashon Island, and Sinclair Inlet.',
    },
    polygon: [
      [47.78, -122.64],
      [47.78, -122.24],
      [47.66, -122.19],
      [47.49, -122.28],
      [47.49, -122.58],
      [47.58, -122.70],
    ],
    statusByLayer: {
      salmon: { tone: 'sky', status: 'Mixed', open: 2, closed: 1, alert: 1, summary: 'Demo mixed salmon status only; emergency-rule precedence is not implemented.' },
      bottomfish: { tone: 'emerald', status: 'Open', open: 3, closed: 0, alert: 1, summary: 'Demo bottomfish status only; gear requirements need official source trace.' },
      crab: { tone: 'rose', status: 'Closed', open: 0, closed: 2, alert: 1, summary: 'Demo crab closure status only; do not use for legal decisions.' },
      alerts: { tone: 'amber', status: '1 alert', open: 0, closed: 1, alert: 1, summary: 'Mock emergency salmon alert for UI testing only.' },
    },
    sourceTrace: demoSourceTrace,
  },
  {
    id: 'ma11',
    label: 'MA11',
    name: 'Marine Area 11',
    subtitle: 'Tacoma / Vashon',
    center: [47.36, -122.47],
    officialRegulationUrl: 'https://www.eregulations.com/washington/fishing/marine-area-11',
    officialGraphic: {
      assetName: 'marine-area-11.png',
      sourceUrl: 'https://www.eregulations.com/assets/images/books/wafw/25wafw/Marine_-_Area11_5-6-24.png',
      altText: 'Map of Washington Marine Area 11 around Vashon Island, Maury Island, Commencement Bay, Point Defiance, and Des Moines.',
    },
    polygon: [
      [47.49, -122.58],
      [47.49, -122.28],
      [47.34, -122.24],
      [47.2, -122.33],
      [47.18, -122.58],
      [47.34, -122.7],
    ],
    statusByLayer: {
      salmon: { tone: 'amber', status: 'Limited', open: 1, closed: 2, alert: 1, summary: 'Demo selective salmon status only; hatchery marking rules need official source trace.' },
      bottomfish: { tone: 'emerald', status: 'Open', open: 3, closed: 0, alert: 0, summary: 'Demo bottomfish status only; do not use for legal decisions.' },
      crab: { tone: 'emerald', status: 'Open', open: 2, closed: 0, alert: 0, summary: 'Demo crab status only; official daily limits are not loaded.' },
      alerts: { tone: 'amber', status: '1 alert', open: 0, closed: 0, alert: 1, summary: 'Mock seasonal notice for UI testing only.' },
    },
    sourceTrace: demoSourceTrace,
  },
];

export const layerLabels: Record<LayerId, string> = {
  salmon: 'Salmon',
  bottomfish: 'Bottomfish',
  crab: 'Crab',
  alerts: 'Alerts',
};

export function getMarineRegion(id: MarineRegion['id']) {
  return marineRegions.find((region) => region.id === id) ?? null;
}

export function getDefaultRegion() {
  return marineRegions[1];
}

export function getRegionSummary(region: MarineRegion, layer: LayerId = 'salmon') {
  const status = region.statusByLayer[layer];
  return {
    id: region.label,
    name: region.name,
    status: status.status,
    summary: status.summary,
    confidence: region.sourceTrace.confidence,
    lastUpdated: region.sourceTrace.lastUpdated,
    datasetVersion: region.sourceTrace.datasetVersion,
  };
}
