import { fixtures } from '../../packages/mock-api/fixtures';
import { expect, test, type Page } from '@playwright/test';

const url = process.env.PREVIEW_URL || 'http://127.0.0.1:4174/preview/';
const apiUrl = process.env.PREVIEW_API_TEST_URL || 'http://127.0.0.1:4175/preview/';

async function stubApi(page: Page, syncTimes: Record<string, string> = {}) {
  await page.clock.setFixedTime(new Date('2026-12-16T18:00:00Z'));
  await page.route('**/api/v1/**', route => {
    const request = new URL(route.request().url());
    const path = request.pathname.split('/');
    const data = fixtures(request.searchParams.get('date') ?? '2026-12-16');
    if (path[5] === 'regulations') {
      const rules = data.regulations.find(r => r.areaId === path[4]);
      if (rules?.areaId === '9') {
        for (const row of rules.rows) {
          if (row.speciesId === 'Coho' || row.speciesId === 'Chinook') row.limit = 'Two fish per day';
        }
      }
      const wdfwSyncedAt = syncTimes[path[4]];
      const json = wdfwSyncedAt ? { ...rules, datasetVersion: 'wdfw-contract-test' } : rules;
      const headers = wdfwSyncedAt ? { 'X-PNW-Data': 'live', 'X-PNW-WDFW-Synced-At': wdfwSyncedAt } : undefined;
      return route.fulfill({ json, headers });
    }
    return route.fulfill({ json: data[path[3] as 'alerts' | 'species' | 'areas'] });
  });
}

test.beforeEach(async ({ page }) => {
  // Browser checks must work without access to third-party map tiles.
  await page.route('https://tile.openstreetmap.org/**', route => route.abort());
});

test('Preview uses bundled WDFW rules and switches areas on the map', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.setFixedTime(new Date('2026-12-17T18:00:00Z'));
  await page.route('**/api/v1/**', route => route.abort());
  await page.goto(url);

  const selected = page.locator('#cards .active');
  await expect(page.locator('#data-source')).toHaveText('WDFW snapshot · Dec 17, 2026');
  await expect(page.locator('#data-source time')).toHaveAttribute('datetime', '2026-12-17');
  await expect(page.locator('#legend')).not.toContainText('WDFW snapshot');
  await expect(page.locator('#head h2')).toHaveText('Marine Area 9');
  await expect(selected).toContainText('RESTRICTED');
  await expect(page.locator('#head button')).toHaveCount(1);
  await expect(page.locator('#cards').getByRole('link')).toHaveCount(0);

  await page.getByRole('button', { name: 'Emergency alerts' }).click();
  await expect(page.getByRole('dialog')).toContainText('No alerts to display.');
  await expect(page.getByRole('dialog').getByRole('link')).toHaveCount(0);
  await expect(page.getByRole('dialog').getByRole('button', { name: /Area 10/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'Done' }).click();

  await page.getByRole('button', { name: 'Marine Area 10', exact: true }).click();
  await expect(page.locator('#head h2')).toHaveText('Marine Area 10');
  await expect(selected).toContainText('RESTRICTED');
  await page.getByRole('button', { name: 'Pink', exact: true }).click();
  await expect(selected).toContainText('RESTRICTED');
  await selected.click();
  const details = page.locator('#rule-detail-2');
  await expect(selected).toHaveAttribute('aria-expanded', 'true');
  await expect(selected).toBeFocused();
  await expect(details).toContainText(/Marine Area 10 · Seattle/);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('#geo')).toBeVisible();
  await selected.press('Enter');
  await expect(selected).toHaveAttribute('aria-expanded', 'false');
  await expect(details).toBeHidden();
  await selected.click();

  await page.getByRole('button', { name: 'Marine Area 11', exact: true }).press('Enter');
  await expect(page.locator('#head h2')).toHaveText('Marine Area 11');
  await expect(details).toBeHidden();
  await expect(page.getByRole('button', { name: 'Marine Area 11', exact: true })).toBeFocused();
  await expect(page.locator('body')).not.toContainText(/unknown|no verified coverage|release only|2026-12-|demo-preview-v1/i);

  await page.setViewportSize({ width: 1100, height: 850 });
  await page.getByRole('button', { name: 'Desktop Web' }).click();
  await page.getByRole('button', { name: 'Collapse', exact: true }).click();
  await expect(page.getByText(/WDFW snapshot/)).toBeVisible();
});

test('the WDFW snapshot covers both Area 8 subdivisions and displays Puget Sound rule details', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 850 });
  await page.route('**/api/v1/**', route => route.abort());
  await page.goto(url);
  await page.getByRole('button', { name: 'Desktop Web' }).click();

  const areaLabel = (id: string) => page.getByRole('button', { name: `Marine Area ${id}`, exact: true });
  const resetMap = page.getByRole('button', { name: 'Reset map' });
  await resetMap.click();
  await expect(page.getByRole('button', { name: /^Marine Area \d/ })).toHaveCount(8);
  for (const id of ['7', '8-1', '8-2', '9', '10', '11', '12', '13']) {
    await expect(areaLabel(id)).toHaveCount(1);
  }

  await areaLabel('13').click();
  await expect(page.locator('#head h2')).toHaveText('Marine Area 13');
  await page.getByRole('button', { name: /Chinook Salmon.*Show rule details/ }).click();
  const chinook = page.locator('#rule-detail-0');
  await expect(chinook).toContainText(/22-inch minimum/i);
  await expect(chinook).toContainText(/2 salmon total per day/i);
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await resetMap.click();
  await areaLabel('12').click();
  await expect(page.locator('#head h2')).toHaveText('Marine Area 12');
  await expect(chinook).toBeHidden();
  await page.getByRole('button', { name: /Dungeness Crab.*Show rule details/ }).click();
  const crab = page.locator('#rule-detail-3');
  await expect(crab).toContainText(/Ayock Point/i);
  await expect(crab).toContainText(/\bclosed\b/i);

  await page.setViewportSize({ width: 320, height: 620 });
  await areaLabel('8-1').click();
  await expect(page.locator('#head h2')).toHaveText('Marine Area 8-1');
  await areaLabel('8-2').click();
  await expect(page.locator('#head h2')).toHaveText('Marine Area 8-2');
});

test('expanded rules show applicable limits without reusing limits under an alert', async ({ page }) => {
  await stubApi(page);
  await page.goto(apiUrl);
  const chinook = page.locator('#rule-toggle-0');
  const coho = page.locator('#rule-toggle-1');
  await expect(chinook).toContainText('RESTRICTED');
  await chinook.click();
  await expect(page.locator('#rule-detail-0')).not.toContainText('Two fish per day');
  await coho.click();
  await expect(page.locator('#rule-detail-0')).toBeHidden();
  await expect(page.locator('#rule-detail-1')).toContainText('Two fish per day');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('the page shows the reported WDFW sync time outside the map legend', async ({ page }) => {
  const syncedAt = '2026-12-16T16:30:00.000Z';
  await stubApi(page, {
    '8-2': syncedAt, '9': syncedAt, '10': '2026-12-16T08:30:00-08:00', '11': syncedAt,
  });
  await page.goto(apiUrl);
  const source = page.locator('#data-source');
  await expect(source).toHaveText(/Synced on Dec 16, 2026.*8:30 AM PST/);
  await expect(source.locator('time')).toHaveAttribute('datetime', syncedAt);
  await expect(page.locator('#legend')).not.toContainText('Synced on');
  await page.getByRole('navigation').getByRole('button', { name: 'Settings' }).click();
  await expect(source).toBeVisible();
});

test('a partial or inconsistent WDFW sync time is omitted', async ({ page }) => {
  const syncedAt = '2026-12-16T16:30:00Z';
  await stubApi(page, {
    '8-2': syncedAt, '9': syncedAt, '10': '2026-12-16T17:30:00Z',
  });
  await page.goto(apiUrl);
  await expect(page.locator('#cards .active')).toContainText('RESTRICTED');
  await expect(page.locator('#data-source')).toBeHidden();
});

test('an invalid area response leaves statuses blank', async ({ page }) => {
  await stubApi(page);
  await page.route('**/api/v1/areas/9/regulations?*', route => route.fulfill({ json: { status: 'open' } }));
  await page.goto(apiUrl);
  await expect(page.getByRole('button', { name: 'Emergency alerts' })).toHaveText('Alerts · 2');
  await expect(page.locator('#cards .badge')).toHaveCount(0);
  await expect(page.getByText(/WDFW snapshot/)).toHaveCount(0);
});

test('failure to load emergency alerts suppresses every opening', async ({ page }) => {
  await stubApi(page);
  await page.route('**/api/v1/alerts?*', route => route.abort());
  const regulations = page.waitForResponse(/\/api\/v1\/areas\/9\/regulations\?/);
  await page.goto(apiUrl);
  await regulations;
  await expect(page.locator('#cards .badge')).toHaveCount(0);
});

test('map stays resizable without the snap toolbar or cached indicator', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(url);
  await expect(page.locator('#cards .active')).toContainText('RESTRICTED');
  await expect(page.locator('#snaps, #tools [onclick*="cacheInfo"]')).toHaveCount(0);
  await expect(page.getByText(/Sheet snap|Cached/i)).toHaveCount(0);
  await page.getByRole('button', { name: 'Resize area rules' }).click();
  await expect(page.locator('#rules')).toHaveAttribute('style', /88%/);
});

test('no provider shows no rule statuses or fabricated personal records', async ({ page }) => {
  await page.route('**/api/v1/**', route => route.abort());
  await page.goto(apiUrl);
  await expect(page.locator('#cards .badge')).toHaveCount(0);
  for (const name of ['Map', 'Fish ID', 'Catch', 'License', 'Settings']) {
    await page.getByRole('navigation').getByRole('button', { name, exact: true }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.locator('body')).not.toContainText(/\b(demo|mock|prototype|cached)\b|Jordan Taylor|92%/i);
    if (name === 'License') await expect(page.locator('#other')).toContainText('No license connected');
    if (name === 'Catch') await expect(page.getByText('Delete', { exact: true })).toHaveCount(0);
  }
});

test('Pacific midnight clears earlier API results and alerts', async ({ page }) => {
  await stubApi(page);
  await page.goto(apiUrl);
  await expect(page.locator('#cards .active')).toContainText('RESTRICTED');
  await page.getByRole('button', { name: 'Emergency alerts' }).click();
  const nextDay = page.waitForResponse(/\/api\/v1\/areas\/9\/regulations\?date=2026-12-17/);
  await page.clock.setFixedTime(new Date('2026-12-17T08:01:00Z'));
  await nextDay;
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('#cards .badge')).toHaveCount(0);
});
