// The storyboards page and the top bar every page shares: storyboard.html is a grid of every storyboard with the ones
// opened lately first, a board opens on the tab it was left on, and one menu drops down at a time.
import { test, expect } from '@playwright/test';

const BOARD = 'why-arr-3-is-instant-but-finding-42-is-n';

test('the storyboards page lists every board, the ones opened lately first, and a board opens on its last tab', async ({ page }) => {
  await page.goto('/storyboard.html');
  await expect(page.getByRole('heading', { level: 1, name: 'Storyboards' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'New storyboard' })).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Storyboard' })).toHaveCount(0);
  const all = page.locator('.boards-section').filter({ has: page.getByRole('heading', { name: /All storyboards/ }) });
  await expect(all.locator('.board-card').first()).toBeVisible();

  await page.goto(`/storyboard.html?board=${BOARD}&tab=animatic`);
  await expect(page.locator('.crumb-here')).not.toHaveText(BOARD);
  await page.locator('.crumbs').getByRole('link', { name: 'Storyboards' }).click();
  await expect(page).toHaveURL(/\/storyboard\.html$/);
  const recent = page.locator('.boards-grid.recent .board-card').first();
  await expect(recent).toContainText('Opens in 2D animatic');
  await recent.locator('.board-card-link').click();
  await expect(page).toHaveURL(new RegExp(`board=${BOARD}&tab=animatic`));
});

test('one menu drops down at a time, and a press outside or Escape closes it', async ({ page }) => {
  await page.goto(`/storyboard.html?board=${BOARD}`);
  const engine = page.locator('details.engine-menu'), settings = page.locator('details.settings-menu'), burger = page.locator('details.app-menu');
  const open = (d: typeof engine) => d.evaluate(e => (e as HTMLDetailsElement).open);
  await engine.locator('summary').click();
  await settings.locator('summary').click();
  expect([await open(engine), await open(settings)]).toEqual([false, true]);
  await burger.locator('summary').click();
  expect([await open(settings), await open(burger)]).toEqual([false, true]);
  await expect(burger.getByRole('link', { name: 'Looks' })).toBeVisible();
  await page.mouse.click(700, 500);
  expect(await open(burger)).toBe(false);
  await page.getByRole('button', { name: 'Share' }).click();
  await expect(page.locator('.share-panel')).toBeVisible();
  await engine.locator('summary').click();
  await expect(page.locator('.share-panel')).toHaveCount(0);
  await page.keyboard.press('Escape');
  expect(await open(engine)).toBe(false);
});
