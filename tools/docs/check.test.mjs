import test from 'node:test';
import assert from 'node:assert/strict';
import { validate } from './check.mjs';

import { site } from '../phx/smoke.mjs';
const channels = '[Stable](' + site + ') [Preview](' + site + 'preview/) ';
const dir = 'docs/features/map/';
function sample() {
  const docs = ['PRD.md','DESIGN.md','UX.md','TEST-PLAN.md'];
  return new Map([
    ...['README.md', 'AGENTS.md', 'docs/runbooks/ci-cd.md', 'docs/engineering/development-workflow.md',
      'tools/phx/README.md'].map(name => [name, channels]),
    ['docs/README.md', channels + docs.map(name => '[Map](features/map/' + name + ')').join(' ')],
    [dir+'PRD.md','- **MAP-001** Select an area'],
    [dir+'DESIGN.md','[UX](UX.md)'],
    [dir+'UX.md',channels],
    [dir+'TEST-PLAN.md','| MAP-001 | Check the label | Unit |'],
  ]);
}
test('accepts indexed user-facing features and internal features without UX', () => {
  const files = sample();
  assert.deepEqual(validate(files), []);
  files.set(dir+'PRD.md','Surface: internal\n- **MAP-001** Check the data');
  files.delete(dir+'UX.md');
  files.set(dir+'DESIGN.md','Service');
  files.set('docs/README.md',files.get('docs/README.md').replace('[Map](features/map/UX.md)',''));
  assert.deepEqual(validate(files), []);
});
test('reports missing files, stale links, index omissions and missing preview', () => {
  const files = sample();
  files.delete(dir+'UX.md');
  files.set('docs/README.md','[wrong case](features/map/prd.md)');
  const errors = validate(files).join('\n');
  for (const pattern of [/missing target/, /missing from index/, /missing or empty/, /canonical OCI Preview/]) assert.match(errors, pattern);
});
test('reports missing, duplicate and orphaned IDs', () => {
  const files = sample();
  files.set(dir+'PRD.md','- **MAP-002** First\n- **MAP-002** Second');
  const errors = validate(files).join('\n');
  for (const pattern of [/missing test case/, /duplicate/, /unknown test ID/]) assert.match(errors,pattern);
});

test('incidental references and empty cells cannot satisfy coverage', () => {
  const files = sample();
  files.set(dir + 'TEST-PLAN.md', 'See MAP-001.\n| MAP-001 |   | Pending |');
  assert.match(validate(files).join('\n'), /missing test case/);
});

test('rejects obsolete routes, unrelated HTTPS links and missing channel references', () => {
  for (const link of ['/mock/', 'https://old.chatgpt.site/preview/', site + 'mock']) {
    const files = sample();
    files.set('new-guide.md', '[stale](' + link + ')');
    assert.match(validate(files).join('\n'), /retired deployment/);
  }
  const files = sample();
  files.set(dir + 'UX.md', '[Source](https://example.org/)');
  files.set('README.md', '[Preview](' + site + 'preview/) ');
  const errors = validate(files).join('\n');
  assert.match(errors, /canonical OCI Preview/);
  assert.match(errors, /README.md needs canonical Stable/);
});
