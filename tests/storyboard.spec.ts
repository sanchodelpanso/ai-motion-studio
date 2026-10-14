import { test, expect, type Page } from '@playwright/test';

// The arrays storyboard as imported, with one shot served through mocked scene routes, so nothing is written
// to scenes/ and no agent runs: shot builds are mocked at the network layer too.
const SHOT = 'arrays-03-direct-access';
const SCENE = {
  version: 1, title: 'Direct access', duration: 22,
  objects: [
    { id: 'shelf', type: 'group', position: [0, 0, 0] },
    { id: 'a', type: 'block', parent: 'shelf', text: '12', position: [-1.1, 0, 0] },
    { id: 'b', type: 'block', parent: 'shelf', text: '7', position: [1.1, 0, 0] },
  ],
  timeline: [{ do: 'appear', target: ['a', 'b'], stagger: 0.2 }, { do: 'highlight', target: 'b', at: 12 }],
};

async function withShot(page: Page) {
  await page.route('**/api/scenes', async route => {
    const list = await (await route.fetch()).json();
    await route.fulfill({ json: [...list, { name: SHOT, title: 'Direct access', updated: Date.now(), objects: 3, steps: 2 }] });
  });
  await page.route(`**/api/scenes/${SHOT}`, route => route.fulfill({ json: SCENE }));
}

test('the storyboard plays scene by scene, with its notes and narration', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('/storyboard.html?board=arrays');
  await expect(page.getByRole('heading', { level: 1, name: 'Arrays Storyboard' })).toBeVisible();
  await expect(page.locator('.seg')).toHaveCount(20);
  await expect(page.locator('.card')).toHaveCount(20);
  await expect(page.locator('.n-title')).toContainText('Cold open');
  await expect(page.locator('.vo p')).not.toBeEmpty();

  await page.getByRole('button', { name: /Scene 3: Direct access/ }).click();
  await expect(page.locator('.n-title')).toContainText('Direct access');
  await expect(page.locator('.frame-tag').first()).toHaveText('SC 03 · DIRECT ACCESS · SKETCH');
  await expect(page.locator('.narr .now')).toHaveText('Say you want the item in slot 4.');

  await page.getByRole('button', { name: 'Next scene' }).click();
  await expect(page.locator('.n-title')).toContainText('Inside memory');
  await page.getByRole('button', { name: 'Chapter 5: Inserting, growing and removing, 3:30' }).click();
  await expect(page.locator('.n-title')).toContainText('Insert in the middle');

  // Without a 3D shot, the 3D view keeps showing the sketch and says why.
  await page.getByRole('radio', { name: '3D' }).click();
  await expect(page.getByText('No 3D shot yet')).toBeVisible();
  await expect(page.locator('.frame')).not.toHaveClass(/show-3d/);
  await page.getByRole('radio', { name: 'Sketch' }).click();
  expect(errors).toEqual([]);
});

test('a built shot plays in 3D, compares against the sketch, and a run sends the brief\'s pictures', async ({ page }) => {
  await withShot(page);
  let built: Record<string, unknown> | null = null, polls = 0;
  await page.route('**/api/shots/status*', route => {
    if (!built) return route.fulfill({ json: { job: null, last: null } });
    const job = { id: 'j1', board: 'arrays', scene: 'direct-access', name: SHOT, engine: 'claude', model: 'opus', direction: 'Slower jump.', started: Date.now() - 3000, events: [] as unknown[] };
    if (++polls === 1) {
      job.events = [{ type: 'tool', name: 'scene_reference', arguments: {} }, { type: 'result', name: 'scene_reference', ok: true, summary: '', detail: '', images: 0 }, { type: 'tool', name: 'write_scene', arguments: { name: SHOT } }, { type: 'text', text: 'Writing the shelf.' }];
      return route.fulfill({ json: { job, last: null } });
    }
    return route.fulfill({ json: { job: { ...job, events: [] }, last: { id: 'j1', board: 'arrays', scene: 'direct-access', name: SHOT, finished: Date.now(), ok: true, written: true, summary: 'Rebuilt the jump.', gaps: [], seconds: 42, cost: 0.61 } } });
  });
  await page.route('**/api/shots/build', async route => {
    built = route.request().postDataJSON();
    await route.fulfill({ status: 202, json: { id: 'j1', board: 'arrays', scene: 'direct-access', name: SHOT, engine: 'claude', model: 'opus', direction: 'Slower jump.', started: Date.now(), events: [] } });
  });
  await page.route('**/api/claude/status', route => route.fulfill({ json: { available: true, version: '2.1.300' } }));

  await page.goto('/storyboard.html?board=arrays');
  await page.getByRole('button', { name: /Scene 3: Direct access.*built in 3D/ }).click();
  await expect(page.locator('.seg.on .b3')).toHaveText('3D');
  const shot = page.getByRole('region', { name: '3D shot' });
  await expect(shot.locator('.badge.solid')).toHaveText('Built');
  await expect(shot.getByText('22.0 s · 3 objects · 2 steps')).toBeVisible();
  await expect(shot.getByRole('link', { name: /Open in Studio/ })).toHaveAttribute('href', `/?scene=${SHOT}`);

  await page.getByRole('radio', { name: '3D' }).click();
  await expect(page.locator('.frame')).toHaveClass(/show-3d/);
  await expect(page.locator('.frame-tag').first()).toHaveText('SC 03 · DIRECT ACCESS · 3D');
  await page.getByRole('radio', { name: 'Compare' }).click();
  await expect(page.locator('.frame')).toHaveClass(/compare/);
  await expect(page.getByRole('slider', { name: 'Compare divider' })).toBeVisible();
  await page.getByRole('slider', { name: 'Compare divider' }).press('ArrowLeft');
  await expect(page.getByRole('slider', { name: 'Compare divider' })).toHaveAttribute('aria-valuenow', '45');

  await shot.getByRole('radio', { name: 'Claude' }).click();
  await shot.getByRole('textbox').fill('Slower jump.');
  await shot.getByRole('button', { name: 'Revise shot' }).click();
  await expect(shot.getByText('Rebuilt the jump.')).toBeVisible();
  await expect(shot.locator('.said .hint')).toHaveText('42s · $0.61');

  expect(built).toMatchObject({ board: 'arrays', scene: 'direct-access', engine: 'claude', direction: 'Slower jump.', fresh: false });
  const frames = (built as unknown as { blocking: string[] }).blocking;
  expect(frames).toHaveLength(4);
  for (const f of frames) expect(f).toMatch(/^data:image\/png;base64,/);
  // The draft is spent once a run takes it.
  await expect(shot.getByRole('textbox')).toHaveValue('');
});
