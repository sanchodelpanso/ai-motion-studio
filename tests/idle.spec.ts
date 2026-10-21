import { test, expect, type Page } from '@playwright/test';

// Every 2D draw call the player's frame makes, counted, so "an idle page draws nothing" can be checked. The
// timeline and the panels have canvases of their own and are left out.
async function countDraws(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __draws: number };
    w.__draws = 0;
    const proto = CanvasRenderingContext2D.prototype as unknown as Record<string, (...a: unknown[]) => unknown>;
    for (const name of ['clearRect', 'fillRect', 'strokeRect', 'fill', 'stroke', 'fillText', 'drawImage']) {
      const original = proto[name];
      proto[name] = function (this: CanvasRenderingContext2D, ...args: unknown[]) {
        if (this.canvas.closest('.frame')) w.__draws++;
        return original.apply(this, args);
      };
    }
  });
}
const draws = (page: Page) => page.evaluate(() => (window as unknown as { __draws: number }).__draws);
/** Draw calls over a quiet stretch, after whatever was loading has settled. */
async function idleDraws(page: Page, settle = 1500, window = 2000) {
  await page.waitForTimeout(settle);
  const before = await draws(page);
  await page.waitForTimeout(window);
  return (await draws(page)) - before;
}

test('a paused storyboard draws nothing, and draws again when played', async ({ page }) => {
  await countDraws(page);
  await page.goto('/storyboard.html?board=arrays');
  // The board's own frame: the sketch view of the 2D animatic.
  await page.getByRole('radio', { name: 'Sketch', exact: true }).click();
  await page.getByRole('button', { name: '03 Direct access' }).click();
  expect(await idleDraws(page)).toBe(0);
  await page.getByRole('button', { name: 'Play' }).click();
  expect(await idleDraws(page, 200, 1000)).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Pause' }).click();
  expect(await idleDraws(page, 300)).toBe(0);
  // A seek while paused draws that one moment.
  const before = await draws(page);
  await page.getByRole('button', { name: 'Next scene' }).click();
  await page.getByRole('button', { name: 'Previous scene' }).click();
  await expect.poll(() => draws(page)).toBeGreaterThan(before);
});
