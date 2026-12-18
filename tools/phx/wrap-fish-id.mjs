import { constants, createHash, createPublicKey, publicEncrypt } from 'node:crypto';
import { closeSync, openSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

function readPublicKey(encodedKey) {
  if (!encodedKey || encodedKey.length > 2048) throw new Error('Invalid public key size');
  const der = Buffer.from(encodedKey, 'base64');
  if (der.toString('base64') !== encodedKey) throw new Error('Expected canonical base64');

  const key = createPublicKey({ key: der, format: 'der', type: 'spki' });
  if (key.asymmetricKeyType !== 'rsa' ||
      (key.asymmetricKeyDetails?.modulusLength ?? 0) < 3072 ||
      !key.export({ format: 'der', type: 'spki' }).equals(der)) {
    throw new Error('Expected an RSA SPKI key of at least 3072 bits');
  }
  return key;
}

function secondaryAccount(slot) {
  const clientId = process.env[`FISHIAL_CLIENT_ID_${slot}`];
  const clientSecret = process.env[`FISHIAL_CLIENT_SECRET_${slot}`];
  if (!clientId && !clientSecret) return { slot, disabled: true };
  const credentialFormat = /^[A-Za-z0-9_-]{1,128}$/;
  if (!credentialFormat.test(clientId ?? '') || !credentialFormat.test(clientSecret ?? '')) {
    throw new Error('Invalid account credentials');
  }
  return { slot, clientId, clientSecret };
}

function wrapCredentials(key, credentials) {
  const payload = Buffer.from(JSON.stringify(credentials));
  try {
    return publicEncrypt({
      key,
      padding: constants.RSA_PKCS1_OAEP_PADDING,
      oaepHash: 'sha256',
    }, payload);
  } finally {
    payload.fill(0);
  }
}

function writeEnvelopes(envelopes) {
  const created = [];
  try {
    for (const [path, ciphertext] of envelopes) {
      const file = openSync(path, 'wx', 0o600);
      created.push(path);
      try {
        writeFileSync(file, ciphertext);
      } finally {
        closeSync(file);
      }
    }
  } catch (error) {
    for (const path of created) {
      try {
        unlinkSync(path);
      } catch {
        // Preserve the original failure and leave existing files untouched.
      }
    }
    throw error;
  }
}

try {
  const [output] = process.argv.slice(2);
  if (!output || process.argv.length !== 3) throw new Error('Expected an output path');
  const accessCode = process.env.FISHIAL_ACCESS_CODE;
  if (!accessCode) {
    console.error('FISHIAL_ACCESS_CODE must be nonempty.');
    process.exit(1);
  }
  const clientId = process.env.FISHIAL_CLIENT_ID;
  const clientSecret = process.env.FISHIAL_CLIENT_SECRET;
  if (!clientId?.trim() || !clientSecret?.trim()) throw new Error('Missing credentials');
  const accounts = [secondaryAccount(2), secondaryAccount(3)];
  const clientIds = [clientId, ...accounts.filter(account => !account.disabled).map(account => account.clientId)];
  if (new Set(clientIds.map(id => id.trim())).size !== clientIds.length) throw new Error('Duplicate client IDs');

  // The browser sends the first hash. Store only a verifier for that bearer value.
  const inviteToken = createHash('sha256').update(accessCode, 'utf8').digest();
  const accessCodeVerifier = createHash('sha256').update(inviteToken).digest('hex');
  inviteToken.fill(0);
  const key = readPublicKey(process.env.FISH_ID_WRAP_PUBLIC_KEY);
  const envelopes = [
    [output, wrapCredentials(key, { clientId, clientSecret, accessCodeVerifier })],
    ...accounts.map(account => [
      join(dirname(output), `fish-id-account-${account.slot}.oaep`),
      wrapCredentials(key, account),
    ]),
  ];
  writeEnvelopes(envelopes);
} catch {
  // OpenSSL and file errors must never include input or credentials in the logs.
  console.error('Could not wrap Fishial credentials. Check the public key, credentials, and output path.');
  process.exitCode = 1;
}
