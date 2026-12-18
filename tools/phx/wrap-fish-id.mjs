import { constants, createPublicKey, publicEncrypt } from 'node:crypto';
import { writeFileSync } from 'node:fs';

function wrapCredentials(encodedKey, clientId, clientSecret, accessCode) {
  if (!encodedKey || encodedKey.length > 2048) throw new Error('Invalid public key size');
  const der = Buffer.from(encodedKey, 'base64');
  if (der.toString('base64') !== encodedKey) throw new Error('Expected canonical base64');

  const key = createPublicKey({ key: der, format: 'der', type: 'spki' });
  if (key.asymmetricKeyType !== 'rsa' ||
      (key.asymmetricKeyDetails?.modulusLength ?? 0) < 3072 ||
      !key.export({ format: 'der', type: 'spki' }).equals(der)) {
    throw new Error('Expected an RSA SPKI key of at least 3072 bits');
  }
  if (!clientId?.trim() || !clientSecret?.trim()) throw new Error('Missing credentials');

  const payload = Buffer.from(JSON.stringify({ clientId, clientSecret, accessCode }));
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

try {
  const [output] = process.argv.slice(2);
  if (!output || process.argv.length !== 3) throw new Error('Expected an output path');
  const accessCode = process.env.FISHIAL_ACCESS_CODE?.trim();
  if (!accessCode || !/^[A-Za-z0-9_-]{43}$/.test(accessCode)) {
    console.error('FISHIAL_ACCESS_CODE must be 43 URL-safe characters (32 bytes encoded as unpadded base64url).');
    process.exit(1);
  }
  const ciphertext = wrapCredentials(
    process.env.FISH_ID_WRAP_PUBLIC_KEY,
    process.env.FISHIAL_CLIENT_ID,
    process.env.FISHIAL_CLIENT_SECRET,
    accessCode,
  );
  writeFileSync(output, ciphertext, { flag: 'wx', mode: 0o600 });
} catch {
  // OpenSSL and file errors must never include input or credentials in the logs.
  console.error('Could not wrap Fishial credentials. Check the public key, credentials, and output path.');
  process.exitCode = 1;
}
