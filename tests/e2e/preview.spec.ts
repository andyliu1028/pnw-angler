import { fixtures } from '../../packages/mock-api/fixtures';
import { expect, test, type Page } from '@playwright/test';

const url = process.env.PREVIEW_URL || 'http://127.0.0.1:4174/preview/';
const apiUrl = process.env.PREVIEW_API_TEST_URL || 'http://127.0.0.1:4175/preview/';

async function stubApi(page: Page, syncTimes: Record<string, string> = {}) {
  await page.clock.setFixedTime(new Date('2026-12-16T18:00:00Z'));
  await page.route('**/api/v1/**', route => {
    const request = new URL(route.request().url());
    if (request.pathname === '/api/v1/marine-boundaries.json') return route.continue();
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
  await page.clock.setFixedTime(new Date('2026-12-17T18:00:00Z'));
  // Browser checks must work without access to third-party map tiles.
  await page.route('https://tile.openstreetmap.org/**', route => route.abort());
  await page.route('https://tiles.openseamap.org/seamark/**', route => route.abort());
});

test('Preview loads its rules and boundaries from the runtime API', async ({ page }) => {
  const rules = page.waitForResponse('**/api/v1/preview-snapshot.json');
  const boundaries = page.waitForResponse('**/api/v1/marine-boundaries.json');
  await page.goto(url);
  expect((await rules).ok()).toBe(true);
  expect((await boundaries).ok()).toBe(true);
  await expect(page.getByRole('button', { name: 'Marine Area 9' })).toBeVisible();
  await expect(page.locator('#data-source')).toContainText('WDFW regulation updated');
});

test('Preview aligns sea marks with the base map by default', async ({ page }) => {
  await page.route('https://tile.openstreetmap.org/**', route => route.fulfill({
    contentType: 'image/svg+xml',
    body: '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"/>',
  }));
  await page.goto(url);

  const baseTile = page.locator('#tiles img').first();
  const seaMark = page.locator('#sea-marks img').first();
  await expect(baseTile).toBeVisible();
  await expect(seaMark).toHaveAttribute('src', await baseTile.getAttribute('src').then(src =>
    src!.replace('https://tile.openstreetmap.org/', 'https://tiles.openseamap.org/seamark/'),
  ));
  await expect(seaMark).toHaveAttribute('style', (await baseTile.getAttribute('style'))!);
  await expect(seaMark).toHaveJSProperty('hidden', true);
  await expect(page.locator('#mapCredit')).not.toContainText(/unavailable/i);
  await expect(page.getByRole('link', { name: '© OpenSeaMap' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Marine Area 9' })).toBeVisible();
});

test('Preview keeps distinct area fills while WDFW markers follow selection', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 850 });
  await page.goto(url);

  const pins = page.locator('.wdfw-map-markers circle');
  const details = page.locator('#rules .boundary-markers');
  const areas = page.locator('#geo path[data-zone]');
  const fillsByArea = () => areas.evaluateAll(paths => Object.fromEntries(paths.map(path => [
    path.getAttribute('data-zone'), path.getAttribute('fill'),
  ])));
  await expect(areas).toHaveCount(16);
  await expect(page.locator('#geo path[data-zone][stroke="none"]')).toHaveCount(16);
  const initialFills = await fillsByArea();
  expect(new Set(Object.values(initialFills)).size).toBe(16);
  await expect(pins).toHaveCount(7);
  const originalX = await pins.first().getAttribute('cx');
  await page.locator('#geo').press('ArrowRight');
  await expect(pins.first()).not.toHaveAttribute('cx', originalX!);
  await page.locator('#geo').press('Home');

  await expect(details).toHaveCount(0);

  await page.getByRole('button', { name: 'Marine Area 10', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Marine Area 10' })).toBeVisible();
  await expect(pins).toHaveCount(3);
  expect(await fillsByArea()).toEqual(initialFills);
  await expect(details).toHaveCount(0);
  await page.getByRole('button', { name: 'Coho', exact: true }).click();
  expect(await fillsByArea()).toEqual(initialFills);
});

test('Preview omits rule and boundary data when the runtime datasets fail', async ({ page }) => {
  await page.route('**/api/v1/preview-snapshot.json', route => route.fulfill({ status: 503 }));
  await page.route('**/api/v1/marine-boundaries.json', route => route.fulfill({ json: { bounds: [], areas: {} } }));
  await page.goto(url);
  await expect(page.locator('#data-source')).toBeHidden();
  await expect(page.locator('#mapCredit')).not.toContainText(/unavailable/i);
  await expect(page.locator('#geo [data-zone]')).toHaveCount(0);
  await expect(page.locator('#cards .badge')).toHaveCount(0);
  await page.locator('#rule-toggle-0').click();
  const details = page.locator('#rule-detail-0');
  await expect(details.getByRole('link', { name: 'Current WDFW regulations' })).toBeVisible();
  await expect(details).not.toContainText(/unavailable|not supplied|archived|out of date/i);
});

const seattle = { latitude: 47.6062, longitude: -122.3321 };

async function mapZoom(page: Page) {
  const src = await page.locator('#tiles img').first().getAttribute('src');
  return Number(new URL(src!).pathname.split('/')[1]);
}

test('area labels stay inside their visible water polygons after zooming and panning', async ({ page, context }) => {
  await page.setViewportSize({ width: 1100, height: 850 });
  await context.grantPermissions(['geolocation'], { origin: new URL(url).origin });
  await context.setGeolocation({ latitude: 47.62, longitude: -122.40 });
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await expect.poll(() => mapZoom(page)).toBeGreaterThanOrEqual(11);
  const area = page.getByRole('button', { name: 'Marine Area 10', exact: true });
  await expect(area).toBeVisible();

  const labelsInWater = () => page.locator('#geo svg[aria-label="Marine areas"]').evaluate(overlay => {
    const labels = Array.from(overlay.querySelectorAll<SVGGElement>('g[data-zone]'));
    return labels.length > 0 && labels.every(label => {
      const transform = label.transform.baseVal.getItem(0).matrix;
      const polygon = overlay.querySelector<SVGPathElement>(`path[data-zone="${label.dataset.zone}"]`);
      return polygon?.isPointInFill(new DOMPoint(transform.e, transform.f)) === true;
    });
  });
  await page.getByRole('button', { name: 'Zoom in', exact: true }).click();
  await expect.poll(() => mapZoom(page)).toBeGreaterThanOrEqual(12);
  await expect(area).toBeVisible();
  await expect.poll(labelsInWater).toBe(true);

  const zone = await area.getAttribute('data-zone');
  const polygon = page.locator(`#geo path[data-zone="${zone}"]`);
  const beforePan = await polygon.getAttribute('d');
  await page.locator('#geo').press('ArrowLeft');
  await expect(polygon).not.toHaveAttribute('d', beforePan!);
  await expect(area).toBeVisible();
  await expect.poll(labelsInWater).toBe(true);
});

for (const [place, coords] of [
  ['Seattle', seattle],
  ['Enumclaw', { latitude: 47.204, longitude: -121.991 }],
] as const) {
  test(`the map centers and marks the browser location in ${place}`, async ({ page, context }) => {
    await page.setViewportSize({ width: 1100, height: 850 });
    await context.grantPermissions(['geolocation'], { origin: new URL(url).origin });
    await context.setGeolocation(coords);
    await page.goto(url);

    await expect.poll(() => mapZoom(page)).toBeGreaterThanOrEqual(9);
    const centeredTile = page.locator('#tiles img').first();
    const offset = await centeredTile.evaluate((image, { latitude, longitude }) => {
      const tile = image as HTMLImageElement;
      const [zoom, column, row] = new URL(tile.src).pathname.split('/').slice(1).map(value => parseInt(value, 10));
      const cells = 2 ** zoom;
      const x = (longitude + 180) / 360 * cells;
      const y = (1 - Math.asinh(Math.tan(latitude * Math.PI / 180)) / Math.PI) / 2 * cells;
      const map = image.closest('#geo')!.getBoundingClientRect();
      return Math.max(
        Math.abs(parseFloat(tile.style.left) + (x - column) * parseFloat(tile.style.width) - map.width / 2),
        Math.abs(parseFloat(tile.style.top) + (y - row) * parseFloat(tile.style.height) - map.height / 2),
      );
    }, coords);
    expect(offset).toBeLessThan(16);
    const marker = page.getByRole('img', { name: 'Your location' });
    await expect(marker).toBeInViewport();
    const coordinates = () => page.locator('#geo').evaluate(map => {
      const dot = map.querySelector('.user-location');
      return {
        x: Number(dot?.getAttribute('cx')) - map.clientWidth / 2,
        y: Number(dot?.getAttribute('cy')) - map.clientHeight / 2,
      };
    });
    await expect.poll(coordinates).toEqual({ x: 0, y: 0 });
    await page.locator('#geo').press('ArrowRight');
    await expect.poll(async () => (await coordinates()).x).toBeCloseTo(-50, 0);
    await page.getByRole('button', { name: 'Zoom in' }).click();
    await expect.poll(() => mapZoom(page)).toBe(12);
    await page.getByRole('button', { name: 'Show your location' }).click();
    await expect.poll(coordinates).toEqual({ x: 0, y: 0 });
    await expect.poll(() => mapZoom(page)).toBe(12);
    await expect(page.locator('#head h2')).toHaveText('Marine Area 9');
    await page.locator('#geo').press('Home');
    await expect.poll(() => mapZoom(page)).toBeLessThan(9);
    await expect(marker).toBeInViewport();
  });
}

test('the map keeps statewide coverage for a location outside its bounds', async ({ page, context }) => {
  const coords = { latitude: 37.7749, longitude: -122.4194 };
  await page.setViewportSize({ width: 1100, height: 850 });
  await context.grantPermissions(['geolocation'], { origin: new URL(url).origin });
  await context.setGeolocation(coords);
  await page.addInitScript(() => {
    const getPosition = navigator.geolocation.getCurrentPosition.bind(navigator.geolocation);
    navigator.geolocation.getCurrentPosition = (success, error, options) =>
      getPosition(position => {
        success(position);
        document.documentElement.dataset.testLocationDelivered = 'true';
      }, error, options);
  });
  await page.goto(url);
  await expect(page.locator('html')).toHaveAttribute('data-test-location-delivered', 'true');
  await expect.poll(() => mapZoom(page)).toBeLessThan(9);
  await expect(page.getByRole('button', { name: 'Marine Area 1', exact: true })).toBeInViewport();
  await expect(page.getByRole('img', { name: 'Your location' })).toHaveCount(0);
});

for (const mode of ['automatic', 'requested'] as const) {
  test(`a delayed ${mode} location fix cannot undo a map reset`, async ({ page }) => {
    await page.setViewportSize({ width: 1100, height: 850 });
    await page.addInitScript(coords => {
      let requests = 0;
      Object.defineProperty(navigator, 'geolocation', {
        value: {
          getCurrentPosition(success: PositionCallback) {
            document.documentElement.dataset.testLocationRequests = String(++requests);
            window.addEventListener('deliver-test-location', () => {
              success({ coords: { ...coords, accuracy: 10 }, timestamp: Date.now() } as GeolocationPosition);
              document.documentElement.dataset.testLocationDelivered = 'true';
            }, { once: true });
          },
        },
      });
    }, seattle);
    await page.goto(url);
    await expect(page.locator('#data-source time')).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('data-test-location-requests', '1');
    if (mode === 'requested') {
      await page.getByRole('button', { name: 'Show your location' }).click();
      await expect(page.locator('html')).toHaveAttribute('data-test-location-requests', '2');
    }
    await page.locator('#geo').press('Home');
    await page.evaluate(() => new Promise<void>(resolve => {
      window.dispatchEvent(new Event('deliver-test-location'));
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
    }));
    await expect(page.locator('html')).toHaveAttribute('data-test-location-delivered', 'true');
    await expect(page.getByRole('img', { name: 'Your location' })).toBeInViewport();
    await expect(page.getByRole('button', { name: 'Marine Area 1', exact: true })).toBeInViewport();
    await expect.poll(() => mapZoom(page)).toBeLessThan(9);
  });
}

test('Preview uses runtime WDFW rules and switches areas on the map', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.setFixedTime(new Date('2026-12-17T18:00:00Z'));
  await page.goto(url);

  const selected = page.locator('#cards .active');
  await expect(page.locator('#data-source')).toHaveText('WDFW regulation updated Dec 17, 2026');
  await expect(page.locator('#data-source time')).toHaveAttribute('datetime', '2026-12-17');
  await expect(page.locator('#legend')).not.toContainText('WDFW regulation updated');
  await expect(page.locator('#head h2')).toHaveText('Marine Area 9');
  await expect(selected).toContainText('RESTRICTED');
  await expect(page.locator('#head button')).toHaveCount(1);
  const selectedAreaLabel = page.getByRole('button', { name: 'Marine Area 9', exact: true });
  await expect(selectedAreaLabel).toHaveAccessibleDescription('Restricted');
  await expect(selectedAreaLabel.locator('.area-status-dot')).toBeVisible();
  await expect(page.locator('#cards').getByRole('link')).toHaveCount(0);

  await page.getByRole('button', { name: 'Emergency alerts' }).click();
  await expect(page.getByRole('dialog').getByRole('link', { name: 'Current WDFW emergency rules' })).toBeVisible();
  await expect(page.getByRole('dialog').getByRole('button', { name: /Area 10/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'Done' }).click();

  await page.getByRole('button', { name: 'Marine Area 10', exact: true }).click();
  await expect(page.locator('#head h2')).toHaveText('Marine Area 10');
  await expect(selected).toContainText('RESTRICTED');
  const cards = page.locator('#cards .rule-card > button');
  const cardOrder = () => cards.evaluateAll(buttons => buttons.map(button => button.id));
  const initialOrder = await cardOrder();
  await page.getByRole('button', { name: 'Pink', exact: true }).click();
  await expect(selected).toContainText('RESTRICTED');
  expect(await cardOrder()).toEqual(initialOrder);
  await selected.scrollIntoViewIfNeeded();
  const cardTop = () => selected.evaluate(button =>
    button.getBoundingClientRect().top - button.closest('#cards')!.getBoundingClientRect().top);
  const topBeforeOpening = await cardTop();
  await selected.click();
  const details = page.locator('#rule-detail-2');
  await expect(selected).toHaveAttribute('aria-expanded', 'true');
  await expect(selected).toBeFocused();
  expect(await cardOrder()).toEqual(initialOrder);
  expect(Math.abs(await cardTop() - topBeforeOpening)).toBeLessThanOrEqual(1);
  await expect(details).toContainText(/Marine Area 10 · Seattle/);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('#geo')).toBeVisible();
  await selected.press('Enter');
  await expect(selected).toHaveAttribute('aria-expanded', 'false');
  await expect(details).toBeHidden();
  expect(await cardOrder()).toEqual(initialOrder);
  await selected.click();

  await page.getByRole('button', { name: 'Marine Area 11', exact: true }).press('Enter');
  await expect(page.locator('#head h2')).toHaveText('Marine Area 11');
  await expect(details).toBeHidden();
  await expect(page.getByRole('button', { name: 'Marine Area 11', exact: true })).toBeFocused();
  await expect(page.locator('body')).not.toContainText(/unknown|no verified coverage|release only|2026-12-|demo-preview-v1/i);

  await page.setViewportSize({ width: 1100, height: 850 });
  const panel = page.getByRole('button', { name: 'Area rules', exact: true });
  await expect(panel).toBeVisible();
  await expect(page.locator('#head h2')).toHaveText('Marine Area 11');
  await expect(page.getByRole('button', { name: /Desktop Web|Mobile \(390/ })).toHaveCount(0);
  await panel.click();
  await expect(page.getByText(/WDFW regulation updated/)).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(panel).toBeHidden();
  await expect(page.getByRole('navigation').getByRole('button', { name: 'Map', exact: true })).toBeVisible();
  await expect(page.locator('#head h2')).toHaveText('Marine Area 11');
});

test('desktop menu and rules open from separate controls', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 850 });
  await page.goto(url);

  const views = page.getByRole('button', { name: 'Menu', exact: true });
  const settings = page.getByRole('navigation').getByRole('button', { name: 'Settings', exact: true });
  const panel = page.getByRole('button', { name: 'Area rules', exact: true });
  await expect(settings).toBeHidden();
  await expect(page.getByRole('button', { name: 'Collapse', exact: true })).toHaveCount(0);
  await views.press('Enter');
  await expect(settings).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('navigation').getByRole('button', { name: 'Map', exact: true })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(views).toBeFocused();
  await expect(settings).toBeHidden();
  await views.click();
  await page.locator('#data-source').click();
  await expect(settings).toBeHidden();
  await views.click();
  await settings.click();
  await expect(views).toHaveAttribute('aria-expanded', 'false');
  await expect(panel).toBeHidden();
  await expect(page.locator('#other')).toBeVisible();

  await views.click();
  await page.getByRole('navigation').getByRole('button', { name: 'Map', exact: true }).click();
  await expect(panel).toHaveAttribute('aria-expanded', 'true');
  await page.locator('#cards .active').click();
  const detail = page.locator('#rule-detail-0');
  const mapWidth = async () => (await page.locator('#geo').boundingBox())?.width ?? 0;
  const openWidth = await mapWidth();
  await expect(detail).toBeVisible();
  await panel.click();
  await expect(panel).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#rules')).toHaveAttribute('inert', '');
  await expect(panel).toBeFocused();
  await expect.poll(mapWidth).toBeGreaterThan(openWidth);
  await panel.press('Enter');
  await expect(panel).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#rules')).not.toHaveAttribute('inert', '');
  await expect(detail).toBeVisible();
  await expect(page.locator('#head h2')).toHaveText('Marine Area 9');

  await panel.click();
  await page.getByRole('button', { name: 'Marine Area 4', exact: true }).press('Enter');
  await expect(panel).toHaveAttribute('aria-expanded', 'false');
  await panel.click();
  await expect(page.locator('#head h2')).toHaveText('Marine Area 4');
});

test('the WDFW snapshot covers all Washington marine areas and shows local rule details', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 850 });
  await page.goto(url);
  await expect(page.getByRole('button', { name: 'Area rules', exact: true })).toBeVisible();

  const areaLabel = (id: string) => page.getByRole('button', { name: `Marine Area ${id}`, exact: true });
  await page.locator('#geo').press('Home');
  const areaIds = ['1', '2', '2-1', '2-2', '3', '4', '5', '6', '7', '8-1', '8-2', '9', '10', '11', '12', '13'];
  await expect(page.getByRole('button', { name: /^Marine Area \d/ })).toHaveCount(areaIds.length);
  for (const id of areaIds) {
    await expect(areaLabel(id)).toHaveCount(1);
  }

  await areaLabel('13').click();
  await expect(page.locator('#head h2')).toHaveText('Marine Area 13');
  await page.getByRole('button', { name: /Chinook Salmon.*Show rule details/ }).click();
  const chinook = page.locator('#rule-detail-0');
  await expect(chinook).toContainText(/22-inch minimum/i);
  await expect(chinook).toContainText(/2 salmon total per day/i);
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await page.locator('#geo').press('Home');
  await areaLabel('12').click();
  await expect(page.locator('#head h2')).toHaveText('Marine Area 12');
  await expect(chinook).toBeHidden();
  await page.getByRole('button', { name: /Dungeness Crab.*Show rule details/ }).click();
  const crab = page.locator('#rule-detail-3');
  await expect(crab).toContainText(/Ayock Point/i);
  await expect(crab).toContainText(/\bclosed\b/i);

  await page.locator('#geo').press('Home');
  await areaLabel('4').click();
  await expect(page.locator('#head h2')).toHaveText('Marine Area 4');
  await page.getByRole('button', { name: /Spot Shrimp.*Show rule details/ }).click();
  await expect(page.locator('#rule-detail-5')).toContainText('Bonilla–Tatoosh');

  await page.setViewportSize({ width: 320, height: 620 });
  await page.locator('#geo').press('Home');
  await areaLabel('2-1').click();
  await expect(page.locator('#head h2')).toHaveText('Marine Area 2-1');
  const bayCrab = page.getByRole('button', { name: /Dungeness Crab.*Show rule details/ });
  await expect(bayCrab.locator('.badge')).toHaveCount(0);
  await expect(bayCrab.locator('.rule-summary')).toHaveCount(0);
  await bayCrab.click();
  await expect(crab).toContainText('separate emergency fishing closure');
  await page.locator('#geo').press('Home');
  await areaLabel('8-1').click();
  await expect(page.locator('#head h2')).toHaveText('Marine Area 8-1');
  await areaLabel('8-2').click();
  await expect(page.locator('#head h2')).toHaveText('Marine Area 8-2');
});

test('Preview shows shellfish limits and beach-specific checks in place', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.setFixedTime(new Date('2026-12-17T18:00:00Z'));
  await page.goto(url);

  const search = page.getByRole('searchbox', { name: 'Search species' });
  await search.fill('oysters');
  const result = page.getByRole('button', { name: 'Oysters', exact: true });
  await expect(result).toHaveCSS('border-radius', '8px');
  await expect(result).toHaveCSS('box-shadow', 'none');
  await result.click();
  const oysters = page.locator('#cards .active');
  await expect(oysters).toContainText('Oysters');
  await expect(oysters).toBeInViewport({ ratio: 0.95 });
  await expect(oysters).toBeFocused();
  await expect.poll(() => ruleTopGap(page)).toBeLessThanOrEqual(1);
  await expect(oysters.locator('.badge')).toHaveCount(0);
  await expect(oysters).toContainText('Status varies by beach – Check details');
  await expect(oysters.locator('.rule-limit')).toHaveCount(0);
  await oysters.click();
  const details = page.locator('.rule-card.selected .rule-detail');
  await expect(details.locator('.rule-limit')).toContainText(/Limit when harvest is allowed.*18 oysters/i);
  await expect(details).toContainText(/health|DOH/i);
  await expect(details.getByRole('link', { name: 'Find a shellfish beach' }))
    .toHaveAttribute('href', 'https://wdfw.wa.gov/places-to-go/shellfish-beaches');
  await expect(details.getByRole('link', { name: 'Shellfish Safety Map' }))
    .toHaveAttribute('href', 'https://fortress.wa.gov/doh/biotoxin/biotoxin.html');
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await search.fill('clams');
  await page.getByRole('button', { name: 'Clams', exact: true }).click();
  const clams = page.locator('#cards .active');
  await expect(clams).toContainText('Status varies by beach – Check details');
  await clams.click();
  await expect(details.locator('.rule-limit')).toContainText(/40 clams.*10 pounds/i);

  await search.click();
  await page.getByRole('group', { name: 'Species results' }).getByRole('button', { name: 'Tanner Crab', exact: true }).click();
  const tanner = page.locator('#cards .active');
  await expect(tanner).toContainText('OPEN');
  await expect(tanner.locator('.rule-limit')).toContainText(/6 .*crab/i);
  await expect(tanner).toBeInViewport({ ratio: 0.95 });
  await expect(tanner).toBeFocused();
  await tanner.click();
  await expect(details).toContainText(/6 .*crab/i);
  await expect(details).toContainText('4½ inches');
  await expect(details.getByRole('link', { name: 'Rule source' })).toBeVisible();

  await page.getByRole('button', { name: /Razor Clams.*Show rule details/ }).click();
  await expect(details.getByRole('link', { name: 'Confirmed razor clam digs' }))
    .toHaveAttribute('href', 'https://wdfw.wa.gov/razorclams');

  const area = page.getByRole('button', { name: 'Marine Area 10', exact: true });
  await area.press('Enter');
  await expect(area).toBeFocused();
  await expect(page.locator('#head h2')).toHaveText('Marine Area 10');
  const razorClams = page.locator('#cards .active');
  await expect(razorClams).toContainText('Razor Clams');
  await expect(razorClams).toContainText('Status varies by beach – Check details');
  await expect(razorClams).toBeInViewport({ ratio: 0.95 });
  await expect(razorClams).toHaveAttribute('aria-expanded', 'false');
});

async function ruleTopGap(page: Page) {
  return page.locator('.rule-card.selected').evaluate(card => {
    const cards = card.closest('#cards')!;
    const top = cards.getBoundingClientRect().top + cards.clientTop + parseFloat(getComputedStyle(cards).paddingTop);
    return Math.abs(card.getBoundingClientRect().top - top);
  });
}

test('species search opens the full catalog and places the last selection at the top', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 850 });
  await page.clock.setFixedTime(new Date('2026-12-17T18:00:00Z'));
  await page.goto(url);
  await expect(page.locator('#data-source time')).toBeVisible();

  const search = page.getByRole('searchbox', { name: 'Search species' });
  const results = page.getByRole('group', { name: 'Species results' });
  const options = results.getByRole('button');
  await expect(page.getByRole('button', { name: 'More Species…' })).toHaveCount(0);
  await search.focus();
  await expect(options).toHaveCount(14);
  await search.press('Tab');
  await expect(options.first()).toBeFocused();
  await options.first().press('Escape');
  await expect(search).toBeFocused();
  await expect(results).toBeHidden();

  await search.click();
  await search.fill('crab');
  await expect(options).toHaveCount(3);
  await search.fill('no matching species');
  await expect(results.getByRole('status')).toHaveText('No species found.');
  await search.fill('');
  await expect(options).toHaveCount(14);

  const panel = page.getByRole('button', { name: 'Area rules', exact: true });
  await panel.click();
  await expect(panel).toHaveAttribute('aria-expanded', 'false');
  await search.fill('muss');
  await expect(options).toHaveText(['Mussels']);
  await search.press('Enter');
  await expect(results).toBeHidden();
  await expect(panel).toHaveAttribute('aria-expanded', 'true');
  const selected = page.locator('#cards .active');
  await expect(selected).toContainText('Mussels');
  await expect(selected).toBeFocused();
  await expect.poll(() => ruleTopGap(page)).toBeLessThanOrEqual(1);

  await page.getByRole('button', { name: 'Chinook', exact: true }).click();
  await page.getByRole('button', { name: /Mussels.*Show rule details/ }).click();
  await expect(selected).toContainText('Mussels');
  await expect(selected).toHaveAttribute('aria-expanded', 'true');
  await expect.poll(() => ruleTopGap(page)).toBeLessThanOrEqual(1);
  await selected.click();
  await expect(selected).toHaveAttribute('aria-expanded', 'false');
  await expect.poll(() => ruleTopGap(page)).toBeLessThanOrEqual(1);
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
  await page.setViewportSize({ width: 390, height: 844 });
  const syncedAt = '2026-12-16T16:30:00.000Z';
  await stubApi(page, {
    '8-2': syncedAt, '9': syncedAt, '10': '2026-12-16T08:30:00-08:00', '11': syncedAt,
  });
  await page.goto(apiUrl);
  const source = page.locator('#data-source');
  await expect(source).toHaveText(/WDFW regulation updated Dec 16, 2026.*8:30 AM PST/);
  await expect(source.locator('time')).toHaveAttribute('datetime', syncedAt);
  await expect(page.locator('#legend')).not.toContainText('WDFW regulation updated');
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
  await expect(page.getByText(/WDFW regulation updated/)).toHaveCount(0);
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

test('no provider shows no rule statuses or fabricated personal records', async ({ page, context }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('**/api/v1/**', route => route.abort());
  await page.goto(apiUrl);
  await expect(page.locator('#cards .badge')).toHaveCount(0);
  for (const name of ['Map', 'Fish ID', 'Catch', 'License', 'Settings']) {
    await page.getByRole('navigation').getByRole('button', { name, exact: true }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.locator('body')).not.toContainText(/\b(demo|mock|prototype|cached)\b|Jordan Taylor|92%/i);
    if (name === 'Catch') await expect(page.getByText('Delete', { exact: true })).toHaveCount(0);
  }
  await page.getByRole('navigation').getByRole('button', { name: 'License', exact: true }).click();
  const wdfw = 'https://fishhunt.dfw.wa.gov/login';
  await context.route(wdfw, route => route.fulfill({ contentType: 'text/plain', body: 'WDFW portal' }));
  const [portal] = await Promise.all([
    page.waitForEvent('popup'),
    page.getByRole('link', { name: 'Sign in to WDFW' }).click(),
  ]);
  await expect(portal).toHaveURL(wdfw);
  await expect(page).toHaveURL(apiUrl);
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
