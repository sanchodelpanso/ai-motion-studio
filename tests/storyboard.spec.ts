import { test, expect, type Page } from '@playwright/test';

// The arrays storyboard as imported, with one shot rendered in Blender served through mocked routes, so nothing is
// written to blender/ and no agent runs: shot builds are mocked at the network layer too.
const SHOT = 'arrays-03-direct-access';
const TAKE = { id: 'draft-test', quality: 'draft', at: 1, fps: 30, frames: 660, width: 960, height: 540, ext: 'jpg', engine: 'BLENDER_EEVEE_NEXT', seconds: 40, source: 1 };

async function withTake(page: Page) {
  await page.route('**/api/storyboards/arrays', async route => {
    if (route.request().method() !== 'GET') return route.fallback();
    const doc = await (await route.fetch()).json() as { scenes: { id: string }[] };
    const shot = { blender: { takes: [TAKE] }, runs: [{ at: 1, engine: 'claude', model: 'opus', direction: '', fresh: false, ok: true, summary: 'Built the shelf.', seconds: 40, target: 'blender' }] };
    await route.fulfill({ json: { ...doc, scenes: doc.scenes.map(s => s.id === 'direct-access' ? { ...s, shot } : s) } });
  });
  await page.route(`**/api/blender-shots/${SHOT}/status`, route => route.fulfill({
    json: { versions: [], working: null, file: `/x/blender/shots/${SHOT}/shot.blend`, exists: true, live: 'none', blender: { ready: true, version: '5.0', problems: [] } },
  }));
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

test('a shot rendered in Blender plays in 3D and compares against the sketch', async ({ page }) => {
  await withTake(page);
  await page.goto('/storyboard.html?board=arrays');
  await page.getByRole('button', { name: '03 Direct access' }).click();
  await page.getByRole('radio', { name: '3D' }).click();
  await expect(page.locator('.frame')).toHaveClass(/show-3d/);
  await expect(page.locator('.frame-tag').first()).toHaveText('SC 03 · DIRECT ACCESS · BLENDER DRAFT');
  await page.getByRole('radio', { name: 'Compare' }).click();
  await expect(page.locator('.frame')).toHaveClass(/compare/);
  await expect(page.getByRole('slider', { name: 'Compare divider' })).toBeVisible();
  await page.getByRole('slider', { name: 'Compare divider' }).press('ArrowLeft');
  await expect(page.getByRole('slider', { name: 'Compare divider' })).toHaveAttribute('aria-valuenow', '45');
});

test('a Blender run on a shot sends every beat of the animatic, and its answer shows when it ends', async ({ page }) => {
  await withTake(page);
  let built: Record<string, unknown> | null = null, polls = 0;
  await page.route('**/api/shots/status*', route => {
    if (!built) return route.fulfill({ json: { job: null, last: null } });
    const job = { id: 'j1', board: 'arrays', scene: 'direct-access', name: SHOT, engine: 'claude', model: 'opus', direction: 'Slower jump.', started: Date.now() - 3000, events: [] as unknown[] };
    if (++polls === 1) {
      job.events = [{ type: 'tool', name: 'blender_reference', arguments: {} }, { type: 'result', name: 'blender_reference', ok: true, summary: '', detail: '', images: 0 }, { type: 'tool', name: 'blender_script', arguments: { code: '# The shelf' } }, { type: 'text', text: 'Building the shelf.' }];
      return route.fulfill({ json: { job, last: null } });
    }
    return route.fulfill({ json: { job: { ...job, events: [] }, last: { id: 'j1', board: 'arrays', scene: 'direct-access', name: SHOT, finished: Date.now(), ok: true, written: true, summary: 'Rebuilt the jump.', seconds: 42, cost: 0.61 } } });
  });
  await page.route('**/api/shots/build', async route => {
    built = route.request().postDataJSON();
    await route.fulfill({ status: 202, json: { id: 'j1', board: 'arrays', scene: 'direct-access', name: SHOT, engine: 'claude', model: 'opus', direction: 'Slower jump.', started: Date.now(), events: [] } });
  });
  await page.route('**/api/claude/status', route => route.fulfill({ json: { available: true, version: '2.1.300' } }));

  await page.goto('/storyboard.html?board=arrays&tab=sequence');
  await page.getByRole('button', { name: /^03 Direct access/ }).click();
  const shot = page.getByRole('region', { name: '3D shot' });
  await expect(shot.locator('.badge.solid')).toHaveText('Built');
  await expect(shot.getByText(/^Runs on Claude/)).toBeVisible();
  await shot.getByRole('textbox').fill('Slower jump.');
  await shot.getByRole('button', { name: 'Revise shot in Blender' }).click();
  await expect(shot.getByText('Rebuilt the jump.')).toBeVisible();
  // Dollar estimates are off unless turned on in Settings.
  await expect(shot.locator('.said .hint')).toHaveText('42s');

  expect(built).toMatchObject({ board: 'arrays', scene: 'direct-access', engine: 'claude', direction: 'Slower jump.', fresh: false });
  const { blocking, blockingAt } = built as unknown as { blocking: string[]; blockingAt: number[] };
  expect(blocking.length).toBeGreaterThan(1);
  expect(blocking).toHaveLength(blockingAt.length);
  for (const f of blocking) expect(f).toMatch(/^data:image\/png;base64,/);
  // The draft is spent once a run takes it.
  await expect(shot.getByRole('textbox')).toHaveValue('');
});
