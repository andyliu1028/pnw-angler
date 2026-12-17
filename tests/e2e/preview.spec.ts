import { expect, test } from '@playwright/test';

const url = process.env.PREVIEW_URL || 'http://127.0.0.1:4174/preview/';

test.beforeEach(async ({ page }) => {
  // Contract and UI checks must not require access to third-party map tiles.
  await page.route('https://tile.openstreetmap.org/**', route => route.abort());
});

test('map, filters and emergency actions all use the validated sample responses', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(url);
  await page.getByRole('button', { name: 'Continue to Map' }).click();
  const summary = page.locator('#head .badge');
  await expect(summary).toContainText('Chinook Salmon • RESTRICTED');
  await page.getByRole('button', { name: 'Emergency alerts' }).click();
  await page.getByRole('button', { name: /Area 10 .*Sample Chinook closure/ }).click();
  await expect(summary).toContainText('Chinook Salmon • CLOSED');
  await page.getByRole('button', { name: 'Pink', exact: true }).click();
  await expect(summary).toContainText('Pink Salmon • OPEN');
  await page.locator('#cards .active').click();
  await expect(page.getByRole('dialog')).toContainText('demo-preview-v1');
});

test('an invalid area response does not authorize fishing', async ({ page }) => {
  await page.route('**/fixtures/areas/9/regulations.json', route => route.fulfill({ json: { status: 'open' } }));
  await page.goto(url);
  await page.getByRole('button', { name: 'Continue to Map' }).click();
  await expect(page.locator('#head')).toContainText('No verified coverage');
  await expect(page.locator('#head .badge')).toContainText('UNKNOWN');
  await page.getByRole('button', { name: 'Desktop Web' }).click();
  await expect(page.locator('#cards a')).toHaveAttribute('href', 'https://wdfw.wa.gov/fishing/regulations');
});

test('failure to load emergency alerts suppresses every opening', async ({ page }) => {
  await page.route('**/fixtures/alerts.json', route => route.abort());
  await page.goto(url);
  await page.getByRole('button', { name: 'Continue to Map' }).click();
  await expect(page.locator('#head')).toContainText('Emergency updates unverified');
  await expect(page.locator('#cards .badge')).toHaveText(Array(6).fill('UNKNOWN'));
});

test('map stays resizable without the snap toolbar or cached indicator', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto(url);
  await page.getByRole('button',{name:'Continue to Map'}).click();
  await expect(page.locator('#head')).toContainText('RESTRICTED');
  await expect(page.locator('#snaps, #tools [onclick*="cacheInfo"]')).toHaveCount(0);
  await expect(page.getByText(/Sheet snap|Cached/i)).toHaveCount(0);
  await page.getByRole('button',{name:'Resize area rules'}).click();
  await expect(page.locator('#rules')).toHaveAttribute('style',/88%/);
});
