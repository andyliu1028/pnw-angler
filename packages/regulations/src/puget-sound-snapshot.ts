import type { Status } from '../../contracts';

export const pugetSoundSnapshotDate = '2026-12-17';

export const pugetSoundAreas = [
  { id: '7', name: 'San Juan Islands' },
  { id: '8-1', name: 'Deception Pass, Hope Island and Skagit Bay' },
  { id: '8-2', name: 'Ports Susan and Gardner' },
  { id: '9', name: 'Admiralty Inlet' },
  { id: '10', name: 'Seattle / Bremerton' },
  { id: '11', name: 'Tacoma / Vashon' },
  { id: '12', name: 'Hood Canal' },
  { id: '13', name: 'South Puget Sound' },
] as const;

export const pugetSoundSpecies = [
  { id: 'Chinook', name: 'Chinook Salmon' },
  { id: 'Coho', name: 'Coho Salmon' },
  { id: 'Pink', name: 'Pink Salmon' },
  { id: 'Crab', name: 'Dungeness Crab' },
  { id: 'Chum', name: 'Chum Salmon' },
  { id: 'Spot Shrimp', name: 'Spot Shrimp' },
] as const;

const salmonSource = 'https://app.leg.wa.gov/wac/default.aspx?cite=220-313-060';
const salmonSizeSource = 'https://app.leg.wa.gov/wac/default.aspx?cite=220-313-010';
const crabLimitSource = 'https://app.leg.wa.gov/wac/default.aspx?cite=220-330-010';
const winterCrabOrder = 'https://lawfilesext.leg.wa.gov/law/wsr/2026/21/26-21-018.htm';
const crabSource = 'https://wdfw.wa.gov/fishing/shellfishing-regulations/crab';
const shrimpSource = 'https://wdfw.wa.gov/fishing/shellfishing-regulations/shrimp/areas';

type SnapshotRule = {
  status: Status;
  season: string;
  detail: string;
  sourceUrl: string;
  additionalSourceUrls?: string[];
  limit?: string;
};

function salmon(
  status: Status, season: string, detail: string, limit?: string,
): SnapshotRule {
  const additionalSourceUrls = status === 'closed' ? undefined : [salmonSizeSource];
  return { status, season, detail, sourceUrl: salmonSource, additionalSourceUrls, limit };
}

const closedSalmon = (season: string, detail: string) => salmon('closed', season, detail);
const pierSalmon = (season: string, detail: string) => salmon(
  'restricted', season, detail, 'At eligible piers, 2 salmon total per day, including at most 1 Chinook.',
);

const salmon7 = closedSalmon('Oct 1–Apr 30', 'The general salmon season is closed. The separate Bellingham Bay opening ended Sep 30.');
const salmon81 = closedSalmon('Oct 12–Apr 30', 'The general salmon season is closed after the summer and fall opening.');
const salmon82 = closedSalmon('Sep 26–Apr 30', 'The general salmon season is closed. The Tulalip terminal fishery follows its own schedule.');
const salmon9 = pierSalmon(
  'General closure Oct 1–Apr 30',
  'Edmonds Fishing Pier has a separate season. At the pier, Chinook have a 22-inch minimum size.',
);
const salmon10 = pierSalmon(
  'General closure Nov 16–Mar 30',
  'Terminal 86, Seacrest, Waterman, Bremerton Boardwalk and Illahee State Park have separate pier rules. Chinook have a 22-inch minimum size.',
);
const salmon11 = pierSalmon(
  'General closure Nov 16–Mar 30',
  'Les Davis, Des Moines, Redondo and Point Defiance Boathouse Dock have separate pier rules. Chinook have a 22-inch minimum size.',
);
const salmon12 = closedSalmon('Dec 1–Apr 30', 'The seasonal salmon fisheries north and south of Ayock Point are closed.');
const southSoundSeason = 'Oct 1–Apr 30';
const southSoundLimit = '2 salmon total per day across eligible species.';
const chinook13 = salmon(
  'restricted', southSoundSeason, 'General waters are hatchery-only, with a 22-inch minimum. Fox Island Public Fishing Pier has separate retention rules.', southSoundLimit,
);
const coho13 = salmon(
  'restricted', southSoundSeason, 'General waters are hatchery-only with no minimum size for coho. Fox Island Public Fishing Pier has separate retention rules.', southSoundLimit,
);
const pink13 = salmon(
  'restricted', southSoundSeason, 'Pink salmon count toward the combined salmon limit. There is no separate pink salmon allowance.', southSoundLimit,
);
const chum13 = salmon('restricted', southSoundSeason, 'Release chum salmon if caught during the salmon fishery.');

function crab(status: Status, season: string, detail: string): SnapshotRule {
  const limit = status === 'closed' ? undefined : '5 male hard-shell Dungeness crab per day, at least 6¼ inches wide.';
  const additionalSourceUrls = limit ? [winterCrabOrder, crabLimitSource] : [winterCrabOrder];
  return { status, season, detail, limit, sourceUrl: crabSource, additionalSourceUrls };
}

const crab7 = crab('open', 'Oct 10–Dec 31, 2026', 'The north and south winter crab fisheries run daily. Record retained Dungeness on a winter catch card.');
const crab8 = crab('open', 'Oct 10–Dec 31, 2026', 'The winter crab fishery runs daily. Record retained Dungeness on a winter catch card.');
const crab9 = crab('open', 'Oct 10–Dec 31, 2026', 'Both Admiralty Inlet and the Port Gamble/Port Ludlow portion run daily. Record retained Dungeness on a winter catch card.');
const crabClosed = crab('closed', 'Winter 2026', 'The winter recreational crab fishery is closed.');
const crab12 = crab('restricted', 'Oct 10–Dec 31, 2026', 'Daily north of the eastward line from Ayock Point. The southern portion remains closed.');

function spotShrimp(detail: string): SnapshotRule {
  return { status: 'closed', season: 'December 2026', detail, sourceUrl: shrimpSource };
}

const quotaShrimp = spotShrimp('The earlier 2026 openings were limited by date and subarea. There is no December spot shrimp opening in the snapshot.');
const closedSeasonShrimp = spotShrimp('WDFW kept this area closed to spot shrimp harvest for the 2026 season.');
const hoodCanalShrimp = spotShrimp('Hood Canal had short, scheduled openings earlier in 2026. There is no December spot shrimp opening in the snapshot.');

type SnapshotArea = (typeof pugetSoundAreas)[number]['id'];
type SnapshotSpecies = (typeof pugetSoundSpecies)[number]['id'];

function area(
  salmon: SnapshotRule, crab: SnapshotRule, shrimp: SnapshotRule,
): Record<SnapshotSpecies, SnapshotRule> {
  return { Chinook: salmon, Coho: salmon, Pink: salmon, Crab: crab, Chum: salmon, 'Spot Shrimp': shrimp };
}

// Dated WDFW snapshot. The prose describes selected rules and exceptions.
export const pugetSoundSnapshot = {
  '7': area(salmon7, crab7, quotaShrimp),
  '8-1': area(salmon81, crab8, closedSeasonShrimp),
  '8-2': area(salmon82, crab8, closedSeasonShrimp),
  '9': area(salmon9, crab9, closedSeasonShrimp),
  '10': area(salmon10, crabClosed, closedSeasonShrimp),
  '11': area(salmon11, crabClosed, closedSeasonShrimp),
  '12': area(salmon12, crab12, hoodCanalShrimp),
  '13': {
    Chinook: chinook13, Coho: coho13, Pink: pink13, Chum: chum13,
    Crab: crabClosed, 'Spot Shrimp': closedSeasonShrimp,
  },
} satisfies Record<SnapshotArea, Record<SnapshotSpecies, SnapshotRule>>;
