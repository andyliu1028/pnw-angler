import { areaRules, type SnapshotRule, type SnapshotSpecies } from './puget-sound-snapshot';
import type { coastAndStraitAreas } from './washington-marine-areas';

const oceanSalmonSource = 'https://app.leg.wa.gov/wac/default.aspx?cite=220-313-075';
const straitSalmonSource = 'https://app.leg.wa.gov/wac/default.aspx?cite=220-313-060';
const baySalmonSource = 'https://app.leg.wa.gov/wac/default.aspx?cite=220-313-070';
const oceanSalmonOrder = 'https://lawfilesext.leg.wa.gov/law/wsr/2026/18/26-18-080.htm';
const willapaOrder = 'https://lawfilesext.leg.wa.gov/law/wsr/2026/22/26-22-002.htm';
const graysHarborOrder = 'https://lawfilesext.leg.wa.gov/law/wsr/2026/22/26-22-001.htm';
const crabSeasonsSource = 'https://wdfw.wa.gov/fishing/shellfishing-regulations/crab';
const crabLimitsSource = 'https://app.leg.wa.gov/wac/default.aspx?cite=220-330-010';
const winterCrabOrder = 'https://lawfilesext.leg.wa.gov/law/wsr/2026/21/26-21-018.htm';
const shrimpSeasonsSource = 'https://wdfw.wa.gov/fishing/shellfishing-regulations/shrimp/areas';
const shrimpRuleSource = 'https://app.leg.wa.gov/wac/default.aspx?cite=220-330-070';

const oceanSalmon: SnapshotRule = {
  status: 'closed',
  season: 'December 2026',
  detail: 'The 2026 ocean salmon openings ended by September 30. The ocean fishery is closed unless an emergency rule opens it.',
  sourceUrl: oceanSalmonSource,
  additionalSourceUrls: [oceanSalmonOrder],
};

const ilwacoSalmon: SnapshotRule = {
  ...oceanSalmon,
  detail: 'The Area 1 ocean salmon fishery is closed in December. The Columbia River upstream from the boundary follows separate freshwater rules.',
};

const willapaSalmon: SnapshotRule = {
  status: 'closed',
  season: 'From Oct 24, 2026',
  detail: 'An emergency order closed the marine area. Later openings in the freshwater tributaries have separate boundaries.',
  sourceUrl: willapaOrder,
  additionalSourceUrls: ['https://wdfw.wa.gov/sites/default/files/about/regulations/filings/2026/wsr-27-01-085.pdf'],
};

const graysHarborSalmon: SnapshotRule = {
  status: 'restricted',
  season: 'Aug 16–Jan 31 at the boat basins',
  detail: 'The emergency closure covers waters east of Buoy 13 except the Ocean Shores and Westport boat basins. Waters west of the buoy follow the closed coastal season. In the basins, the minimum size is 12 inches. Night closure, single-point barbless hooks and the anti-snagging rule apply. Hooks with molded-on weights are prohibited. Release Chinook. Use catch record code 2-2W.',
  limit: 'Boat basins only: 6 salmon total per day, up to 4 adults.',
  sourceUrl: baySalmonSource,
  additionalSourceUrls: [graysHarborOrder, oceanSalmonSource, 'https://wdfw.wa.gov/sites/default/files/2026-05/final-2026-2027-loaf.pdf#page=7'],
};

const graysHarborChinook: SnapshotRule = {
  ...graysHarborSalmon,
  detail: 'Chinook retention is closed. Release Chinook caught in the Ocean Shores and Westport boat basins, where separate gear and hours rules apply.',
  limit: undefined,
};

const sekiuSalmon: SnapshotRule = {
  status: 'closed',
  season: 'Oct 16–Apr 8',
  detail: 'The Area 5 salmon season is closed during this winter window.',
  sourceUrl: straitSalmonSource,
};

const easternStraitSalmon: SnapshotRule = {
  status: 'closed',
  season: 'Oct 16–Apr 30',
  detail: 'The general Area 6 salmon season is closed. The separate Dungeness Bay hatchery coho window ended Oct 31.',
  sourceUrl: straitSalmonSource,
};

const coastCrab: SnapshotRule = {
  status: 'open',
  season: 'Pot gear Dec 1–Sep 15',
  detail: 'The coastal Dungeness fishery is open in December. Gear other than pots has a year-round season.',
  limit: '6 male hard-shell Dungeness crab per day, at least 6 inches wide.',
  sourceUrl: crabSeasonsSource,
  additionalSourceUrls: [crabLimitsSource],
};

const ilwacoCrab: SnapshotRule = {
  ...coastCrab,
  status: 'restricted',
  detail: 'The Columbia River exception applies upstream of the line from the outer end of the north jetty to the exposed end of the south jetty and when fishing from the north jetty. Those waters are open year-round, including pots.',
  limit: 'Coastal waters: 6 male hard-shell crab, at least 6 inches wide. Upstream of the jetty line or from the north jetty: 12 male hard-shell crab, at least 5¾ inches wide.',
  additionalSourceUrls: [crabLimitsSource, 'https://wdfw.wa.gov/fishing/shellfishing-regulations/crab/seasons-areas/columbia-river'],
};

const winterStraitCrab: SnapshotRule = {
  status: 'open',
  season: 'Oct 10–Dec 31, 2026',
  detail: 'The winter order allows daily crabbing. Record retained Dungeness on a winter catch card.',
  limit: '5 male hard-shell Dungeness crab per day, at least 6¼ inches wide.',
  sourceUrl: winterCrabOrder,
  additionalSourceUrls: [crabLimitsSource],
};

const neahBayCrab: SnapshotRule = {
  status: 'restricted',
  season: 'December 2026',
  detail: 'West of the Bonilla–Tatoosh line uses the coastal gear seasons. East of the line follows the winter order through Dec 31 and requires a winter catch card.',
  limit: 'West: 6 male hard-shell crab, at least 6 inches wide. East: 5 male hard-shell crab, at least 6¼ inches wide.',
  sourceUrl: crabSeasonsSource,
  additionalSourceUrls: [winterCrabOrder, crabLimitsSource],
};

const coastShrimp: SnapshotRule = {
  status: 'open',
  season: 'Year-round in coastal waters',
  detail: 'The Pacific coastal shrimp rules apply. The daily weight limit is shared by all shrimp species, including heads and tails.',
  limit: '25 pounds of shrimp total, including up to 200 spot shrimp per day.',
  sourceUrl: shrimpRuleSource,
  additionalSourceUrls: [shrimpSeasonsSource, crabLimitsSource],
};

const neahBayShrimp: SnapshotRule = {
  ...coastShrimp,
  status: 'restricted',
  season: 'December 2026',
  detail: 'The year-round coastal season applies west of the Bonilla–Tatoosh line. There is no December spot shrimp opening east of the line in this snapshot.',
  limit: 'West only: 25 pounds of shrimp total, including up to 200 spot shrimp per day.',
};

const straitShrimp: SnapshotRule = {
  status: 'closed',
  season: 'December 2026',
  detail: 'The 2026 Strait spot shrimp openings were limited to specified days earlier in the year. There is no December spot shrimp opening in this snapshot.',
  sourceUrl: shrimpRuleSource,
  additionalSourceUrls: [shrimpSeasonsSource],
};

function bayShellfish(sourceUrl: string, emergencyOrder: string, baseSeason?: string): SnapshotRule {
  return {
    status: 'unknown',
    season: baseSeason ?? 'December 2026',
    detail: 'The bay has a separate emergency fishing closure. The published shellfish listings and the closure announcement do not establish a shellfish opening in this snapshot.',
    sourceUrl,
    additionalSourceUrls: [emergencyOrder],
  };
}

type CoastAndStraitArea = (typeof coastAndStraitAreas)[number]['id'];

export const coastAndStraitSnapshot = {
  '1': areaRules(ilwacoSalmon, ilwacoCrab, coastShrimp),
  '2': areaRules(oceanSalmon, coastCrab, coastShrimp),
  '2-1': areaRules(willapaSalmon, bayShellfish(crabSeasonsSource, willapaOrder, 'Regular pot season Nov 15–Sep 15'), bayShellfish(shrimpSeasonsSource, willapaOrder)),
  '2-2': {
    ...areaRules(graysHarborSalmon, bayShellfish(crabSeasonsSource, graysHarborOrder, 'Regular pot season Dec 1–Sep 15'), bayShellfish(shrimpSeasonsSource, graysHarborOrder)),
    Chinook: graysHarborChinook,
  },
  '3': areaRules(oceanSalmon, coastCrab, coastShrimp),
  '4': areaRules(oceanSalmon, neahBayCrab, neahBayShrimp),
  '5': areaRules(sekiuSalmon, winterStraitCrab, straitShrimp),
  '6': areaRules(easternStraitSalmon, winterStraitCrab, straitShrimp),
} satisfies Record<CoastAndStraitArea, Record<SnapshotSpecies, SnapshotRule>>;
