import { expect, test } from '@playwright/test';
const url = process.env.PREVIEW_URL || 'http://127.0.0.1:4174/preview/';
const photo = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAD0lEQVR4nGNgaDgAQhAKACAOBQE/djLWAAAAAElFTkSuQmCC', 'base64');

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.setFixedTime(new Date('2026-12-17T18:00:00Z'));
  await page.route('https://tile.openstreetmap.org/**', route => route.abort());
  await page.route('https://tiles.openseamap.org/**', route => route.abort());
});

test('rule summaries show reported dates and keep closure qualifiers for restricted rules', async ({ page }) => {
  await page.goto(url);
  const selected = page.locator('#rule-toggle-0');
  await expect(selected.locator('.rule-summary')).toHaveText(/restricted – General closure Oct 1–Apr 30/i);
  await expect(selected.locator('.rule-summary + .muted')).toContainText('Show rule details');
  await expect(selected).not.toContainText(/Latest opening dates not supplied|Edmonds Fishing Pier/);
  await expect(selected.locator('.rule-limit')).toContainText('2 salmon total per day');
  await expect(page.locator('#rule-toggle-3 .rule-summary')).toHaveText(/open – Oct 10–Dec 31, 2026/i);
  await expect(page.locator('#rule-toggle-5 .rule-summary')).toHaveText(/closed – December 2026/i);
  await expect(page.locator('#rule-toggle-5 .rule-limit')).toHaveCount(0);
  const details = page.locator('#rule-detail-0');
  await expect(details).toBeHidden();
  const legend = page.locator('#legend i').first();
  const badgeColor = await selected.locator('.badge').evaluate(el => getComputedStyle(el).backgroundColor);
  const legendColors = await page.locator('#legend i').evaluateAll(els => els.map(el => getComputedStyle(el).backgroundColor));
  expect(legendColors).toContain(badgeColor);
  await selected.click();
  await expect(details).toBeVisible();
  await expect(details).toContainText('General closure Oct 1–Apr 30');
  await expect(details).not.toContainText(/not supplied|unavailable|archived|out of date/i);
  await expect(details).toContainText('Edmonds Fishing Pier');
  await expect(details.locator('.rule-limit')).toContainText('2 salmon total per day');
  await expect(legend).toBeVisible();
});

test('the retired sample URL still loads the published rules', async ({ page }) => {
  await page.goto(new URL('?sample=1', url).href);
  await expect(page.locator('#data-source time')).toHaveAttribute('datetime', '2026-12-17');
  await expect(page.getByRole('link', { name: /sample rules|real rules/i })).toHaveCount(0);
  const selected = page.locator('#rule-toggle-0');
  await expect(selected).toContainText(/restricted – General closure Oct 1–Apr 30/i);
  await selected.click();
  await expect(page.locator('#rule-detail-0').getByRole('link', { name: 'Rule source' })).toBeVisible();
});

test('Catch records a dated area trip with local photos and persists history', async ({ page }) => {
  await page.goto(url);
  await page.getByRole('button', { name: 'Coho', exact: true }).click();
  await expect(page.getByRole('button', { name: /Fish it/ })).toHaveCount(0);
  await page.getByRole('navigation').getByRole('button', { name: 'Catch', exact: true }).click();
  await page.getByRole('button', { name: 'New trip', exact: true }).click();
  await expect(page.locator('#trip-form')).toBeVisible();
  await expect(page.getByLabel('Trip date')).toHaveValue('2026-12-17');
  await expect(page.getByRole('combobox', { name: 'Marine area', exact: true })).toHaveValue('9');
  await expect(page.getByRole('combobox', { name: 'Target species', exact: true })).toHaveValue('Coho');
  await page.getByLabel('Kept', { exact: true }).fill('2');
  await page.getByLabel('Released', { exact: true }).fill('1');
  await page.getByLabel('Notes (optional)').fill('Morning trip');
  await page.getByLabel('Trip photos', { exact: true }).setInputFiles({ name: 'catch.png', mimeType: 'image/png', buffer: photo });
  await expect(page.locator('#trip-draft-photos img')).toHaveCount(1);
  await page.getByRole('button', { name: 'Save trip' }).click();
  await expect(page.locator('#trip-message')).toContainText('Trip saved');
  await page.reload();
  await page.getByRole('navigation').getByRole('button', { name: 'Catch', exact: true }).click();
  const row = page.locator('#trip-list .trip-row');
  await expect(row).toContainText('Coho Salmon');
  await expect(row).toContainText('Area 9');
  await expect(row).toContainText('2 kept · 1 released');
  await row.locator('summary').click();
  await expect(row).toContainText('Morning trip');
  const picture = row.locator('.trip-photos img');
  await expect(picture).toBeVisible();
  await expect.poll(() => picture.evaluate((img:any) => img.naturalWidth)).toBeGreaterThan(0);
  page.once('dialog', dialog => dialog.accept());
  await row.getByRole('button', { name: 'Delete trip' }).click();
  await expect(page.locator('#trip-list')).toContainText('No trips yet.');
  await expect(page.getByRole('heading', { name: 'Catch Record' })).toBeVisible();
});

test('failed local trip saves retain form, and zero-catch trips are valid', async ({ page }) => {
  await page.goto(url);
  await page.getByRole('navigation').getByRole('button', { name: 'Catch', exact: true }).click();
  await page.getByRole('button', { name: 'New trip', exact: true }).click();
  await page.getByLabel('Notes (optional)').fill('No catch');
  await page.evaluate(() => {
    const save = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key, value) {
      if (key.startsWith('pnw-angler.preview.trip.')) throw new DOMException('Full', 'QuotaExceededError');
      save.call(this,key,value);
    };
  });
  await page.getByRole('button', { name: 'Save trip' }).click();
  await expect(page.locator('#trip-message')).toContainText('Could not save trip');
  await expect(page.getByLabel('Notes (optional)')).toHaveValue('No catch');
  await page.reload();
  await page.getByRole('navigation').getByRole('button', { name: 'Catch', exact: true }).click();
  await page.getByRole('button', { name: 'New trip', exact: true }).click();
  await page.getByRole('button', { name: 'Save trip' }).click();
  await expect(page.locator('#trip-list')).toContainText('0 kept · 0 released');
});


test('Stable retains its catch record view', async ({ page }) => {
  const stableUrl = process.env.STABLE_URL || 'http://127.0.0.1:4176/';
  await page.goto(stableUrl);
  await page.getByRole('navigation').getByRole('button', { name: 'Catch', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Fishing history' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Catch Record' })).toBeVisible();
});

test('older published seasons retain reported status and failed requests clear it', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-18T18:00:00Z'));
  await page.goto(url);
  const selected=page.locator('#rule-toggle-0');
  await expect(selected).toContainText('RESTRICTED');
  await selected.click();
  await expect(page.locator('#rule-detail-0')).toContainText('General closure Oct 1–Apr 30');
  await expect(selected).not.toContainText(/archived/i);
  await expect(selected.locator('.badge')).toHaveCount(1);
  await page.route('**/api/v1/preview-snapshot.json', route => route.fulfill({ status:503 }));
  await page.reload();
  await expect(page.locator('#data-source')).toBeHidden();
  await expect(selected.locator('.rule-summary')).toHaveCount(0);
});
