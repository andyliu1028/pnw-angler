import { readFileSync } from 'node:fs';
import { isAbsolute, join } from 'node:path';
import { createFishIdBudget } from './fish-id-budget';
import { parseFishialExtraAccounts } from './fishial';
import { createApi } from './server';

const credentialsDirectory = process.env.CREDENTIALS_DIRECTORY;
const stateDirectory = process.env.STATE_DIRECTORY;
if (!credentialsDirectory || !isAbsolute(credentialsDirectory) ||
    !stateDirectory || !isAbsolute(stateDirectory)) {
  throw new Error('Fish ID requires absolute credential and state directories');
}

function credential(directory: string, file: string) {
  try {
    return readFileSync(join(directory, file), 'utf8').trim();
  } catch {
    return '';
  }
}

const extraAccounts = parseFishialExtraAccounts(credential(credentialsDirectory, 'FISHIAL_EXTRA_ACCOUNTS.json'))
  .map(account => ({ ...account, budget: createFishIdBudget(stateDirectory, account.slot) }));

createApi({
  fishial: {
    clientId: credential(credentialsDirectory, 'FISHIAL_CLIENT_ID'),
    clientSecret: credential(credentialsDirectory, 'FISHIAL_CLIENT_SECRET'),
    extraAccounts,
  },
  hostedFishId: {
    accessCodeVerifier: credential(credentialsDirectory, 'FISHIAL_ACCESS_CODE_VERIFIER'),
    budget: createFishIdBudget(stateDirectory),
    speciesGuidePath: '/etc/pnw-fish-id/species-guide.json',
    publicationDirectory: '/var/lib/pnw-guide-sync',
  },
}).listen(8787, '127.0.0.1', () => {
  console.log('Hosted Fish ID API listening on loopback');
});
