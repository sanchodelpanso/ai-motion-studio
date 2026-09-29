import { test, expect, type Page } from '@playwright/test';

// Every WebGL draw call a page makes, counted, so "an idle page draws nothing" can be checked.
async function countDraws(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __draws: number };
    w.__draws = 0;
    for (const proto of [WebGL2RenderingContext.prototype, WebGLRenderingContext.prototype] as unknown as Record<string, (...a: unknown[]) => unknown>[]) {
      for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
        const original = proto[name];
        if (typeof original !== 'function') continue;
        proto[name] = function (this: unknown, ...args: unknown[]) { w.__draws++; return original.apply(this, args); };
      }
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

const SHOT = 'arrays-03-direct-access';
const SCENE = {
  version: 1, title: 'Direct access', duration: 22,
  stage: { ao: 0.8, vignette: 0.3, grain: 0.2 }, camera: { aperture: 0.4, focus: 'b' },
  objects: [{ id: 'a', type: 'block', text: '12', position: [-1.1, 0, 0] }, { id: 'b', type: 'block', text: '7', position: [1.1, 0, 0] }],
  timeline: [{ do: 'highlight', target: 'b', at: 12 }],
};

test('a paused storyboard draws nothing, 3D shot and finish included, and draws again when played', async ({ page }) => {
  await countDraws(page);
  await page.route('**/api/scenes', async route => route.fulfill({ json: [...await (await route.fetch()).json(), { name: SHOT, title: 'x', updated: 0, objects: 2, steps: 1 }] }));
  await page.route(`**/api/scenes/${SHOT}`, route => route.fulfill({ json: SCENE }));
  await page.goto('/storyboard.html');
  await page.getByRole('button', { name: /Scene 3: Direct access/ }).click();
  await page.getByRole('radio', { name: 'Compare' }).click();
  await expect(page.locator('.frame')).toHaveClass(/show-3d/);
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

test('the studio viewport draws nothing while nothing changes', async ({ page }) => {
  await countDraws(page);
  await page.goto('/?scene=memory-block');
  await expect(page.locator('.doc-title')).toContainText('memory-block');
  expect(await idleDraws(page)).toBe(0);
});

test('the generator preview draws nothing once paused', async ({ page }) => {
  await countDraws(page);
  await page.addInitScript(scene => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('cs-motion.generator.versions', JSON.stringify([{ id: '1', prompt: 'two blocks', refine: false, model: 'm', doc: scene, attempts: [], salvaged: [], created: Date.now() }]));
  }, SCENE);
  await page.route('**/ollama/**', route => route.fulfill({ status: 503, body: '' }));
  await page.goto('/generate.html');
  const pause = page.getByRole('button', { name: 'Pause' });
  await expect(pause).toBeEnabled();
  expect(await idleDraws(page, 200, 1000)).toBeGreaterThan(0);
  await pause.click();
  expect(await idleDraws(page, 300)).toBe(0);
});
