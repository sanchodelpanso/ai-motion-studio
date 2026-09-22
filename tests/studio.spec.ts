import { test, expect } from '@playwright/test';
import { readFile, rm, writeFile, copyFile } from 'node:fs/promises';

// Each test edits its own copy of an example scene, so parallel workers never share a file.
let NAME = '';
let FILE = '';
const disk = async () => JSON.parse(await readFile(FILE, 'utf8'));

test.beforeEach(async ({}, info) => {
  NAME = `zz-studio-test-${info.workerIndex}-${info.repeatEachIndex}`;
  FILE = `scenes/${NAME}.json`;
  await copyFile('scenes/array-insertion.json', FILE);
});
test.afterEach(async () => { await rm(FILE, { force: true }); });

test('studio edits scenes in setup and animate modes, with undo and live reload', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(`/?scene=${NAME}`);
  await expect(page.locator('.timeline .bar').first()).toBeVisible();
  await expect(page.getByRole('status').first()).toHaveText('Saved');

  // Setup mode edits the starting state.
  await page.getByRole('button', { name: /^c0/ }).click();
  await page.getByRole('radio', { name: 'Setup' }).click();
  await page.locator('.inspector .field', { hasText: 'position' }).locator('input').first().fill('-5');
  await expect.poll(async () => (await disk()).objects.find((o: { id: string }) => o.id === 'c0').position[0]).toBe(-5);

  // Animate mode turns an edit into a keyframe ending at the playhead.
  await page.getByRole('radio', { name: 'Animate' }).click();
  await page.locator('body').click({ position: { x: 5, y: 5 } });
  await page.keyboard.press('Shift+ArrowRight');
  await page.keyboard.press('Shift+ArrowRight');
  await page.getByRole('button', { name: /^c1/ }).click();
  await page.getByLabel('color hex').first().fill('#5b9bd5');
  await expect.poll(async () => (await disk()).timeline.at(-1)).toEqual({ do: 'to', target: 'c1', at: 1.4, duration: 0.6, props: { color: '#5b9bd5' } });

  await page.locator('body').click({ position: { x: 5, y: 5 } });
  await page.keyboard.press('Meta+z');
  await expect.poll(async () => (await disk()).timeline.length).toBe(13);

  // A change on disk (as Claude would make) reloads live.
  const doc = await disk();
  await writeFile(FILE, JSON.stringify({ ...doc, title: 'Changed on disk' }, null, 2));
  await expect(page.locator('.doc-title strong')).toHaveText('Changed on disk');
  expect(errors).toEqual([]);
});

test('invalid step JSON is reported and not saved', async ({ page }) => {
  await page.goto(`/?scene=${NAME}`);
  await page.locator('.row', { hasText: 'appear fade slots' }).locator('.lane-head').click();
  await page.getByLabel('Step JSON').fill('{ "do": "appear", "target": "nope" }');
  await page.getByRole('button', { name: /Apply JSON/ }).click();
  await expect(page.getByRole('status').first()).toContainText('not saved');
  await expect(page.locator('.issues')).toContainText('unknown object "nope"');
  expect((await disk()).timeline[1].target).toBe('slots');
});
