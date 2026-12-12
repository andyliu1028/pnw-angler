import { randomUUID } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync, unlinkSync } from 'node:fs';
import { isIPv4 } from 'node:net';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { request, vm, bastion, compartment } from './oci.mjs';

const dir = process.env.RUNNER_TEMP;
const stateFile = join(dir, 'phx-rollback.json');
const endpoint = '/20210331/bastions/' + bastion;
const sessions = '/20210331/sessions';
const validId = id => /^ocid1\.bastionsession\.oc1\.phx\.[a-z0-9]+$/.test(id);

async function poll(check, attempts = 24) {
  for (let i = 0; i < attempts; i++) {
    const result = await check();
    if (result) return result;
    await sleep(5000);
  }
  throw Error('Timed out waiting for OCI Bastion');
}

async function ready() {
  const result = await request(endpoint);
  const { data, etag } = result;
  if (!etag || data.compartmentId !== compartment || data.id !== bastion ||
      data.lifecycleState === 'FAILED') throw Error('Unexpected Bastion state');
  return data.lifecycleState === 'ACTIVE' && result;
}

async function update(cidrs, etag) {
  await request(endpoint, 'PUT', { clientCidrBlockAllowList: cidrs }, etag);
}

export async function openSession() {
  const publicKeyContent = readFileSync(join(dir, 'phx.pub'), 'utf8').trim();
  if (!/^ssh-(rsa|ed25519) [A-Za-z0-9+/]+=*( [^\r\n]*)?$/.test(publicKeyContent))
    throw Error('Expected an ephemeral OpenSSH public key');
  const response = await fetch('https://checkip.amazonaws.com/', {
    redirect: 'error', signal: AbortSignal.timeout(10000)
  });
  const ip = (await response.text()).trim();
  if (!response.ok || !isIPv4(ip)) throw Error('Cannot determine runner IPv4');
  const cidr = ip + '/32';
  const { data, etag } = await poll(ready);
  const original = data.clientCidrBlockAllowList;
  if (!original.length || !original.every(x => x.endsWith('/32') && isIPv4(x.slice(0, -3))))
    throw Error('Expected individual Bastion client IPs');
  const displayName = 'pnw-' + randomUUID();
  const state = { original, cidr, displayName };
  writeFileSync(stateFile, JSON.stringify(state), { mode: 0o600, flag: 'wx' });
  if (!original.includes(cidr)) {
    await update([...original, cidr], etag);
    await poll(async () => (await ready())?.data.clientCidrBlockAllowList.includes(cidr));
  }
  const { data: session } = await request(sessions, 'POST', {
    displayName, bastionId: bastion, keyType: 'PUB', keyDetails: { publicKeyContent },
    sessionTtlInSeconds: 1800,
    targetResourceDetails: {
      sessionType: 'PORT_FORWARDING', targetResourceId: vm,
      targetResourcePort: 22
    }
  });
  if (!validId(session.id)) throw Error('Invalid session ID');
  writeFileSync(join(dir, 'phx-session'), session.id, { mode: 0o600 });
  const active = await poll(async () => {
    const { data: current } = await request(sessions + '/' + session.id);
    if (current.bastionId !== bastion || current.targetResourceDetails.targetResourceId !== vm ||
        !['ACTIVE', 'CREATING'].includes(current.lifecycleState))
      throw Error('Port forwarding session unavailable');
    return current.lifecycleState === 'ACTIVE' && current;
  }, 48);
  if (active.bastionPublicHostKeyInfo)
    writeFileSync(join(dir, 'phx-bastion-host'), active.bastionPublicHostKeyInfo, { mode: 0o600 });
  return session.id;
}

async function revoke(displayName) {
  const file = join(dir, 'phx-session');
  // Recover a successful POST whose response was lost, using this run's random name.
  const id = existsSync(file) ? readFileSync(file, 'utf8').trim() :
    (await request(sessions + '?bastionId=' + bastion + '&displayName=' + displayName))
      .data.find(row => row.displayName === displayName)?.id;
  if (!id) return;
  if (!validId(id)) throw Error('Invalid cleanup ID');
  const path = sessions + '/' + id;
  await poll(async () => {
    let current;
    try { current = await request(path); }
    catch (error) {
      if ((error.status ?? error.statusCode) === 404) return true;
      throw error;
    }
    const { data, etag } = current;
    if (data.bastionId !== bastion || data.displayName !== displayName)
      throw Error('Refusing to delete unrelated session');
    if (data.lifecycleState === 'DELETED') return true;
    if (!['CREATING', 'DELETING'].includes(data.lifecycleState))
      await request(path, 'DELETE', undefined, etag);
    return false;
  });
}

export async function closeSession() {
  if (!existsSync(stateFile)) return;
  const { original, cidr, displayName } = JSON.parse(readFileSync(stateFile, 'utf8'));
  try {
    await revoke(displayName);
  } finally {
    if (!original.includes(cidr)) {
      const { data, etag } = await poll(ready);
      const now = data.clientCidrBlockAllowList;
      // Preserve concurrent edits, removing only the address we added.
      if (now.includes(cidr)) await update(now.filter(x => x !== cidr), etag);
      await poll(async () => {
        const result = await ready();
        return result && !result.data.clientCidrBlockAllowList.includes(cidr);
      });
    }
  }
  unlinkSync(stateFile);
  console.log('Verified temporary Bastion access cleanup');
}
