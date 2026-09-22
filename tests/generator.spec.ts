import { test, expect, type Page } from '@playwright/test';
import { readFile, rm } from 'node:fs/promises';

// Ollama is mocked at the network layer, so this runs without a local model.
const SCENE = {
  title: 'Spinning top',
  objects: [
    { id: 'top', type: 'group', parent: '', position: [0, 0, 0] },
    { id: 'body', type: 'shape', parent: 'top', shape: 'cone', size: [1, 1.2, 1], position: [0, 0.6, 0], color: 'red', rotation: [180, 0, 0] },
    { id: 'rim', type: 'shape', parent: 'top', shape: 'torus', size: [1.2, 1.2, 1], position: [0, 1.1, 0], color: '#f2c94c', rotation: [90, 0, 0] },
    { id: 'handle', type: 'shape', parent: 'top', shape: 'cylinder', size: [0.15, 0.6, 0.15], position: [0, 1.4, 0], color: '#3a3f47', texture: 'wood' },
  ],
  timeline: [
    { do: 'appear', target: 'top', style: 'drop' },
    { do: 'by', target: 'top', props: { rotation: [0, 360, 0] }, duration: 1, ease: 'linear', repeat: 5 },
  ],
};

async function mockOllama(page: Page, requests: { messages: { role: string; content: string }[] }[]) {
  await page.route('**/ollama/api/version', r => r.fulfill({ json: { version: 'mock' } }));
  await page.route('**/ollama/api/tags', r => r.fulfill({ json: { models: [{ name: 'mock-coder:7b', size: 4e9, details: { parameter_size: '7B' } }] } }));
  await page.route('**/ollama/api/show', r => r.fulfill({ json: { capabilities: ['completion', 'tools'] } }));
  await page.route('**/ollama/api/chat', async r => {
    const body = r.request().postDataJSON();
    requests.push(body);
    const last: string = body.messages.at(-1).content;
    const reply = last.startsWith('Here is the current scene')
      ? { ...SCENE, objects: SCENE.objects.map(o => o.id === 'body' ? { ...o, color: '#3b7dd8' } : o) }
      : SCENE;
    const text = JSON.stringify(reply);
    const chunks = text.match(/.{1,60}/g)!.map(part => JSON.stringify({ message: { content: part }, done: false }));
    chunks.push(JSON.stringify({ message: { content: '' }, done: true, eval_count: 321, eval_duration: 2e9, load_duration: 1e8 }));
    await r.fulfill({ contentType: 'application/x-ndjson', body: chunks.join('\n') + '\n' });
  });
}

test('generate, refine and save a model with a (mocked) local model', async ({ page }) => {
  const requests: { messages: { role: string; content: string }[] }[] = [];
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await mockOllama(page, requests);
  await page.goto('/generate.html');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.getByRole('status').filter({ hasText: 'Ollama mock' })).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Ollama model' })).toHaveValue('mock-coder:7b');

  await page.getByRole('button', { name: 'a windmill whose blades turn' }).click();
  await page.getByRole('button', { name: /^Generate/ }).click();
  await expect(page.locator('.gen-versions li')).toHaveCount(1);
  await expect(page.locator('.gen-title')).toHaveText('Spinning top');
  await expect(page.locator('.gen-attempts li').first()).toContainText('accepted');
  await page.locator('.gen-attempts details summary').first().click();
  await expect(page.locator('.gen-attempts')).toContainText('removed unsupported "texture"');
  expect(requests[0].messages[1].content).toContain('a windmill whose blades turn');

  await page.getByLabel('Change this model').fill('make the body blue');
  await page.getByRole('button', { name: 'Apply change' }).click();
  await expect(page.locator('.gen-versions li')).toHaveCount(2);
  expect(requests[1].messages[1].content).toContain('"id":"body"');
  expect(requests[1].messages[1].content).toContain('make the body blue');

  const name = `zz-gen-test-${test.info().workerIndex}`;
  await page.getByLabel('Scene file name').fill(name);
  await page.getByRole('button', { name: 'Save to Studio' }).click();
  await expect(page.getByRole('link', { name: /Open in Studio/ })).toBeVisible();
  const saved = JSON.parse(await readFile(`scenes/${name}.json`, 'utf8'));
  expect(saved.objects.find((o: { id: string }) => o.id === 'body').color).toBe('#3b7dd8');
  expect(saved.camera.position).toHaveLength(3);
  await rm(`scenes/${name}.json`, { force: true });
  expect(errors).toEqual([]);
});

test('explains how to start Ollama when it is not reachable', async ({ page }) => {
  await page.route('**/ollama/**', r => r.fulfill({ status: 502, body: 'Bad gateway' }));
  await page.goto('/generate.html');
  await expect(page.getByText("Can't reach Ollama.")).toBeVisible();
  await expect(page.getByRole('button', { name: /^Generate/ })).toBeDisabled();
});

test('Claude engine: switch, generate through the CLI endpoint, and show cost', async ({ page }) => {
  const bodies: { model: string; effort: string; system: string; content: { type: string; text?: string }[] }[] = [];
  await mockOllama(page, []);
  await page.route('**/api/claude/status', r => r.fulfill({ json: { available: true, version: '9.9.9' } }));
  await page.route('**/api/claude/chat', async r => {
    bodies.push(r.request().postDataJSON());
    const text = `\`\`\`json\n${JSON.stringify(SCENE)}\n\`\`\``;
    const events = [{ type: 'thinking' }, ...text.match(/.{1,50}/gs)!.map(t => ({ type: 'text', text: t })),
      { type: 'done', content: text, outputTokens: 900, apiSeconds: 4, totalSeconds: 5, cost: 0.0412 }];
    await r.fulfill({ contentType: 'application/x-ndjson', body: events.map(e => JSON.stringify(e)).join('\n') + '\n' });
  });
  await page.goto('/generate.html');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByRole('radio', { name: 'Claude · CLI' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Claude Code 9.9.9' })).toBeVisible();
  await page.getByRole('combobox', { name: 'Claude model' }).selectOption('opus');
  await page.getByText('Settings').click();
  await page.getByRole('combobox', { name: 'Claude effort' }).selectOption('high');
  await expect(page.locator('.gen-image label.btn')).not.toHaveClass(/disabled/);

  await page.getByLabel('Describe a 3D model and how it moves').fill('a spinning top');
  await page.getByRole('button', { name: /^Generate/ }).click();
  await expect(page.locator('.gen-title')).toHaveText('Spinning top');
  await expect(page.locator('.gen-versions li').first()).toContainText('Claude Opus');
  await expect(page.locator('.gen-details')).toContainText('$0.04');
  expect(bodies[0].model).toBe('opus');
  expect(bodies[0].effort).toBe('high');
  expect(bodies[0].system).toContain('3D modeler');
  expect(bodies[0].content.at(-1)!.text).toContain('a spinning top');

  await page.reload();
  await expect(page.getByRole('radio', { name: 'Claude · CLI' })).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByRole('combobox', { name: 'Claude model' })).toHaveValue('opus');
});

test('Claude engine explains a missing CLI', async ({ page }) => {
  await mockOllama(page, []);
  await page.route('**/api/claude/status', r => r.fulfill({ json: { available: false, error: '"claude" was not found. Install Claude Code, or set CLAUDE_BIN to its path.' } }));
  await page.goto('/generate.html');
  await page.getByRole('radio', { name: 'Claude · CLI' }).click();
  await expect(page.getByText("Can't run the Claude CLI.")).toBeVisible();
  await expect(page.getByText('set CLAUDE_BIN to its path')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Generate/ })).toBeDisabled();
});
