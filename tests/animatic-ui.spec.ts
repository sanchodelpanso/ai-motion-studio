import { test, expect, type Page, type Locator } from '@playwright/test';
import { contentHash } from '../src/storyboard/content-hash.ts';
import type { StoryboardDoc } from '../src/storyboard/types.ts';

const section = (root: Locator, title: string) => root.locator('details').filter({ has: root.page().locator(':scope > summary', { hasText: new RegExp(`^${title}`) }) });
const open = async (root: Locator, title: string) => { const el = section(root, title); if (await el.getAttribute('open') === null) await el.locator(':scope > summary').click(); return el; };

async function fixture(page: Page) {
  await page.route('**/api/claude/status', r => r.fulfill({ json: { available: true, version: '2.1.300' } }));
  await page.route('**/api/storyboards/arrays', async route => {
    const doc: StoryboardDoc = await (await route.fetch()).json();
    doc.animatic = { style: '', scenes: {}, compiled: true, at: 1, engine: 'claude', model: 'test' };
    doc.mockPlan = { at: 1, engine: 'claude', model: 'test', scenes: Object.fromEntries(doc.scenes.map(s => [s.id, { at: 1, hash: contentHash(s), plan: { objects: [], steps: [] } }])) };
    doc.look2d = 'test-look';
    doc.lookPicks = [{ look: 'paper', name: 'Paper cutouts', version: 'v1' }];
    doc.looks2d = [{ id: 'test-look', name: 'Current look', style: '', scenes: {}, notes: '', refs: [], at: 1, engine: 'claude', model: 'test', direction: {
      vocabulary: [{ entity: 'cell', depiction: 'Every memory cell is a folded paper box.' }], continuity: ['Keep the paper texture consistent across every cut.'], at: 1, engine: 'claude', model: 'test',
      scenes: Object.fromEntries(doc.scenes.map((s, i) => [s.id, { view: 'Overview', why: `Purpose for scene ${i + 1}`, composition: `Composition for scene ${i + 1}`, camera: `Camera for scene ${i + 1}`, opens: `Opening ${i + 1}`, closes: `Closing ${i + 1}`, beats: [], hash: contentHash(s) }]))
    } }];
    await route.fulfill({ json: doc });
  });
  await page.route('**/api/library/looks', r => r.fulfill({ json: [
    { id: 'paper', name: 'Paper cutouts', version: 'v2', refs: [], stills: [], loops: [], drawn: 0 },
    { id: 'glass', name: 'Glass blocks', version: 'v1', refs: [], stills: [], loops: [], drawn: 0 },
    { id: 'empty', name: 'Unrendered style', version: 'v1', refs: [], stills: [], loops: [], drawn: 0 },
  ] }));
  for (const id of ['paper', 'glass', 'empty']) {
    await page.route(`**/api/library/looks/${id}`, r => r.fulfill({ json: { id, name: id, current: id === 'paper' ? 'v2' : 'v1', versions: ['v1', 'v2'].map(version => ({ id: version, at: 1, notes: '', refs: id === 'empty' ? [] : [`test-${id}-${version}.svg`], applications: [] })) } }));
  }
  await page.route('**/scenes/test-*.svg', r => r.fulfill({ contentType: 'image/svg+xml', body: `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="270"><rect width="480" height="270" fill="${r.request().url().includes('glass') ? '#234b65' : '#ecd5ad'}"/><rect x="140" y="60" width="180" height="150" rx="12" fill="${r.request().url().includes('glass') ? '#7ed5e5' : '#bc6847'}"/></svg>` }));
}

async function enter(page: Page, workspace: 'animatic' | 'sketch' = 'animatic') {
  await page.goto('/storyboard.html?board=arrays');
  await page.getByRole('tab', { name: workspace === 'sketch' ? 'Sketch' : '2D animatic', exact: true }).click();
  const panel = page.locator(`#workspace-panel-${workspace}`);
  return { panel, sequence: panel.getByRole('region', { name: 'Whole sequence', exact: true }), scene: panel.getByRole('region', { name: 'Selected scene', exact: true }) };
}

test('scene selection changes only scene direction; scope, filters and drafts survive refresh', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await fixture(page);
  const { panel, sequence, scene } = await enter(page);
  await expect(sequence.getByText('Every memory cell is a folded paper box.', { exact: false })).toBeVisible();
  await expect(sequence.getByText('Composition for scene 1', { exact: true })).toHaveCount(0);
  await expect(scene.getByText('Composition for scene 1', { exact: true })).toBeVisible();
  await expect(scene.getByText('Every memory cell is a folded paper box.', { exact: false })).toHaveCount(0);
  await scene.getByRole('textbox', { name: 'What to ask of this scene', exact: true }).fill('First scene draft.');
  await page.locator('.scene-strip .chip').nth(2).click();
  await expect(scene.getByText('Composition for scene 3', { exact: true })).toBeVisible();
  await expect(scene.getByText('Composition for scene 1', { exact: true })).toHaveCount(0);
  await scene.getByRole('textbox', { name: 'What to ask of this scene', exact: true }).fill('Third scene draft.');
  await open(sequence, 'Sequence production');
  await sequence.getByRole('textbox', { name: 'Instructions for the whole sequence' }).fill('Global instruction.');
  await expect(scene.getByRole('button', { name: 'Draw every scene again' })).toHaveCount(0);
  await expect(sequence.getByRole('button', { name: 'Draw scene 03 again' })).toHaveCount(0);
  await section(sequence, 'Sequence visual language').locator(':scope > summary').click();
  await page.getByRole('searchbox', { name: 'Search scenes' }).fill('access');
  await page.reload();
  await expect(page.getByRole('tab', { name: '2D animatic', exact: true })).toHaveAttribute('aria-selected', 'true');
  await expect(section(sequence, 'Sequence visual language')).not.toHaveAttribute('open');
  await expect(page.getByRole('searchbox', { name: 'Search scenes' })).toHaveValue('access');
  await expect(scene.getByText('Composition for scene 3', { exact: true })).toBeVisible();
  await expect(scene.getByRole('textbox', { name: 'What to ask of this scene', exact: true })).toHaveValue('Third scene draft.');
  await expect(sequence.getByRole('textbox', { name: 'Instructions for the whole sequence' })).toHaveValue('Global instruction.');
  await page.getByRole('searchbox', { name: 'Search scenes' }).fill('');
  await page.locator('.scene-strip .chip').nth(0).click();
  await expect(scene.getByRole('textbox', { name: 'What to ask of this scene', exact: true })).toHaveValue('First scene draft.');
  const help = scene.getByRole('button', { name: 'About styled scene direction' });
  await help.focus();
  await expect(scene.getByRole('tooltip').filter({ hasText: 'Each scene keeps its own draft' })).toBeVisible();
  await help.press('Escape');
  await expect(scene.getByRole('tooltip').filter({ hasText: 'Each scene keeps its own draft' })).toBeHidden();
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({ path: '/tmp/animatic-group-desktop.png', fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({ path: '/tmp/animatic-group-mobile.png', fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test('style tiles show the pinned version and persist selection; production uses the selected tile', async ({ page }) => {
  await fixture(page);
  let requested: Record<string, unknown> | undefined;
  await page.route('**/api/storyboards/arrays/look2d', async r => { requested = r.request().postDataJSON(); await r.fulfill({ status: 503, json: { error: 'Test: generation intercepted' } }); });
  const { sequence, scene } = await enter(page);
  const styles = await open(sequence, 'Use another visual style');
  await expect(styles.getByRole('combobox')).toHaveCount(0);
  await expect(styles.locator('img[src="/scenes/test-paper-v1.svg"]')).toBeVisible();
  await expect(styles.locator('img[src="/scenes/test-paper-v2.svg"]')).toHaveCount(0);
  await expect(styles.getByText('No preview available')).toBeVisible();
  await styles.getByRole('radio', { name: 'Glass blocks', exact: true }).check();
  await page.reload();
  await expect(styles.getByRole('radio', { name: 'Glass blocks', exact: true })).toBeChecked();
  await expect(scene.getByRole('group', { name: 'Visual styles' })).toHaveCount(0);
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({ path: '/tmp/animatic-style-tiles.png', fullPage: true });
  page.on('dialog', dialog => dialog.accept());
  await styles.getByRole('button', { name: 'Produce the whole video in 2D', exact: true }).click();
  await expect.poll(() => requested).toMatchObject({ source: { library: { look: 'glass', version: 'v1' } }, produce: true });
  expect((requested?.scenes as string[]).length).toBe(20);
});

test('advanced drafts stay with each scene and both scope groups can be collapsed', async ({ page }) => {
  await fixture(page);
  const { panel, sequence, scene } = await enter(page, 'sketch');
  await expect(page.locator('#workspace-panel-animatic .mock-plan')).toHaveCount(0);
  await expect(panel.getByText('Scene sketch & timing', { exact: true })).toHaveCount(0);
  await expect(panel.getByRole('group', { name: 'Scenes of the sketch' })).toHaveCount(0);
  await expect(page.locator('.scene-strip .chip').first().locator('.chip-status')).toHaveText('Needs update');
  await open(scene, 'Advanced: layout & timing');
  await scene.getByRole('textbox', { name: 'Mock plan of scene 01', exact: true }).fill('{"objects": [], "steps": [], "draft": 1}');
  await page.locator('.scene-strip .chip').nth(1).click();
  await expect(page.getByRole('tab', { name: 'Sketch', exact: true })).toHaveAttribute('aria-selected', 'true');
  await expect(scene.getByRole('textbox', { name: 'Mock plan of scene 02', exact: true })).not.toHaveValue(/draft/);
  await scene.getByRole('textbox', { name: 'Mock plan of scene 02', exact: true }).fill('{"objects": [], "steps": [], "draft": 2}');
  await sequence.getByRole('textbox', { name: 'Sketch direction', exact: true }).fill('Sequence sketch draft');
  await section(panel, 'Whole sequence').locator(':scope > summary').click();
  await section(panel, 'Selected scene ·').locator(':scope > summary').click();
  await page.reload();
  await expect(page.getByRole('tab', { name: 'Sketch', exact: true })).toHaveAttribute('aria-selected', 'true');
  await expect(section(panel, 'Whole sequence')).not.toHaveAttribute('open');
  await expect(section(panel, 'Selected scene ·')).not.toHaveAttribute('open');
  await open(panel, 'Selected scene ·');
  await expect(scene.getByRole('textbox', { name: 'Mock plan of scene 02', exact: true })).toHaveValue(/"draft": 2/);
  await page.locator('.scene-strip .chip').nth(0).click();
  await expect(scene.getByRole('textbox', { name: 'Mock plan of scene 01', exact: true })).toHaveValue(/"draft": 1/);
  await open(panel, 'Whole sequence');
  await expect(sequence.getByRole('textbox', { name: 'Sketch direction', exact: true })).toHaveValue('Sequence sketch draft');
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({ path: '/tmp/sketch-flat.png', fullPage: true });
  await page.getByRole('tab', { name: '2D animatic', exact: true }).click();
  await expect(page.locator('#workspace-panel-animatic').getByRole('textbox', { name: 'Sketch direction', exact: true })).toHaveCount(0);
  await expect(page.locator('#workspace-panel-animatic').getByRole('region', { name: 'Selected scene', exact: true })).toContainText('Composition for scene 1');
  await page.getByRole('tab', { name: 'Sketch', exact: true }).click();
  await expect(scene.getByRole('textbox', { name: 'Mock plan of scene 01', exact: true })).toHaveValue(/"draft": 1/);
});

test('invalid stored preferences fall back; a board without a look still offers style tiles', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('cs-motion.storyboard.ui.v1.arrays.workspace', '"removed-tab"');
    localStorage.setItem('cs-motion.storyboard.ui.v1.arrays.playhead', '999999');
    localStorage.setItem('cs-motion.storyboard.ui.v1.arrays.speed', '77');
    localStorage.setItem('cs-motion.storyboard.ui.v1.arrays.section.animatic-sequence', '{invalid');
  });
  await page.goto('/storyboard.html?board=arrays');
  await expect(page.getByRole('tab', { name: '2D animatic', exact: true })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('combobox', { name: 'Playback speed' })).toHaveValue('1');
  await page.getByRole('tab', { name: '2D animatic', exact: true }).click();
  await expect(page.getByRole('group', { name: 'Visual styles', exact: true })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Selected scene', exact: true })).toContainText('Choose a visual style');
});
