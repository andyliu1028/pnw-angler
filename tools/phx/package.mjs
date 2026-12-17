// The locked publisher runs npm run build in apps/web-demo with SOURCE_SHA.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { digest, stable } from './smoke.mjs';

const sha = process.env.SOURCE_SHA;
if (sha !== undefined) {
  assert.match(sha, /^[0-9a-f]{40}$/);
  const files = readdirSync('dist', { recursive: true, withFileTypes: true })
    .filter(file => !file.isDirectory()).map(file => {
      assert.ok(file.isFile());
      return resolve(file.parentPath, file.name).slice(resolve('dist').length + 1);
    });
  assert.deepEqual(files.sort(), Object.keys(stable).sort(), 'Stable file set changed');
  for (const path of files) {
    assert.equal(digest(readFileSync('dist/' + path)), stable[path], 'Unapproved Stable change in ' + path);
  }
  const pnpm = (...args) => execFileSync('corepack', ['pnpm', ...args], {
    cwd: resolve('../..'), stdio: 'inherit',
    env: { ...process.env, RELEASE_CHANNEL: 'preview', VITE_API_BASE_URL: '' },
  });
  pnpm('install', '--filter', 'pnw-angler', '--frozen-lockfile', '--ignore-scripts');
  pnpm('preview:build');
  cpSync('../preview/dist', 'dist/preview', { recursive: true });
  writeFileSync('dist/preview/release.txt', sha + '\n');
}
