import { expect, test, type Page } from '@playwright/test';

const url = process.env.PREVIEW_URL || 'http://127.0.0.1:4174/preview/';

const go = (page: Page, name: string) =>
  page.getByRole('navigation').getByRole('button', { name, exact: true }).click();

const catchRow = (page: Page, text: RegExp) =>
  page.locator('#catch-list summary').filter({ hasText: text });

async function openPreview(page: Page) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('https://tile.openstreetmap.org/**', route => route.abort());
  await page.goto(url);
}

const dropdown = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

async function choose(page: Page, field: string, option: string) {
  await dropdown(page, field).click();
  await page.getByRole('button', { name: option, exact: true }).click();
}

async function addCatch(page: Page, species: string, length = '') {
  await page.getByRole('button', { name: 'Add catch', exact: true }).click();
  await choose(page, 'Species', species);
  await page.getByRole('spinbutton', { name: /Length/ }).fill(length);
}

test('catch details and units survive reload, and deleting catches preserves preferences', async ({ page }) => {
  await openPreview(page);
  await go(page, 'Catch');
  await expect(page.getByText('No catches yet.', { exact: false })).toBeVisible();
  await addCatch(page, 'Chinook', '22');
  await choose(page, 'Area', '10');
  await choose(page, 'Clip type', 'Hatchery');
  await choose(page, 'Life stage', 'Adult');
  await page.getByRole('button', { name: 'Save catch' }).click();
  await page.evaluate(() => localStorage.setItem(`pnw-angler.catch.v1:${crypto.randomUUID()}`, '{broken'));
  await page.reload();
  await go(page, 'Catch');

  const chinook = catchRow(page, /Chinook.*Area 10.*Hatchery/i);
  await expect(chinook).toBeVisible();
  await expect(page.getByRole('button', { name: /Delete/ })).toBeHidden();
  await chinook.click();
  await expect(page.getByText('22 in', { exact: false })).toBeVisible();
  await expect(page.getByText('Adult', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /Delete/ })).toBeVisible();

  await go(page, 'Settings');
  const unitMenu = dropdown(page, 'Catch length');
  await expect(unitMenu).toContainText('Inches');
  await unitMenu.press('Enter');
  const inches = page.getByRole('button', { name: 'Inches', exact: true });
  const centimeters = page.getByRole('button', { name: 'Centimeters', exact: true });
  await expect(inches).toHaveAttribute('aria-pressed', 'true');
  await page.getByText('Catch length', { exact: true }).click();
  await expect(centimeters).toBeHidden();
  await unitMenu.press('Enter');
  await page.keyboard.press('Tab');
  await expect(inches).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(unitMenu).toBeFocused();
  await expect(centimeters).toBeHidden();
  await unitMenu.press('Enter');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(centimeters).toBeFocused();
  await centimeters.press('Enter');
  await expect(unitMenu).toContainText('Centimeters');
  await expect(unitMenu).toBeFocused();
  await expect(centimeters).toBeHidden();
  await go(page, 'Catch');
  const converted = page.getByText('55.9 cm', { exact: false });
  if (!(await converted.isVisible())) await chinook.click();
  await expect(converted).toBeVisible();
  await addCatch(page, 'Coho', '50.8');
  await choose(page, 'Clip type', 'Wild');
  await choose(page, 'Life stage', 'Juvenile');
  await page.getByRole('button', { name: 'Save catch' }).click();
  await page.reload();
  await go(page, 'Catch');
  await catchRow(page, /Coho.*Area 9.*Wild/i).click();
  await expect(page.getByText('50.8 cm', { exact: false })).toBeVisible();

  await page.evaluate(() => localStorage.setItem('unrelated-test-setting', 'kept'));
  await go(page, 'Settings');
  await expect(dropdown(page, 'Catch length')).toContainText('Centimeters');
  const deleteCatches = page.getByRole('button', { name: 'Delete saved catches', exact: true });
  page.once('dialog', dialog => dialog.dismiss());
  await deleteCatches.click();
  await go(page, 'Catch');
  await expect(chinook).toBeVisible();
  await go(page, 'Settings');
  page.once('dialog', dialog => dialog.accept());
  await deleteCatches.click();
  await page.reload();
  await go(page, 'Settings');
  await expect(dropdown(page, 'Catch length')).toContainText('Centimeters');
  await go(page, 'Catch');
  await expect(page.getByText('No catches yet.')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('unrelated-test-setting'))).toBe('kept');
});

test('only salmon require clip type and life stage, and length is optional', async ({ page }) => {
  await openPreview(page);
  await go(page, 'Catch');
  await addCatch(page, 'Pink');
  const speciesMenu = dropdown(page, 'Species');
  const areaMenu = dropdown(page, 'Area');
  await speciesMenu.press('Space');
  await page.keyboard.press('Tab');
  const firstSpecies = page.getByRole('button', { name: 'Chinook', exact: true });
  await expect(firstSpecies).toBeFocused();
  await expect(firstSpecies).toHaveCSS('border-radius', '8px');
  await expect(firstSpecies).toHaveCSS('box-shadow', 'none');
  await areaMenu.press('Enter');
  await expect(firstSpecies).toBeHidden();
  await expect(areaMenu).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(areaMenu).toBeFocused();
  await expect(areaMenu).toHaveAttribute('aria-expanded', 'false');
  await choose(page, 'Area', '13');
  await expect(areaMenu).toContainText('13');

  await expect(page.getByText('Disposition', { exact: true })).toHaveCount(0);
  await expect(dropdown(page, 'Clip type')).toContainText(/choose|select/i);
  const save = page.getByRole('button', { name: 'Save catch' });
  await save.click();
  await expect(catchRow(page, /Pink/)).toHaveCount(0);
  await expect(dropdown(page, 'Clip type')).toBeFocused();

  const length = page.getByRole('spinbutton', { name: /Length/ });
  await choose(page, 'Clip type', 'Wild');
  await save.click();
  await expect(catchRow(page, /Pink/)).toHaveCount(0);
  await expect(dropdown(page, 'Life stage')).toBeFocused();
  await choose(page, 'Life stage', 'Adult');
  await length.fill('19');
  await choose(page, 'Area', '10');
  await choose(page, 'Species', 'Crab');
  await expect(dropdown(page, 'Clip type')).toBeHidden();
  await expect(dropdown(page, 'Life stage')).toBeHidden();
  await expect(length).toHaveValue('19');
  await expect(dropdown(page, 'Area')).toContainText('10');
  await choose(page, 'Species', 'Chum');
  await expect(dropdown(page, 'Clip type')).toContainText(/choose|select/i);
  await expect(dropdown(page, 'Life stage')).toContainText(/choose|select/i);
  await choose(page, 'Clip type', 'Hatchery');
  await choose(page, 'Life stage', 'Juvenile');
  await length.fill('0');
  await save.click();
  await expect(catchRow(page, /Chum/)).toHaveCount(0);
  await length.clear();
  await save.click();

  await addCatch(page, 'Spot Shrimp');
  await expect(dropdown(page, 'Clip type')).toBeHidden();
  await expect(dropdown(page, 'Life stage')).toBeHidden();
  await save.click();
  await page.reload();
  await go(page, 'Catch');
  for (const summary of [/Chum.*Hatchery/i, /Spot Shrimp/i]) {
    const row = catchRow(page, summary);
    await expect(row).toBeVisible();
    await row.click();
    await expect(row.locator('..').getByText('Length', { exact: false })).toHaveCount(0);
  }
  await expect(page.getByText('Juvenile', { exact: true })).toBeVisible();
});

test('older catches retain their recorded classifications', async ({ page }) => {
  await openPreview(page);
  await page.evaluate(() => {
    const id = crypto.randomUUID();
    localStorage.setItem(`pnw-angler.catch.v1:${id}`, JSON.stringify({
      id, createdAt: Date.now(), species: 'Chinook', areaId: '10', lengthInches: 24, disposition: 'Kept',
    }));
    const cohoId = crypto.randomUUID();
    localStorage.setItem(`pnw-angler.catch.v1:${cohoId}`, JSON.stringify({
      id: cohoId, createdAt: Date.now(), species: 'Coho', areaId: '10', origin: 'Hatchery', lifeStage: 'Adult',
    }));
    const pinkId = crypto.randomUUID();
    localStorage.setItem(`pnw-angler.catch.v1:${pinkId}`, JSON.stringify({
      id: pinkId, createdAt: Date.now(), species: 'Pink', areaId: '10', clipType: 'Clipped', lifeStage: 'Juvenile',
    }));
  });
  await go(page, 'Catch');
  const row = catchRow(page, /Chinook.*Area 10/);
  await expect(row).toBeVisible();
  await expect(row).not.toContainText(/Kept|Wild|Hatchery/);
  await row.click();
  await expect(page.getByText('24 in')).toBeVisible();
  await expect(row.locator('..')).not.toContainText(/Juvenile|Adult/);
  const coho = catchRow(page, /Coho.*Area 10/);
  await coho.click();
  await expect(coho).toContainText('Hatchery');
  await expect(coho.locator('..')).toContainText('Life stage Adult');
  await expect(coho.locator('..')).not.toContainText(/clipped/i);
  const pink = catchRow(page, /Pink.*Area 10/);
  await expect(pink).not.toContainText(/Wild|Hatchery/);
  await pink.click();
  await expect(pink.locator('..')).toContainText('Recorded clip Clipped');
});

test('open drafts and entries survive independent changes in two browser tabs', async ({ page, context }) => {
  const other = await context.newPage();
  await Promise.all([openPreview(page), openPreview(other)]);
  await Promise.all([go(page, 'Catch'), go(other, 'Catch')]);
  await Promise.all([addCatch(page, 'Chinook', '22'), addCatch(other, 'Coho', '19')]);
  await choose(page, 'Clip type', 'Wild');
  await choose(other, 'Clip type', 'Hatchery');
  await choose(page, 'Life stage', 'Adult');
  await choose(other, 'Life stage', 'Adult');
  await page.getByRole('button', { name: 'Save catch' }).click();
  await expect(catchRow(other, /Chinook.*Area 9.*Wild/i)).toBeVisible();
  await expect(other.getByRole('spinbutton', { name: /Length/ })).toHaveValue('19');
  await other.getByRole('button', { name: 'Save catch' }).click();
  const coho = catchRow(page, /Coho.*Area 9.*Hatchery/i);
  const chinook = catchRow(page, /Chinook.*Area 9.*Wild/i);
  await expect(coho).toBeVisible();
  await expect(chinook).toBeVisible();
  await coho.click();
  await page.getByRole('button', { name: /Delete/ }).click();
  await expect(catchRow(other, /Coho.*Area 9.*Hatchery/i)).toHaveCount(0);
  await expect(catchRow(other, /Chinook.*Area 9.*Wild/i)).toBeVisible();
});

test('a storage failure keeps the unsaved catch draft', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => { throw new DOMException('Storage blocked', 'QuotaExceededError'); };
  });
  await openPreview(page);
  await go(page, 'Settings');
  await dropdown(page, 'Catch length').click();
  await page.getByRole('button', { name: 'Centimeters', exact: true }).click();
  await expect(dropdown(page, 'Catch length')).toContainText('Inches');
  await expect(page.getByText(/couldn.t save|unable to save|not saved|storage.*unavailable/i)).toBeVisible();
  await go(page, 'Catch');
  await addCatch(page, 'Coho', '19');
  await choose(page, 'Clip type', 'Hatchery');
  await choose(page, 'Life stage', 'Adult');
  await page.getByRole('button', { name: 'Save catch' }).click();
  await expect(page.getByText(/couldn.t save|unable to save|not saved|storage.*unavailable/i)).toBeVisible();
  await expect(page.getByRole('spinbutton', { name: /Length/ })).toHaveValue('19');
  await expect(catchRow(page, /Coho.*Area 9/i)).toHaveCount(0);
});
