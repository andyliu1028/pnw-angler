import type { Payloads } from '../../packages/contracts';

const fishialOrigin = 'https://api-recognition.fishial.ai';
const tokenLifetime = 9 * 60_000;

type AttemptBudget = {
  hasAttempts: () => boolean;
  reserve: () => boolean;
  exhaust?: () => boolean;
};

type PrimaryAccount = {
  clientId?: string;
  clientSecret?: string;
  budget?: AttemptBudget;
};

type ExtraCredentials = { slot: 2 | 3; clientId: string; clientSecret: string };
type ExtraAccount = ExtraCredentials & { budget: AttemptBudget };

export type FishialOptions = PrimaryAccount & {
  fetcher?: typeof fetch;
  extraAccounts?: readonly ExtraAccount[];
};

export class FishIdentificationError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

type AccessToken = { value: string; renewAt: number };

const unavailable = () => new FishIdentificationError(502, 'Fish identification is unavailable');
const busy = () => new FishIdentificationError(429, 'Fish identification is busy');
const usageLimit = () => new FishIdentificationError(429, 'Fish identification Preview has reached its usage limit');

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseFishialExtraAccounts(contents: string): ExtraCredentials[] {
  try {
    const document: unknown = JSON.parse(contents);
    if (!isRecord(document) || Object.keys(document).length !== 1 ||
        !Array.isArray(document.accounts) || document.accounts.length > 2) return [];
    const credentials: ExtraCredentials[] = [];
    for (const account of document.accounts) {
      if (!isRecord(account) || Object.keys(account).length !== 3 || (account.slot !== 2 && account.slot !== 3) ||
          typeof account.clientId !== 'string' || !account.clientId.trim() ||
          typeof account.clientSecret !== 'string' || !account.clientSecret.trim()) return [];
      credentials.push({ slot: account.slot, clientId: account.clientId.trim(), clientSecret: account.clientSecret.trim() });
    }
    return credentials;
  } catch {
    return [];
  }
}

function distinctExtraAccounts(primaryId: string | undefined, accounts: readonly ExtraAccount[]) {
  const slots = new Set<number>();
  const ids = new Set([primaryId?.trim()]);
  if (accounts.length > 2) return [];
  for (const { slot, clientId, clientSecret } of accounts) {
    const id = clientId.trim();
    if ((slot !== 2 && slot !== 3) || slots.has(slot) || !id || ids.has(id) || !clientSecret.trim()) return [];
    slots.add(slot);
    ids.add(id);
  }
  return [...accounts].sort((left, right) => left.slot - right.slot);
}

function waitForToken(pending: Promise<AccessToken>, signal: AbortSignal) {
  return new Promise<AccessToken>((resolve, reject) => {
    const abort = () => reject(signal.reason);
    signal.addEventListener('abort', abort, { once: true });
    pending.then(resolve, reject).finally(() => signal.removeEventListener('abort', abort));
    if (signal.aborted) abort();
  });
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

function createAccount({ clientId, clientSecret, budget }: PrimaryAccount, fetcher: typeof fetch) {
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

  function invalidateToken(expired: AccessToken) {
    if (token === expired) token = undefined;
  }

  function getToken() {
    if (token && token.renewAt > Date.now()) return Promise.resolve(token);
    pendingAuth ??= authenticate().finally(() => { pendingAuth = undefined; });
    return pendingAuth;
  }

  return { budget, getToken, invalidateToken };
}

export function createFishial({ fetcher = fetch, extraAccounts = [], ...primary }: FishialOptions) {
  const accounts = distinctExtraAccounts(primary.clientId, extraAccounts).map(account => createAccount(account, fetcher));
  if (primary.clientId?.trim() && primary.clientSecret?.trim()) accounts.unshift(createAccount(primary, fetcher));
  const canAttempt = ({ budget }: ReturnType<typeof createAccount>) => !budget || budget.hasAttempts();

  async function recognize(image: Uint8Array<ArrayBuffer>, contentType: string, disconnected: AbortSignal) {
    // All accounts share one deadline, including authentication and token retries.
    const signal = AbortSignal.any([disconnected, AbortSignal.timeout(20_000)]);
    const post = (access: AccessToken) => {
      signal.throwIfAborted();
      return fetcher(fishialOrigin + '/v2/recognize', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + access.value, 'Content-Type': contentType },
        body: image,
        redirect: 'error',
        signal,
      });
    };

    for (const account of accounts) {
      if (!canAttempt(account)) continue;
      const { budget, getToken, invalidateToken } = account;
      signal.throwIfAborted();
      const access = await waitForToken(getToken(), signal);
      signal.throwIfAborted();
      if (budget && !budget.reserve()) {
        if (!budget.hasAttempts()) continue;
        throw usageLimit();
      }
      let response = await post(access);
      if (response.status === 401) {
        const error: unknown = await response.json().catch(() => undefined);
        if (!isRecord(error) || error.error !== 'auth_token_expired') throw unavailable();
        invalidateToken(access);
        if (budget && !budget.hasAttempts()) throw usageLimit();
        signal.throwIfAborted();
        const refreshed = await waitForToken(getToken(), signal);
        signal.throwIfAborted();
        if (budget && !budget.reserve()) throw usageLimit();
        response = await post(refreshed);
      }
      if (response.status >= 500 || response.status < 200 || (response.status >= 300 && response.status < 400)) {
        await response.body?.cancel();
        throw unavailable();
      }
      const body: unknown = await response.json().catch(() => undefined);
      if (response.status !== 401 && isRecord(body) && body.ok === false && body.error === 'credits_insufficient') {
        if (budget && !budget.exhaust?.()) throw unavailable();
        continue;
      }
      if (response.ok) return normalize(body);
      if (response.status === 413) throw new FishIdentificationError(413, 'Photo is too large');
      if (response.status === 415) throw new FishIdentificationError(415, 'Unsupported or unreadable photo');
      if (response.status === 422) throw new FishIdentificationError(422, 'Photo must be at least 32 by 32 pixels');
      throw response.status === 429 ? busy() : unavailable();
    }
    throw usageLimit();
  }

  return { configured: accounts.length > 0, hasAttempts: () => accounts.some(canAttempt), recognize };
}
