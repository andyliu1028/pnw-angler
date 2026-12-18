import assert from 'node:assert/strict';
import { constants, copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { digest, stable } from './smoke.mjs';

const sha = process.env.SOURCE_SHA;
assert.match(sha ?? '', /^[a-f0-9]{40}$/);
assert.equal(process.argv.length, 3, 'Usage: node tools/phx/assemble.mjs SITE');

const site = resolve(process.argv[2]);
const approved = join(dirname(fileURLToPath(import.meta.url)), 'approved-stable');
const filesUnder = root => readdirSync(root, { recursive: true, withFileTypes: true })
  .filter(entry => !entry.isDirectory())
  .map(entry => {
    assert.ok(entry.isFile(), 'Expected regular files in the release');
    return relative(root, join(entry.parentPath, entry.name));
  }).sort();

assert.deepEqual(readdirSync(site), ['preview'], 'Only Preview may be present before assembly');
assert.ok(filesUnder(join(site, 'preview')).includes('index.html'), 'Missing Preview index');
assert.deepEqual(filesUnder(approved), Object.keys(stable).sort(), 'Unapproved Stable file set');
for (const [path, hash] of Object.entries(stable)) {
  assert.equal(digest(readFileSync(join(approved, path))), hash, 'Unapproved Stable file: ' + path);
}

for (const path of Object.keys(stable)) {
  const destination = join(site, path);
  mkdirSync(dirname(destination), { recursive: true });
  copyFileSync(join(approved, path), destination, constants.COPYFILE_EXCL);
}
writeFileSync(join(site, 'release.txt'), sha + '\n', { flag: 'wx' });
writeFileSync(join(site, 'preview/release.txt'), sha + '\n', { flag: 'wx' });
