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

// What the lighting step's model replies: a lamp fixed in the world that flickers once the top is spinning.
const LIGHTING = {
  stage: { lighting: 'dramatic', ambient: 0.3, keyLight: 0.2, background: '#101522' },
  lights: [{ id: 'lamp', type: 'light', parent: '', kind: 'spot', position: [2, 4, 3], aim: [0, 0.6, 0], color: '#ffd9a8', intensity: 30 }],
  timeline: [{ do: 'to', target: 'lamp', props: { intensity: 5 }, at: 1, duration: 0.1, ease: 'linear', repeat: 6, yoyo: true }],
};

test('draft review endpoint returns a timing report and a rendered storyboard', async ({ request }) => {
  const scene = {
    version: 1, title: 'Review top',
    objects: [
      { id: 'top', type: 'group', position: [0, 0, 0] },
      { id: 'body', type: 'shape', parent: 'top', shape: 'cone', size: [1, 1.2, 1], position: [0, 0.6, 0], color: '#e8603c' },
    ],
    timeline: [{ do: 'by', target: 'top', props: { rotation: [0, 360, 0] }, duration: 2, ease: 'linear', repeat: 2 }],
  };
  const text = await request.post('/api/generator/review', { data: { scene, vision: false } });
  expect(text.ok()).toBe(true);
  await expect(text.json()).resolves.toMatchObject({ text: expect.stringContaining('Storyboard moments') });
  const visual = await request.post('/api/generator/review', { data: { scene, vision: true } });
  expect(visual.ok()).toBe(true);
  const result = await visual.json();
  expect(result.images[0].length).toBeGreaterThan(1000);
});

type OllamaRequest = { messages: { role: string; content: string }[]; options?: { num_ctx?: number } };

async function mockOllama(page: Page, requests: OllamaRequest[]) {
  await page.route('**/api/generator/review', async r => {
    const body = r.request().postDataJSON();
    await r.fulfill({ json: {
      text: 'Storyboard moments:\n1. 0.00s\n2. 5.00s | running: spin',
      ...(body.vision && { images: ['iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='] }),
    } });
  });
  await page.route('**/ollama/api/version', r => r.fulfill({ json: { version: 'mock' } }));
  await page.route('**/ollama/api/tags', r => r.fulfill({ json: { models: [{ name: 'mock-coder:7b', size: 4e9, details: { parameter_size: '7B' } }] } }));
  await page.route('**/ollama/api/show', r => r.fulfill({ json: { capabilities: ['completion', 'tools'] } }));
  await page.route('**/ollama/api/chat', async r => {
    const body = r.request().postDataJSON();
    requests.push(body);
    const refining = body.messages.some((m: { content: string }) => m.content.startsWith('Here is the current scene'));
    const reply = body.messages[0].content.includes('lighting designer') ? LIGHTING
      : refining
      ? { ...SCENE, objects: SCENE.objects.map(o => o.id === 'body' ? { ...o, color: '#3b7dd8' } : o) }
      : SCENE;
    const text = JSON.stringify(reply);
    const chunks = text.match(/.{1,60}/g)!.map(part => JSON.stringify({ message: { content: part }, done: false }));
    chunks.push(JSON.stringify({ message: { content: '' }, done: true, eval_count: 321, eval_duration: 2e9, load_duration: 1e8 }));
    await r.fulfill({ contentType: 'application/x-ndjson', body: chunks.join('\n') + '\n' });
  });
}

test('generate, refine and save a model with a (mocked) local model', async ({ page }) => {
  const requests: OllamaRequest[] = [];
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await mockOllama(page, requests);
  await page.goto('/generate.html');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.getByRole('status').filter({ hasText: 'Ollama mock' })).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Ollama model' })).toHaveValue('mock-coder:7b');

  await page.getByRole('button', { name: 'a windmill with four sails' }).click();
  await page.getByRole('button', { name: /^Generate/ }).click();
  await expect(page.locator('.gen-versions li')).toHaveCount(1);
  await expect(page.locator('.gen-title')).toHaveText('Spinning top');
  await expect(page.locator('.gen-attempts li').first()).toContainText('accepted');
  await page.locator('.gen-attempts details summary').first().click();
  await expect(page.locator('.gen-attempts')).toContainText('removed unsupported "texture"');
  expect(requests[0].messages[1].content).toContain('Build this still 3D scene: a windmill with four sails');
  expect(requests[0].options?.num_ctx).toBe(32768);
  expect(requests[1].messages.at(-1)!.content).toContain('Storyboard moments');

  // Step 1 is a still scene: the timeline in the reply is dropped until the scene is animated.
  await expect(page.locator('.gen-versions li').first()).toContainText('still');
  await expect(page.locator('.gen-attempts')).toContainText('stays still until you animate it');
  await expect(page.getByRole('button', { name: 'Animate', exact: true })).toBeDisabled();

  // Step 2: change the scene as often as needed.
  await page.getByLabel('Change the scene').fill('make the body blue');
  await page.getByRole('button', { name: 'Apply change' }).click();
  await expect(page.locator('.gen-versions li')).toHaveCount(2);
  // Found by its content: how many review turns come before it depends on the review setting.
  const edit = requests.find(r => r.messages[1].content.includes('make the body blue'))!;
  expect(edit.messages[1].content).toContain('"id":"body"');
  expect(edit.messages[1].content).not.toContain('"timeline"');

  // Step 3: animate it. Only a timeline is asked for, and the blue body stays.
  await page.getByRole('button', { name: 'drive forward while the wheels spin' }).click();
  await page.getByRole('button', { name: 'Animate', exact: true }).click();
  await expect(page.locator('.gen-versions li')).toHaveCount(3);
  await expect(page.locator('.gen-versions li').first()).toContainText('animate: drive forward');
  const animate = requests.find(r => r.messages[1].content.includes('Animate it: drive forward'))!;
  expect(animate.messages[0].content).toContain('3D animator');
  expect(animate.messages[1].content).toContain('The scene has no animation yet');
  await expect(page.getByRole('button', { name: 'Update animation' })).toBeVisible();

  // Step 4: light it. Only the lighting is asked for, and the parts and their motion stay as they are.
  await page.getByRole('button', { name: 'night, lit by one flickering lamp' }).click();
  await page.getByRole('button', { name: 'Light scene' }).click();
  await expect(page.locator('.gen-versions li')).toHaveCount(4);
  await expect(page.locator('.gen-versions li').first()).toContainText('light: night, lit by one flickering lamp');
  await expect(page.locator('.gen-versions li').first()).toContainText('1 light');
  const light = requests.find(r => r.messages[1].content.includes('Light it: night, lit by one flickering lamp'))!;
  expect(light.messages[0].content).toContain('lighting designer');
  expect(light.messages[1].content).toContain('body (cone in top, #3b7dd8)');
  await expect(page.getByRole('button', { name: 'Update lighting' })).toBeVisible();

  const name = `zz-gen-test-${test.info().workerIndex}`;
  await page.getByLabel('Scene file name').fill(name);
  await page.getByRole('button', { name: 'Save to Studio' }).click();
  await expect(page.getByRole('link', { name: /Open in Studio/ })).toBeVisible();
  const saved = JSON.parse(await readFile(`scenes/${name}.json`, 'utf8'));
  expect(saved.objects.find((o: { id: string }) => o.id === 'body').color).toBe('#3b7dd8');
  expect(saved.objects.find((o: { id: string }) => o.id === 'lamp')).toMatchObject({ type: 'light', kind: 'spot' });
  expect(saved.stage).toMatchObject({ lighting: 'dramatic', background: '#101522' });
  expect(saved.timeline.filter((s: { target?: string }) => s.target === 'lamp')).toHaveLength(1);
  expect(saved.timeline.some((s: { do: string }) => s.do === 'by')).toBe(true);
  expect(saved.camera.position).toHaveLength(3);
  await rm(`scenes/${name}.json`, { force: true });
  expect(errors).toEqual([]);
});

test('a reply that arrives as reasoning still builds a scene', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await mockOllama(page, []);
  // qwen3-vl keeps its thinking block open through a constrained reply: the whole scene arrives as
  // reasoning and "content" stays empty. Slowly, so the phase and the live preview are observable.
  await page.route('**/ollama/api/chat', async r => {
    const reasoning = 'The windmill needs a tower, a hub and blades that turn. '.repeat(400) + JSON.stringify(SCENE);
    const chunks = reasoning.match(/.{1,40}/g)!.map(part => JSON.stringify({ message: { thinking: part }, done: false }));
    chunks.push(JSON.stringify({ message: { content: '' }, done: true, eval_count: 321, eval_duration: 2e9 }));
    await r.fulfill({ contentType: 'application/x-ndjson', body: chunks.join('\n') + '\n' });
  });
  await page.goto('/generate.html');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.getByRole('combobox', { name: 'Ollama model' })).toHaveValue('mock-coder:7b');

  await page.getByRole('button', { name: 'a windmill with four sails' }).click();
  await page.getByRole('button', { name: /^Generate/ }).click();
  await expect(page.locator('.gen-versions li')).toHaveCount(1);
  await expect(page.locator('.gen-title')).toHaveText('Spinning top');
  await expect(page.locator('.gen-attempts li').first()).toContainText('accepted');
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

  await page.getByLabel('Describe the scene').fill('a spinning top');
  await page.getByRole('button', { name: /^Generate/ }).click();
  await expect(page.locator('.gen-title')).toHaveText('Spinning top');
  await expect(page.locator('.gen-versions li').first()).toContainText('Claude Opus');
  await expect(page.locator('.gen-details')).toContainText('$0.08');
  expect(bodies[0].model).toBe('opus');
  expect(bodies[0].effort).toBe('high');
  expect(bodies[0].system).toContain('3D modeler');
  expect(bodies[0].content.at(-1)!.text).toContain('a spinning top');
  expect(bodies[1].content.some(x => x.type === 'image')).toBe(true);
  expect(bodies[1].content.at(-1)!.text).toContain('Storyboard moments');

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

test('Codex engine: switch, generate through the CLI endpoint, and persist settings', async ({ page }) => {
  const bodies: { model: string; effort: string; prompt: string; images: unknown[]; format: object }[] = [];
  await mockOllama(page, []);
  // The picker offers what the CLI's catalog says this sign-in can use.
  await page.route('**/api/codex/status', route => route.fulfill({ json: { available: true, version: '9.9.9', login: 'Logged in using ChatGPT', models: [{ id: 'gpt-5.3-codex', label: 'GPT-5.3 Codex', note: 'agentic coding model' }] } }));
  await page.route('**/api/codex/chat', async route => {
    const body = route.request().postDataJSON();
    bodies.push(body);
    const sequence = [
      { do: 'appear', target: 'top', style: 'rise' },
      { do: 'by', target: 'top', props: { rotation: [0, 360, 0] }, duration: 2, ease: 'linear', repeat: 4 },
    ];
    const text = JSON.stringify(body.prompt.includes('animation sequence editor') ? { timeline: sequence } : SCENE);
    const events = [
      { type: 'thinking' }, { type: 'text', text },
      { type: 'done', content: text, outputTokens: 720, totalSeconds: 3.5 },
    ];
    await route.fulfill({ contentType: 'application/x-ndjson', body: events.map(event => JSON.stringify(event)).join('\n') + '\n' });
  });
  await page.goto('/generate.html');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByRole('radio', { name: 'Codex · CLI' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Codex CLI 9.9.9' })).toBeVisible();
  await page.getByRole('combobox', { name: 'Codex model' }).selectOption('gpt-5.3-codex');
  await page.getByText('Settings').click();
  await page.getByRole('combobox', { name: 'Codex effort' }).selectOption('xhigh');
  await expect(page.locator('.gen-image label.btn')).not.toHaveClass(/disabled/);

  await page.getByLabel('Describe the scene').fill('a spinning top');
  await page.getByRole('button', { name: /^Generate/ }).click();
  await expect(page.locator('.gen-title')).toHaveText('Spinning top');
  await expect(page.locator('.gen-versions li').first()).toContainText('Codex gpt-5.3-codex');
  expect(bodies[0].model).toBe('gpt-5.3-codex');
  expect(bodies[0].effort).toBe('xhigh');
  expect(bodies[0].prompt).toContain('3D modeler');
  expect(bodies[0].prompt).toContain('a spinning top');
  expect(bodies[0].format).toBeTruthy();

  await page.getByLabel('Describe the animation').fill('drop in, then spin slowly and finish facing front');
  await page.getByRole('button', { name: 'Animate', exact: true }).click();
  await expect(page.locator('.gen-versions li')).toHaveCount(2);
  await expect(page.locator('.gen-versions li').first()).toContainText('animate: drop in');
  expect(bodies[1].prompt).toContain('Storyboard moments');
  expect(bodies[1].images).toHaveLength(1);
  expect(bodies[2].prompt).toContain('animation sequence editor');
  expect(bodies[2].prompt).toContain('Read-only objects');
  expect(bodies[2].prompt).toContain('Animate it: drop in');
  expect(Object.keys((bodies[2].format as { properties: object }).properties)).toEqual(['timeline']);
  expect(bodies[3].prompt).toContain('Storyboard moments');
  const latest = await page.evaluate(() => JSON.parse(localStorage.getItem('cs-motion.generator.versions')!)[0]);
  expect(latest.sequence).toBe(true);
  expect(latest.doc.objects).toHaveLength(SCENE.objects.length);
  expect(latest.doc.timeline[1].repeat).toBe(4);

  await page.reload();
  await expect(page.getByRole('radio', { name: 'Codex · CLI' })).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByRole('combobox', { name: 'Codex model' })).toHaveValue('gpt-5.3-codex');
  await page.getByText('Settings').click();
  await expect(page.getByRole('combobox', { name: 'Codex effort' })).toHaveValue('xhigh');
});

test('Codex engine explains a missing CLI or login', async ({ page }) => {
  await mockOllama(page, []);
  await page.route('**/api/codex/status', route => route.fulfill({ json: { available: false, error: 'Not logged in. Run `codex login`.' } }));
  await page.goto('/generate.html');
  await page.getByRole('radio', { name: 'Codex · CLI' }).click();
  await expect(page.getByText("Can't run the Codex CLI.")).toBeVisible();
  await expect(page.getByText('Not logged in. Run `codex login`.')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Generate/ })).toBeDisabled();
});
