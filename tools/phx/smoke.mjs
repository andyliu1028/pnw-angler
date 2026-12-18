import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const site = 'https://pnw-angler.129-146-236-197.sslip.io/';
export const stable = JSON.parse(readFileSync(new URL('./stable.json', import.meta.url)));
export const digest = bytes => createHash('sha256').update(bytes).digest('hex');
export const snapshotPath = 'api/v1/snapshot.json';

export function readManifest(path) {
  return path ? JSON.parse(readFileSync(path, 'utf8')) : stable;
}

export async function smoke(sha, request = path => fetch(new URL(path, site), {
  signal: AbortSignal.timeout(12000), redirect: 'error',
}), manifest = stable) {
  assert.match(sha, /^[a-f0-9]{40}$/);
  assert.ok(Object.hasOwn(manifest, 'index.html'), 'Stable manifest is missing index.html');
  async function read(path, contentType) {
    const response = await request(path);
    assert.equal(response.status, 200, path);
    if (contentType) assert.match(response.headers.get('content-type') ?? '', contentType, path);
    return Buffer.from(await response.arrayBuffer());
  }
  let snapshotDate;
  for (const [path, hash] of Object.entries(manifest)) {
    assert.match(path, /^(?:[\w-][\w.-]*\/)*[\w-][\w.-]*$/);
    assert.match(hash, /^[a-f0-9]{64}$/);
    const snapshot = path === snapshotPath;
    const bytes = await read(path === 'index.html' ? '/' : '/' + path, snapshot ? /^application\/json\b/i : undefined);
    assert.equal(digest(bytes), hash, path);
    if (snapshot) {
      ({ date: snapshotDate } = JSON.parse(bytes.toString()));
      assert.match(snapshotDate, /^\d{4}-\d{2}-\d{2}$/);
    }
  }
  for (const path of ['/release.txt', '/preview/release.txt']) {
    assert.equal((await read(path)).toString().trim(), sha, path);
  }
  const html = (await read('/preview/')).toString();
  const entry = html.match(/<script[^>]* src="(\/preview\/assets\/[\w.-]+\.js)"/);
  assert.ok(entry, 'Missing Preview module');
  assert.ok((await read(entry[1], /javascript/)).toString().trim().length, 'Empty Preview module');
  for (const path of ['/mock', '/mock/', '/mock/index.html']) {
    assert.ok([404, 410].includes((await request(path)).status), 'Still exposed ' + path);
  }
  return { snapshotDate };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await smoke(process.argv[2], undefined, readManifest(process.argv[3]));
  const catalog = await fetch(new URL('preview/guide-catalog.json', site), { redirect: 'error', signal: AbortSignal.timeout(12000) });
  assert.equal(catalog.status, 404, 'The release catalog must stay behind the Fish ID API');
  console.log('OCI Stable, Preview and route retirement verified');
}
