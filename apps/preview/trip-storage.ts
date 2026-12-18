import { washingtonMarineAreas } from '../../packages/regulations/src/washington-marine-areas';
import { snapshotSpecies } from '../../packages/regulations/src/snapshot-species';

const prefix = 'pnw-angler.preview.trip.v1:';
const areas = new Set<string>(washingtonMarineAreas.map(area => area.id));
const species = new Set<string>(snapshotSpecies.map(fish => fish.id));
const idPattern = /^[a-f0-9-]{36}$/i;
export const maxTripPhotos = 4;
export const maxEncodedPhotoSize = 300_000;
export type TripInput = {
  areaId: string;
  speciesId: string;
  date: string;
  kept: number;
  released: number;
  notes: string;
  photos: string[];
};
export type Trip = TripInput & { id: string; createdAt: number };

function validDate(date: unknown): date is string {
  if (typeof date !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(date)) return false;
  const parsed = new Date(date);
  return Number.isFinite(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === date;
}

function validCount(value: unknown): boolean {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= 999;
}

export function validTripPhoto(value: unknown): value is string {
  return typeof value === 'string' && value.length <= maxEncodedPhotoSize && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(value);
}

function validInput(value: unknown): value is TripInput {
  if (!value || typeof value !== 'object') return false;
  const trip = value as Partial<TripInput>;
  return typeof trip.areaId === 'string' && areas.has(trip.areaId) &&
    typeof trip.speciesId === 'string' && species.has(trip.speciesId) &&
    validDate(trip.date) && validCount(trip.kept) && validCount(trip.released) &&
    typeof trip.notes === 'string' && trip.notes.length <= 1000 &&
    Array.isArray(trip.photos) && trip.photos.length <= maxTripPhotos && trip.photos.every(validTripPhoto);
}

function validEntry(value: unknown, key: string): value is Trip {
  if (!validInput(value)) return false;
  const trip = value as Partial<Trip>;
  return typeof trip.id === 'string' && idPattern.test(trip.id) && prefix + trip.id === key &&
    typeof trip.createdAt === 'number' && Number.isSafeInteger(trip.createdAt) && trip.createdAt >= 0;
}

export function readTrips(): Trip[] {
  const storage = window.localStorage;
  const trips: Trip[] = [];
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (!key?.startsWith(prefix)) continue;
    try {
      const trip: unknown = JSON.parse(storage.getItem(key) ?? 'null');
      if (validEntry(trip, key)) trips.push(trip);
    } catch { /* Ignore corrupted individual records. */ }
  }
  return trips.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt || a.id.localeCompare(b.id));
}

export function saveTrip(input: TripInput): Trip {
  if (!validInput(input)) throw new Error('Invalid fishing trip');
  const trip = { ...input, id: crypto.randomUUID(), createdAt: Date.now() };
  window.localStorage.setItem(prefix + trip.id, JSON.stringify(trip));
  return trip;
}

export function deleteTrip(id: string): void {
  if (!idPattern.test(id)) throw new Error('Invalid trip ID');
  window.localStorage.removeItem(prefix + id);
}
