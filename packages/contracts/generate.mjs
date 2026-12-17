import { readFile, writeFile } from 'node:fs/promises';
import openapiTS, { astToString } from 'openapi-typescript';

const source = new URL('./openapi.json', import.meta.url);
const output = new URL('./generated.ts', import.meta.url);
const types = astToString(await openapiTS(source));
const content = '// Generated from openapi.json by generate.mjs. Do not edit.\n' + types;
if (process.argv.includes('--check')) {
  if (await readFile(output, 'utf8') !== content) {
    throw new Error('Contract types are stale. Run node packages/contracts/generate.mjs');
  }
} else {
  await writeFile(output, content);
}
