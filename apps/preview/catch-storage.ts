import { washingtonMarineAreas } from '../../packages/regulations/src/washington-marine-areas';

export const catchSpecies = ['Chinook', 'Coho', 'Pink', 'Crab', 'Chum', 'Spot Shrimp'] as const;
export const catchClipTypes = ['Wild', 'Hatchery'] as const;
export const catchLifeStages = ['Juvenile', 'Adult'] as const;
export const minimumCatchInches = 0.1;
export const centimetersPerInch = 2.54;

type CatchInput = {
  species: string;
  areaId: string;
  lengthInches?: number;
  origin?: (typeof catchClipTypes)[number];
  lifeStage?: (typeof catchLifeStages)[number];
};

const legacyClipTypes = ['Clipped', 'Unclipped'] as const;
export type CatchEntry = CatchInput & {
  id: string;
  createdAt: number;
  clipType?: (typeof legacyClipTypes)[number];
};

const catchPrefix = 'pnw-angler.catch.v1:';
const catchLengthUnitKey = 'pnw-angler.settings.catch-length-unit.v1';
const areaIds = new Set<string>(washingtonMarineAreas.map(area => area.id));
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isCatchKey(key: string): boolean {
  return key.startsWith(catchPrefix);
}

export function readCatchLengthUnit(): 'in' | 'cm' {
  try {
    return window.localStorage.getItem(catchLengthUnitKey) === 'cm' ? 'cm' : 'in';
  } catch {
    return 'in';
  }
}

export function writeCatchLengthUnit(unit: unknown): 'in' | 'cm' {
  if (unit !== 'in' && unit !== 'cm') throw new Error('Invalid catch length unit');
  window.localStorage.setItem(catchLengthUnitKey, unit);
  return unit;
}

export function isCatchSalmon(species: unknown): boolean {
  return species === 'Chinook' || species === 'Coho' || species === 'Pink' || species === 'Chum';
}

export function isCatchLength(lengthInches: unknown): lengthInches is number {
  return typeof lengthInches === 'number' && lengthInches >= minimumCatchInches &&
    Number.isFinite(lengthInches * centimetersPerInch);
}

function catchKeys(storage: Storage): string[] {
  const keys: string[] = [];
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (key && isCatchKey(key)) keys.push(key);
  }
  return keys;
}

function isEntry(value: unknown, key: string): value is CatchEntry {
  if (!value || typeof value !== 'object') return false;
  const row = value as Partial<CatchEntry>;
  const salmon = isCatchSalmon(row.species);
  return typeof row.id === 'string' && uuid.test(row.id) && key === catchPrefix + row.id &&
    typeof row.createdAt === 'number' && Number.isSafeInteger(row.createdAt) && row.createdAt >= 0 &&
    catchSpecies.some(species => species === row.species) &&
    typeof row.areaId === 'string' && areaIds.has(row.areaId) &&
    (row.lengthInches === undefined || isCatchLength(row.lengthInches)) &&
    (row.origin === undefined || (salmon && catchClipTypes.includes(row.origin))) &&
    (row.clipType === undefined || (salmon && legacyClipTypes.includes(row.clipType))) &&
    (row.lifeStage === undefined || (salmon && catchLifeStages.includes(row.lifeStage)));
}

export function readCatches(): CatchEntry[] {
  const storage = window.localStorage;
  const entries: CatchEntry[] = [];
  for (const key of catchKeys(storage)) {
    const stored = storage.getItem(key);
    if (stored === null) continue;
    try {
      const entry: unknown = JSON.parse(stored);
      if (isEntry(entry, key)) entries.push(entry);
    } catch {
      // A corrupt individual record does not hide the rest of the log.
    }
  }
  return entries.sort((a, b) => b.createdAt - a.createdAt || a.id.localeCompare(b.id));
}

export function addCatch({ species, areaId, lengthInches, origin, lifeStage }: CatchInput): CatchEntry {
  const entry = { species, areaId, lengthInches, origin, lifeStage, id: crypto.randomUUID(), createdAt: Date.now() };
  const key = catchPrefix + entry.id;
  if (!isEntry(entry, key) || (isCatchSalmon(species) && (!origin || !lifeStage))) {
    throw new Error('Invalid catch');
  }
  window.localStorage.setItem(key, JSON.stringify(entry));
  return entry;
}

export function deleteCatch(id: string): void {
  if (!uuid.test(id)) throw new Error('Invalid catch ID');
  window.localStorage.removeItem(catchPrefix + id);
}

export function clearCatches(): void {
  const storage = window.localStorage;
  for (const key of catchKeys(storage)) storage.removeItem(key);
}
