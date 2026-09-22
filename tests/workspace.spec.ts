import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

test('all scenes render, playback pauses, and seeking restores the original values', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/array-2d.html');
  const preview = page.locator('.preview-frame');
  const sceneNames = ['Meet the array', 'Give it an index', 'Look inside memory', 'Go straight there', 'Find a value', 'Make a change'];
  const titles = ['A place for every value.', 'Start counting at zero.', 'Order has an address.', 'Know the index? Go directly.', 'Know the value? Look for it.', 'New value. Same place.'];
  for (let i = 0; i < sceneNames.length; i++) {
    await page.getByRole('navigation', { name: 'Storyboard' }).getByRole('button', { name: new RegExp(sceneNames[i]) }).click();
    await expect(preview.getByText(titles[i], { exact: true }).last()).toBeVisible();
  }
  const slider = page.getByRole('slider', { name: 'Sequence playhead' });
  await slider.focus(); await slider.press('End');
  await expect(preview.getByText('99', { exact: true })).toBeVisible();
  await slider.press('Home');
  await page.getByRole('navigation').getByRole('button', { name: /Make a change/ }).click();
  await expect(preview.getByText('42', { exact: true })).toBeVisible();
  await expect(preview.getByText('99', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Restart sequence', exact: true }).click();
  await page.getByRole('button', { name: 'Play sequence', exact: true }).click();
  await expect.poll(async () => Number(await slider.inputValue())).toBeGreaterThan(.4);
  await page.getByRole('button', { name: 'Pause sequence', exact: true }).click();
  const paused = await slider.inputValue();
  await page.waitForTimeout(250);
  expect(await slider.inputValue()).toBe(paused);
  expect(errors).toEqual([]);
});

test('creator settings validate, save, and round-trip through project export', async ({ page }, info) => {
  await page.goto('/array-2d.html');
  await page.getByLabel('Array values', { exact: true }).fill('8, 16, 24, 32');
  await page.getByLabel('Focus index', { exact: true }).fill('3');
  await page.getByLabel('New value', { exact: true }).fill('55');
  await page.getByLabel('Starting address', { exact: true }).fill('2000');
  await page.getByRole('button', { name: 'Update example' }).click();
  await expect(page.getByRole('status')).toContainText('Example updated');
  await page.getByLabel('Array values', { exact: true }).fill('1, two, 3');
  await page.getByRole('button', { name: 'Update example' }).click();
  await expect(page.getByRole('alert')).toContainText('whole numbers');
  await page.reload();
  await expect(page.getByLabel('Array values', { exact: true })).toHaveValue('8, 16, 24, 32');
  await page.getByLabel('Duration', { exact: true }).fill('14');
  await page.getByLabel('Narration note', { exact: false }).fill('My custom opening narration.');
  await page.getByRole('button', { name: 'Save scene' }).click();
  await expect(page.locator('.narration-card')).toContainText('My custom opening narration.');
  await expect(page.locator('.total-time')).toHaveText('01:07');
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export project', exact: true }).click();
  const download = await downloadPromise;
  const path = info.outputPath('project.json');
  await download.saveAs(path);
  const exported = JSON.parse(await readFile(path, 'utf8'));
  expect(exported.values).toEqual([8, 16, 24, 32]);
  expect(exported.scenes[0].duration).toBe(14);
  await page.getByRole('button', { name: 'Reset to original example' }).click();
  await expect(page.getByLabel('Array values', { exact: true })).toHaveValue('18, 7, 42, 11, 26');
  await page.locator('input[type=file]').setInputFiles(path);
  await expect(page.getByLabel('Array values', { exact: true })).toHaveValue('8, 16, 24, 32');
  await expect(page.locator('.total-time')).toHaveText('01:07');
  await page.locator('input[type=file]').setInputFiles({ name: 'invalid.json', mimeType: 'application/json', buffer: Buffer.from('{"version":2}') });
  await expect(page.getByRole('status')).toContainText('Import failed');
  await expect(page.getByLabel('Array values', { exact: true })).toHaveValue('8, 16, 24, 32');
  await page.reload();
  await expect(page.locator('.narration-card')).toContainText('My custom opening narration.');
});

test('recording view hides controls and Escape returns to the workspace', async ({ page }) => {
  await page.goto('/array-2d.html');
  await page.getByRole('button', { name: 'Present', exact: true }).click();
  const presentation = page.getByRole('region', { name: 'Clean presentation' });
  await expect(presentation).toBeVisible();
  await presentation.getByRole('button', { name: 'Play sequence', exact: true }).click();
  await page.mouse.move(400, 300);
  await expect(presentation).toHaveClass(/hide-controls/, { timeout: 5000 });
  await expect(page.locator('.presentation-tools')).toHaveCSS('opacity', '0');
  await page.keyboard.press('Escape');
  await expect(presentation).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Present', exact: true })).toBeFocused();
});

test('narrow layout and reduced-motion playback remain usable', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/array-2d.html');
  await expect(page.getByLabel('Reduce motion')).toBeChecked();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.getByRole('navigation').getByRole('button', { name: /Look inside memory/ }).click();
  await expect(page.locator('.preview-frame').getByText('Order has an address.', { exact: true }).last()).toBeVisible();
  await page.getByLabel('Starting address', { exact: true }).fill('2000');
  await page.getByRole('button', { name: 'Update example' }).click();
  await expect(page.getByLabel('Starting address', { exact: true })).toHaveValue('2000');
  await page.screenshot({ path: '/tmp/array-studio-mobile.png', fullPage: true });
});

test('appearance switches preserve the lesson, persist, and follow system preference', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/array-2d.html');
  await expect(page.locator('.app')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('navigation').getByRole('button', { name: /Make a change/ }).click();
  const slider = page.getByRole('slider', { name: 'Sequence playhead' });
  await slider.focus();
  await slider.press('End');
  const time = await slider.inputValue();
  const initialProject = await page.evaluate(() => localStorage.getItem('array-studio.project.v1'));
  for (const [style, name] of [['studio', 'Modern Studio'], ['bold', 'Playful Bold'], ['editorial', 'Editorial']]) {
    await page.getByRole('button', { name, exact: true }).click();
    await expect(page.getByRole('button', { name, exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.preview-frame svg')).toHaveAttribute('data-stage-style', style);
    for (const theme of ['light', 'dark']) {
      await page.getByLabel('Color theme', { exact: true }).selectOption(theme);
      await expect(page.locator('.app')).toHaveAttribute('data-theme', theme);
      await expect(slider).toHaveValue(time);
      await expect(page.locator('.preview-frame').getByText('99', { exact: true })).toBeVisible();
    }
  }
  expect(await page.evaluate(() => localStorage.getItem('array-studio.project.v1'))).toBe(initialProject);
  await page.getByLabel('Color theme', { exact: true }).selectOption('light');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Editorial', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.app')).toHaveAttribute('data-theme', 'light');
  await page.getByRole('button', { name: 'Present', exact: true }).click();
  await expect(page.locator('.presentation-stage svg')).toHaveAttribute('data-stage-style', 'editorial');
  await page.keyboard.press('Escape');
  await page.getByLabel('Color theme', { exact: true }).selectOption('system');
  await expect(page.locator('.app')).toHaveAttribute('data-theme', 'dark');
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(page.locator('.app')).toHaveAttribute('data-theme', 'light');
});
