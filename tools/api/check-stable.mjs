import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const out = mkdtempSync(join(tmpdir(), 'pnw-stable-'));
function build(origin) {
  return spawnSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build', 'apps/preview',
    '--config', 'apps/preview/vite.config.mts', '--outDir', out], {
    encoding: 'utf8',
    env: { ...process.env, RELEASE_CHANNEL: 'stable', VITE_API_BASE_URL: origin },
  });
}
try {
  for (const origin of ['', 'http://example.invalid']) {
    const result = build(origin);
    assert.notEqual(result.status, 0, 'Stable accepted an absent or insecure API');
    assert.match(result.stderr, /Stable requires|Expected an API origin/);
  }
  const result = build('https://api.example.invalid');
  assert.equal(result.status, 0, result.stderr);
  assert.ok(readFileSync(join(out, 'index.html'), 'utf8').includes('/assets/'));
  for (const file of readdirSync(out, { recursive: true, withFileTypes: true })) {
    assert.notEqual(file.name, 'fixtures');
    if (file.isFile()) assert.doesNotMatch(readFileSync(join(file.parentPath, file.name), 'utf8'), /demo-preview-v1/);
  }
} finally {
  rmSync(out, {recursive:true, force:true});
}
