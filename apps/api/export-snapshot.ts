import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { createSnapshot } from './snapshot';

const output = process.argv[2];
if (!output || process.argv.length !== 3) {
  throw new Error('Usage: node --import tsx apps/api/export-snapshot.ts <output>');
}

const contents = JSON.stringify(createSnapshot()) + '\n';
mkdirSync(dirname(output), { recursive: true });
writeFileSync(output, contents, 'utf8');
