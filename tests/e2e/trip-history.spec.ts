import { expect, test } from '@playwright/test';
const url = process.env.PREVIEW_URL || 'http://127.0.0.1:4174/preview/';
const photo = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAD0lEQVR4nGNgaDgAQhAKACAOBQE/djLWAAAAAElFTkSuQmCC', 'base64');

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.setFixedTime(new Date('2026-12-17T18:00:00Z'));
  await page.route('https://tile.openstreetmap.org/**', route => route.abort());
  await page.route('https://tiles.openseamap.org/**', route => route.abort());
});

test('collapsed real rule summary does not mistake closure dates for an opening', async ({ page }) => {
  await page.goto(url);
  const selected = page.locator('#rule-toggle-0');
  await expect(selected).toContainText('RESTRICTED');
  await expect(selected).toContainText('General closure Oct 1–Apr 30');
  await expect(selected).toContainText('Latest opening dates not supplied');
  await expect(selected).toContainText('Edmonds Fishing Pier');
  await expect(page.locator('#rule-detail-0')).toBeHidden();
  const legend = page.locator('#legend i').first();
  const badgeColor = await selected.locator('.badge').evaluate(el => getComputedStyle(el).backgroundColor);
  const legendColors = await page.locator('#legend i').evaluateAll(els => els.map(el => getComputedStyle(el).backgroundColor));
  expect(legendColors).toContain(badgeColor);
  await selected.click();
  await expect(page.locator('#rule-detail-0')).toContainText('Edmonds Fishing Pier');
  await expect(legend).toBeVisible();
});

test('sample rules are explicit, have matching legend and status, and are opt-in', async ({ page }) => {
  await page.goto(url);
  await page.getByRole('link', { name: 'Sample rules', exact: true }).click();
  await expect(page.locator('#data-source')).toContainText('SAMPLE RULES');
  const selected = page.locator('#rule-toggle-0');
  await expect(selected).toContainText('CLOSED');
  await expect(selected).toContainText('July 1 – September 30, 2026');
  const color = await selected.locator('.badge').evaluate(el => getComputedStyle(el).backgroundColor);
  const closedLegend = await page.locator('#legend i').evaluateAll(els => els.find(el => el.nextSibling?.textContent === 'Closed')?.getAttribute('style'));
  expect(closedLegend).toContain('#bac8db');
  expect(color).toBe('rgb(186, 200, 219)');
  await page.getByRole('link', { name: 'Real rules', exact: true }).click();
  await expect(page.locator('#data-source')).not.toContainText('SAMPLE RULES');
});

test('Fish it records a dated area trip with local photos and persists history', async ({ page }) => {
  await page.goto(url);
  await page.getByRole('button', { name: 'Coho', exact: true }).click();
  await page.getByRole('button', { name: /Fish it/ }).click();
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
  await page.getByRole('button', { name: /Fish it/ }).click();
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
  await page.getByRole('button', { name: /Fish it/ }).click();
  await page.getByRole('button', { name: 'Save trip' }).click();
  await expect(page.locator('#trip-list')).toContainText('0 kept · 0 released');
});


test('Stable does not expose the new Preview journey or sample mode', async ({ page }) => {
  const stableUrl = process.env.STABLE_URL || 'http://127.0.0.1:4176/';
  await page.goto(new URL('?sample=1', stableUrl).href);
  await expect(page.getByRole('button', { name: /Fish it/ })).toHaveCount(0);
  await expect(page.locator('#data-source')).not.toContainText('SAMPLE RULES');
  await page.getByRole('navigation').getByRole('button', { name: 'Catch', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Fishing history' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Catch Record' })).toBeVisible();
});

test('older published seasons retain reported status and API failure does not switch to sample data', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-18T18:00:00Z'));
  await page.goto(url);
  const selected=page.locator('#rule-toggle-0');
  await expect(selected).toContainText('Reported season / closure');
  await expect(selected).toContainText('General closure Oct 1–Apr 30');
  await expect(selected).toContainText('RESTRICTED');
  await expect(selected).not.toContainText(/archived/i);
  await expect(selected.locator('.badge')).toHaveCount(1);
  await page.route('**/api/v1/preview-snapshot.json', route => route.fulfill({ status:503 }));
  await page.reload();
  await expect(page.locator('#data-source')).toHaveText('Regulations unavailable');
  await expect(selected).toContainText('Not available from current data');
  await expect(selected).not.toContainText('Fictional sample');
});
