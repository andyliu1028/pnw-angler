import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { posix as path } from 'node:path';
import { pathToFileURL } from 'node:url';

const featureRoot = 'docs/features/';
const requirement = /^- \*\*([A-Z][A-Z0-9]*-\d{3})\*\* +\S/gm;
const caseRow = /^\|\s*([A-Z][A-Z0-9]*-\d{3})\s*\|[ \t]*[^\s|]/gm;

// Use repository paths even on Windows so links must match GitHub's case.
export function validate(files) {
  const errors = [];
  const features = new Set();
  const owners = new Map();
  const indexed = new Set();
  const paths = [...files.keys()];
  for (const [file, text] of files) {
    if (file.startsWith(featureRoot)) features.add(file.split('/')[2]);
    if (!file.endsWith('.md')) continue;
    const prose = text.replace(/^```[^]*?^```/gm, '').replace(/`[^`\n]*`/g, '');
    for (const [, link] of prose.matchAll(/\[[^\]\n]*\]\(([^)\s]+)\)/g)) {
      if (/^(?:https?:|mailto:|#)/i.test(link)) continue;
      const target = path.join(path.dirname(file), link.split(/[?#]/)[0]).replace(/\/$/, '');
      if (file === 'docs/README.md') indexed.add(target);
      if (!files.has(target) && !paths.some(p => p.startsWith(target + '/'))) {
        errors.push(file + ' missing target ' + link);
      }
    }
  }
  if (!features.size) errors.push('No feature folders found');
  for (const slug of features) {
    const dir = featureRoot + slug + '/';
    const prd = files.get(dir + 'PRD.md') ?? '';
    const tests = files.get(dir + 'TEST-PLAN.md') ?? '';
    const required = ['PRD.md', 'DESIGN.md', 'TEST-PLAN.md'];
    if (!/^Surface: internal\r?$/m.test(prd)) {
      required.push('UX.md');
      if (!/\]\(https:\/\/[^)\s]+\)/.test(files.get(dir + 'UX.md') ?? '')) {
        errors.push(dir + 'UX needs an HTTPS prototype link');
      }
    }
    for (const name of required) {
      if (!files.get(dir + name)?.trim()) errors.push(dir + name + ' missing or empty');
      if (!indexed.has(dir + name)) errors.push(dir + name + ' missing from index');
    }
    const ids = Array.from(prd.matchAll(requirement), match => match[1]);
    const covered = new Set(Array.from(tests.matchAll(caseRow), match => match[1]));
    if (!ids.length) errors.push(dir + 'missing requirement IDs');
    for (const id of ids) {
      if (owners.has(id)) errors.push(dir + 'duplicate ' + id + ' in ' + owners.get(id));
      owners.set(id, dir);
      if (!covered.has(id)) errors.push(dir + 'missing test case for ' + id);
    }
    for (const id of covered) {
      if (!ids.includes(id)) errors.push(dir + 'unknown test ID ' + id);
    }
  }
  return errors;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const names = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0').filter(name => name && existsSync(name));
  const files = new Map(names.map(name => [name, name.endsWith('.md') ? readFileSync(name, 'utf8') : '']));
  const errors = validate(files);
  if (errors.length) {
    console.error(errors.join('\n'));
    process.exitCode = 1;
  } else console.log('Documentation links and feature coverage passed.');
}
