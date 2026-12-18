import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { constants, generateKeyPairSync, privateDecrypt } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const wrapper = fileURLToPath(new URL('./wrap-fish-id.mjs', import.meta.url));
const fakeId = 'test-client-id';
const fakeSecret = 'test-client-secret';
const fakeInvite = '03125';
const additionalAccounts = {
  FISHIAL_CLIENT_ID_2: 'test-client-two',
  FISHIAL_CLIENT_SECRET_2: 'test-secret-two',
  FISHIAL_CLIENT_ID_3: 'test-client-three',
  FISHIAL_CLIENT_SECRET_3: 'test-secret-three',
};
const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 3072 });
const encode = key => key.export({ format: 'der', type: 'spki' }).toString('base64');

function withWrapper(t, overrides = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'pnw-fish-id-wrap-test-'));
  t.after(() => rmSync(dir, { force: true, recursive: true }));
  const output = join(dir, 'credentials.oaep');
  const output2 = join(dir, 'fish-id-account-2.oaep');
  const output3 = join(dir, 'fish-id-account-3.oaep');
  const run = () => spawnSync(process.execPath, [wrapper, output], {
    encoding: 'utf8',
    env: {
      FISH_ID_WRAP_PUBLIC_KEY: encode(publicKey),
      FISHIAL_CLIENT_ID: fakeId,
      FISHIAL_CLIENT_SECRET: fakeSecret,
      FISH_ID_INVITE_CODE: fakeInvite,
      ...overrides,
    },
  });
  return { output, output2, output3, run };
}

function decrypt(ciphertext) {
  return JSON.parse(privateDecrypt({
    key: privateKey,
    padding: constants.RSA_PKCS1_OAEP_PADDING,
    oaepHash: 'sha256',
  }, ciphertext));
}

test('wraps the Fishial credentials and a verifier for a five-digit code', t => {
  const { output, output2, output3, run } = withWrapper(t);
  const result = run();
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout + result.stderr, '');
  const ciphertext = readFileSync(output);
  assert.equal(ciphertext.length, 3072 / 8);
  assert.deepEqual(decrypt(ciphertext), {
    clientId: fakeId,
    clientSecret: fakeSecret,
    accessCodeVerifier: '8bf1def3591d5434fb3a77e6cf6bceede14a65e8921187b3f540b5315879c80a',
  });
  assert.deepEqual(decrypt(readFileSync(output2)), { slot: 2, disabled: true });
  assert.deepEqual(decrypt(readFileSync(output3)), { slot: 3, disabled: true });

  assert.equal(run().status, 1);
  assert.deepEqual(readFileSync(output), ciphertext);
});

test('wraps each configured account in its own RSA-3072 envelope', t => {
  const { output2, output3, run } = withWrapper(t, additionalAccounts);
  const result = run();
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout + result.stderr, '');
  const ciphertext2 = readFileSync(output2);
  const ciphertext3 = readFileSync(output3);
  assert.equal(ciphertext2.length, 3072 / 8);
  assert.equal(ciphertext3.length, 3072 / 8);
  assert.deepEqual(decrypt(ciphertext2), {
    slot: 2,
    clientId: additionalAccounts.FISHIAL_CLIENT_ID_2,
    clientSecret: additionalAccounts.FISHIAL_CLIENT_SECRET_2,
  });
  assert.deepEqual(decrypt(ciphertext3), {
    slot: 3,
    clientId: additionalAccounts.FISHIAL_CLIENT_ID_3,
    clientSecret: additionalAccounts.FISHIAL_CLIENT_SECRET_3,
  });
});

test('represents an empty pair independently of the other enabled account', t => {
  const { output2, output3, run } = withWrapper(t, {
    ...additionalAccounts,
    FISHIAL_CLIENT_ID_2: '',
    FISHIAL_CLIENT_SECRET_2: '',
  });
  const result = run();
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(decrypt(readFileSync(output2)), { slot: 2, disabled: true });
  assert.deepEqual(decrypt(readFileSync(output3)), {
    slot: 3,
    clientId: additionalAccounts.FISHIAL_CLIENT_ID_3,
    clientSecret: additionalAccounts.FISHIAL_CLIENT_SECRET_3,
  });
});

test('hashes the exact invite text without imposing the envelope size on the invite', async t => {
  const cases = [
    ['punctuation, Unicode and surrounding spaces', '  Pond! Élan 🐟  ',
      'cf1325e17ce0d428151703022d3edf4954924ac530acbf25584392566be04631'],
    ['long text', 'é!'.repeat(1000),
      '1fee292e3769675ec7b12e6d2b31e6c890f6ad06c8632b9a74977f9de683e17b'],
  ];
  for (const [label, invite, accessCodeVerifier] of cases) {
    await t.test(label, subtest => {
      const { output, run } = withWrapper(subtest, { FISH_ID_INVITE_CODE: invite });
      const result = run();
      assert.equal(result.status, 0, result.stderr);
      assert.equal(result.stdout + result.stderr, '');
      assert.deepEqual(decrypt(readFileSync(output)), { clientId: fakeId, clientSecret: fakeSecret, accessCodeVerifier });
    });
  }
});

test('rejects malformed and undersized keys or missing credentials without creating output', async t => {
  const { publicKey: weakKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const cases = [
    ['malformed key', { FISH_ID_WRAP_PUBLIC_KEY: 'not a key' }],
    ['undersized key', { FISH_ID_WRAP_PUBLIC_KEY: encode(weakKey) }],
    ['missing secret', { FISHIAL_CLIENT_SECRET: '' }],
    ['missing new invite with legacy value present', { FISH_ID_INVITE_CODE: '', FISHIAL_ACCESS_CODE: 'legacy-test-code' }],
    ['account two is missing its secret', { ...additionalAccounts, FISHIAL_CLIENT_SECRET_2: '' }],
    ['account three is missing its ID', { ...additionalAccounts, FISHIAL_CLIENT_ID_3: '' }],
    ['whitespace pair is invalid', { FISHIAL_CLIENT_ID_2: '  ', FISHIAL_CLIENT_SECRET_2: ' ' }],
    ['account three duplicates the primary', { ...additionalAccounts, FISHIAL_CLIENT_ID_3: fakeId }],
    ['account three duplicates account two', {
      ...additionalAccounts,
      FISHIAL_CLIENT_ID_3: ` ${additionalAccounts.FISHIAL_CLIENT_ID_2} `,
    }],
    ['account three exceeds the RSA capacity', { ...additionalAccounts, FISHIAL_CLIENT_SECRET_3: fakeSecret.repeat(100) }],
  ];
  for (const [label, overrides] of cases) {
    await t.test(label, subtest => {
      const { output, output2, output3, run } = withWrapper(subtest, overrides);
      const result = run();
      assert.equal(result.status, 1);
      assert.equal(existsSync(output), false);
      assert.equal(existsSync(output2), false);
      assert.equal(existsSync(output3), false);
      assert.equal(result.stdout, '');
      assert.doesNotMatch(result.stderr, new RegExp([
        fakeId, fakeSecret, fakeInvite, ...Object.values(additionalAccounts),
      ].join('|')));
    });
  }
});

test('removes only files from this invocation if a later output already exists', t => {
  const { output, output2, output3, run } = withWrapper(t, additionalAccounts);
  writeFileSync(output3, 'existing envelope');
  const result = run();
  assert.equal(result.status, 1);
  assert.equal(existsSync(output), false);
  assert.equal(existsSync(output2), false);
  assert.equal(readFileSync(output3, 'utf8'), 'existing envelope');
});
