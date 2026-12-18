import type { Payloads } from '../../packages/contracts';

const fishialOrigin = 'https://api-recognition.fishial.ai';
const tokenLifetime = 9 * 60_000;

export type FishialOptions = {
  clientId?: string;
  clientSecret?: string;
  fetcher?: typeof fetch;
  reserveAttempt?: () => boolean;
};

export class FishIdentificationError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

type AccessToken = { value: string; renewAt: number };

const unavailable = () => new FishIdentificationError(502, 'Fish identification is unavailable');
const busy = () => new FishIdentificationError(429, 'Fish identification is busy');

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalize(body: unknown): Payloads['fishIdentification'] {
  if (!isRecord(body) || body.ok !== true || !Array.isArray(body.objects) || !isRecord(body.definitions)) {
    throw unavailable();
  }
  const definitions = body.definitions;
  return {
    fish: body.objects.map((object: unknown) => {
      if (!isRecord(object) || !Array.isArray(object.species) || !object.species.length) throw unavailable();
      return {
        matches: object.species.map((species: unknown) => {
          if (!isRecord(species) || typeof species.id !== 'string' || typeof species.certainty !== 'number') {
            throw unavailable();
          }
          const definition = Object.hasOwn(definitions, species.id) ? definitions[species.id] : undefined;
          if (!isRecord(definition) || typeof definition.commonName !== 'string' ||
              typeof definition.scientificName !== 'string') {
            throw unavailable();
          }
          return {
            commonName: definition.commonName.trim(),
            scientificName: definition.scientificName.trim(),
            confidence: species.certainty,
          };
        }),
      };
    }),
  };
}

export function createFishial({
  clientId,
  clientSecret,
  fetcher = fetch,
  reserveAttempt,
}: FishialOptions) {
  const configured = Boolean(clientId?.trim() && clientSecret?.trim());
  let token: AccessToken | undefined;
  let pendingAuth: Promise<AccessToken> | undefined;

  async function authenticate(): Promise<AccessToken> {
    const renewAt = Date.now() + tokenLifetime;
    // The token request is shared. One disconnected caller cannot cancel it for the others.
    const response = await fetcher(fishialOrigin + '/v2/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ client_id: clientId, client_secret: clientSecret }),
      redirect: 'error',
      signal: AbortSignal.timeout(5_000),
    });
    if (!response.ok) {
      await response.body?.cancel();
      throw response.status === 429 ? busy() : unavailable();
    }
    const body: unknown = await response.json();
    if (!isRecord(body) || typeof body.access_token !== 'string' || !body.access_token.trim()) {
      throw unavailable();
    }
    token = { value: body.access_token, renewAt };
    return token;
  }

  function getToken(expired?: AccessToken) {
    if (expired && token === expired) token = undefined;
    if (token && token.renewAt > Date.now()) return Promise.resolve(token);
    pendingAuth ??= authenticate().finally(() => { pendingAuth = undefined; });
    return pendingAuth;
  }

  async function recognize(image: Uint8Array<ArrayBuffer>, contentType: string, disconnected: AbortSignal) {
    // Keep the token exchange and a possible retry inside one recognition deadline.
    const signal = AbortSignal.any([disconnected, AbortSignal.timeout(20_000)]);
    signal.throwIfAborted();
    const post = (access: AccessToken) => {
      signal.throwIfAborted();
      if (reserveAttempt && !reserveAttempt()) {
        throw new FishIdentificationError(429, 'Fish identification Preview has reached its usage limit');
      }
      return fetcher(fishialOrigin + '/v2/recognize', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + access.value, 'Content-Type': contentType },
        body: image,
        redirect: 'error',
        signal,
      });
    };

    const access = await getToken();
    let response = await post(access);
    if (response.status === 401) {
      const body: unknown = await response.json().catch(() => undefined);
      if (!isRecord(body) || body.error !== 'auth_token_expired') throw unavailable();
      signal.throwIfAborted();
      response = await post(await getToken(access));
    }
    if (!response.ok) {
      await response.body?.cancel();
      if (response.status === 413) throw new FishIdentificationError(413, 'Photo is too large');
      if (response.status === 415) throw new FishIdentificationError(415, 'Unsupported or unreadable photo');
      if (response.status === 422) throw new FishIdentificationError(422, 'Photo must be at least 32 by 32 pixels');
      throw response.status === 429 ? busy() : unavailable();
    }
    return normalize(await response.json());
  }

  return { configured, recognize };
}
