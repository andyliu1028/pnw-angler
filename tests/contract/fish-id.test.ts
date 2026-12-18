import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { mkdir, mkdtemp, readFile, rename, rm, symlink, writeFile } from 'node:fs/promises';
import { request } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { createFishIdBudget } from '../../apps/api/fish-id-budget';
import { createApi } from '../../apps/api/server';
import { fetchFishIdGuide } from '../../packages/api-client';
import { fishIdGuideV2MediaType, fishIdGuideV3MediaType, validate, validateError } from '../../packages/contracts';

const providerOrigin = 'https://api-recognition.fishial.ai';
const photo = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAIAAAD8GO2jAAAAGUlEQVR4nO3BMQEAAADCoPVP7WENoAAAAG4MIAABt9NlCQAAAABJRU5ErkJggg==',
  'base64',
);
const recognized = {
  ok: true,
  queryToken: 'provider-only',
  objects: [
    { species: [{ id: 'pike', certainty: 0.94 }, { id: 'pickerel', certainty: 0.32 }] },
    { species: [{ id: 'pickerel', certainty: 0.8 }] },
  ],
  definitions: {
    pike: { commonName: 'Northern pike', scientificName: 'Esox lucius', imageUrl: 'https://example.com/pike.png' },
    pickerel: { commonName: 'Chain pickerel', scientificName: 'Esox niger' },
  },
};

function provider(recognize: (init?: RequestInit) => Response | Promise<Response>) {
  return vi.fn<typeof fetch>(async (input, init) => {
    if (input === providerOrigin + '/v2/auth') {
      expect(init?.method).toBe('POST');
      expect(JSON.parse(String(init?.body))).toEqual({ client_id: 'test-id', client_secret: 'test-secret' });
      return Response.json({ token_type: 'Bearer', access_token: 'test-token' });
    }
    expect(input).toBe(providerOrigin + '/v2/recognize');
    return recognize(init);
  });
}

async function withApi(
  fetcher: typeof fetch,
  exercise: (url: string) => Promise<void>,
  configured = true,
  hostedFishId?: NonNullable<Parameters<typeof createApi>[0]>['hostedFishId'],
) {
  const server = createApi({
    fishial: configured ? { clientId: 'test-id', clientSecret: 'test-secret', fetcher } : { fetcher },
    hostedFishId,
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    await exercise('http://127.0.0.1:' + (server.address() as AddressInfo).port + '/api/v1/fish-identification');
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
  }
}

function upload(url: string, contentType = 'image/png', body = photo) {
  return fetch(url, { method: 'POST', body, headers: { 'Content-Type': contentType } });
}

it('sends the original image to Fishial, reuses auth and returns only validated matches', async () => {
  const upstream = provider(async init => {
    expect(init?.method).toBe('POST');
    const headers = new Headers(init?.headers);
    expect(headers.get('authorization')).toBe('Bearer test-token');
    expect(headers.get('content-type')).toBe('image/png');
    expect(headers.get('fishial-location-lat-lon')).toBeNull();
    expect(Buffer.from(await new Response(init?.body).arrayBuffer())).toEqual(photo);
    return Response.json(recognized);
  });
  await withApi(upstream, async url => {
    const responses = await Promise.all([upload(url), upload(url)]);
    for (const response of responses) {
      expect(response.status).toBe(200);
      expect(response.headers.get('cache-control')).toBe('no-store');
      expect(validate('fishIdentification', await response.json())).toEqual({
        fish: [
          { matches: [
            { commonName: 'Northern pike', scientificName: 'Esox lucius', confidence: 0.94 },
            { commonName: 'Chain pickerel', scientificName: 'Esox niger', confidence: 0.32 },
          ] },
          { matches: [{ commonName: 'Chain pickerel', scientificName: 'Esox niger', confidence: 0.8 }] },
        ],
      });
    }
  });
  expect(upstream.mock.calls.filter(([input]) => input === providerOrigin + '/v2/auth')).toHaveLength(1);
  expect(upstream).toHaveBeenCalledTimes(3);
});

it('refreshes an expired bearer once and preserves an empty result', async () => {
  let attempts = 0;
  const upstream = provider(() => ++attempts === 1
    ? Response.json({ error: 'auth_token_expired' }, { status: 401 })
    : Response.json({ ok: true, objects: [], definitions: {} }));
  await withApi(upstream, async url => {
    const response = await upload(url);
    expect(response.status).toBe(200);
    expect(validate('fishIdentification', await response.json())).toEqual({ fish: [] });
  });
  expect(upstream).toHaveBeenCalledTimes(4);
});

it.each([
  [415, 'file type rejected'],
  [422, 'image dimensions too small'],
  [429, 'upstream busy'],
  [502, 'invalid upstream response'],
] as const)('returns a safe %i response for %s', async (status, _case) => {
  const upstream = provider(() => status === 502
    ? Response.json({ ...recognized, definitions: {} })
    : new Response('private provider details', { status }));
  await withApi(upstream, async url => {
    const response = await upload(url);
    expect(response.status).toBe(status);
    const payload = validateError(await response.json());
    expect(payload.error).not.toContain('private provider details');
  });
  expect(upstream).toHaveBeenCalledTimes(2);
});

it('reports unavailable credentials without making a provider request', async () => {
  const upstream = vi.fn<typeof fetch>();
  await withApi(upstream, async url => {
    const response = await upload(url);
    expect(response.status).toBe(503);
    validateError(await response.json());
  }, false);
  expect(upstream).not.toHaveBeenCalled();
});

it('rejects unsupported media and caps chunked uploads before contacting Fishial', async () => {
  const upstream = vi.fn<typeof fetch>();
  await withApi(upstream, async url => {
    const unsupported = await upload(url, 'image/gif');
    expect(unsupported.status).toBe(415);
    validateError(await unsupported.json());

    const oversized = await new Promise<number | undefined>((resolve, reject) => {
      const client = request(url, {
        method: 'POST',
        headers: { 'Content-Type': 'image/png', 'Transfer-Encoding': 'chunked' },
      }, response => {
        response.resume();
        resolve(response.statusCode);
      });
      client.on('error', reject);
      client.write(photo);
      client.end(Buffer.alloc(20_000_000));
    });
    expect(oversized).toBe(413);
  });
  expect(upstream).not.toHaveBeenCalled();
});

it('limits concurrent recognition requests and releases the slots when they finish', async () => {
  let upstreamCount = 0;
  let allStarted!: () => void;
  const started = new Promise<void>(resolve => { allStarted = resolve; });
  let release!: () => void;
  const held = new Promise<void>(resolve => { release = resolve; });
  const upstream = provider(async () => {
    if (++upstreamCount === 4) allStarted();
    await held;
    return Response.json({ ok: true, objects: [], definitions: {} });
  });
  await withApi(upstream, async url => {
    const pending = Array.from({ length: 4 }, () => upload(url));
    try {
      await started;
      const response = await upload(url);
      expect(response.status).toBe(429);
      validateError(await response.json());
    } finally {
      release();
      await Promise.all(pending);
    }
    expect((await upload(url)).status).toBe(200);
  });
  expect(upstreamCount).toBe(5);
});

const invite = '01234';
const inviteToken = (code: string) => createHash('sha256').update(code).digest();
const inviteVerifier = (code: string) => createHash('sha256').update(inviteToken(code)).digest('hex');

function hostedUpload(url: string, code: string) {
  return fetch(url, {
    method: 'POST',
    body: photo,
    headers: { Authorization: 'Bearer ' + inviteToken(code).toString('hex'), 'Content-Type': 'image/png' },
  });
}

function verifyInvite(url: string, code: string, body?: BodyInit) {
  return fetch(url + '/availability', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + inviteToken(code).toString('hex') },
    body,
  });
}

function hostedGuide(url: string, code: string) {
  return fetch(url, { headers: { Authorization: 'Bearer ' + inviteToken(code).toString('hex') } });
}

it('serves the bundled guide locally without provider credentials', async () => {
  const upstream = vi.fn<typeof fetch>();
  await withApi(upstream, async url => {
    const guide = await fetch(url);
    expect(guide.status).toBe(200);
    expect(validate('fishIdGuide', await guide.json())).toContainEqual(
      expect.objectContaining({ commonName: 'Chinook Salmon' }),
    );
  }, false);
  expect(upstream).not.toHaveBeenCalled();
});

it.each(['application/json', fishIdGuideV2MediaType])('accepts a legacy %s response to a v3 guide request', async mediaType => {
  const species = {
    commonName: 'Northern Pike',
    scientificName: 'Esox lucius',
    traits: 'A long snout and fins set far back.',
    sourceUrl: 'https://wdfw.wa.gov/species-habitats/invasive/esox-lucius',
  };
  const token = inviteToken(invite).toString('hex');
  const transport = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
    Response.json([species], { headers: { 'Content-Type': mediaType } }),
  );
  try {
    await expect(fetchFishIdGuide(new AbortController().signal, token)).resolves.toEqual([species]);
    expect(transport).toHaveBeenCalledExactlyOnceWith('/api/v1/fish-identification?guide=3', expect.objectContaining({
      headers: { Authorization: 'Bearer ' + token },
    }));
  } finally {
    transport.mockRestore();
  }
});

it('serves WDFW details in v3 while preserving the guide shapes for older clients', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'pnw-fish-id-guide-'));
  const speciesGuidePath = join(directory, 'species-guide.json');
  const upstream = vi.fn<typeof fetch>();
  const reserve = vi.fn(() => false);
  const salmon = {
    commonName: 'Chinook Salmon',
    scientificName: 'Oncorhynchus tshawytscha',
    traits: 'Black spots across the back.',
    sourceUrl: 'https://wdfw.wa.gov/species-habitats/species/oncorhynchus-tshawytscha',
  };
  const image = {
    url: 'https://upload.wikimedia.org/wikipedia/commons/a/ab/Fish.jpg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Fish.jpg',
    credit: 'Guide test fixture, CC BY-SA 4.0',
  };
  const rockfish = {
    commonName: 'Yelloweye Rockfish',
    scientificName: 'Sebastes ruberrimus',
    traits: 'Yellow eyes.',
    sourceUrl: 'https://wdfw.wa.gov/species-habitats/species/sebastes-ruberrimus',
  };
  const salmonCard = {
    assetId: 'chinook',
    body: 'Dark spots on the back.',
    jaw: 'Dark lower gum line.',
    tail: 'Spots on both tail lobes.',
  };
  const rockfishProfile = { description: 'Adult fish have yellow eyes and a red to orange body.' };
  const v3Guide = [{ ...salmon, image, salmonCard }, { ...rockfish, rockfishProfile }];
  try {
    await writeFile(speciesGuidePath, JSON.stringify(v3Guide));
    await withApi(upstream, async url => {
      const v1 = await hostedGuide(url, invite);
      expect(v1.headers.get('content-type')).toBe('application/json');
      expect(validate('fishIdGuide', await v1.json())).toEqual([salmon, rockfish]);

      const v2 = await hostedGuide(url + '?guide=2', invite);
      expect(v2.headers.get('content-type')).toBe(fishIdGuideV2MediaType);
      expect(validate('fishIdGuideV2', await v2.json())).toEqual([{ ...salmon, image }, rockfish]);

      const v3 = await hostedGuide(url + '?guide=3', invite);
      expect(v3.headers.get('content-type')).toBe(fishIdGuideV3MediaType);
      expect(validate('fishIdGuideV3', await v3.json())).toEqual(v3Guide);
    }, false, { accessCodeVerifier: inviteVerifier(invite), budget: { hasAttempts: () => false, reserve }, speciesGuidePath });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
  expect(reserve).not.toHaveBeenCalled();
  expect(upstream).not.toHaveBeenCalled();

  expect(() => validate('fishIdGuideV3', [{ ...salmon, salmonCard: { ...salmonCard, assetId: '../private' } }])).toThrow();
  expect(() => validate('fishIdGuideV3', [{ ...salmon, salmonCard: { ...salmonCard, jaw: '   ' } }])).toThrow();
  expect(() => validate('fishIdGuideV3', [{ ...rockfish, rockfishProfile: { ...rockfishProfile, assetId: 'chinook' } }])).toThrow();
  expect(() => validate('fishIdGuideV3', [{ ...rockfish, rockfishProfile: { assetId: 'yelloweye' } }])).toThrow();
  expect(validate('fishIdGuideV3', [{ ...rockfish, rockfishProfile: { ...rockfishProfile, assetId: 'yelloweye' } }])).toHaveLength(1);
});

it('protects the hosted guide and reloads a validated server override without spending credits', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'pnw-fish-id-guide-'));
  const speciesGuidePath = join(directory, 'species-guide.json');
  const upstream = vi.fn<typeof fetch>();
  const reserve = vi.fn(() => false);
  const species = {
    commonName: 'Northern Pike',
    scientificName: 'Esox lucius',
    traits: 'A long snout and fins set far back.',
    sourceUrl: 'https://wdfw.wa.gov/species-habitats/invasive/esox-lucius',
  };
  const speciesWithImage = {
    ...species,
    traits: 'Pale body markings.',
    image: {
      url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Northern_pike.jpg/400px-Northern_pike.jpg',
      sourceUrl: 'https://commons.wikimedia.org/wiki/File:Northern_pike.jpg',
      credit: 'Guide test fixture, CC BY-SA 4.0',
    },
  };
  try {
    await withApi(upstream, async url => {
      expect((await fetch(url)).status).toBe(403);
      expect((await hostedGuide(url, 'wrong-code')).status).toBe(403);
      const bundled = await hostedGuide(url, invite);
      expect(bundled.status).toBe(200);
      expect(bundled.headers.get('cache-control')).toBe('no-store');
      expect(validate('fishIdGuide', await bundled.json())).toContainEqual(
        expect.objectContaining({ commonName: 'Chinook Salmon' }),
      );

      await writeFile(speciesGuidePath, JSON.stringify([species]));
      const guide = await hostedGuide(url, invite);
      expect(guide.status).toBe(200);
      expect(await guide.json()).toEqual([species]);

      await writeFile(speciesGuidePath, JSON.stringify([speciesWithImage]));
      const updated = await hostedGuide(url, invite);
      expect(updated.status).toBe(200);
      expect(updated.headers.get('content-type')).toBe('application/json');
      expect(validate('fishIdGuide', await updated.json())).toEqual([{ ...species, traits: 'Pale body markings.' }]);

      const updatedV2 = await hostedGuide(url + '?guide=2', invite);
      expect(updatedV2.status).toBe(200);
      expect(updatedV2.headers.get('content-type')).toBe(fishIdGuideV2MediaType);
      expect(validate('fishIdGuideV2', await updatedV2.json())).toEqual([speciesWithImage]);

      const invalidImages = [
        { url: speciesWithImage.image.url.replace('https:', 'http:') },
        { url: speciesWithImage.image.url.replace('wikimedia.org', 'wikimedia.org.example.com') },
        { url: speciesWithImage.image.url + '?tracking=1' },
        { sourceUrl: 'https://commons.wikimedia.org/wiki/Category:Pike' },
        { sourceUrl: speciesWithImage.image.sourceUrl.replace('wikimedia.org', 'wikimedia.org.example.com') },
        { credit: '   ' },
      ];
      for (const invalidFields of invalidImages) {
        await writeFile(speciesGuidePath, JSON.stringify([
          { ...speciesWithImage, image: { ...speciesWithImage.image, ...invalidFields } },
        ]));
        const invalidImage = await hostedGuide(url, invite);
        expect(invalidImage.status).toBe(503);
        expect(validateError(await invalidImage.json())).toEqual({ error: 'Fish ID guide is unavailable' });
      }

      await writeFile(speciesGuidePath, JSON.stringify([{ ...species, sourceUrl: 'https://wdfw.wa.gov.example.com/pike' }]));
      const invalid = await hostedGuide(url, invite);
      expect(invalid.status).toBe(503);
      expect(validateError(await invalid.json())).toEqual({ error: 'Fish ID guide is unavailable' });
    }, false, { accessCodeVerifier: inviteVerifier(invite), budget: { hasAttempts: () => false, reserve }, speciesGuidePath });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
  expect(reserve).not.toHaveBeenCalled();
  expect(upstream).not.toHaveBeenCalled();
});

it('reads the active release catalog and uses the VM override only when the catalog is absent', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'pnw-published-fish-id-guide-'));
  const catalogName = 'guide-catalog.json';
  const publishedSpeciesGuidePath = join(directory, 'current', 'preview', catalogName);
  const speciesGuidePath = join(directory, 'species-guide.json');
  const upstream = vi.fn<typeof fetch>();
  const reserve = vi.fn(() => false);
  const override = [{
    commonName: 'Northern Pike',
    scientificName: 'Esox lucius',
    traits: 'A long snout and fins set far back.',
    sourceUrl: 'https://wdfw.wa.gov/species-habitats/invasive/esox-lucius',
  }];
  const published = [{ ...override[0], traits: 'Pale markings along the body.' }];
  const activateRelease = async (name: string) => {
    const next = join(directory, 'next');
    await symlink(name, next);
    await rename(next, join(directory, 'current'));
  };

  try {
    await mkdir(join(directory, 'older', 'preview'), { recursive: true });
    await mkdir(join(directory, 'published', 'preview'), { recursive: true });
    await mkdir(join(directory, 'malformed', 'preview'), { recursive: true });
    await mkdir(join(directory, 'unreadable', 'preview', catalogName), { recursive: true });
    await writeFile(speciesGuidePath, JSON.stringify(override));
    await writeFile(join(directory, 'published', 'preview', catalogName), JSON.stringify(published));
    await writeFile(join(directory, 'malformed', 'preview', catalogName), '{');
    await activateRelease('older');

    await withApi(upstream, async url => {
      const guideUrl = url + '?guide=3';
      expect((await fetch(guideUrl)).status).toBe(403);
      const fallback = await hostedGuide(guideUrl, invite);
      expect(fallback.status).toBe(200);
      expect(await fallback.json()).toEqual(override);

      await activateRelease('published');
      const active = await hostedGuide(guideUrl, invite);
      expect(active.status).toBe(200);
      expect(active.headers.get('cache-control')).toBe('no-store');
      expect(await active.json()).toEqual(published);

      for (const name of ['malformed', 'unreadable']) {
        await activateRelease(name);
        const invalid = await hostedGuide(guideUrl, invite);
        expect(invalid.status).toBe(503);
        expect(validateError(await invalid.json())).toEqual({ error: 'Fish ID guide is unavailable' });
      }

      await activateRelease('older');
      const rolledBack = await hostedGuide(guideUrl, invite);
      expect(rolledBack.status).toBe(200);
      expect(await rolledBack.json()).toEqual(override);
      await rm(speciesGuidePath);
      const bundled = await hostedGuide(guideUrl, invite);
      expect(bundled.status).toBe(200);
      expect(validate('fishIdGuideV3', await bundled.json())).toContainEqual(
        expect.objectContaining({ commonName: 'Chinook Salmon' }),
      );
    }, false, {
      accessCodeVerifier: inviteVerifier(invite),
      budget: { hasAttempts: () => false, reserve },
      publishedSpeciesGuidePath,
      speciesGuidePath,
    });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
  expect(reserve).not.toHaveBeenCalled();
  expect(upstream).not.toHaveBeenCalled();
});

it('checks hosted availability without Fishial calls and rejects missing and incorrect invites', async () => {
  const upstream = provider(() => Response.json(recognized));
  const reserve = vi.fn(() => true);
  await withApi(upstream, async url => {
    const available = await fetch(url + '/availability', { headers: { Origin: 'http://localhost:4174' } });
    expect(available.status).toBe(200);
    expect(available.headers.get('access-control-allow-origin')).toBeNull();
    expect(validate('fishIdentificationAvailability', await available.json())).toEqual({
      enabled: true,
      accessCodeRequired: true,
    });
    expect((await upload(url)).status).toBe(403);
    expect((await hostedUpload(url, '1234')).status).toBe(403);
    expect((await fetch(url.replace('fish-identification','areas'))).status).toBe(404);
    expect(reserve).not.toHaveBeenCalled();
    expect(upstream).not.toHaveBeenCalled();

    const response = await hostedUpload(url, invite);
    expect(response.status).toBe(200);
    validate('fishIdentification', await response.json());
    expect(reserve).toHaveBeenCalledTimes(1);
  }, true, { accessCodeVerifier: inviteVerifier(invite), budget: { hasAttempts: () => true, reserve } });
});

it('matches the exact saved invite including spaces and Unicode', async () => {
  const code = ' Pêche #1 ';
  const upstream = provider(() => Response.json(recognized));
  const reserve = vi.fn(() => true);
  await withApi(upstream, async url => {
    expect((await hostedUpload(url, code.trim())).status).toBe(403);
    expect((await hostedUpload(url, code.normalize('NFD'))).status).toBe(403);
    expect(upstream).not.toHaveBeenCalled();
    expect((await hostedUpload(url, code)).status).toBe(200);
  }, true, { accessCodeVerifier: inviteVerifier(code), budget: { hasAttempts: () => true, reserve } });
});

it('verifies hosted invites without forwarding uploads or using credits', async () => {
  const code = ' Pêche #1 ';
  const upstream = provider(() => Response.json(recognized));
  const reserve = vi.fn(() => true);
  await withApi(upstream, async url => {
    expect((await fetch(url + '/availability', { method: 'POST' })).status).toBe(403);
    expect((await verifyInvite(url, code.trim())).status).toBe(403);
    expect((await verifyInvite(url, code.normalize('NFD'))).status).toBe(403);
    expect((await verifyInvite(url, code, photo)).status).toBe(400);
    const unlock = await verifyInvite(url, code);
    expect(unlock.status).toBe(200);
    expect(unlock.headers.get('cache-control')).toBe('no-store');
    expect(validate('verifyFishIdInvite', await unlock.json())).toEqual({
      enabled: true,
      accessCodeRequired: true,
    });
    expect(reserve).not.toHaveBeenCalled();
    expect(upstream).not.toHaveBeenCalled();
  }, true, { accessCodeVerifier: inviteVerifier(code), budget: { hasAttempts: () => true, reserve } });
  await withApi(upstream, async url => {
    expect((await verifyInvite(url, code)).status).toBe(503);
  });
});

it('limits hosted invite guesses without forwarding requests or spending the Fishial allowance', async () => {
  const upstream = provider(() => Response.json(recognized));
  const reserve = vi.fn(() => true);
  const clock = vi.spyOn(performance, 'now').mockReturnValue(1000);
  try {
    await withApi(upstream, async url => {
      expect((await upload(url)).status).toBe(403);
      const malformed = await fetch(url, { method: 'POST', headers: { Authorization: 'Bearer malformed' } });
      expect(malformed.status).toBe(403);

      for (let guess = 0; guess < 3; guess++) {
        expect((await hostedUpload(url, 'wrong-' + guess)).status).toBe(403);
      }
      expect((await hostedGuide(url, 'wrong-fourth')).status).toBe(403);
      clock.mockReturnValue(2000);
      expect((await verifyInvite(url, 'wrong-fifth')).status).toBe(403);

      const correctWhileBlocked = await hostedUpload(url, invite);
      const wrongWhileBlocked = await verifyInvite(url, 'wrong-blocked');
      const guideWhileBlocked = await hostedGuide(url, invite);
      expect(correctWhileBlocked.status).toBe(429);
      expect(wrongWhileBlocked.status).toBe(429);
      expect(guideWhileBlocked.status).toBe(429);
      expect(correctWhileBlocked.headers.get('retry-after')).toBe('899');
      expect(wrongWhileBlocked.headers.get('retry-after')).toBe('899');
      expect(guideWhileBlocked.headers.get('retry-after')).toBe('899');
      expect(await correctWhileBlocked.json()).toEqual(await wrongWhileBlocked.json());
      expect((await fetch(url + '/availability')).status).toBe(200);
      expect(reserve).not.toHaveBeenCalled();
      expect(upstream).not.toHaveBeenCalled();

      clock.mockReturnValue(901_000);
      expect((await verifyInvite(url, invite)).status).toBe(200);
      expect(reserve).not.toHaveBeenCalled();
      expect((await hostedUpload(url, invite)).status).toBe(200);
      expect(reserve).toHaveBeenCalledTimes(1);
    }, true, { accessCodeVerifier: inviteVerifier(invite), budget: { hasAttempts: () => true, reserve } });
  } finally {
    clock.mockRestore();
  }
});

it('disables hosted recognition when configuration or the attempt allowance is absent', async () => {
  const upstream = vi.fn<typeof fetch>();
  const reserve = vi.fn(() => false);
  await withApi(upstream, async url => {
    expect((await fetch(url + '/availability')).status).toBe(503);
    const unlock = await verifyInvite(url, invite);
    expect(unlock.status).toBe(200);
    expect(validate('verifyFishIdInvite', await unlock.json())).toEqual({
      enabled: false,
      accessCodeRequired: true,
    });
    expect((await verifyInvite(url, 'wrong-code')).status).toBe(403);
    expect((await hostedGuide(url, invite)).status).toBe(200);
    expect((await hostedUpload(url, invite)).status).toBe(429);
  }, true, { accessCodeVerifier: inviteVerifier(invite), budget: { hasAttempts: () => false, reserve } });
  await withApi(upstream, async url => {
    expect((await fetch(url + '/availability')).status).toBe(503);
    expect((await verifyInvite(url, invite)).status).toBe(503);
    expect((await hostedGuide(url, invite)).status).toBe(503);
    expect((await hostedUpload(url, invite)).status).toBe(503);
  }, true, { accessCodeVerifier: '', budget: { hasAttempts: () => true, reserve } });
  await withApi(upstream, async url => {
    expect((await fetch(url + '/availability')).status).toBe(503);
    const unlock = await verifyInvite(url, invite);
    expect(unlock.status).toBe(200);
    expect(validate('verifyFishIdInvite', await unlock.json()).enabled).toBe(false);
    expect((await hostedGuide(url, invite)).status).toBe(200);
    expect((await hostedUpload(url, invite)).status).toBe(503);
  }, false, { accessCodeVerifier: inviteVerifier(invite), budget: { hasAttempts: () => true, reserve } });
  expect(reserve).not.toHaveBeenCalled();
  expect(upstream).not.toHaveBeenCalled();
});

it('durably reserves each recognition attempt, including the retry after an expired token', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'pnw-fish-id-budget-'));
  const balance = join(directory, 'remaining-attempts');
  try {
    const budget = createFishIdBudget(directory);
    expect(budget.hasAttempts()).toBe(false);
    expect(budget.reserve()).toBe(false);
    await writeFile(balance, '101\n');
    expect(budget.reserve()).toBe(false);
    await writeFile(balance, '2\n');

    let attempts = 0;
    const upstream = provider(() => ++attempts === 1
      ? Response.json({ error: 'auth_token_expired' }, { status: 401 })
      : Response.json(recognized));
    await withApi(upstream, async url => {
      expect((await hostedUpload(url, invite)).status).toBe(200);
      expect((await fetch(url + '/availability')).status).toBe(503);
    }, true, { accessCodeVerifier: inviteVerifier(invite), budget });

    expect(attempts).toBe(2);
    expect(await readFile(balance, 'utf8')).toBe('0\n');
    expect(createFishIdBudget(directory).reserve()).toBe(false);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

it('never sends an expired-token recognition retry after the last hosted attempt', async () => {
  const upstream = provider(() => Response.json({ error: 'auth_token_expired' }, { status: 401 }));
  const reserve = vi.fn().mockReturnValueOnce(true).mockReturnValue(false);
  await withApi(upstream, async url => {
    expect((await hostedUpload(url, invite)).status).toBe(429);
  }, true, { accessCodeVerifier: inviteVerifier(invite), budget: { hasAttempts: () => true, reserve } });
  expect(reserve).toHaveBeenCalledTimes(2);
  expect(upstream.mock.calls.filter(([url]) => url === providerOrigin + '/v2/recognize')).toHaveLength(1);
});
