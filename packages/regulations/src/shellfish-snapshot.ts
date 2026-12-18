import type { SnapshotRule } from './puget-sound-snapshot';
import type { ShellfishSpeciesId } from './snapshot-species';

const shellfishLimits = 'https://app.leg.wa.gov/wac/default.aspx?cite=220-330-010';
const crabSeasons = 'https://wdfw.wa.gov/fishing/shellfishing-regulations/crab';
const crabSeasonRule = 'https://app.leg.wa.gov/wac/default.aspx?cite=220-330-040';
const coastalCrab = 'https://wdfw.wa.gov/fishing/shellfishing-regulations/crab/coastal';
const winterCrabOrder = 'https://lawfilesext.leg.wa.gov/law/wsr/2026/21/26-21-018.htm';
const beachSeasons = 'https://wdfw.wa.gov/places-to-go/shellfish-beaches';
const beachClosures = 'https://doh.wa.gov/community-and-environment/shellfish/beach-closures';
const clamAndMusselSeasons = 'https://app.leg.wa.gov/wac/default.aspx?cite=220-330-110';
const oysterSeasons = 'https://app.leg.wa.gov/wac/default.aspx?cite=220-330-140';
const shellfishGear = 'https://app.leg.wa.gov/wac/default.aspx?cite=220-330-120';
const razorClamSeasons = 'https://wdfw.wa.gov/razorclams';
const razorClamAreas = 'https://app.leg.wa.gov/wac/default.aspx?cite=220-330-160';
const decemberRazorClamNotice = 'https://wdfw.wa.gov/about/regulations/rule-changes/recreational-razor-clams-2026-12-0';
const willapaOrder = 'https://lawfilesext.leg.wa.gov/law/wsr/2026/22/26-22-002.htm';
const graysHarborOrder = 'https://lawfilesext.leg.wa.gov/law/wsr/2026/22/26-22-001.htm';

type AddedCrab = 'Red Rock Crab' | 'Tanner Crab';

const crabLimits: Record<AddedCrab, string> = {
  'Red Rock Crab': '6 hard-shell red rock crab per day, either sex, at least 5 inches wide.',
  'Tanner Crab': '6 hard-shell Tanner crab per day, either sex, at least 4½ inches wide.',
};

function additionalCrabRule(
  areaId: string, species: AddedCrab, dungenessRule: SnapshotRule, bayOrder: string | undefined,
): SnapshotRule {
  if (bayOrder) {
    return {
      status: 'unknown',
      season: 'December 2026',
      detail: 'The bay’s emergency fishing closure and crab season listings do not establish a harvest opening in this snapshot.',
      sourceUrl: crabSeasons,
      additionalSourceUrls: [bayOrder, shellfishLimits],
    };
  }

  const limit = crabLimits[species];
  const shellRule = 'Keep the back shell of each retained crab while in the field.';
  if (areaId === '1' || areaId === '2' || areaId === '3') {
    if (species === 'Tanner Crab') {
      return {
        status: 'unknown',
        season: 'December 2026',
        detail: 'The WDFW coastal fishery lists Dungeness and red rock crab. This snapshot does not establish a Tanner crab opening here.',
        sourceUrl: coastalCrab,
        additionalSourceUrls: [crabSeasons, shellfishLimits],
      };
    }
    const isColumbia = areaId === '1';
    const scope = isColumbia
      ? 'Columbia River crabbing is open year-round upstream of the line from the outer end of the north jetty to the exposed end of the south jetty. '
      : areaId === '2' ? 'Willapa Bay and Grays Harbor have separate rules. ' : '';
    return {
      status: 'open',
      season: isColumbia ? 'Coastal and Columbia River seasons' : 'Pot gear Dec 1–Sep 15',
      detail: `On the coast, the pot season runs Dec 1 through Sep 15. Other legal gear may be used year-round. ${scope}${shellRule}`,
      sourceUrl: coastalCrab,
      additionalSourceUrls: [
        crabSeasonRule, shellfishLimits,
        ...(isColumbia ? ['https://wdfw.wa.gov/fishing/shellfishing-regulations/crab/seasons-areas/columbia-river'] : []),
      ],
      limit,
    };
  }

  if (areaId === '4') {
    const splitSeason = species === 'Red Rock Crab'
      ? 'West of the line, the coastal pot season runs Dec 1 through Sep 15, and other legal gear may be used year-round.'
      : 'The coastal crab listing gives no Tanner crab opening west of the line.';
    return {
      status: 'restricted',
      season: 'December 2026',
      detail: `East of the Bonilla–Tatoosh line, the winter fishery runs daily through Dec 31. ${splitSeason} ${shellRule}`,
      sourceUrl: winterCrabOrder,
      additionalSourceUrls: [crabSeasonRule, coastalCrab, shellfishLimits],
      limit: species === 'Tanner Crab' ? `East of the line only. ${limit}` : limit,
    };
  }

  const { status, season } = dungenessRule;
  const shellfishSources = [crabSeasons, shellfishLimits];
  if (status === 'closed') {
    return {
      status, season,
      detail: 'The winter order closes recreational crab fishing in this marine area.',
      sourceUrl: winterCrabOrder,
      additionalSourceUrls: shellfishSources,
    };
  }
  const areaDetail = areaId === '12'
    ? 'Open daily north of the eastward line from Ayock Point. The southern portion is closed.'
    : areaId === '9'
      ? 'The winter fishery runs daily in Admiralty Inlet and the Port Gamble/Port Ludlow portion listed by WDFW.'
      : 'The winter crab fishery runs daily.';
  return {
    status, season,
    detail: `${areaDetail} ${shellRule}`,
    sourceUrl: winterCrabOrder,
    additionalSourceUrls: shellfishSources,
    limit: areaId === '12' ? `North of Ayock Point only. ${limit}` : limit,
  };
}

const beachCheck = 'At a public beach, harvest only if the WDFW season and Washington Department of Health safety status both show the beach open for the species.';

function beachRule(detail: string, bayOrder: string | undefined, ...rules: string[]): SnapshotRule {
  return {
    status: 'unknown',
    season: 'Varies by beach',
    detail: `${beachCheck} ${bayOrder ? 'Check the separate emergency fishing closure for these waters before harvesting. ' : ''}${detail}`,
    sourceUrl: beachSeasons,
    additionalSourceUrls: [beachClosures, shellfishLimits, ...rules, ...(bayOrder ? [bayOrder] : [])],
  };
}

function razorClamRule(coastal: boolean, bayOrder: string | undefined): SnapshotRule {
  const areaDetail = coastal
    ? 'Razor clam boundaries differ from marine area boundaries. WDFW reports no scheduled dig on Dec 17, 2026.'
    : 'Scheduled razor clam digs are on designated Pacific Coast beaches. The marine area shown here does not establish a dig site.';
  return {
    status: 'unknown',
    season: 'Designated beaches and confirmed dig dates',
    detail: `${beachCheck} Dig only at a named beach on its confirmed WDFW dig date and during its published hours. ${areaDetail} ${bayOrder ? 'Check the separate bay closure for the dig site. ' : ''}At an authorized dig, keep the first 15 razor clams you dig, regardless of size or condition, in a separate container.`,
    sourceUrl: razorClamSeasons,
    additionalSourceUrls: [
      razorClamAreas, beachClosures, shellfishLimits, shellfishGear,
      ...(coastal ? [decemberRazorClamNotice] : []),
      ...(bayOrder ? [bayOrder] : []),
    ],
  };
}

export function shellfishRules(areaId: string, dungenessRule: SnapshotRule): Record<ShellfishSpeciesId, SnapshotRule> {
  const bayOrder = areaId === '2-1' ? willapaOrder : areaId === '2-2' ? graysHarborOrder : undefined;
  const coastal = areaId === '1' || areaId === '2' || areaId === '3' || areaId === '4' || Boolean(bayOrder);
  return {
    'Red Rock Crab': additionalCrabRule(areaId, 'Red Rock Crab', dungenessRule, bayOrder),
    'Tanner Crab': additionalCrabRule(areaId, 'Tanner Crab', dungenessRule, bayOrder),
    Clams: beachRule('On qualifying beaches, the general daily limit is 40 clams, up to 10 pounds in the shell, excluding horse clams, geoduck and razor clams. Minimum shell widths are 1½ inches for Manila, native littleneck and butter clams, and 2½ inches for cockles.', bayOrder, clamAndMusselSeasons),
    'Horse Clams': beachRule('On qualifying beaches, keep the first 7 horse clams you dig each day, including any broken clams. There is no minimum size.', bayOrder, clamAndMusselSeasons, shellfishGear),
    Geoduck: beachRule('On qualifying beaches, keep the first geoduck you dig each day, even if it is broken. Retain the whole clam. There is no minimum size.', bayOrder, clamAndMusselSeasons, shellfishGear),
    'Razor Clams': razorClamRule(coastal, bayOrder),
    Oysters: beachRule('On qualifying beaches, the general daily limit is 18 oysters. Measure at least 2½ inches across the widest part of the shell before shucking. Shuck before leaving the intertidal zone and return empty shells to about the tide level where you found them.', bayOrder, oysterSeasons),
    Mussels: beachRule('On qualifying beaches, the general daily limit is 10 pounds in the shell across all mussel species, with no minimum size.', bayOrder, clamAndMusselSeasons),
  };
}
