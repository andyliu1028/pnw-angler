import { expect, test, type Page } from '@playwright/test';
import { createSnapshot } from '../../apps/api/snapshot';

const url = process.env.STABLE_TEST_URL || 'http://127.0.0.1:4176/';
const api = '**/api/v1/snapshot.json';
const boundaries = '**/api/v1/marine-boundaries.json';

async function expectNoPublishedRules(page: Page) {
  await page.locator('#rule-toggle-0').click();
  await expect(page.getByRole('link', { name: 'Current WDFW regulations' })).toBeVisible();
  await expect(page.locator('#data-source')).toBeHidden();
  await expect(page.locator('#cards .badge')).toHaveCount(0);
}

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-17T20:00:00Z'));
  await page.route('https://tile.openstreetmap.org/**', route => route.abort());
  await page.route('https://tiles.openseamap.org/seamark/**', route => route.abort());
});

test('Stable gets dated rules and marine boundaries at runtime', async ({ page }) => {
  const data = createSnapshot();
  await page.route(api, route => route.fulfill({ json: data }));
  const snapshot = page.waitForResponse(api);
  const geometry = page.waitForResponse(boundaries);
  await page.goto(url);
  expect((await snapshot).ok()).toBe(true);
  expect((await geometry).ok()).toBe(true);

  await expect(page).toHaveTitle('PNW Angler • Stable');
  await expect(page.locator('#data-source time')).toHaveAttribute('datetime', data.date);
  await expect(page.locator('#cards .active')).toContainText('RESTRICTED');
  await page.getByRole('button', { name: 'Marine Area 13', exact: true }).click();
  await page.locator('#cards .active').click();
  await expect(page.locator('#rule-detail-0')).toContainText('22-inch minimum');
});

test('Stable aligns OpenSeaMap with the muted base map and keeps selected area markers', async ({ page }) => {
  const tileImage = '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"/>';
  await page.route('https://tile.openstreetmap.org/**', route => route.fulfill({
    body: tileImage, contentType: 'image/svg+xml',
  }));
  await page.route('https://tiles.openseamap.org/seamark/**', route => route.fulfill({
    body: tileImage, contentType: 'image/svg+xml',
  }));
  await page.route(api, route => route.fulfill({ json: createSnapshot() }));
  await page.goto(url);

  const tiles = page.locator('#tiles');
  const baseTile = tiles.locator('img').first();
  const seaMark = page.locator('#sea-marks img').first();
  await expect(tiles).toHaveCSS('filter', 'saturate(0.16) contrast(0.62) brightness(1.12)');
  await expect(baseTile).toBeVisible();
  const baseUrl = (await baseTile.getAttribute('src'))!;
  await expect(seaMark).toHaveAttribute('src', baseUrl.replace(
    'https://tile.openstreetmap.org/', 'https://tiles.openseamap.org/seamark/',
  ));
  await expect(seaMark).toHaveAttribute('style', (await baseTile.getAttribute('style'))!);
  await expect(seaMark).toHaveJSProperty('naturalWidth', 256);
  await expect(page.getByRole('link', { name: '© OpenSeaMap' })).toBeVisible();

  const areaPaths = page.locator('#geo path[data-zone]');
  await expect(areaPaths).toHaveCount(16);
  await expect(page.locator('#geo path[data-zone][stroke="none"]')).toHaveCount(16);
  const fills = await areaPaths.evaluateAll(paths => paths.map(path => path.getAttribute('fill')));
  expect(new Set(fills).size).toBe(16);
  await page.getByRole('button', { name: 'Marine Area 10', exact: true }).click();
  await expect(page.locator('#geo .wdfw-map-markers circle')).toHaveCount(3);
  await expect(page.locator('#rules .boundary-markers')).toHaveCount(0);
});

test('Stable clears rule statuses when the API fails', async ({ page }) => {
  await page.route(api, route => route.abort());
  await page.goto(url);
  await expectNoPublishedRules(page);
  await expect(page.locator('#geo')).toBeVisible();
});

test('Stable keeps verified rules available when marine boundaries fail', async ({ page }) => {
  await page.route(api, route => route.fulfill({ json: createSnapshot() }));
  await page.route(boundaries, route => route.fulfill({ json: { bounds: [], areas: {} } }));
  await page.goto(url);
  await expect(page.locator('#mapCredit')).not.toContainText(/unavailable/i);
  await expect(page.locator('#geo [data-zone]')).toHaveCount(0);
  await expect(page.locator('#cards .active')).toContainText('RESTRICTED');
});

test('Stable shows rules from the earlier eight-area, six-species snapshot where available', async ({ page }) => {
  const data = createSnapshot();
  data.areas = data.areas.slice(8);
  data.species = data.species.slice(0, 6);
  data.rules = data.rules.filter(rule =>
    data.areas.some(area => area.id === rule.areaId) && data.species.some(species => species.id === rule.speciesId),
  );
  await page.route(api, route => route.fulfill({ json: data }));
  await page.goto(url);
  await expect(page.locator('#cards .active')).toContainText('RESTRICTED');
  await expect(page.getByRole('button', { name: /Oysters.*Show rule details/ })).toHaveCount(0);
  await page.locator('#geo').press('Home');
  await page.getByRole('button', { name: 'Marine Area 1', exact: true }).click();
  await expect(page.locator('#head h2')).toHaveText('Marine Area 1');
  await expect(page.locator('#cards .badge')).toHaveCount(0);
  await expect(page.locator('#data-source time')).toHaveAttribute('datetime', data.date);
});

test('Stable rejects conflicting records from a structurally valid response', async ({ page }) => {
  const data = createSnapshot();
  data.rules.push({ ...data.rules[0], status: 'open' });
  await page.route(api, route => route.fulfill({ json: data }));
  await page.goto(url);
  await expectNoPublishedRules(page);
});

test('Stable rejects a snapshot that claims a marine-area-wide oyster opening', async ({ page }) => {
  const data = createSnapshot();
  data.rules = data.rules.map(rule =>
    rule.speciesId === 'Oysters' && rule.areaId === '9' ? { ...rule, status: 'open' } : rule,
  );
  await page.route(api, route => route.fulfill({ json: data }));
  await page.goto(url);
  await expectNoPublishedRules(page);
});

for (const [channel, channelUrl, snapshotPath] of [
  ['Stable', url, api],
  ['Preview', process.env.PREVIEW_URL || 'http://127.0.0.1:4174/preview/', '**/api/v1/preview-snapshot.json'],
]) {
  test(`${channel} retains latest reported snapshot contents when the publication predates today`, async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-18T09:00:00Z'));
    await page.route(snapshotPath, route => route.fulfill({ json: createSnapshot() }));
    await page.goto(channelUrl);
    await expect(page.locator('#data-source')).toHaveText('WDFW regulation updated Dec 17, 2026');
    await expect(page.locator('#cards .active .rule-summary')).toContainText(/restricted – General closure Oct 1–Apr 30/i);
    await expect(page.locator('body')).not.toContainText(/archived/i);
    await page.getByRole('button', { name: 'Marine Area 13', exact: true }).click();
    await page.locator('#cards .active').click();
    const salmonDetails = page.locator('#rule-detail-0');
    await expect(salmonDetails).not.toContainText(/archived/i);
    await expect(salmonDetails).toContainText('22-inch minimum');
    await expect(salmonDetails).toContainText('2 salmon total per day');
    await expect(salmonDetails.getByRole('link', { name: 'Rule source' })).toBeVisible();
    await page.getByRole('button', { name: /Oysters.*Show rule details/ }).click();
    const oysterDetails = page.locator('.rule-card.selected .rule-detail');
    await expect(oysterDetails).not.toContainText(/archived/i);
    await expect(page.locator('.rule-card.selected .rule-summary')).toContainText('Status varies by beach – Check details');
    await expect(oysterDetails.locator('.rule-limit')).toContainText(/Limit when harvest is allowed.*18 oysters/i);
    await expect(page.locator('.rule-card.selected .badge')).toHaveCount(0);
    await expect(oysterDetails.getByRole('link', { name: 'Find a shellfish beach' })).toBeVisible();
    await expect(oysterDetails.getByRole('link', { name: 'Shellfish Safety Map' })).toBeVisible();
    await expect(page.locator('#data-source time')).toHaveCount(1);
  });

  test(`${channel} rejects a future publication`, async ({ page }) => {
    const data = createSnapshot();
    data.date = '2026-12-18';
    await page.route(snapshotPath, route => route.fulfill({ json: data }));
    await page.goto(channelUrl);
    await expectNoPublishedRules(page);
    await expect(page.locator('#data-source time')).toHaveCount(0);
  });

  test(`${channel} keeps reported values after Pacific midnight`, async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-18T07:59:00Z'));
    await page.route(snapshotPath, route => route.fulfill({ json: createSnapshot() }));
    await page.goto(channelUrl);
    await expect(page.locator('#cards .active')).toContainText('RESTRICTED');
    const refreshed = page.waitForResponse(snapshotPath);
    await page.clock.setFixedTime(new Date('2026-12-18T08:01:00Z'));
    await refreshed;
    await expect(page.locator('#data-source')).toHaveText('WDFW regulation updated Dec 17, 2026');
    await expect(page.locator('#cards .active')).toContainText('RESTRICTED');
    await expect(page.locator('body')).not.toContainText(/archived/i);
  });
  test(`${channel} accepts a valid publication requested before and received after midnight`, async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-18T07:59:00Z'));
    let release: () => void = () => {};
    const hold = new Promise<void>(resolve => { release = resolve; });
    let requests = 0;
    await page.route(snapshotPath, async route => {
      requests++;
      await hold;
      await route.fulfill({ json: createSnapshot() });
    });
    const requested = page.waitForRequest(snapshotPath);
    await page.goto(channelUrl);
    await requested;
    await page.clock.setFixedTime(new Date('2026-12-18T08:01:00Z'));
    release();
    await expect(page.locator('#data-source')).toHaveText('WDFW regulation updated Dec 17, 2026');
    await expect(page.locator('#cards .active')).toContainText('RESTRICTED');
    expect(requests).toBe(1);
  });
}
