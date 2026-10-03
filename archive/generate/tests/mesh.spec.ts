import { test, expect, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

// The mesh library, TRELLIS.2 builds and Ollama are all mocked at the network layer, so this runs without
// trellis2mlx, its weights or a local model. The GLB itself is a real (tiny) file the page decodes.
const CRATE = { name: 'crate-abc', src: 'models/crate-abc.glb', label: 'a wooden crate', size: [1.05, 0.92, 0.85], triangles: 24, bytes: 1984, created: 2, source: 'import' };
const LAMP = { name: 'lamp-def', src: 'models/lamp-def.glb', label: 'a desk lamp', image: 'models/lamp-def.png', size: [0.6, 1, 0.4], triangles: 50_000, bytes: 2_800_000, created: 3, source: 'trellis', quality: 'draft', seconds: 58.6 };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

const ANIMATION = {
  title: 'Crate hops in',
  objects: [
    { id: 'stage', type: 'group', parent: '', position: [-3, 0, 0] },
    { id: 'base', type: 'group', parent: 'stage', position: [0, 0, 0] },
    { id: 'body', type: 'group', parent: 'base', position: [0, 0.876, 0] },
    { id: 'a_wooden_crate', type: 'model', parent: 'body', position: [0, 0, 0] },
  ],
  timeline: [
    { do: 'appear', target: 'a_wooden_crate', style: 'drop' },
    { do: 'by', target: 'stage', props: { position: [3, 0, 0] }, duration: 2.4, ease: 'inOutSine' },
    { do: 'by', target: 'body', props: { position: [0, 0.4, 0] }, duration: 0.3, repeat: 8, yoyo: true, at: '<' },
    { do: 'by', target: 'base', props: { rotation: [0, 360, 0] }, duration: 1.2, ease: 'inOutCubic' },
  ],
};

async function mockBackends(page: Page, opts: { ready: boolean; chats: { messages: { role: string; content: string }[] }[] }) {
  let library = [CRATE];
  let polls = 0, started = false;
  const crate = await readFile(new URL('./fixtures/crate.glb', import.meta.url));
  await page.route('**/scenes/models/*.glb', r => r.fulfill({ body: crate, contentType: 'model/gltf-binary' }));
  await page.route('**/scenes/models/*.png', r => r.fulfill({ body: PNG, contentType: 'image/png' }));
  await page.route('**/api/meshes', r => r.fulfill({ json: library }));
  await page.route('**/api/meshes/status', r => {
    const job = { id: 'job1', label: 'a desk lamp', quality: 'draft', started: Date.now() - 12_000, stage: { id: '3', label: 'Decode Shape', index: 3, total: 7 }, line: '' };
    if (started && ++polls <= 2) return r.fulfill({ json: { ready: true, dir: '/x', problems: [], job, last: null } });
    if (started) { library = [LAMP, CRATE]; return r.fulfill({ json: { ready: true, dir: '/x', problems: [], job: null, last: { id: 'job1', finished: Date.now(), mesh: LAMP } } }); }
    return r.fulfill({ json: opts.ready
      ? { ready: true, dir: '/x', problems: [], job: null, last: null }
      : { ready: false, dir: '/x', problems: [{ message: 'The DINOv3 image encoder is missing.', fix: 'hf auth login', link: 'https://huggingface.co/facebook/dinov3-vitl16-pretrain-lvd1689m' }], job: null, last: null } });
  });
  await page.route('**/api/meshes/generate', async r => {
    const body = r.request().postDataJSON();
    expect(body).toMatchObject({ label: 'a desk lamp', quality: 'draft' });
    expect(body.image.length).toBeGreaterThan(20);
    started = true;
    await r.fulfill({ status: 202, json: { id: 'job1', label: 'a desk lamp', quality: 'draft', started: Date.now(), stage: null, line: '' } });
  });
  await page.route('**/api/generator/review', r => r.fulfill({ json: { text: 'Storyboard moments show the crate entering, hopping, and spinning.' } }));
  await page.route('**/ollama/api/version', r => r.fulfill({ json: { version: 'mock' } }));
  await page.route('**/ollama/api/tags', r => r.fulfill({ json: { models: [{ name: 'mock-coder:7b', size: 4e9, details: { parameter_size: '7B' } }] } }));
  await page.route('**/ollama/api/show', r => r.fulfill({ json: { capabilities: ['completion'] } }));
  await page.route('**/ollama/api/chat', async r => {
    opts.chats.push(r.request().postDataJSON());
    const text = JSON.stringify(ANIMATION);
    await r.fulfill({ contentType: 'application/x-ndjson', body: `${JSON.stringify({ message: { content: text }, done: false })}\n${JSON.stringify({ message: { content: '' }, done: true, eval_count: 200, eval_duration: 1e9 })}\n` });
  });
}

async function open(page: Page) {
  await page.goto('/generate.html');
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('cs-motion.generator.engine', '"ollama"'); });
  await page.reload();
  await page.getByRole('radio', { name: 'A picture · TRELLIS.2' }).click();
}

test('animate a library mesh with a (mocked) local model', async ({ page }) => {
  const chats: { messages: { role: string; content: string }[] }[] = [];
  const problems: string[] = [];
  page.on('pageerror', e => problems.push(e.message));
  page.on('console', m => { if (m.type() === 'warning' && m.text().includes('could not load')) problems.push(m.text()); });
  await mockBackends(page, { ready: false, chats });
  await open(page);

  await expect(page.locator('.mesh-setup')).toContainText('DINOv3 image encoder is missing');
  await expect(page.getByRole('button', { name: 'Build mesh · TRELLIS.2' })).toBeDisabled();
  await page.getByRole('button', { name: /^a wooden crate/ }).click();
  await expect(page.getByText('2 · Animate “a wooden crate”')).toBeVisible();
  await expect(page.getByText('Size 2 × 1.752 × 1.619 m.')).toBeVisible();

  await page.getByRole('button', { name: 'hops in from the left, looks around, then spins' }).click();
  await page.getByRole('button', { name: /^Animate/ }).click();
  await expect(page.locator('.gen-versions li')).toHaveCount(1);
  await expect(page.locator('.gen-versions li').first()).toContainText('mesh · ');
  await expect(page.locator('.gen-attempts li').first()).toContainText('accepted');
  const [chat] = chats;
  expect(chat.messages[0].content).toContain('A finished 3D model is already built');
  expect(chat.messages[1].content).toContain('Its id is "a_wooden_crate" and its size is [2, 1.752, 1.619]');

  // A mesh has no scene to edit, only its animation, which keeps animating the same mesh.
  await expect(page.getByLabel('Change the scene')).toHaveCount(0);
  await page.getByLabel('Change the animation').fill('spin twice');
  await page.getByRole('button', { name: 'Update animation' }).click();
  await expect(page.locator('.gen-versions li')).toHaveCount(2);
  expect(chats[1].messages.at(-1)!.content).toContain('Storyboard moments');
  expect(chats[2].messages[1].content).toContain('"src":"models/crate-abc.glb"');
  expect(problems).toEqual([]);
});

test('build a mesh from a picture and follow the build to the library', async ({ page }) => {
  const chats: { messages: { role: string; content: string }[] }[] = [];
  await mockBackends(page, { ready: true, chats });
  await open(page);
  await page.locator('.gen-image input[type="file"]').setInputFiles({ name: 'desk-lamp.png', mimeType: 'image/png', buffer: PNG });
  await expect(page.getByLabel('What is it?')).toHaveValue('desk lamp');
  await page.getByLabel('What is it?').fill('a desk lamp');
  await page.getByLabel('TRELLIS quality').selectOption('draft');
  await page.getByRole('button', { name: 'Build mesh · TRELLIS.2' }).click();
  await expect(page.locator('.mesh-progress')).toContainText('step 3 of 7: Decode Shape');
  await expect(page.getByText('2 · Animate “a desk lamp”')).toBeVisible({ timeout: 10_000 });
  await expect(page.locator('.mesh-list li')).toHaveCount(2);
  await expect(page.locator('.mesh-list li.selected')).toContainText('TRELLIS draft · 59s');
});
