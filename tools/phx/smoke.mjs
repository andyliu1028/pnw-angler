import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const site = 'https://pnw-angler.129-146-236-197.sslip.io/';
export const stable = JSON.parse(readFileSync(new URL('./stable.json', import.meta.url)));
export const digest = bytes => createHash('sha256').update(bytes).digest('hex');

export async function smoke(sha, request = path => fetch(new URL(path, site), {
  signal: AbortSignal.timeout(12000), redirect: 'error',
})) {
  assert.match(sha, /^[a-f0-9]{40}$/);
  async function read(path) {
    const response = await request(path);
    assert.equal(response.status, 200, path);
    return Buffer.from(await response.arrayBuffer());
  }
  for (const [path, hash] of Object.entries(stable)) {
    assert.equal(digest(await read(path === 'index.html' ? '/' : '/' + path)), hash, path);
  }
  for (const path of ['/release.txt', '/preview/release.txt']) {
    assert.equal((await read(path)).toString().trim(), sha, path);
  }
  const html = (await read('/preview/')).toString();
  const entry = html.match(/<script[^>]* src="(\/preview\/assets\/[\w.-]+\.js)"/);
  assert.ok(entry, 'Missing Preview module');
  const asset = await request(entry[1]);
  assert.equal(asset.status, 200);
  assert.match(asset.headers.get('content-type') ?? '', /javascript/);
  assert.ok((await asset.text()).trim().length, 'Empty Preview module');
  for (const path of ['/mock', '/mock/', '/mock/index.html']) {
    assert.ok([404, 410].includes((await request(path)).status), 'Still exposed ' + path);
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await smoke(process.argv[2]);
  console.log('OCI Stable, Preview and route retirement verified');
}
