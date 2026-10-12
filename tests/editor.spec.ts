import { test, expect, type Page } from '@playwright/test';
import { applyEditOps, type EditOp } from '../src/editor/ops.ts';
import type { StoryboardDoc } from '../src/storyboard/types.ts';

// The Editor's timeline on a storyboard from the repository: zoom, the view it remembers, the keys that move the
// playhead, and the Inspector's levels. Nothing is written: the board is only read, and edits are answered here.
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
  await expect(clock).not.toHaveText('0:01:02');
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

test('a fader is heard while it moves and saved once, when it is let go; double-click puts it back', async ({ page, request }) => {
  let doc = await (await request.get(`/api/storyboards/${BOARD}`)).json() as StoryboardDoc;
  const sent: EditOp[][] = [];
  await page.route(`**/api/edit/ops/${BOARD}`, async route => {
    const { ops } = route.request().postDataJSON() as { ops: EditOp[] };
    sent.push(ops);
    doc = { ...doc, edit: applyEditOps(doc.edit, ops) };
    await route.fulfill({ json: doc });
  });
  const errors = await openEditor(page);
  await page.getByRole('button', { name: 'Inspector' }).click();
  const voice = page.getByRole('slider', { name: 'Voice' });
  await expect(page.locator('.cut-summary > .hint').first()).toHaveText('This cut is unedited: it plays exactly as the storyboard lays it out.');
  await voice.focus();
  for (let i = 0; i < 4; i++) await page.keyboard.down('ArrowLeft');
  await page.keyboard.up('ArrowLeft');
  await expect(voice).toHaveAttribute('aria-valuetext', '−2.0 dB');
  await expect.poll(() => sent.length).toBe(1);
  expect(sent[0]).toEqual([{ op: 'bus', bus: 'voice', db: -2 }]);
  await expect(page.locator('.cut-summary > .hint').first()).toHaveText('This cut has edits.');
  // The first edit turns the ducking on, written into the edit, so it can be seen and turned off.
  await expect(page.getByRole('checkbox', { name: 'Lower the music while the voice speaks' })).toBeChecked();
  await expect(page.getByRole('slider', { name: 'Lowered by' })).toHaveAttribute('aria-valuetext', '−11.0 dB');
  await voice.dblclick();
  await expect(voice).toHaveAttribute('aria-valuetext', '0.0 dB');
  expect(sent.at(-1)).toEqual([{ op: 'bus', bus: 'voice', db: 0 }]);
  expect(errors).toEqual([]);
});
