export type AreaId = 'ma9' | 'ma10' | 'ma11';

export type SpeciesId =
  | 'trout'
  | 'steelhead'
  | 'sturgeon'
  | 'mackerel'
  | 'forage_fish'
  | 'pacific_halibut'
  | 'other_food_fish'
  | 'all_other_fish'
  | 'salmon';

export type RuleStatus = 'open' | 'closed' | 'restricted' | 'catch_and_release' | 'unknown';
export type SourceConfidence = 'reviewed' | 'source_verified' | 'unknown';
export type CacheStatus = 'fresh' | 'stale' | 'expired';

export type SourceDocument = {
  id: string;
  title: string;
  url: string;
  localPath: string;
  effectiveStart: string;
  effectiveEnd: string;
  versionLabel: string;
  checksumSha256?: string;
};

export type SourceLocation = {
  id: string;
  sourceDocumentId: string;
  pageNumber: number;
  printedPage?: string;
  sectionLabel: string;
  rawText: string;
};

export type Area = {
  id: AreaId;
  code: 'MA9' | 'MA10' | 'MA11';
  name: string;
  subtitle: string;
  boundaryText: string;
  sourceLocationId: string;
};

export type Species = {
  id: SpeciesId;
  commonName: string;
  category: 'marine_fish' | 'salmon' | 'forage_fish' | 'other';
  protectedStatus: 'none' | 'prohibited';
  image: {
    status: 'pending_attribution';
    altText: string;
  };
};

export type GearRestriction = {
  type: 'descending_device_required' | 'jig_gear_allowed' | 'dipnet_time_window' | 'barbless_hooks' | 'other';
  text: string;
};

export type CatchRecordRequirement = {
  required: boolean;
  text: string;
};

export type HealthAdvisory = {
  id: string;
  type: 'fish_consumption';
  text: string;
  sourceUrl: string;
};

export type RuleDateRange = {
  start: string;
  end: string;
  label: string;
};

export type AreaSpeciesRule = {
  id: string;
  areaId: AreaId;
  speciesId: SpeciesId;
  status: RuleStatus;
  dateRange: RuleDateRange;
  limit?: string;
  possessionLimit?: string;
  annualLimit?: string;
  sizeRule?: string;
  retentionRule?: string;
  releaseRule?: string;
  gearRestrictions: GearRestriction[];
  catchRecordRequirement?: CatchRecordRequirement;
  healthAdvisoryIds: string[];
  sourceLocationId: string;
  confidence: SourceConfidence;
  notes?: string;
};

export type EmergencyRule = {
  id: string;
  areaId: AreaId;
  speciesId: SpeciesId;
  effectiveStart: string;
  effectiveEnd: string;
  title: string;
  ruleText: string;
  sourceUrl: string;
  sourceLocationId: string;
  confidence: SourceConfidence;
};

export type ResolvedSpeciesRule = {
  area: Area;
  species: Species;
  status: RuleStatus;
  dateRangeLabel: string;
  limit: string | null;
  possessionLimit: string | null;
  annualLimit: string | null;
  sizeRule: string | null;
  retentionRule: string | null;
  releaseRule: string | null;
  gear: GearRestriction[];
  catchRecordRequirement: CatchRecordRequirement | null;
  healthAdvisories: HealthAdvisory[];
  emergencyOverride: EmergencyRule | null;
  sourceLocations: SourceLocation[];
  confidence: SourceConfidence;
  lastUpdated: string;
  datasetVersion: string;
};

export type MapSelectionRules = {
  queryDate: string;
  area: Area;
  cacheStatus: CacheStatus;
  datasetVersion: string;
  lastUpdated: string;
  rows: ResolvedSpeciesRule[];
};
