import { validate, type Payloads } from '../../packages/contracts';

type Groups = Payloads['fishIdentification']['fish'][number]['matches'][];
type Match = Groups[number][number];
export type FishIdHistoryEntry = {
  id: string;
  date: Date;
  matches: Groups;
  selectedMatch: Match | null;
  thumbnail?: string;
};

const prefix = 'pnw-angler.fish-id-history.v1:';
const devScope = 'dev';
const uuid = /^[a-f\d-]{36}$/;
const maxThumbnailLength = 30_000;
export const fishIdHistoryLimit = 50;

export async function fishIdHistoryScope(invite: string | undefined, development: boolean) {
  if (development) return devScope;
  if (!invite) return null;
  try {
    // Associate records with the invite without storing another copy of the bearer token.
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(invite));
    return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
  } catch {
    return null;
  }
}

function keys(storage: Storage, leading: string) {
  return Object.keys(storage).filter(key => key.startsWith(leading));
}

function validThumbnail(value: unknown): value is string {
  return typeof value === 'string' && value.length <= maxThumbnailLength &&
    /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(value);
}

function decode(id: string, raw: string): FishIdHistoryEntry | null {
  if (!uuid.test(id)) return null;
  try {
    const { date, matches, selected, thumbnail } = JSON.parse(raw);
    if (typeof date !== 'number' || !Number.isFinite(new Date(date).valueOf()) || !Array.isArray(matches)) return null;
    const { fish } = validate('fishIdentification', { fish: matches.map(group => ({ matches: group })) });
    const groups = fish.map(group => group.matches.slice(0, 3));
    const selectedMatch = Array.isArray(selected) && selected.length === 2 && selected.every(Number.isInteger)
      ? groups[selected[0]]?.[selected[1]] ?? null : null;
    return { id, date: new Date(date), matches: groups, selectedMatch, thumbnail: validThumbnail(thumbnail) ? thumbnail : undefined };
  } catch {
    return null;
  }
}

function readEntries(storage: Storage, scope: string) {
  const leading = prefix + scope + ':';
  return keys(storage, leading).flatMap(key => {
    const entry = decode(key.slice(leading.length), storage.getItem(key) ?? '');
    return entry ? [entry] : [];
  }).sort((a, b) => b.date.valueOf() - a.date.valueOf() || b.id.localeCompare(a.id));
}

export function readFishIdHistory(scope: string) {
  try {
    return readEntries(localStorage, scope).slice(0, fishIdHistoryLimit);
  } catch {
    return null;
  }
}

function selectedPosition(entry: FishIdHistoryEntry) {
  const selected = entry.selectedMatch;
  const group = selected ? entry.matches.findIndex(matches => matches.includes(selected)) : -1;
  return group < 0 || !selected ? null : [group, entry.matches[group].indexOf(selected)];
}

export function storeFishIdResult(scope: string, entry: FishIdHistoryEntry) {
  const key = prefix + scope + ':' + entry.id;
  try {
    localStorage.setItem(key, JSON.stringify({ date: entry.date.valueOf(), matches: entry.matches, selected: selectedPosition(entry) }));
    for (const previous of readEntries(localStorage, scope).slice(fishIdHistoryLimit)) {
      localStorage.removeItem(prefix + scope + ':' + previous.id);
    }
    return true;
  } catch {
    return false;
  }
}

function updateResult(scope: string, id: string, patch: { thumbnail: string } | { selected: number[] | null }) {
  const key = prefix + scope + ':' + id;
  try {
    const raw = localStorage.getItem(key);
    if (raw) localStorage.setItem(key, JSON.stringify({ ...JSON.parse(raw), ...patch }));
  } catch {
    // Keep the stored result if an optional preview or match selection cannot be written.
  }
}

export function storeFishIdSelection(scope: string, entry: FishIdHistoryEntry) {
  updateResult(scope, entry.id, { selected: selectedPosition(entry) });
}

export function storeFishIdThumbnail(scope: string, id: string, thumbnail: string) {
  if (validThumbnail(thumbnail)) updateResult(scope, id, { thumbnail });
}

export function clearHostedFishIdHistory() {
  try {
    for (const key of keys(localStorage, prefix)) {
      if (!key.startsWith(prefix + devScope + ':')) localStorage.removeItem(key);
    }
  } catch {
    // Fish ID access can still be cleared when storage is unavailable.
  }
}

export function clearFishIdHistoryScope(scope: string) {
  try {
    for (const key of keys(localStorage, prefix + scope + ':')) localStorage.removeItem(key);
  } catch {
    // The current view still clears its history when storage is unavailable.
  }
}

export async function makeFishIdThumbnail(file: File) {
  try {
    const image = await createImageBitmap(file);
    try {
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d');
      if (!context) return undefined;
      for (const size of [256, 128]) {
        const scale = Math.min(1, size / Math.max(image.width, image.height));
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        const thumbnail = canvas.toDataURL('image/jpeg', 0.7);
        if (validThumbnail(thumbnail)) return thumbnail;
      }
      return undefined;
    } finally {
      image.close();
    }
  } catch {
    return undefined;
  }
}
