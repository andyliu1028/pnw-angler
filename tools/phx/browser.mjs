import { readManifest, smoke, snapshotPath } from './smoke.mjs';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const url = 'http://127.0.0.1:18443/';
// The unprivileged runner serves the complete candidate archive here.
const { snapshotDate } = // The public edge resolves the directory route. The private server exposes the file.
await smoke(process.env.SOURCE_SHA, path => fetch(new URL(path === '/preview/' ? '/preview/index.html' : path, url), {
  redirect: 'manual', signal: AbortSignal.timeout(10000),
}), readManifest(process.argv[2]));
const release = await fetch(url + 'release.txt', { redirect: 'error', signal: AbortSignal.timeout(10000) });
if (!release.ok || !/^[a-f0-9]{40}$/.test(process.env.SOURCE_SHA) ||
    (await release.text()).trim() !== process.env.SOURCE_SHA) throw Error('Wrong VM release');

function inspect({ snapshotDate, snapshotPath }) {
  if (snapshotDate) {
    const map = document.querySelector('#geo');
    const source = document.querySelector('#data-source');
    const tiles = [...(map?.querySelectorAll('#tiles img') ?? [])];
    const resources = performance.getEntriesByType('resource');
    return {
      heading: document.title === 'PNW Angler • Stable',
      javascript: resources.some(r => r.name.startsWith(location.origin + '/assets/') && r.decodedBodySize > 0),
      css: !!map && getComputedStyle(map).position === 'absolute',
      overlay: Boolean(map?.offsetWidth && map.offsetHeight && map.querySelector('svg [data-zone]')),
      tiles: tiles.length > 0 && tiles.every(t => t.complete && t.naturalWidth === 256 && t.naturalHeight === 256),
      api: resources.some(r => r.name === new URL(snapshotPath, location.href).href && r.decodedBodySize > 0) &&
        source?.querySelector('time')?.dateTime === snapshotDate && /^WDFW (regulation updated |snapshot · )/.test(source.textContent),
    };
  }
  const map = document.querySelector('[aria-label="Interactive marine area map"]');
  const tiles = [...(map?.querySelectorAll('img') ?? [])];
  const loaded = tiles.filter(t => t.complete && t.naturalWidth === 256 && t.naturalHeight === 256);
  const local = asset => asset.startsWith(location.origin + '/assets/');
  return {
    heading: document.querySelector('h1')?.innerText.includes('Interactive marine-area map') ?? false,
    javascript: performance.getEntriesByType('resource').some(r =>
      local(r.name) && r.name.endsWith('.js') && r.decodedBodySize > 0),
    css: [...document.styleSheets].some(s => s.href && local(s.href) && s.cssRules.length > 0),
    overlay: Boolean(map?.offsetWidth && map.offsetHeight && map.querySelector('svg polygon')),
    tiles: tiles.length > 0 && loaded.length === tiles.length,
  };
}

const profile = await mkdtemp(join(tmpdir(), 'phx-chrome-'));
const browser = spawn(process.env.CHROMIUM_PATH || 'google-chrome', [
  '--headless', '--no-first-run', '--disable-background-networking',
  '--remote-debugging-address=127.0.0.1', '--remote-debugging-port=0',
  '--user-data-dir=' + profile, 'about:blank'
], { stdio: 'ignore', env: { HOME: profile, PATH: process.env.PATH } });
const exited = once(browser, 'exit').catch(() => {});
let socket;
try {
  let port;
  for (let i = 0; i < 300 && !port; i++) {
    if (browser.exitCode !== null) throw Error('Chrome exited during startup with code ' + browser.exitCode);
    const file = await readFile(join(profile, 'DevToolsActivePort'), 'utf8').catch(() => '');
    port = file.match(/^([0-9]+)\n/)?.[1];
    if (!port) await sleep(100);
  }
  if (!port) throw Error('Headless Chrome did not start');
  const origin = '127.0.0.1:' + port;
  const targets = await fetch('http://' + origin + '/json/list', { redirect: 'error' });
  const ws = (await targets.json()).find(t => t.type === 'page')?.webSocketDebuggerUrl;
  if (!ws?.startsWith('ws://' + origin + '/devtools/page/')) throw Error('Missing local Chrome target');
  socket = new WebSocket(ws);
  await once(socket, 'open', { signal: AbortSignal.timeout(5000) });
  let id = 0;
  async function call(method, params) {
    const signal = AbortSignal.timeout(5000);
    socket.send(JSON.stringify({ id: ++id, method, params }));
    while (true) {
      const [event] = await once(socket, 'message', { signal });
      const message = JSON.parse(event.data);
      if (message.id !== id) continue;
      if (message.error) throw Error('Chrome protocol error');
      return message.result;
    }
  }
  const nav = await call('Page.navigate', { url });
  if (nav.errorText) throw Error('Private endpoint navigation failed');
  const checks = ['heading', 'javascript', 'css', 'overlay', 'tiles'];
  if (snapshotDate) checks.push('api');
  let missing = checks;
  for (let i = 0; i < 45; i++) {
    await sleep(1000);
    const { result } = await call('Runtime.evaluate', {
      expression: `location.href === ${JSON.stringify(url)} && (${inspect})(${JSON.stringify({ snapshotDate, snapshotPath })})`,
      returnByValue: true,
    });
    missing = checks.filter(name => result?.value?.[name] !== true);
    if (!missing.length) break;
  }
  if (missing.length) throw Error('Private browser check failed for ' + missing.join(', '));
  console.log('Verified served release, heading, JS, CSS, marine polygons and all map tile images');
  if (snapshotDate) console.log('Verified browser-loaded WDFW snapshot API for ' + snapshotDate);
} finally {
  socket?.close();
  browser.kill();
  await exited;
  await rm(profile, { recursive: true, force: true, maxRetries: 3 });
}
