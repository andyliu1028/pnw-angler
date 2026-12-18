import { createHash } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';

const localPreview = process.env.PREVIEW_API_TEST_URL || 'http://127.0.0.1:4175/preview/';
const hostedPreview = process.env.PREVIEW_URL || 'http://127.0.0.1:4174/preview/';
const stable = process.env.STABLE_TEST_URL || 'http://127.0.0.1:4176/';
const endpoint = '**/api/v1/fish-identification';
const png = {
  name: 'fish.png',
  mimeType: 'image/png',
  buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j5R8AAAAASUVORK5CYII=', 'base64'),
};
const candidates = {
  fish: [
    { matches: [
      { commonName: 'Northern pike', scientificName: 'Esox lucius', confidence: 0.94 },
      { commonName: 'Chain pickerel', scientificName: 'Esox niger', confidence: 0.32 },
    ] },
    { matches: [{ commonName: '<img src=x>', scientificName: 'Esox masquinongy', confidence: 0.71 }] },
  ],
};

async function openFishId(page: Page) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('https://tile.openstreetmap.org/**', route => route.abort());
  await page.goto(localPreview);
  await page.getByRole('button', { name: 'Fish ID', exact: true }).click();
}

async function openDesktopView(page: Page, name: string) {
  await page.getByRole('button', { name: 'Views', exact: true }).click();
  await page.getByRole('navigation', { name: 'Views', exact: true })
    .getByRole('button', { name, exact: true }).click();
}

test('Fish ID previews locally, sends only on request and keeps matches separate from manual selection', async ({ page }) => {
  let uploads = 0;
  await page.route(endpoint, async route => {
    uploads++;
    expect(route.request().method()).toBe('POST');
    expect(route.request().headers()['content-type']).toBe(png.mimeType);
    expect(route.request().postDataBuffer()).toEqual(png.buffer);
    await route.fulfill({ json: candidates });
  });
  await openFishId(page);
  await page.getByLabel('Choose photo').setInputFiles(png);
  await expect(page.getByRole('img', { name: 'Selected fish photo' })).toBeVisible();
  await expect(page.getByText(/original photo and any embedded metadata/)).toBeVisible();
  expect(uploads).toBe(0);
  await page.getByRole('button', { name: 'Identify fish', exact: true }).click();
  const results = page.locator('#fish-id-results');
  await expect(results).toContainText('Northern pike');
  await expect(results).toContainText('Esox lucius');
  await expect(results).toContainText('94% confidence');
  await expect(results.getByRole('heading', { name: 'Fish 2' })).toBeVisible();
  await expect(results.getByText('<img src=x>')).toBeVisible();
  await expect(results.locator('img')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Chinook Salmon (King)' })).toBeVisible();
  expect(uploads).toBe(1);
});

test('Fish ID keeps the guide available on empty results and retries provider failures', async ({ page }) => {
  let uploads = 0;
  await page.route(endpoint, route => ++uploads === 1
    ? route.fulfill({ status: 503 })
    : route.fulfill({ json: { fish: [] } }));
  await openFishId(page);
  await page.getByLabel('Choose photo').setInputFiles({ ...png, name: 'fish.gif', mimeType: 'image/gif' });
  await expect(page.getByText('Choose a readable JPEG, PNG, or WebP photo.')).toBeVisible();
  expect(uploads).toBe(0);
  await page.getByLabel('Choose photo').setInputFiles(png);
  const identify = page.getByRole('button', { name: 'Identify fish', exact: true });
  await identify.click();
  await expect(page.getByText(/Fish identification is unavailable/)).toBeVisible();
  await identify.click();
  await expect(page.getByText(/No fish detected/)).toBeVisible();
  await page.getByRole('button', { name: 'Coho', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Coho Salmon (Silver)' })).toBeVisible();
});

test('Fish ID clears pending work when leaving for Map', async ({ page }) => {
  let release!: () => void;
  const heldResponse = new Promise<void>(resolve => { release = resolve; });
  await page.route(endpoint, async route => {
    await heldResponse;
    await route.fulfill({ json: candidates }).catch(() => {});
  });
  await openFishId(page);
  await page.getByLabel('Choose photo').setInputFiles(png);
  const requested = page.waitForRequest(endpoint);
  await page.getByRole('button', { name: 'Identify fish', exact: true }).click();
  await requested;
  await expect(page.getByText('Identifying fish…')).toBeVisible();
  const canceled = page.waitForEvent('requestfailed', { predicate: request => request.url().endsWith('/fish-identification') });
  await page.getByRole('button', { name: 'Map', exact: true }).click();
  await canceled;
  release();
  await page.getByRole('button', { name: 'Fish ID', exact: true }).click();
  await expect(page.getByLabel('Choose photo')).toBeVisible();
  await expect(page.getByText('Northern pike')).toHaveCount(0);
});

test('Fish ID cancels an old upload when the photo changes', async ({ page }) => {
  let release!: () => void;
  const heldResponse = new Promise<void>(resolve => { release = resolve; });
  let uploads = 0;
  await page.route(endpoint, async route => {
    if (++uploads === 1) {
      await heldResponse;
      await route.fulfill({ json: candidates }).catch(() => {});
      return;
    }
    await route.fulfill({ json: { fish: [] } });
  });
  await openFishId(page);
  await page.getByLabel('Choose photo').setInputFiles(png);
  const firstPhoto = await page.getByRole('img', { name: 'Selected fish photo' }).getAttribute('src');
  const requested = page.waitForRequest(endpoint);
  const identify = page.getByRole('button', { name: 'Identify fish', exact: true });
  await identify.click();
  await requested;
  const status = page.locator('#fish-id-status');
  await expect(status).toBeFocused();
  const canceled = page.waitForEvent('requestfailed', { predicate: request => request.url().endsWith('/fish-identification') });
  await page.getByLabel('Change photo').setInputFiles({ ...png, name: 'new-fish.png' });
  await canceled;
  release();
  await expect(page.getByRole('img', { name: 'Selected fish photo' })).not.toHaveAttribute('src', firstPhoto!);
  await expect(identify).toBeEnabled();
  await identify.click();
  await expect(page.getByText(/No fish detected/)).toBeVisible();
  await expect(page.getByText('Northern pike')).toHaveCount(0);
  expect(uploads).toBe(2);
});

test('default preview leaves photo recognition disabled and the guide usable', async ({ page }) => {
  await page.route('https://tile.openstreetmap.org/**', route => route.abort());
  await page.goto(hostedPreview);
  await openDesktopView(page, 'Fish ID');
  await page.getByLabel('Choose photo').setInputFiles(png);
  await expect(page.getByRole('img', { name: 'Selected fish photo' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Identify fish', exact: true })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Chinook Salmon (King)' })).toBeVisible();
});

test('hosted Preview asks for an invite code and only sends photos after pressing Identify fish', async ({ page }) => {
  const invite = '01234';
  const wrongInvite = 'Pêche +1';
  const bearerFor = (code: string) => 'Bearer ' + createHash('sha256').update(code).digest('hex');
  let uploads = 0;
  await page.route('https://tile.openstreetmap.org/**', route => route.abort());
  await page.route(endpoint + '/availability', route => route.fulfill({
    json: { enabled: true, accessCodeRequired: true },
  }));
  await page.route(endpoint, route => {
    uploads++;
    const bearer = route.request().headers().authorization;
    if (uploads === 1) {
      expect(bearer).toBe(bearerFor(wrongInvite));
      return route.fulfill({ status: 403 });
    }
    expect(bearer).toBe(bearerFor(invite));
    return route.fulfill({ json: candidates });
  });
  await page.goto(hostedPreview);
  await openDesktopView(page, 'Fish ID');
  await expect(page.getByRole('heading', { name: 'Identify from a photo' })).toBeVisible();
  await page.getByLabel('Choose photo').setInputFiles(png);
  const code = page.getByLabel('Fish ID invite code');
  const identify = page.getByRole('button', { name: 'Identify fish', exact: true });
  await expect(code).toHaveAttribute('type', 'password');
  await identify.click();
  await expect(page.getByText('Enter your Fish ID invite code.')).toBeVisible();
  expect(uploads).toBe(0);

  await code.fill(wrongInvite);
  await identify.click();
  await expect(page.getByText('That Fish ID invite code was not accepted.')).toBeVisible();
  await expect(code).toBeFocused();
  await code.fill(invite);
  await identify.click();
  await expect(page.getByText('Northern pike')).toBeVisible();
  expect(uploads).toBe(2);
  expect(await page.evaluate(value => JSON.stringify([localStorage, sessionStorage]).includes(value), invite)).toBe(false);

  await openDesktopView(page, 'Map');
  await openDesktopView(page, 'Fish ID');
  await expect(page.getByRole('heading', { name: 'Identify from a photo' })).toBeVisible();
  await page.getByLabel('Choose photo').setInputFiles(png);
  await expect(code).toHaveValue('');
});

test('hosted Preview validates a local photo chosen before availability completes', async ({ page }) => {
  let release!: () => void;
  const heldAvailability = new Promise<void>(resolve => { release = resolve; });
  let uploads = 0;
  await page.route('https://tile.openstreetmap.org/**', route => route.abort());
  await page.route(endpoint + '/availability', async route => {
    await heldAvailability;
    await route.fulfill({ json: { enabled: true, accessCodeRequired: true } });
  });
  await page.route(endpoint, route => {
    uploads++;
    return route.fulfill({ json: candidates });
  });
  await page.goto(hostedPreview);
  await openDesktopView(page, 'Fish ID');
  try {
    await page.getByLabel('Choose photo').setInputFiles({ ...png, name: 'local.gif', mimeType: 'image/gif' });
    await expect(page.getByRole('img', { name: 'Selected fish photo' })).toBeVisible();
  } finally {
    release();
  }
  await page.getByRole('button', { name: 'Identify fish', exact: true }).click();
  await expect(page.getByText('Choose a readable JPEG, PNG, or WebP photo.')).toBeVisible();
  expect(uploads).toBe(0);
  await expect(page.getByRole('img', { name: 'Selected fish photo' })).toBeVisible();
});

test('Stable never probes hosted Fish ID availability', async ({ page }) => {
  let probes = 0;
  await page.route('https://tile.openstreetmap.org/**', route => route.abort());
  await page.route(endpoint + '/availability', route => {
    probes++;
    return route.fulfill({ json: { enabled: true, accessCodeRequired: true } });
  });
  await page.goto(stable);
  await openDesktopView(page, 'Fish ID');
  await page.getByLabel('Choose photo').setInputFiles(png);
  await expect(page.getByRole('img', { name: 'Selected fish photo' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Identify fish', exact: true })).toHaveCount(0);
  expect(probes).toBe(0);
});
