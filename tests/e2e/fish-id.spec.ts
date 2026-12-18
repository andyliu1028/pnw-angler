import { createHash } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import wdfwCatalog from '../fixtures/fish-id-guide.json';

const localPreview = process.env.PREVIEW_API_TEST_URL || 'http://127.0.0.1:4175/preview/';
const hostedPreview = process.env.PREVIEW_URL || 'http://127.0.0.1:4174/preview/';
const stable = process.env.STABLE_TEST_URL || 'http://127.0.0.1:4176/';
const endpoint = '**/api/v1/fish-identification';
const guideEndpoint = /\/api\/v1\/fish-identification\?guide=4$/;
const guideImageEndpoint = /\/api\/v1\/fish-identification\?image=[a-f0-9]{64}\.png$/;
const png = {
  name: 'fish.png',
  mimeType: 'image/png',
  buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGPQyvQGAAGfAN9gsX0ZAAAAAElFTkSuQmCC', 'base64'),
};
const candidates = {
  fish: [
    { matches: [
      { commonName: 'Northern pike', scientificName: 'Esox lucius', confidence: 0.84 },
      { commonName: 'Chain pickerel', scientificName: 'Esox niger', confidence: 0.32 },
    ] },
    { matches: [
      { commonName: '<img src=x>', scientificName: 'Esox masquinongy', confidence: 0.71 },
      { commonName: 'Black rockfish', scientificName: 'Sebastes melanops', confidence: 0.94 },
    ] },
  ],
};

const rockfishImage = {
  url: 'https://upload.wikimedia.org/wikipedia/commons/a/ab/Example.jpg',
  sourceUrl: 'https://commons.wikimedia.org/wiki/File:Example.jpg',
  credit: 'Test author · Public domain',
};
const guidePhoto = (key: string, alt: string, sourceUrl: string, credit = 'Photo by WDFW') => ({
  asset: key.repeat(64) + '.png',
  alt,
  sourceUrl,
  credit,
});
const guide = [
  {
    commonName: 'Black rockfish',
    scientificName: 'sebastes melanops',
    traits: 'Rockfish markings from the server',
    image: rockfishImage,
    sourceUrl: 'https://wdfw.wa.gov/species-habitats/species/sebastes-melanops',
  },
  {
    commonName: 'Coho salmon',
    scientificName: 'Oncorhynchus kisutch',
    traits: 'Salmon markings from the server',
    sourceUrl: 'https://wdfw.wa.gov/species-habitats/species/oncorhynchus-kisutch',
    photos: [guidePhoto('a', 'Coho salmon', 'https://wdfw.wa.gov/species-habitats/species/oncorhynchus-kisutch')],
  },
  {
    commonName: 'Lingcod',
    scientificName: 'Ophiodon elongatus',
    traits: 'Lingcod markings from the server',
    sourceUrl: 'https://wdfw.wa.gov/species-habitats/species/ophiodon-elongatus',
    photos: [guidePhoto('b', 'Lingcod', 'https://wdfw.wa.gov/species-habitats/species/ophiodon-elongatus')],
  },
];

async function mockUploads(page: Page, upload: Parameters<Page['route']>[1]) {
  await page.route(guideEndpoint, route => route.fulfill({ json: guide }));
  await page.route(guideImageEndpoint, route => route.fulfill({ contentType: png.mimeType, body: png.buffer }));
  await page.route(endpoint, upload);
}

async function openFishId(page: Page) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('https://tile.openstreetmap.org/**', route => route.abort());
  await page.goto(localPreview, { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Fish ID', exact: true }).click();
}

async function selectGuideSpecies(page: Page, name: string) {
  await page.getByRole('button', { name: 'Salmon', exact: true }).click();
  await page.getByRole('group', { name: 'Salmon species' }).getByRole('button', { name, exact: true }).click();
}

async function openDesktopView(page: Page, name: string) {
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await page.getByRole('navigation', { name: 'Menu', exact: true })
    .getByRole('button', { name, exact: true }).click();
}

test('Fish ID previews locally, sends only on request and uses one guide for matches and manual browsing', async ({ page }) => {
  let uploads = 0;
  await mockUploads(page, async route => {
    uploads++;
    expect(route.request().method()).toBe('POST');
    expect(route.request().headers()['content-type']).toBe(png.mimeType);
    expect(route.request().postDataBuffer()).toEqual(png.buffer);
    await route.fulfill({ json: candidates });
  });
  await openFishId(page);
  const identify = page.getByRole('button', { name: 'Identify fish', exact: true });
  await expect(identify).toBeDisabled();
  await expect(page.getByRole('heading', { name: 'Possible matches' })).toHaveCount(0);
  await expect(page.getByRole('group', { name: 'Species categories' })).toBeHidden();
  await page.getByLabel('Choose photo').setInputFiles(png);
  await expect(page.getByRole('img', { name: 'Selected fish photo' })).toBeVisible();
  await expect(page.getByText(/sends the original photo and any embedded metadata/)).toBeVisible();
  expect(uploads).toBe(0);
  await identify.click();
  const results = page.locator('#fish-id-results');
  await expect(results).toContainText('Northern pike');
  await expect(results).not.toContainText(/Chinook|Coho|Pink/);
  await expect(results).toContainText('Esox lucius');
  await expect(results).toContainText('94% confidence');
  await expect(results.getByRole('heading', { name: 'Fish 2' })).toBeVisible();
  await expect(results.getByText('<img src=x>')).toBeVisible();
  await expect(results.locator('img')).toHaveCount(0);
  const top = page.locator('#fish-id-guide-profile');
  await expect(top.getByRole('heading', { name: 'Black rockfish' })).toBeVisible();
  await expect(top).toContainText('Rockfish markings from the server');
  await expect(top.getByRole('img')).toHaveCount(0);
  await expect(top.getByRole('link', { name: rockfishImage.credit })).toHaveCount(0);
  await expect(top.getByRole('link', { name: 'WDFW identification reference' })).toHaveAttribute('href', guide[0].sourceUrl);
  const panel = page.locator('#fish-id-guide');
  await expect(panel).toHaveJSProperty('open', true);
  await expect(page.getByRole('heading', { name: 'WDFW match guide' })).toHaveCount(0);
  const guideShortcuts = page.getByRole('group', { name: 'Species categories' }).getByRole('button');
  await expect(guideShortcuts).toHaveText(['Salmon', 'Rockfish', 'Trout', 'Other']);
  await guideShortcuts.getByText('Salmon', { exact: true }).click();
  const salmon = page.getByRole('group', { name: 'Salmon species' });
  await expect(salmon.getByRole('button')).toHaveText(['Coho salmon']);
  await salmon.getByRole('button', { name: 'Coho salmon', exact: true }).click();
  await expect(page.locator('#fish-id-guide-profile')).toContainText('Salmon markings from the server');
  await guideShortcuts.getByText('Rockfish', { exact: true }).click();
  const rockfish = page.getByRole('group', { name: 'Rockfish species' });
  await expect(rockfish.getByRole('button')).toHaveText(['Black rockfish']);
  await rockfish.getByRole('button', { name: 'Black rockfish', exact: true }).click();
  const manual = page.locator('#fish-id-guide-profile');
  await expect(manual).toContainText('Rockfish markings from the server');
  await expect(manual.getByRole('img')).toHaveCount(0);
  await guideShortcuts.getByText('Other', { exact: true }).click();
  const other = page.getByRole('group', { name: 'Other species' }).getByRole('button');
  await expect(other).toHaveText(['Lingcod']);
  await other.click();
  await expect(manual).toContainText('Lingcod markings from the server');
  const lingcod = manual.getByRole('img', { name: 'Lingcod' });
  await lingcod.scrollIntoViewIfNeeded();
  await expect(lingcod).toHaveAttribute('src', /^blob:/);
  await expect.poll(() => lingcod.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBeGreaterThan(0);
  await expect(manual.getByRole('link', { name: 'Photo by WDFW' })).toHaveAttribute('href', guide[2].sourceUrl);
  await selectGuideSpecies(page, 'Coho salmon');
  await expect(page.locator('#fish-id-guide-profile')).toContainText('Salmon markings from the server');
  await expect(salmon.getByRole('button', { name: 'Coho salmon' })).toBeFocused();
  await expect(salmon.getByRole('button', { name: 'Coho salmon' })).toHaveAttribute('aria-current', 'true');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(top.getByRole('heading', { name: 'Coho salmon' })).toBeVisible();
  const rockfishMatch = results.getByRole('button', { name: /Black rockfish/ });
  await rockfishMatch.click();
  await expect(top.getByRole('heading', { name: 'Black rockfish' })).toBeVisible();
  await guideShortcuts.getByText('Other', { exact: true }).click();
  await expect(top.getByRole('heading', { name: 'Black rockfish' })).toBeVisible();
  await panel.locator('summary').click();
  await expect(panel).toHaveJSProperty('open', false);
  await rockfishMatch.click();
  await expect(panel).toHaveJSProperty('open', true);
  await expect(rockfish.getByRole('button', { name: 'Black rockfish' })).toHaveAttribute('aria-current', 'true');
  await expect(top.getByRole('heading', { name: 'Black rockfish' })).toBeVisible();
  expect(uploads).toBe(1);
});

test('Fish ID scrolls the species row and selects an offscreen species', async ({ page }) => {
  await page.route(guideEndpoint, route => route.fulfill({ json: wdfwCatalog }));
  await openFishId(page);
  await page.setViewportSize({ width: 320, height: 700 });
  await page.getByText('WDFW species guide', { exact: true }).click();
  const categories = page.getByRole('group', { name: 'Species categories' });
  await expect.poll(() => categories.evaluate(element => element.scrollWidth - element.clientWidth)).toBe(0);
  await expect(categories).toHaveCSS('scrollbar-width', 'none');
  const category = categories.getByRole('button', { name: 'Salmon', exact: true });
  await category.click();
  await expect(category).toHaveAttribute('aria-pressed', 'true');
  const row = page.getByRole('group', { name: 'Salmon species' });
  await expect(row).toHaveCSS('scrollbar-width', 'auto');
  const species = wdfwCatalog.filter(entry => /\bsalmon\b/i.test(entry.commonName));
  await expect(row.getByRole('button')).toHaveText(species.map(entry => entry.commonName));
  const lastSpecies = row.getByRole('button').last();
  expect(await row.evaluate(element => element.scrollWidth)).toBeGreaterThan(await row.evaluate(element => element.clientWidth));
  await row.evaluate(element => { element.scrollLeft = element.scrollWidth; });
  await expect.poll(() => row.evaluate(element => element.scrollLeft)).toBeGreaterThan(0);
  await lastSpecies.click();
  await expect(lastSpecies).toBeFocused();
  await expect(lastSpecies).toHaveAttribute('aria-current', 'true');
  await expect(page.locator('#fish-id-guide-profile').getByRole('heading', { name: species.at(-1)!.commonName })).toBeVisible();
  await expect.poll(() => row.evaluate(element => element.scrollLeft)).toBeGreaterThan(0);
  await row.evaluate(element => { element.scrollLeft = 0; });
  await expect.poll(() => row.evaluate(element => element.scrollLeft)).toBe(0);
});

test('Fish ID ranks three matches per fish and follows the selected match in the guide', async ({ page }) => {
  let releaseGuide!: () => void;
  const heldGuide = new Promise<void>(resolve => { releaseGuide = resolve; });
  let uploads = 0;
  await page.route(guideEndpoint, async route => {
    await heldGuide;
    await route.fulfill({ json: guide });
  });
  await page.route(guideImageEndpoint, route => route.fulfill({ contentType: png.mimeType, body: png.buffer }));
  await page.route(endpoint, route => {
    uploads++;
    return route.fulfill({ json: { fish: [
      { matches: [
        { commonName: 'Chain pickerel', scientificName: 'Esox niger', confidence: 0.32 },
        { commonName: 'Northern pike', scientificName: 'Esox lucius', confidence: 0.84 },
        { commonName: 'Coho salmon', scientificName: 'Oncorhynchus kisutch', confidence: 0.84 },
        { commonName: 'Black rockfish', scientificName: 'Sebastes melanops', confidence: 0.94 },
      ] },
      { matches: [
        { commonName: 'Pacific cod', scientificName: 'Gadus macrocephalus', confidence: 0.46 },
        { commonName: 'Lingcod', scientificName: 'Ophiodon elongatus', confidence: 0.9 },
      ] },
    ] } });
  });

  try {
    await openFishId(page);
    await page.getByLabel('Choose photo').setInputFiles(png);
    await page.getByRole('button', { name: 'Identify fish', exact: true }).click();
    const results = page.locator('#fish-id-results');
    const profile = page.locator('#fish-id-guide-profile');
    const choices = results.getByRole('button');
    await expect(choices).toHaveCount(5);
    await expect(choices).toHaveText([/Black rockfish/, /Northern pike/, /Coho salmon/, /Lingcod/, /Pacific cod/]);
    await expect(results.getByText('Chain pickerel')).toHaveCount(0);
    const best = results.locator('.fish-match-best');
    await expect(best).toHaveText([/Black rockfish.*Top match/s, /Lingcod.*Top match/s]);
    await expect(results.getByText('Top match', { exact: true })).toHaveCount(2);
    await expect(choices.nth(0)).toHaveAttribute('aria-pressed', 'true');
    await expect(choices.nth(3)).toHaveAttribute('aria-pressed', 'false');
    await expect(results.getByText('Selected', { exact: true })).toHaveCount(0);
    await expect(profile).toContainText('Loading species guide');

    const coho = choices.nth(2);
    await coho.focus();
    await coho.press('Enter');
    await expect(coho).toBeFocused();
    await expect(coho).toHaveAttribute('aria-pressed', 'true');
    await expect(choices.nth(0)).toHaveAttribute('aria-pressed', 'false');
    await expect(results.getByText('Selected', { exact: true })).toHaveCount(0);
    await expect(best).toHaveText([/Black rockfish.*Top match/s, /Lingcod.*Top match/s]);
    releaseGuide();
    await expect(profile.getByRole('heading', { name: 'Coho salmon' })).toBeVisible();
    await expect(profile).toContainText('Salmon markings from the server');

    await choices.nth(1).click();
    await expect(profile.getByRole('link', { name: 'Browse WDFW species' })).toBeVisible();
    await expect(profile.getByRole('heading', { name: 'Coho salmon' })).toHaveCount(0);
    await choices.nth(3).click();
    await expect(profile.getByRole('heading', { name: 'Lingcod' })).toBeVisible();
    expect(uploads).toBe(1);

    await page.getByLabel('Change photo').setInputFiles(png);
    await expect(choices).toHaveCount(0);
    await expect(profile).toBeEmpty();
    await page.getByRole('button', { name: 'Identify fish', exact: true }).click();
    await expect(choices.nth(0)).toHaveAttribute('aria-pressed', 'true');
    expect(uploads).toBe(2);
  } finally {
    releaseGuide();
  }
});

test('WDFW cards show the salmon anatomy views and the primary rockfish chart', async ({ page }) => {
  const labels = ['Full body', 'Jaw', 'Tail'];
  const coho = wdfwCatalog.find(entry => entry.commonName === 'Coho Salmon')!;
  const copper = wdfwCatalog.find(entry => entry.commonName === 'Copper Rockfish')!;
  const cohoPhotos = (['body', 'jaw', 'tail'] as const).map((view, i) => ({
    ...guidePhoto('cde'[i], 'Coho Salmon ' + labels[i].toLowerCase(), coho.sourceUrl),
    label: labels[i],
    notes: coho.salmonCard![view],
  }));
  const cards = [
    { ...coho, photos: cohoPhotos },
    { ...copper, photos: [guidePhoto('f', 'Copper Rockfish', copper.sourceUrl)] },
  ];
  await page.route(guideEndpoint, route => route.fulfill({ json: cards }));
  await page.route(guideImageEndpoint, route => route.fulfill({ contentType: png.mimeType, body: png.buffer }));
  await openFishId(page);
  await page.getByText('WDFW species guide', { exact: true }).click();
  await page.getByRole('button', { name: 'Salmon', exact: true }).click();
  await page.getByRole('group', { name: 'Salmon species' }).getByRole('button', { name: 'Coho Salmon', exact: true }).click();
  const profile = page.locator('#fish-id-guide-profile');
  await expect(profile.locator('figcaption strong')).toHaveText(labels);
  for (const label of labels) {
    const photo = profile.getByRole('img', { name: 'Coho Salmon ' + label.toLowerCase(), exact: true });
    await photo.scrollIntoViewIfNeeded();
    await expect.poll(() => photo.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBeGreaterThan(0);
  }
  await expect(profile.getByText('Marine phase', { exact: true })).toBeVisible();
  await expect(profile).toContainText(coho.salmonCard!.jaw);
  await expect(profile.getByRole('link', { name: 'Jaw and tail ID card' })).toHaveAttribute('href', /pacific-salmon-id-card-2024-4\.pdf#page=2$/);

  await page.getByRole('button', { name: 'Rockfish', exact: true }).click();
  await page.getByRole('group', { name: 'Rockfish species' }).getByRole('button', { name: 'Copper Rockfish', exact: true }).click();
  const rockfish = profile.getByRole('img', { name: 'Copper Rockfish', exact: true });
  await rockfish.scrollIntoViewIfNeeded();
  await expect.poll(() => rockfish.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBeGreaterThan(0);
  await expect(profile).toContainText('rear two-thirds of the lateral line');
  await expect(profile.getByRole('link', { name: 'WDFW Rockfish ID card' })).toHaveAttribute('href', /rockfish-id-chart-2025\.pdf#page=2$/);
  await expect(profile).toContainText('Photo by WDFW');
  const notice = profile.locator('.guide-notice');
  await expect(notice.locator('p')).toBeHidden();
  await notice.getByText('WDFW source notice', { exact: true }).click();
  await expect(notice.locator('p')).toBeVisible();
  await expect(notice).toContainText('The accuracy of the reproduction cannot be guaranteed by WDFW.');
});

test('Rainbow trout match and Trout category show the WDFW reference', async ({ page }) => {
  const rainbow = {
    commonName: 'Rainbow trout',
    scientificName: 'Oncorhynchus mykiss',
    traits: 'Look for a reddish side stripe and dark spots.',
    sourceUrl: 'https://wdfw.wa.gov/species-habitats/species/oncorhynchus-mykiss',
    photos: [guidePhoto('0', 'Rainbow trout', 'https://wdfw.wa.gov/species-habitats/species/oncorhynchus-mykiss', 'Illustration by Duane Raver · WDFW')],
  };
  await mockUploads(page, route => route.fulfill({
    json: { fish: [{ matches: [{ commonName: rainbow.commonName, scientificName: rainbow.scientificName, confidence: 0.96 }] }] },
  }));
  await page.route(guideEndpoint, route => route.fulfill({ json: [rainbow] }));
  await openFishId(page);
  await page.getByLabel('Choose photo').setInputFiles(png);
  await page.getByRole('button', { name: 'Identify fish', exact: true }).click();
  const profile = page.locator('#fish-id-guide-profile');
  const illustration = profile.getByRole('img', { name: rainbow.commonName });
  await illustration.scrollIntoViewIfNeeded();
  await expect(illustration).toHaveAttribute('src', /^blob:/);
  await expect.poll(() => illustration.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBeGreaterThan(0);
  await expect(profile.getByRole('link', { name: 'Illustration by Duane Raver · WDFW' })).toHaveAttribute('href', rainbow.sourceUrl);
  await expect(profile).toContainText(rainbow.traits);
  await expect(profile.locator('.guide-notice p')).toBeHidden();
  await expect(profile.getByText('WDFW source notice', { exact: true })).toBeVisible();

  await expect(page.locator('#fish-id-guide')).toHaveJSProperty('open', true);
  await page.getByRole('button', { name: 'Trout', exact: true }).click();
  await page.getByRole('group', { name: 'Trout species' }).getByRole('button', { name: 'Rainbow trout' }).click();
  await expect(page.locator('#fish-id-guide-profile').getByRole('heading', { name: 'Rainbow trout' })).toBeVisible();
});

test('Fish ID cancels an old guide image and keeps the reference when an image is missing', async ({ page }) => {
  let release!: () => void;
  const heldImage = new Promise<void>(resolve => { release = resolve; });
  const previousAsset = guide[1].photos![0].asset;
  await page.route(guideEndpoint, route => route.fulfill({ json: guide }));
  await page.route(guideImageEndpoint, async route => {
    if (new URL(route.request().url()).searchParams.get('image') === previousAsset) {
      await heldImage;
      await route.fulfill({ contentType: png.mimeType, body: png.buffer }).catch(() => {});
      return;
    }
    await route.fulfill({ status: 404 });
  });
  try {
    await openFishId(page);
    await page.getByText('WDFW species guide', { exact: true }).click();
    const requested = page.waitForRequest(request => request.url().endsWith('?image=' + previousAsset));
    await selectGuideSpecies(page, 'Coho salmon');
    await requested;
    const canceled = page.waitForEvent('requestfailed', { predicate: request => request.url().endsWith('?image=' + previousAsset) });
    await page.getByRole('button', { name: 'Other', exact: true }).click();
    await page.getByRole('group', { name: 'Other species' }).getByRole('button', { name: 'Lingcod', exact: true }).click();
    await canceled;
    release();
    const profile = page.locator('#fish-id-guide-profile');
    await expect(profile.getByRole('heading', { name: 'Lingcod' })).toBeVisible();
    await expect(profile.getByText('Image unavailable.', { exact: true })).toBeVisible();
    await expect(profile).toContainText('Lingcod markings from the server');
    await expect(profile.getByRole('link', { name: 'Photo by WDFW' })).toHaveAttribute('href', guide[2].sourceUrl);
    await expect(profile.getByRole('img')).toHaveCount(0);
  } finally {
    release();
  }
});

test('Fish ID keeps the guide available on empty results and retries provider failures', async ({ page }) => {
  let uploads = 0;
  await mockUploads(page, route => ++uploads === 1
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
  await page.getByText('WDFW species guide', { exact: true }).click();
  await selectGuideSpecies(page, 'Coho salmon');
  await expect(page.getByRole('heading', { name: 'Coho salmon' })).toBeVisible();
});

test('Fish ID clears pending work when leaving for Map', async ({ page }) => {
  let release!: () => void;
  const heldResponse = new Promise<void>(resolve => { release = resolve; });
  await mockUploads(page, async route => {
    await heldResponse;
    await route.fulfill({ json: candidates }).catch(() => {});
  });
  await openFishId(page);
  await page.getByLabel('Choose photo').setInputFiles(png);
  const requested = page.waitForRequest(request => request.url().endsWith('/fish-identification') && request.method() === 'POST');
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

test('Fish ID expands recent identifications inline after navigation without another upload', async ({ page }) => {
  let uploads = 0;
  let release!: () => void;
  const secondResult = new Promise<void>(resolve => { release = resolve; });
  await mockUploads(page, async route => {
    if (++uploads === 1) return route.fulfill({ json: candidates });
    await secondResult;
    await route.fulfill({ json: { fish: [] } });
  });
  await openFishId(page);
  const identify = page.getByRole('button', { name: 'Identify fish', exact: true });
  const history = page.locator('#fish-id-recent');
  const earlier = history.locator('button[aria-expanded]').filter({ hasText: 'Black rockfish' });
  await page.getByLabel('Choose photo').setInputFiles(png);
  await identify.click();
  const pike = page.locator('#fish-id-results').getByRole('button', { name: /Northern pike/i });
  await pike.click();
  await expect(identify).toBeDisabled();
  await page.getByLabel('Change photo').setInputFiles({ ...png, name: 'second.png' });
  await expect(identify).toBeEnabled();
  await identify.click();
  try {
    await earlier.focus();
  } finally {
    release();
  }
  await expect(page.locator('#fish-id-status')).toContainText('No fish detected');
  await expect(earlier).toBeFocused();

  await page.getByRole('button', { name: 'Map', exact: true }).click();
  await page.getByRole('button', { name: 'Fish ID', exact: true }).click();
  await expect(page.locator('#fish-id-status')).toContainText('No fish detected');
  const latest = history.getByRole('button', { name: /No matches/ });
  const earlierDetails = page.locator('#' + await earlier.getAttribute('aria-controls'));
  await expect(latest).toHaveAttribute('aria-expanded', 'true');
  await expect(earlier).toHaveAttribute('aria-expanded', 'false');
  await earlier.click();
  await expect(latest).toHaveAttribute('aria-expanded', 'false');
  await expect(earlier).toHaveAttribute('aria-expanded', 'true');
  await expect(earlierDetails.getByRole('button', { name: /Northern pike/i })).toHaveAttribute('aria-pressed', 'true');
  await expect(earlierDetails.getByRole('img', { name: 'Selected fish photo' })).toBeVisible();
  await expect(earlier.locator('.expand-chevron')).toHaveCSS('transform', 'matrix(-1, 0, 0, -1, 0, 0)');
  await expect(identify).toBeDisabled();
  await earlier.click();
  await expect(earlierDetails).toBeHidden();
  await expect(earlier.locator('.expand-chevron')).toHaveCSS('transform', 'none');
  await expect(identify).toBeDisabled();
  await earlier.click();
  await expect(earlierDetails).toBeVisible();
  await expect(identify).toBeDisabled();

  await page.getByRole('button', { name: 'Catch', exact: true }).click();
  await page.getByRole('button', { name: 'Fish ID', exact: true }).click();
  await expect(pike).toHaveAttribute('aria-pressed', 'true');
  await expect(identify).toBeDisabled();
  await page.getByLabel('Change photo').setInputFiles({ ...png, name: 'third.png' });
  await expect(identify).toBeEnabled();
  expect(uploads).toBe(2);

  await expect.poll(() => page.evaluate(() =>
    Object.keys(localStorage).filter(key => key.startsWith('pnw-angler.fish-id-history.v1:'))
      .map(key => JSON.parse(localStorage.getItem(key) ?? '{}'))
      .filter(entry => entry.thumbnail?.startsWith('data:image/jpeg;base64,')).length,
  )).toBe(2);
  await page.reload();
  await page.getByRole('button', { name: 'Fish ID', exact: true }).click();
  await expect(history.locator('button[aria-expanded]')).toHaveCount(2);
  await expect(latest).toHaveAttribute('aria-expanded', 'true');
  await earlier.click();
  await expect(pike).toHaveAttribute('aria-pressed', 'true');
  await expect(earlierDetails.getByRole('img', { name: 'Selected fish photo' })).toHaveAttribute('src', /^data:image\/jpeg;base64,/);
  await expect(identify).toBeDisabled();
  expect(uploads).toBe(2);
});

test('Fish ID keeps the newest 50 saved results and reveals five at a time', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('https://tile.openstreetmap.org/**', route => route.abort());
  await mockUploads(page, route => route.fulfill({ json: candidates }));
  await page.goto(localPreview, { waitUntil: 'domcontentloaded' });
  const prefix = 'pnw-angler.fish-id-history.v1:dev:';
  await page.evaluate(keyPrefix => {
    const day = Date.now() - 24 * 60 * 60 * 1000;
    for (let index = 1; index <= 50; index++) {
      localStorage.setItem(keyPrefix + crypto.randomUUID(), JSON.stringify({
        date: day + index * 1000,
        matches: [[{ commonName: 'Saved fish ' + index, scientificName: 'Esox lucius', confidence: 0.9 }]],
        selected: [0, 0],
      }));
    }
  }, prefix);
  await page.getByRole('button', { name: 'Fish ID', exact: true }).click();
  const history = page.locator('#fish-id-recent');
  const items = history.locator('button[aria-expanded]');
  const showMore = history.getByRole('button', { name: 'Show more', exact: true });
  await expect(items).toHaveCount(5);
  await expect(items.first()).toContainText('Saved fish 50');
  await expect(items.last()).toContainText('Saved fish 46');
  await showMore.click();
  await expect(items).toHaveCount(10);
  await expect(items.nth(5)).toBeFocused();
  await expect(items.last()).toContainText('Saved fish 41');

  await page.getByLabel('Change photo').setInputFiles(png);
  await page.getByRole('button', { name: 'Identify fish', exact: true }).click();
  await expect(items.first()).toContainText('Black rockfish');
  await expect.poll(() => page.evaluate(keyPrefix =>
    Object.keys(localStorage).filter(key => key.startsWith(keyPrefix))
      .map(key => JSON.parse(localStorage.getItem(key) ?? '{}').matches[0][0].commonName), prefix))
    .not.toContain('Saved fish 1');
  expect(await page.evaluate(keyPrefix =>
    Object.keys(localStorage).filter(key => key.startsWith(keyPrefix)).length, prefix)).toBe(50);

  while (await showMore.count()) await showMore.click();
  await expect(items).toHaveCount(50);
  await expect(items.last()).toContainText('Saved fish 2');
});

test('Fish ID cancels an old upload when the photo changes', async ({ page }) => {
  let release!: () => void;
  const heldResponse = new Promise<void>(resolve => { release = resolve; });
  let uploads = 0;
  await mockUploads(page, async route => {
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
  const requested = page.waitForRequest(request => request.url().endsWith('/fish-identification') && request.method() === 'POST');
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

const available = { enabled: true, accessCodeRequired: true };

function inviteDialog(page: Page) {
  return page.getByRole('dialog', { name: 'Enter your Fish ID invite code' });
}

async function enterInvite(page: Page, invite: string) {
  await inviteDialog(page).getByLabel('Fish ID invite code').fill(invite);
  await inviteDialog(page).getByRole('button', { name: 'Continue', exact: true }).click();
}

test('hosted Preview keeps photo controls disabled when verification fails or is canceled', async ({ page }) => {
  let uploads = 0;
  await page.route('https://tile.openstreetmap.org/**', route => route.abort());
  let releaseCheck!: () => void;
  const pendingCheck = new Promise<void>(resolve => { releaseCheck = resolve; });
  await page.route(endpoint + '/availability', async route => {
    if (route.request().method() === 'POST') await pendingCheck;
    return route.fulfill({ status: 503 });
  });
  await mockUploads(page, route => {
    uploads++;
    return route.fulfill({ json: candidates });
  });
  await page.goto(hostedPreview, { waitUntil: 'domcontentloaded' });
  await openDesktopView(page, 'Fish ID');
  const modal = inviteDialog(page);
  await expect(modal.getByLabel('Fish ID invite code')).toBeFocused();
  const submit = modal.getByRole('button', { name: 'Continue', exact: true });
  await expect(submit).toBeEnabled();
  await submit.click();
  await expect(modal.getByRole('status')).toHaveText('Enter your Fish ID invite code.');
  await enterInvite(page, '01234');
  await expect(modal.getByRole('status')).toHaveText('Checking invite code…');
  await expect(submit).toBeEnabled();
  await expect(page.locator('#fish-id-input')).toBeDisabled();
  await expect(page.locator('#fish-id-submit')).toBeDisabled();
  releaseCheck();
  await expect(modal.getByText('Fish ID is unavailable. Please try again later.')).toBeVisible();
  await expect(submit).toBeEnabled();
  await modal.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(modal).toBeHidden();
  await page.getByRole('button', { name: 'Enter invite code', exact: true }).click();
  await expect(page.locator('#fish-id-entry-code')).toHaveValue('');
  await page.keyboard.press('Escape');
  await expect(modal).toBeHidden();
  await expect(page.locator('#fish-id-input')).toBeDisabled();
  await expect(page.locator('#fish-id-submit')).toBeDisabled();
  expect(uploads).toBe(0);
});

for (const [channel, channelUrl] of [['Preview', hostedPreview], ['Stable', stable]]) {
  test(`${channel} requires a valid invite before enabling photos and submits separate photo authorization`, async ({ page }) => {
    const invite = '01234';
    const wrongInvite = 'Pêche +1';
    const bearerFor = (code: string) => 'Bearer ' + createHash('sha256').update(code).digest('hex');
    let checks = 0;
    let uploads = 0;
    let guideRequests = 0;
    let imageRequests = 0;
    await page.route('https://tile.openstreetmap.org/**', route => route.abort());
    await page.route(endpoint + '/availability', route => {
      if (route.request().method() === 'POST') {
        checks++;
        expect(route.request().postData()).toBeNull();
        const bearer = route.request().headers().authorization;
        if (checks === 1) {
          expect(bearer).toBe(bearerFor(wrongInvite));
          return route.fulfill({ status: 403 });
        }
        expect(bearer).toBe(bearerFor(invite));
      }
      return route.fulfill({ json: available });
    });
    await mockUploads(page, route => {
      uploads++;
      expect(route.request().headers().authorization).toBe(bearerFor(invite));
      if (uploads === 2) return route.fulfill({ status: 403 });
      return route.fulfill({ json: candidates });
    });
    await page.route(guideEndpoint, route => {
      guideRequests++;
      expect(route.request().headers().authorization).toBe(bearerFor(invite));
      return route.fulfill({ json: guide });
    });
    await page.route(guideImageEndpoint, route => {
      imageRequests++;
      expect(route.request().headers().authorization).toBe(bearerFor(invite));
      expect(new URL(route.request().url()).searchParams.get('image')).toBe(guide[1].photos![0].asset);
      return route.fulfill({ contentType: png.mimeType, body: png.buffer });
    });
    await page.goto(channelUrl, { waitUntil: 'domcontentloaded' });
    await openDesktopView(page, 'Fish ID');
    const modal = inviteDialog(page);
    await expect(modal.getByLabel('Fish ID invite code')).toHaveAttribute('type', 'password');
    await enterInvite(page, wrongInvite);
    await expect(modal.getByText('That Fish ID invite code was not accepted.')).toBeVisible();
    await expect(page.locator('#fish-id-input')).toBeDisabled();
    expect(guideRequests).toBe(0);
    expect(imageRequests).toBe(0);
    await enterInvite(page, invite);
    await expect(modal).toBeHidden();
    await expect(page.locator('#fish-id-entry-code')).toHaveValue('');
    expect(uploads).toBe(0);

    await page.getByLabel('Choose photo').setInputFiles(png);
    await page.getByLabel('Change photo').setInputFiles(png);
    await page.getByText('WDFW species guide', { exact: true }).click();
    await selectGuideSpecies(page, 'Coho salmon');
    await expect(page.locator('#fish-id-guide-profile').getByRole('img', { name: 'Coho salmon' })).toHaveAttribute('src', /^blob:/);
    expect(guideRequests).toBe(1);
    expect(imageRequests).toBe(1);
    const identify = page.getByRole('button', { name: 'Identify fish', exact: true });
    await expect(identify).toHaveAccessibleDescription(/sends the original photo and any embedded metadata/);
    expect(uploads).toBe(0);
    await identify.click();
    await expect(page.getByText('Northern pike')).toBeVisible();
    await expect(page.locator('#fish-id-results').getByText('Top match', { exact: true })).toHaveCount(2);
    await expect(page.getByText('Recent identifications', { exact: true })).toBeVisible();
    await page.getByLabel('Change photo').setInputFiles({ ...png, name: 'next-fish.png' });
    await identify.click();
    await expect(modal).toBeVisible();
    await expect(page.locator('#fish-id-input')).toBeDisabled();
    await expect(modal.getByText(/saved Fish ID invite is no longer valid/)).toBeVisible();
    expect(uploads).toBe(2);
    expect(await page.evaluate(token => JSON.stringify([localStorage, sessionStorage]).includes(token), bearerFor(invite).slice(7))).toBe(false);
    await enterInvite(page, invite);
    await expect(modal).toBeHidden();
    await expect(page.locator('#fish-id-recent')).toHaveCount(0);
    await expect(page.locator('#fish-id-results')).toBeEmpty();
  });
}

test('hosted Preview reuses a saved invite and only prompts after the server rejects it', async ({ page }) => {
  let guideStatus = 200;
  let checks = 0;
  await page.route('https://tile.openstreetmap.org/**', route => route.abort());
  await page.route(endpoint + '/availability', route => {
    if (route.request().method() === 'POST') checks++;
    return route.fulfill({ json: available });
  });
  await page.route(guideEndpoint, route => route.fulfill({ status: guideStatus, json: guide }));
  await page.goto(hostedPreview, { waitUntil: 'domcontentloaded' });
  await openDesktopView(page, 'Fish ID');
  await expect(page.locator('#fish-id-input')).toBeDisabled();
  await enterInvite(page, '01234');
  await expect(page.locator('#fish-id-input')).toBeEnabled();

  await page.reload({ waitUntil: 'domcontentloaded' });
  guideStatus = 503;
  await openDesktopView(page, 'Fish ID');
  await expect(page.locator('#fish-id-input')).toBeEnabled();
  await page.getByText('WDFW species guide', { exact: true }).click();
  await expect(page.getByText('The species guide is unavailable.')).toBeVisible();
  await expect(page.locator('#fish-id-entry')).toBeHidden();
  expect(checks).toBe(1);

  guideStatus = 403;
  await openDesktopView(page, 'Map');
  await openDesktopView(page, 'Fish ID');
  await expect(inviteDialog(page).getByText(/saved Fish ID invite is no longer valid/)).toBeVisible();
  await expect(page.locator('#fish-id-input')).toBeDisabled();
  await expect(page.locator('#fish-id-submit')).toBeDisabled();
  expect(await page.evaluate(() => localStorage.getItem('pnw-angler.fish-id-invite'))).toBeNull();
  expect(checks).toBe(1);

  guideStatus = 200;
  await enterInvite(page, '54321');
  await expect(page.locator('#fish-id-input')).toBeEnabled();
  expect(checks).toBe(2);
});

test('hosted Fish ID preserves history focus and clears results when another tab removes the invite', async ({ page, context }) => {
  await page.route('https://tile.openstreetmap.org/**', route => route.abort());
  let delayAvailability = false;
  let release!: () => void;
  const heldAvailability = new Promise<void>(resolve => { release = resolve; });
  await page.route(endpoint + '/availability', async route => {
    if (delayAvailability && route.request().method() === 'GET') await heldAvailability;
    await route.fulfill({ json: available });
  });
  await mockUploads(page, route => route.fulfill({ json: candidates }));
  await page.goto(hostedPreview, { waitUntil: 'domcontentloaded' });
  await openDesktopView(page, 'Fish ID');
  await enterInvite(page, '01234');
  await expect(page.getByLabel('Choose photo')).toBeEnabled();
  await page.getByLabel('Choose photo').setInputFiles(png);
  await page.getByRole('button', { name: 'Identify fish', exact: true }).click();
  const historyEntry = page.locator('#fish-id-recent button[aria-expanded]').first();
  await expect(historyEntry).toBeVisible();

  await openDesktopView(page, 'Map');
  delayAvailability = true;
  try {
    await openDesktopView(page, 'Fish ID');
    await historyEntry.focus();
    release();
    await expect(page.getByLabel('Change photo')).toBeEnabled();
    await expect(historyEntry).toBeFocused();
  } finally {
    release();
  }

  const secondTabUrl = new URL('/fish-id-history-test-tab', hostedPreview).href;
  await context.route(secondTabUrl, route => route.fulfill({ contentType: 'text/html', body: '<title>Second tab</title>' }));
  const secondTab = await context.newPage();
  await secondTab.goto(secondTabUrl);
  await secondTab.evaluate(() => localStorage.removeItem('pnw-angler.fish-id-invite'));
  await expect(inviteDialog(page)).toBeVisible();
  await expect(historyEntry).toHaveCount(0);
  await expect(page.locator('#fish-id-results')).toBeEmpty();
  await expect.poll(() => page.evaluate(() =>
    Object.keys(localStorage).filter(key => key.startsWith('pnw-angler.fish-id-history.v1:')).length
  )).toBe(0);
  await secondTab.close();
});

test('Fish ID links to WDFW when the top match has no catalog entry', async ({ page }) => {
  await mockUploads(page, route => route.fulfill({ json: { fish: candidates.fish.slice(0, 1) } }));
  await openFishId(page);
  await page.getByLabel('Choose photo').setInputFiles(png);
  await page.getByRole('button', { name: 'Identify fish', exact: true }).click();
  await expect(page.locator('#fish-id-results')).toContainText('Northern pike');
  const top = page.locator('#fish-id-guide-profile');
  await expect(top).toContainText('No WDFW guide entry is available for this match.');
  await expect(top.getByRole('link', { name: 'Browse WDFW species' })).toBeVisible();
});

test('hosted Preview disables photo controls until ready and locks them after a service failure', async ({ page }) => {
  let releaseReadiness!: () => void;
  const readiness = new Promise<void>(resolve => { releaseReadiness = resolve; });
  let healthStatus = 503;
  await page.route('https://tile.openstreetmap.org/**', route => route.abort());
  await page.route(endpoint + '/availability', async route => {
    if (route.request().method() === 'POST') return route.fulfill({ json: available });
    await readiness;
    return route.fulfill({ status: healthStatus, json: available });
  });
  await page.route(guideEndpoint, route => route.fulfill({ json: guide }));
  await mockUploads(page, route => route.fulfill({ status: 503 }));
  await page.goto(hostedPreview, { waitUntil: 'domcontentloaded' });
  await openDesktopView(page, 'Fish ID');
  await enterInvite(page, '01234');
  const photoInput = page.locator('#fish-id-input');
  const identify = page.locator('#fish-id-submit');
  const status = page.locator('#fish-id-status');
  try {
    await expect(status).toHaveText('Checking whether photo identification is available…');
    await expect(photoInput).toBeDisabled();
    await expect(identify).toBeDisabled();
  } finally {
    releaseReadiness();
  }
  await expect(status).toContainText('Photo identification is unavailable.');
  await expect(photoInput).toBeDisabled();
  await expect(identify).toBeDisabled();

  healthStatus = 200;
  await openDesktopView(page, 'Map');
  await openDesktopView(page, 'Fish ID');
  await expect(photoInput).toBeEnabled();
  await expect(identify).toBeDisabled();
  await photoInput.setInputFiles(png);
  await identify.click();
  await expect(status).toContainText('Fish identification is unavailable.');
  await expect(photoInput).toBeDisabled();
  await expect(identify).toBeDisabled();
});


test('Fish ID renders successful recognition without randomUUID or writable history storage', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(Crypto.prototype, 'randomUUID', { value: undefined, configurable: true });
    const setItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key, value) {
      if (key.startsWith('pnw-angler.fish-id-history.v1:')) throw new Error('Storage unavailable');
      return setItem.call(this, key, value);
    };
  });
  await mockUploads(page, route => route.fulfill({ json: candidates }));
  await openFishId(page);
  await page.getByLabel('Choose photo').setInputFiles(png);
  await page.getByRole('button', { name: 'Identify fish', exact: true }).click();
  await expect(page.locator('#fish-id-results')).toContainText('Black rockfish');
  await expect(page.locator('#fish-id-status')).toContainText('2 fish detected');
  await expect(page.locator('#fish-id-status')).not.toContainText('unavailable');
});
