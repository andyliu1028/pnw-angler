import { createHash, timingSafeEqual } from 'node:crypto';
import { constants } from 'node:fs';
import { open, realpath } from 'node:fs/promises';
import { createServer, type IncomingMessage } from 'node:http';
import { basename, dirname, join } from 'node:path';
import {
  fishIdGuideImageMediaType, fishIdGuideV2MediaType, fishIdGuideV3MediaType, fishIdGuideV4MediaType,
  validate, validateDate, validateError,
} from '../../packages/contracts';
import {
  areas, emergencyRules, resolveMapSelection, sourceDocuments, species,
} from '../../packages/regulations/src';
import { createFishial, FishIdentificationError, type FishialOptions } from './fishial';

const areaCode = (id: string) => id.replace(/^ma/, '');
const maxPhotoBytes = 20_000_000;
const maxCatalogBytes = 1024 * 1024;
const maxGuideImageBytes = 5 * 1024 * 1024;
const publicDataFiles = new Map<string, { file: string; operation: 'snapshot' | 'previewSnapshot' | 'marineBoundaries'; limit: number }>([
  ['/api/v1/snapshot.json', { file: 'stable-snapshot.json', operation: 'snapshot', limit: 2 * 1024 * 1024 }],
  ['/api/v1/preview-snapshot.json', { file: 'preview-snapshot.json', operation: 'previewSnapshot', limit: 2 * 1024 * 1024 }],
  ['/api/v1/marine-boundaries.json', { file: 'marine-boundaries.json', operation: 'marineBoundaries', limit: 8 * 1024 * 1024 }],
]);
const fishIdentificationPath = '/api/v1/fish-identification';
const inviteDigestPattern = /^[a-f0-9]{64}$/;
const inviteFailureLimit = 5;
const inviteFailureWindowMs = 15 * 60_000;
const jpegSignature = Buffer.from([0xff, 0xd8, 0xff]);
const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const riffSignature = Buffer.from('RIFF');
const webpSignature = Buffer.from('WEBP');
const photoTypes = new Map<string, (photo: Buffer) => boolean>([
  ['image/jpeg', photo => photo.subarray(0, 3).equals(jpegSignature)],
  ['image/png', photo => photo.subarray(0, 8).equals(pngSignature)],
  ['image/webp', photo => photo.subarray(0, 4).equals(riffSignature) && photo.subarray(8, 12).equals(webpSignature)],
]);

function readPhoto(request: IncomingMessage, disconnected: AbortSignal) {
  const deadline = AbortSignal.any([disconnected, AbortSignal.timeout(10_000)]);
  return new Promise<Buffer<ArrayBuffer>>((resolve, reject) => {
    const chunks: Buffer[] = [];
    let length = 0;
    function stop() {
      request.off('data', onData);
      request.off('end', onEnd);
      deadline.removeEventListener('abort', onAbort);
    }
    function fail(error: FishIdentificationError) {
      stop();
      request.pause();
      chunks.length = 0;
      reject(error);
    }
    function onData(chunk: Buffer) {
      length += chunk.length;
      if (length > maxPhotoBytes) {
        fail(new FishIdentificationError(413, 'Photo is too large'));
        return;
      }
      chunks.push(chunk);
    }
    function onEnd() {
      stop();
      request.off('error', onError);
      const photo = Buffer.concat(chunks, length);
      chunks.length = 0;
      resolve(photo);
    }
    function onAbort() {
      fail(new FishIdentificationError(408, 'Photo upload timed out'));
    }
    function onError() {
      fail(new FishIdentificationError(400, 'Photo upload was interrupted'));
    }
    request.once('error', onError);
    request.once('end', onEnd);
    deadline.addEventListener('abort', onAbort, { once: true });
    request.on('data', onData);
  });
}

function queryDate(url: URL) {
  const dates = url.searchParams.getAll('date');
  try {
    return dates.length === 1 ? validateDate(dates[0]) : null;
  } catch {
    return null;
  }
}

function absentFile(error: NodeJS.ErrnoException) {
  if (error.code !== 'ENOENT') throw error;
  return null;
}

async function publicationRevision(directory: string | undefined, pointer: 'current' | 'previous' = 'current') {
  if (!directory) return null;
  const base = await realpath(directory).catch(absentFile);
  if (!base) return null;
  const revision = await realpath(join(base, pointer)).catch(absentFile);
  if (revision && (dirname(revision) !== join(base, 'revisions') || !/^[a-f0-9]{40}$/.test(basename(revision)))) {
    throw new Error('Invalid Fish ID publication revision');
  }
  return revision;
}

async function readPublishedFile(path: string, limit: number) {
  const file = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const info = await file.stat();
    const { size } = info;
    if (!info.isFile() || size < 1 || size > limit) throw new Error('Invalid Fish ID publication file');
    const data = Buffer.alloc(size);
    for (let offset = 0; offset < size;) {
      const { bytesRead } = await file.read(data, offset, size - offset, offset);
      if (!bytesRead) throw new Error('Incomplete Fish ID publication file');
      offset += bytesRead;
    }
    return data;
  } finally {
    await file.close();
  }
}

async function loadFishIdGuide(revision: string | null, overridePath: string | undefined, localSpeciesGuide: unknown) {
  if (revision) {
    const data = await readPublishedFile(join(revision, 'species-guide.json'), maxCatalogBytes);
    return validate('fishIdGuideV4', JSON.parse(data.toString('utf8')));
  }
  // The legacy VM override is an administrator-configured symlink to a validated catalog.
  const override = overridePath && await realpath(overridePath).catch(absentFile);
  const data = override && await readPublishedFile(override, maxCatalogBytes).catch(absentFile);
  return validate('fishIdGuideV3', data ? JSON.parse(data.toString('utf8')) : localSpeciesGuide);
}

async function readGuideImage(revision: string, asset: string, mediaType: string) {
  const directory = join(revision, 'assets');
  const resolvedDirectory = await realpath(directory).catch(absentFile);
  if (!resolvedDirectory) return null;
  if (resolvedDirectory !== directory) throw new Error('Invalid Fish ID asset directory');
  const data = await readPublishedFile(join(directory, asset), maxGuideImageBytes).catch(absentFile);
  if (data && (!photoTypes.get(mediaType)?.(data) || createHash('sha256').update(data).digest('hex') !== asset.slice(0, 64))) {
    throw new Error('Invalid Fish ID asset');
  }
  return data;
}

// Local HTTP contract target. The bundled publication is historical and has
// no live emergency feed. Keep provenance but suppress all actionable advice.
export function createApi({
  fishial: fishialOptions,
  hostedFishId,
  localSpeciesGuide,
}: {
  fishial?: FishialOptions;
  localSpeciesGuide?: unknown;
  hostedFishId?: {
    accessCodeVerifier: string;
    budget: NonNullable<FishialOptions['budget']>;
    speciesGuidePath?: string;
    publicationDirectory?: string;
  };
} = {}) {
  const configuredOptions: FishialOptions = fishialOptions ?? {
    clientId: process.env.FISHIAL_CLIENT_ID,
    clientSecret: process.env.FISHIAL_CLIENT_SECRET,
  };
  const fishial = createFishial({
    ...configuredOptions,
    budget: hostedFishId?.budget ?? configuredOptions.budget,
  });
  const inviteVerifier = hostedFishId && inviteDigestPattern.test(hostedFishId.accessCodeVerifier)
    ? Buffer.from(hostedFishId.accessCodeVerifier, 'hex') : null;
  const fishIdAvailable = fishial.configured && (!hostedFishId || inviteVerifier !== null);
  const maxPhotoRequests = hostedFishId ? 1 : 4;
  let activePhotos = 0;
  let inviteFailures = 0;
  let inviteFailureWindowEndsAt = 0;
  return createServer(async (request, response) => {
    const origin = request.headers.origin;
    if (!hostedFishId && (origin === 'http://127.0.0.1:4174' || origin === 'http://localhost:4174')) {
      response.setHeader('Access-Control-Allow-Origin', origin);
      response.setHeader('Access-Control-Expose-Headers', 'X-PNW-Data');
      response.setHeader('Vary', 'Origin');
    }
    const send = (status: number, data: unknown, mediaType = 'application/json') => {
      const json = JSON.stringify(data);
      response.writeHead(status, { 'Content-Type': mediaType, 'Cache-Control': 'no-store', 'X-PNW-Data': 'reference' });
      response.end(json);
    };
    const sendPublished = (data: Buffer, mediaType: string) => {
      response.writeHead(200, {
        'Content-Type': mediaType, 'Content-Length': data.length, 'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff', 'X-PNW-Data': 'reference',
      });
      response.end(data);
    };
    const fail = (status: number, error: string) => send(status, validateError({ error }));
    const failFishRequest = (status: number, error: string) => {
      if (!request.readableEnded) response.setHeader('Connection', 'close');
      return fail(status, error);
    };
    const verifyInvite = () => {
      const now = performance.now();
      if (now >= inviteFailureWindowEndsAt) inviteFailures = 0;
      // Share the cooldown across all invite-protected endpoints.
      if (inviteFailures >= inviteFailureLimit) {
        response.setHeader('Retry-After', Math.ceil((inviteFailureWindowEndsAt - now) / 1000));
        failFishRequest(429, 'Fish identification is busy');
        return false;
      }
      const token = request.headers.authorization?.match(/^Bearer ([a-f0-9]{64})$/i)?.[1];
      if (!token || !inviteVerifier) {
        failFishRequest(403, 'A valid Fish ID invite code is required');
        return false;
      }
      const suppliedVerifier = createHash('sha256').update(Buffer.from(token, 'hex')).digest();
      if (timingSafeEqual(suppliedVerifier, inviteVerifier)) return true;
      if (inviteFailures === 0) inviteFailureWindowEndsAt = now + inviteFailureWindowMs;
      inviteFailures++;
      failFishRequest(403, 'A valid Fish ID invite code is required');
      return false;
    };
    try {
      const url = new URL(request.url ?? '/', 'http://localhost');
      const publicData = publicDataFiles.get(url.pathname);
      if (publicData) {
        if (request.method !== 'GET') {
          response.setHeader('Allow', 'GET');
          return fail(405, 'GET required');
        }
        try {
          const revision = await publicationRevision(hostedFishId?.publicationDirectory);
          if (!revision) return fail(503, 'Map data is unavailable');
          const data = await readPublishedFile(join(revision, publicData.file), publicData.limit);
          validate(publicData.operation, JSON.parse(data.toString('utf8')));
          return sendPublished(data, 'application/json');
        } catch {
          return fail(503, 'Map data is unavailable');
        }
      }
      if (url.pathname === fishIdentificationPath + '/availability') {
        if (request.method !== 'GET' && request.method !== 'POST') {
          response.setHeader('Allow', 'GET, POST');
          return failFishRequest(405, 'GET or POST required');
        }
        if (request.method === 'GET') {
          if (!hostedFishId || !fishIdAvailable || !fishial.hasAttempts()) {
            return failFishRequest(503, 'Fish identification is unavailable');
          }
          return send(200, validate('fishIdentificationAvailability', { enabled: true, accessCodeRequired: true }));
        }
        if (!hostedFishId || !inviteVerifier) {
          return failFishRequest(503, 'Fish ID invite access is unavailable');
        }
        if (request.headers['transfer-encoding'] || Number(request.headers['content-length']) > 0) {
          return failFishRequest(400, 'Send only the Fish ID invite credential');
        }
        if (!verifyInvite()) return;
        const enabled = fishIdAvailable && fishial.hasAttempts();
        return send(200, validate('verifyFishIdInvite', { enabled, accessCodeRequired: true }));
      }
      if (url.pathname === fishIdentificationPath) {
        if (request.method === 'GET') {
          if (hostedFishId) {
            if (!inviteVerifier) return failFishRequest(503, 'Fish ID invite access is unavailable');
            if (!verifyInvite()) return;
          }
          try {
            const assets = url.searchParams.getAll('image');
            const version = url.searchParams.get('guide');
            if (assets.length && !hostedFishId) return failFishRequest(403, 'A valid Fish ID invite code is required');
            const revision = await publicationRevision(hostedFishId?.publicationDirectory);
            if (assets.length) {
              const [asset] = assets;
              const mediaType = fishIdGuideImageMediaType(asset);
              if (assets.length !== 1 || version !== null || !mediaType) return failFishRequest(400, 'Invalid Fish ID guide image');
              if (!revision) return failFishRequest(503, 'Fish ID guide images are unavailable');
              let data = await readGuideImage(revision, asset, mediaType);
              if (!data) {
                const previous = await publicationRevision(hostedFishId?.publicationDirectory, 'previous');
                if (previous && previous !== revision) data = await readGuideImage(previous, asset, mediaType);
              }
              return data ? sendPublished(data, mediaType) : failFishRequest(404, 'Fish ID guide image was not found');
            }
            const guide = await loadFishIdGuide(revision, hostedFishId?.speciesGuidePath, hostedFishId ? undefined : localSpeciesGuide);
            if (version === '4') return send(200, guide, fishIdGuideV4MediaType);
            if (version === '3') {
              return send(200, guide.map(({ commonName, scientificName, traits, sourceUrl, image, salmonCard, rockfishProfile }) => (
                { commonName, scientificName, traits, sourceUrl, image, salmonCard, rockfishProfile }
              )), fishIdGuideV3MediaType);
            }
            if (version === '2') {
              return send(200, guide.map(({ commonName, scientificName, traits, sourceUrl, image }) => (
                { commonName, scientificName, traits, sourceUrl, image }
              )), fishIdGuideV2MediaType);
            }
            return send(200, guide.map(({ commonName, scientificName, traits, sourceUrl }) => (
              { commonName, scientificName, traits, sourceUrl }
            )));
          } catch {
            return failFishRequest(503, 'Fish ID guide is unavailable');
          }
        }
        if (request.method !== 'POST') {
          response.setHeader('Allow', 'GET, POST');
          return failFishRequest(405, 'GET or POST required');
        }
        if (!fishIdAvailable) return failFishRequest(503, 'Fish identification is unavailable');
        if (hostedFishId) {
          if (!verifyInvite()) return;
          if (!fishial.hasAttempts()) {
            return failFishRequest(429, 'Fish identification Preview has reached its usage limit');
          }
        }
        if (activePhotos >= maxPhotoRequests) return failFishRequest(429, 'Fish identification is busy');
        const contentType = request.headers['content-type']?.split(';')[0]?.trim().toLowerCase() ?? '';
        const matchesType = photoTypes.get(contentType);
        if (!matchesType) return failFishRequest(415, 'Choose a JPEG, PNG, or WebP photo');
        if (Number(request.headers['content-length']) > maxPhotoBytes) {
          return failFishRequest(413, 'Photo is too large');
        }
        activePhotos++;
        const disconnected = new AbortController();
        const onDisconnect = () => disconnected.abort();
        response.once('close', onDisconnect);
        try {
          const photo = await readPhoto(request, disconnected.signal);
          if (!photo.length) return failFishRequest(400, 'Photo is required');
          if (!matchesType(photo)) return failFishRequest(415, 'Unsupported or unreadable photo');
          const result = await fishial.recognize(photo, contentType, disconnected.signal);
          if (!response.destroyed) return send(200, validate('fishIdentification', result));
        } catch (error) {
          if (response.destroyed) return;
          if (error instanceof FishIdentificationError) return failFishRequest(error.status, error.message);
          return failFishRequest(502, 'Fish identification is unavailable');
        } finally {
          activePhotos--;
          response.off('close', onDisconnect);
        }
        return;
      }
      if (hostedFishId) return fail(404, 'Unknown endpoint');
      if (request.method !== 'GET') return fail(405, 'GET required');
      if (url.pathname === '/api/v1/areas') {
        return send(200, validate('areas', areas.map(area => ({ id: areaCode(area.id), name: area.subtitle }))));
      }
      if (url.pathname === '/api/v1/species') {
        return send(200, validate('species', species.map(({ id, commonName }) => ({ id, name: commonName }))));
      }
      const match = /^\/api\/v1\/areas\/([^/]+)\/regulations$/.exec(url.pathname);
      if (!match && url.pathname !== '/api/v1/alerts') return fail(404, 'Unknown endpoint');
      const date = queryDate(url);
      if (!date) return fail(400, 'Invalid date');
      if (!match) {
        const alerts = emergencyRules
          .filter(rule => rule.effectiveStart <= date && date <= rule.effectiveEnd)
          .map(rule => ({
            id: rule.id, areaId: areaCode(rule.areaId), speciesId: rule.speciesId,
            title: rule.title, status: 'unknown',
          }));
        return send(200, validate('alerts', alerts));
      }
      const area = areas.find(item => areaCode(item.id) === match[1]);
      if (!area) return fail(404, 'Unknown area');
      const result = resolveMapSelection(area.id, date);
      return send(200, validate('regulations', {
        areaId: areaCode(area.id), queryDate: date, lastUpdated: result.lastUpdated,
        datasetVersion: 'reference-' + result.datasetVersion, cacheStatus: 'expired', emergencyVerified: false,
        rows: result.rows.map(row => ({
          speciesId: row.species.id, status: 'unknown', confidence: 'unknown', limit: null,
          sourceUrl: sourceDocuments.find(doc => doc.id === row.sourceLocations[0]?.sourceDocumentId)?.url ?? null,
        })),
      }));
    } catch {
      return fail(500, 'Provider response unavailable');
    }
  });
}
