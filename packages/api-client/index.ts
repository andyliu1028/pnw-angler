import {
  fishIdGuideImageMediaType, fishIdGuideV2MediaType, fishIdGuideV3MediaType, fishIdGuideV4MediaType,
  parseWdfwSyncTime, validate, validateDate, validateError, validateId,
  type Alert, type Payloads, type Rules, type Status,
} from '../contracts/index';

type Fetcher = (url: string) => Promise<Response>;

/** The transport must be selected before the request. Never retry using fixtures. */
export function createClient(
  baseUrl: string,
  fetcher: Fetcher = fetch,
  channel: 'preview' | 'production' = 'preview',
) {
  const origin = new URL(baseUrl);
  if (!['http:', 'https:'].includes(origin.protocol) || origin.username || origin.password ||
      (channel === 'production' && origin.protocol !== 'https:')) {
    throw new Error('Invalid API origin');
  }

  async function get<K extends keyof Payloads>(key: K, path: string) {
    const response = await fetcher(origin.origin + '/api/v1/' + path);
    if (response.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() !== 'application/json') {
      throw new Error('Expected a JSON API response');
    }
    const body: unknown = await response.json();
    if (response.status !== 200) {
      validateError(body);
      // Do not pass arbitrary server-supplied text to HTML or logs.
      throw new Error(`API request failed (HTTP ${response.status})`);
    }
    const live = response.headers.get('X-PNW-Data') === 'live';
    if (channel === 'production' && !live) {
      throw new Error('Production requires a live API response');
    }
    return { body: validate(key, body), live, headers: response.headers };
  }

  async function regulationsSnapshot(areaId: string, date: string) {
    const id = encodeURIComponent(validateId(areaId));
    const { body: rules, live, headers } = await get('regulations', `areas/${id}/regulations?date=${validateDate(date)}`);
    if (rules.areaId !== areaId || rules.queryDate !== date) {
      throw new Error('Mismatched regulation area or date');
    }
    const sample = /^(mock|demo|reference)(?:[-_]|$)/i.test(rules.datasetVersion);
    if (channel === 'production' && sample) {
      throw new Error('Production requires a live dataset');
    }
    const syncedAt = live && !sample ? parseWdfwSyncTime(headers.get('X-PNW-WDFW-Synced-At')) : null;
    return { rules, syncedAt };
  }

  return {
    async areas() {
      return (await get('areas', 'areas')).body;
    },
    async species() {
      return (await get('species', 'species')).body;
    },
    async alerts(date: string) {
      return (await get('alerts', 'alerts?date=' + validateDate(date))).body;
    },
    async regulations(areaId: string, date: string) {
      return (await regulationsSnapshot(areaId, date)).rules;
    },
    regulationsSnapshot,
  };
}


export class FishIdentificationError extends Error {
  constructor(readonly status: number) {
    super(`Fish identification failed (HTTP ${status})`);
  }
}

const fishIdentificationPath = '/api/v1/fish-identification';

const guideMediaTypes = new Set([fishIdGuideV2MediaType, fishIdGuideV3MediaType, fishIdGuideV4MediaType]);

function responseMediaType(response: Response) {
  return response.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() ?? '';
}

async function fishIdentificationResponse<K extends 'fishIdentification' | 'fishIdentificationAvailability' | 'verifyFishIdInvite' | 'fishIdGuideV4'>(
  key: K,
  response: Response,
) {
  if (response.status !== 200) throw new FishIdentificationError(response.status);
  const mediaType = responseMediaType(response);
  const isGuideMediaType = key === 'fishIdGuideV4' && guideMediaTypes.has(mediaType);
  if (mediaType !== 'application/json' && !isGuideMediaType) {
    throw new Error('Expected a JSON Fish ID response');
  }
  return validate(key, await response.json());
}

export async function fishIdentificationAvailability(signal: AbortSignal) {
  const response = await fetch(fishIdentificationPath + '/availability', {
    cache: 'no-store',
    credentials: 'omit',
    redirect: 'error',
    signal,
  });
  return fishIdentificationResponse('fishIdentificationAvailability', response);
}

async function fishIdInviteToken(code: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

export async function verifyFishIdInviteToken(inviteToken: string, signal: AbortSignal): Promise<void> {
  const response = await fetch(fishIdentificationPath + '/availability', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + inviteToken },
    cache: 'no-store',
    credentials: 'omit',
    redirect: 'error',
    signal,
  });
  await fishIdentificationResponse('verifyFishIdInvite', response);
}

export async function verifyFishIdInvite(code: string, signal: AbortSignal) {
  const inviteToken = await fishIdInviteToken(code);
  await verifyFishIdInviteToken(inviteToken, signal);
  return inviteToken;
}

export async function fetchFishIdGuide(signal: AbortSignal, inviteToken?: string) {
  const response = await fetch(fishIdentificationPath + '?guide=4', {
    method: 'GET',
    headers: inviteToken ? { Authorization: 'Bearer ' + inviteToken } : undefined,
    cache: 'no-store',
    credentials: 'omit',
    redirect: 'error',
    signal,
  });
  return fishIdentificationResponse('fishIdGuideV4', response);
}

export async function fetchFishIdGuideImage(asset: string, signal: AbortSignal, inviteToken?: string) {
  const expectedType = fishIdGuideImageMediaType(asset);
  if (!expectedType) throw new Error('Invalid Fish ID guide image');
  const response = await fetch(fishIdentificationPath + '?image=' + asset, {
    method: 'GET',
    headers: inviteToken ? { Authorization: 'Bearer ' + inviteToken } : undefined,
    cache: 'no-store',
    credentials: 'omit',
    redirect: 'error',
    signal,
  });
  if (response.status !== 200) throw new FishIdentificationError(response.status);
  if (responseMediaType(response) !== expectedType) {
    throw new Error('Unexpected Fish ID guide image type');
  }
  return response.blob();
}

export async function identifyFish(photo: Blob, signal: AbortSignal, invite?: string | { inviteToken: string }) {
  const headers = new Headers({ 'Content-Type': photo.type });
  const token = typeof invite === 'string' ? (invite && await fishIdInviteToken(invite)) : invite?.inviteToken;
  if (token) headers.set('Authorization', 'Bearer ' + token);
  // Avoid handing WebKit a picker-backed File after the input has been replaced.
  // Read the original bytes once, only after the user requests identification.
  const body = typeof File !== 'undefined' && photo instanceof File ? await photo.arrayBuffer() : photo;
  signal.throwIfAborted();
  const response = await fetch(fishIdentificationPath, {
    method: 'POST',
    headers,
    body,
    credentials: 'omit',
    redirect: 'error',
    signal,
  });
  return fishIdentificationResponse('fishIdentification', response);
}

// Lower ranks are stricter. A client cannot safely infer a reopening from a
// summary alert. The provider must reconcile it with the underlying rules.
const rank = { closed: 0, catch_and_release: 1, restricted: 2, open: 3 };

/** Supply alerts for rules.queryDate. null means unavailable, [] means checked. */
export function safeStatus(rules: Rules, speciesId: string, alerts: Alert[] | null): Status {
  if (!alerts || !rules.emergencyVerified || rules.cacheStatus !== 'fresh') return 'unknown';

  const rows = rules.rows.filter(row => row.speciesId === speciesId);
  const row = rows[0];
  if (!row || rows.length !== 1 || row.status === 'unknown' ||
      row.confidence === 'unknown' || !row.sourceUrl?.startsWith('https://')) return 'unknown';

  const changes = alerts.filter(alert => alert.areaId === rules.areaId && alert.speciesId === speciesId);
  const status = changes[0]?.status ?? row.status;
  if (status === 'unknown' || changes.some(change => change.status !== status)) return 'unknown';
  return rank[status] <= rank[row.status] ? status : 'unknown';
}
