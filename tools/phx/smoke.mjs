import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const site = 'https://pnw-angler.129-146-236-197.sslip.io/';
export const stable = JSON.parse(readFileSync(new URL('./stable.json', import.meta.url)));
export const digest = bytes => createHash('sha256').update(bytes).digest('hex');
export const snapshotPath = 'api/v1/snapshot.json';
const boundariesPath = 'api/v1/marine-boundaries.json';

export function readManifest(path) {
  return path ? JSON.parse(readFileSync(path, 'utf8')) : stable;
}

export async function smoke(sha, request = path => fetch(new URL(path, site), {
  signal: AbortSignal.timeout(12000), redirect: 'error',
}), manifest = stable, { liveMapData = false } = {}) {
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
    const boundaries = path === boundariesPath;
    const mapData = snapshot || boundaries;
    const bytes = await read(path === 'index.html' ? '/' : '/' + path, mapData ? /^application\/json\b/i : undefined);
    if (!liveMapData || !mapData) assert.equal(digest(bytes), hash, path);
    if (snapshot) {
      const data = JSON.parse(bytes.toString());
      ({ date: snapshotDate } = data);
      assert.match(snapshotDate, /^\d{4}-\d{2}-\d{2}$/);
      assert.ok(data.areas?.length && data.species?.length && data.rules?.length, 'Missing Stable rule data');
    }
    if (boundaries) {
      const data = JSON.parse(bytes.toString());
      assert.ok(data.bounds?.length === 4 && Object.keys(data.areas ?? {}).length, 'Missing marine boundaries');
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
  await smoke(process.argv[2], undefined, readManifest(process.argv[3]), { liveMapData: true });
  console.log('OCI Stable, Preview and route retirement verified');
}
