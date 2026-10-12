import { test, expect, type Page } from '@playwright/test';

// The Editor's timeline on a storyboard from the repository: zoom, the view it remembers, and the keys that move
// the playhead. Nothing is written: the board is only read.
const BOARD = 'why-arr-3-is-instant-but-finding-42-is-n';

async function openEditor(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { if (!sessionStorage.getItem('kept')) { localStorage.clear(); sessionStorage.setItem('kept', '1'); } });
  await page.goto(`/storyboard.html?board=${BOARD}`);
  await page.locator('#workspace-tab-editor').click();
  await expect(page.locator('.editor-viewport')).toBeVisible();
  return errors;
}
/** The time at a point of the timeline, from where it is scrolled to and how wide the whole video is drawn. */
const timeAt = (page: Page, x: number) => page.evaluate(([px]) => {
  const v = document.querySelector('.editor-viewport') as HTMLElement, c = document.querySelector('.editor-content') as HTMLElement;
  const duration = Number(c.dataset.duration);
  return (px - v.getBoundingClientRect().left + v.scrollLeft) / c.offsetWidth * duration;
}, [x]);

test('zooming keeps the time under the pointer in place, from the whole video to single frames', async ({ page }) => {
  const errors = await openEditor(page);
  const box = (await page.locator('.editor-viewport').boundingBox())!;
  const x = box.x + box.width * 0.4, y = box.y + 60;
  const before = await timeAt(page, x);
  await page.mouse.move(x, y);
  for (let i = 0; i < 8; i++) { await page.keyboard.down('Control'); await page.mouse.wheel(0, -150); await page.keyboard.up('Control'); }
  await expect(page.locator('.editor-scale')).not.toHaveText('1 s = 21 px');
  const zoomed = await page.locator('.editor-content').evaluate((c: HTMLElement) => c.offsetWidth);
  expect(zoomed).toBeGreaterThan(box.width * 3);
  expect(Math.abs(await timeAt(page, x) - before)).toBeLessThan(0.05);
  // + zooms in twice as far each time, up to 60 px a frame.
  for (let i = 0; i < 12; i++) await page.keyboard.press('+');
  await expect(page.locator('.editor-scale')).toHaveText('1 frame = 60 px');
  expect(errors).toEqual([]);
});

test('the arrows step by frames and seconds, ↑ ↓ go to the cuts, and Z fits the whole video again', async ({ page }) => {
  const errors = await openEditor(page);
  const clock = page.locator('.editor-clock');
  await page.locator('.editor-viewport').click({ position: { x: 5, y: 10 } });
  await page.keyboard.press('Home');
  await expect(clock).toHaveText('0:00:00');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(clock).toHaveText('0:00:02');
  await page.keyboard.press('Shift+ArrowRight');
  await expect(clock).toHaveText('0:01:02');
  await page.keyboard.press('ArrowDown');
  const cut = await clock.innerText();
  expect(cut).not.toBe('0:01:02');
  await page.keyboard.press('ArrowUp');
  await expect(clock).toHaveText('0:00:00');
  await page.keyboard.press('+');
  await page.keyboard.press('+');
  await page.keyboard.press('z');
  const fitted = await page.locator('.editor-content').evaluate((c: HTMLElement) => c.offsetWidth);
  const width = await page.locator('.editor-viewport').evaluate(v => v.clientWidth);
  expect(Math.abs(fitted - width)).toBeLessThan(2);
  expect(errors).toEqual([]);
});

test('the zoom and scroll a board was left at come back with it', async ({ page }) => {
  await openEditor(page);
  for (let i = 0; i < 4; i++) await page.keyboard.press('+');
  await page.locator('.editor-viewport').evaluate(v => { v.scrollLeft = 300; });
  await page.waitForTimeout(400);
  const scale = await page.locator('.editor-scale').innerText();
  await page.reload();
  await page.locator('#workspace-tab-editor').click();
  await expect(page.locator('.editor-scale')).toHaveText(scale);
  await expect.poll(() => page.locator('.editor-viewport').evaluate(v => Math.round(v.scrollLeft))).toBe(300);
});
