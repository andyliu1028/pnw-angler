import { fixtures } from '../../packages/mock-api/index'
import { expect, test } from '@playwright/test';

const url = process.env.PREVIEW_URL || 'http://127.0.0.1:4174/preview/';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-16T18:00:00Z'));
  const data=fixtures('2026-12-16');
  await page.route('**/api/v1/**', route=>{
    const path=new URL(route.request().url()).pathname.split('/');
    const body=path[5]==='regulations' ? data.regulations.find(r=>r.areaId===path[4]) :
      data[path[3] as 'alerts'|'species'|'areas'];
    return route.fulfill({json:body});
  });
  // Contract and UI checks must not require access to third-party map tiles.
  await page.route('https://tile.openstreetmap.org/**', route => route.abort());
});

test('map, filters and emergency actions all use the validated sample responses', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(url);
  await expect(page.getByRole('dialog')).toHaveCount(0);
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
  await page.route('**/api/v1/areas/9/regulations?*', route => route.fulfill({ json: { status: 'open' } }));
  await page.goto(url);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('#head')).toContainText('No verified coverage');
  await expect(page.locator('#head .badge')).toContainText('UNKNOWN');
  await page.getByRole('button', { name: 'Desktop Web' }).click();
  await expect(page.locator('#cards a')).toHaveAttribute('href', 'https://wdfw.wa.gov/fishing/regulations');
});

test('failure to load emergency alerts suppresses every opening', async ({ page }) => {
  await page.route('**/api/v1/alerts?*', route => route.abort());
  await page.goto(url);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('#head')).toContainText('Emergency updates unverified');
  await expect(page.locator('#cards .badge')).toHaveText(Array(6).fill('UNKNOWN'));
});

test('map stays resizable without the snap toolbar or cached indicator', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto(url);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('#head')).toContainText('RESTRICTED');
  await expect(page.locator('#snaps, #tools [onclick*="cacheInfo"]')).toHaveCount(0);
  await expect(page.getByText(/Sheet snap|Cached/i)).toHaveCount(0);
  await page.getByRole('button',{name:'Resize area rules'}).click();
  await expect(page.locator('#rules')).toHaveAttribute('style',/88%/);
});

test('no provider opens directly to unknown with no fabricated personal records', async ({page}) => {
  await page.route('**/api/v1/**', route => route.abort());
  await page.goto(url);
  await expect(page.locator('#head')).toContainText('No verified coverage');
  await expect(page.locator('#cards .badge')).toHaveText(Array(6).fill('UNKNOWN'));
  for (const name of ['Map','Fish ID','Catch','License','Settings']) {
    await page.getByRole('navigation').getByRole('button',{name,exact:true}).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.locator('body')).not.toContainText(/\b(demo|mock|prototype|cached)\b|Jordan Taylor|92%/i);
    if (name==='License') await expect(page.locator('#other')).toContainText('No license connected');
    if (name==='Catch') await expect(page.getByText('Delete',{exact:true})).toHaveCount(0);
  }
});

test('Pacific midnight clears earlier results and alerts', async ({ page }) => {
  await page.goto(url);
  await expect(page.locator('#head')).toContainText('RESTRICTED');
  await page.getByRole('button',{name:'Emergency alerts'}).click();
  await page.clock.setFixedTime(new Date('2026-12-17T08:01:00Z'));
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('#head')).toContainText('2026-12-17');
  await expect(page.locator('#cards .badge')).toHaveText(Array(6).fill('UNKNOWN'));
});
