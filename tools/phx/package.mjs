// The locked publisher runs npm run build in apps/web-demo with SOURCE_SHA.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, cpSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { digest, readManifest, stable } from './smoke.mjs';

const repo = fileURLToPath(new URL('../..', import.meta.url));
const sha = process.env.SOURCE_SHA;

function readRoot(root) {
  const files = readdirSync(root, { recursive: true, withFileTypes: true })
    .filter(file => !file.isDirectory());
  const entries = files.map(file => {
    assert.ok(file.isFile(), 'Expected a regular Stable file');
    const path = join(file.parentPath, file.name);
    return [relative(root, path), digest(readFileSync(path))];
  });
  entries.sort(([a], [b]) => a.localeCompare(b));
  return Object.fromEntries(entries);
}

function checkApprovedRoot(root, manifest = stable) {
  const files = readRoot(root);
  assert.deepEqual(Object.keys(files).sort(), Object.keys(manifest).sort(), 'Stable file set changed');
  for (const [path, hash] of Object.entries(files)) {
    assert.equal(hash, manifest[path], 'Unapproved Stable change in ' + path);
  }
}

function workspaceBuild(channel, out) {
  execFileSync(process.execPath, [
    'node_modules/vite/bin/vite.js',
    'build',
    'apps/preview',
    '--config', 'apps/preview/vite.config.mts',
    '--outDir', out,
  ], {
    cwd: repo,
    stdio: 'inherit',
    env: { ...process.env, RELEASE_CHANNEL: channel, VITE_API_BASE_URL: '' },
  });
}

function createEmpty(directory) {
  mkdirSync(directory, { recursive: true });
  assert.deepEqual(readdirSync(directory), [], 'Output directory must be empty: ' + directory);
}

function assemble(root, out) {
  cpSync(root, out, { recursive: true });
  workspaceBuild('preview', join(out, 'preview'));
  writeFileSync(join(out, 'release.txt'), sha + '\n');
  writeFileSync(join(out, 'preview/release.txt'), sha + '\n');
}

const [mode, first, second, manifest, ...rest] = process.argv.slice(2);
if (mode !== undefined) {
  assert.match(sha ?? '', /^[a-f0-9]{40}$/, 'Set SOURCE_SHA to the revision under test');
  assert.equal(rest.length, 0);
  if (mode === '--candidate' && first && !second && !manifest) {
    const out = resolve(first);
    createEmpty(out);
    const root = join(out, 'stable');
    workspaceBuild('stable', root);
    const reference = process.env.PNW_REFERENCE_DATA_DIR;
    const api = join(root, 'api/v1');
    mkdirSync(api, { recursive: true });
    if (reference) {
      copyFileSync(join(resolve(reference), 'stable-snapshot.json'), join(api, 'snapshot.json'));
      copyFileSync(join(resolve(reference), 'marine-boundaries.json'), join(api, 'marine-boundaries.json'));
    } else {
      execFileSync(process.execPath, ['--import', 'tsx', 'apps/api/export-snapshot.ts', join(api, 'snapshot.json')], {
        cwd: repo,
        stdio: 'inherit',
      });
      copyFileSync(join(repo, 'apps/preview/marine-boundaries.json'), join(api, 'marine-boundaries.json'));
    }
    writeFileSync(join(out, 'stable.json'), JSON.stringify(readRoot(root), null, 2) + '\n');
    assemble(root, join(out, 'site'));
  } else if (mode === '--assemble' && first && second) {
    const root = resolve(first);
    const out = resolve(second);
    checkApprovedRoot(root, readManifest(manifest));
    createEmpty(out);
    assemble(root, out);
  } else {
    throw Error('Usage: node tools/phx/package.mjs --candidate OUT | --assemble APPROVED_ROOT OUT [MANIFEST]');
  }
} else if (sha !== undefined) {
  assert.match(sha, /^[a-f0-9]{40}$/);
  checkApprovedRoot(resolve('dist'));
  execFileSync('corepack', ['pnpm', 'install', '--filter', 'pnw-angler', '--frozen-lockfile', '--ignore-scripts'], {
    cwd: repo,
    stdio: 'inherit',
  });
  workspaceBuild('preview', resolve('dist/preview'));
  writeFileSync('dist/preview/release.txt', sha + '\n');
}
