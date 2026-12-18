import { expect, test } from '@playwright/test';
import { createSnapshot } from '../../apps/api/snapshot';

const url = process.env.STABLE_TEST_URL || 'http://127.0.0.1:4176/';
const api = '**/api/v1/snapshot.json';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-17T20:00:00Z'));
  await page.route('https://tile.openstreetmap.org/**', route => route.abort());
});

test('Stable gets dated rules from the snapshot API', async ({ page }) => {
  const data = createSnapshot();
  await page.route(api, route => route.fulfill({ json: data }));
  const snapshot = page.waitForResponse(api);
  await page.goto(url);
  expect((await snapshot).ok()).toBe(true);

  await expect(page).toHaveTitle('PNW Angler • Stable');
  await expect(page.locator('#data-source time')).toHaveAttribute('datetime', data.date);
  await expect(page.locator('#cards .active')).toContainText('RESTRICTED');
  await page.getByRole('button', { name: 'Marine Area 13', exact: true }).click();
  await page.locator('#cards .active').click();
  await expect(page.locator('#rule-detail-0')).toContainText('22-inch minimum');
});

test('Stable clears rule statuses when the API fails', async ({ page }) => {
  await page.route(api, route => route.abort());
  await page.goto(url);
  await expect(page.locator('#data-source')).toHaveText('Regulations unavailable');
  await expect(page.locator('#cards .badge')).toHaveCount(0);
  await expect(page.locator('#geo')).toBeVisible();
});

test('Stable rejects conflicting records from a structurally valid response', async ({ page }) => {
  const data = createSnapshot();
  data.rules.push({ ...data.rules[0], status: 'open' });
  await page.route(api, route => route.fulfill({ json: data }));
  await page.goto(url);
  await expect(page.locator('#data-source')).toHaveText('Regulations unavailable');
  await expect(page.locator('#cards .badge')).toHaveCount(0);
});

test('Stable labels older data as archived and hides statuses and limits', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-18T09:00:00Z'));
  await page.route(api, route => route.fulfill({ json: createSnapshot() }));
  await page.goto(url);
  await expect(page.locator('#data-source')).toHaveText('WDFW snapshot · Dec 17, 2026 · Archived');
  await expect(page.locator('#cards .badge')).toHaveCount(0);
  await page.getByRole('button', { name: 'Marine Area 13', exact: true }).click();
  await page.locator('#cards .active').click();
  await expect(page.locator('#rule-detail-0')).toContainText('22-inch minimum');
  await expect(page.locator('#rule-detail-0')).not.toContainText('2 salmon total per day');
});
