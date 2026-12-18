import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { constants, generateKeyPairSync, privateDecrypt } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const wrapper = fileURLToPath(new URL('./wrap-fish-id.mjs', import.meta.url));
const fakeId = 'test-client-id';
const fakeSecret = 'test-client-secret';
const fakeInvite = Buffer.alloc(32, 101).toString('base64url');
const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 3072 });
const encode = key => key.export({ format: 'der', type: 'spki' }).toString('base64');

function withWrapper(t, overrides = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'pnw-fish-id-wrap-test-'));
  t.after(() => rmSync(dir, { force: true, recursive: true }));
  const output = join(dir, 'credentials.oaep');
  const run = () => spawnSync(process.execPath, [wrapper, output], {
    encoding: 'utf8',
    env: {
      FISH_ID_WRAP_PUBLIC_KEY: encode(publicKey),
      FISHIAL_CLIENT_ID: fakeId,
      FISHIAL_CLIENT_SECRET: fakeSecret,
      FISHIAL_ACCESS_CODE: fakeInvite,
      ...overrides,
    },
  });
  return { output, run };
}

test('wraps the Fishial authentication and invite credentials without logging or replacing them', t => {
  const { output, run } = withWrapper(t);
  const result = run();
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout + result.stderr, '');
  const ciphertext = readFileSync(output);
  assert.equal(ciphertext.length, 3072 / 8);
  const payload = privateDecrypt({
    key: privateKey,
    padding: constants.RSA_PKCS1_OAEP_PADDING,
    oaepHash: 'sha256',
  }, ciphertext);
  assert.deepEqual(JSON.parse(payload), { clientId: fakeId, clientSecret: fakeSecret, accessCode: fakeInvite });

  assert.equal(run().status, 1);
  assert.deepEqual(readFileSync(output), ciphertext);
});

test('rejects malformed and undersized keys or missing credentials without creating output', async t => {
  const { publicKey: weakKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const cases = [
    ['malformed key', { FISH_ID_WRAP_PUBLIC_KEY: 'not a key' }],
    ['undersized key', { FISH_ID_WRAP_PUBLIC_KEY: encode(weakKey) }],
    ['missing secret', { FISHIAL_CLIENT_SECRET: '' }],
    ['missing invite', { FISHIAL_ACCESS_CODE: '' }],
    ['malformed invite', { FISHIAL_ACCESS_CODE: 'invalid-invite' }],
  ];
  for (const [label, overrides] of cases) {
    await t.test(label, subtest => {
      const { output, run } = withWrapper(subtest, overrides);
      const result = run();
      assert.equal(result.status, 1);
      assert.equal(existsSync(output), false);
      assert.equal(result.stdout, '');
      assert.doesNotMatch(result.stderr, new RegExp(fakeId + '|' + fakeSecret + '|' + fakeInvite + '|invalid-invite'));
    });
  }
});
