import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { narrationScript } from '../src/storyboard/narration.ts';
import { speakable } from '../src/voice/script.ts';
import type { StoryboardDoc } from '../src/storyboard/types.ts';

const source = JSON.parse(await readFile('storyboards/what-actually-happens-when-you-buy-a-sto.json', 'utf8')) as StoryboardDoc;

test('voice sections preview audio, save manual edits and review a prompt rewrite', async ({ page }) => {
  let doc = structuredClone(source);
  const requests: { scene?: string; edit?: { narration: unknown[] }; prompt?: string }[] = [];
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => {
    // Exercise section start/stop without generating or playing real audio in the UI test.
    const OriginalAudio = window.Audio;
    window.Audio = class extends OriginalAudio {
      constructor(src?: string) { super(); if (src) setTimeout(() => this.dispatchEvent(new Event('loadedmetadata')), 10); }
      override play() { this.dispatchEvent(new Event('play')); return Promise.resolve(); }
      override pause() {}
    };
  });
  await page.route('**/api/storyboards', r => r.fulfill({ json: [{ name: doc.id, title: doc.title, scenes: doc.scenes.length, shots: 0 }] }));
  await page.route(`**/api/storyboards/${doc.id}`, r => r.fulfill({ json: doc }));
  await page.route('**/api/voice/status*', r => r.fulfill({ json: {
    ready: true, problems: [], voices: ['af_heart'], job: null, last: null,
    manifest: { script: doc.title, model: 'test', track: 'full.wav', built: 1, clips: narrationScript(doc).clips.map(c => ({ ...c, text: speakable(c.text), seconds: 1, speed: doc.voice!.speed, voice: doc.voice!.voice, file: `${c.id}.wav` })) },
  } }));
  await page.route(`**/api/storyboards/${doc.id}/edit`, async r => {
    const body = r.request().postDataJSON(); requests.push(body);
    doc = { ...doc, review: { ...doc.review!, revision: (doc.review?.revision ?? 0) + 1 }, scenes: doc.scenes.map(s => s.id === body.scene ? { ...s, narration: body.edit.narration } : s) };
    await r.fulfill({ json: { doc, warnings: [] } });
  });
  await page.route('**/api/voice/rewrite', r => {
    const body = r.request().postDataJSON(); requests.push(body);
    return r.fulfill({ json: { revision: doc.review?.revision ?? 0, narration: doc.scenes[0].narration.map((n, i) => i === 0 ? { ...n, say: 'Imagine tapping Buy on your phone.' } : n) } });
  });
  await page.route('**/api/voice/generate', r => { requests.push(r.request().postDataJSON()); return r.fulfill({ status: 202, json: { id: 'test', board: doc.id, total: 1, done: [] } }); });
  await page.goto(`/storyboard.html?board=${doc.id}`);
  await page.getByRole('tab', { name: 'Voice-over', exact: true }).click();
  const section = page.locator('.voice-section').first();
  await expect(section.getByRole('button', { name: 'Play section 1', exact: true })).toBeEnabled();
  await section.getByRole('button', { name: 'Play section 1', exact: true }).click();
  await expect(section.getByRole('button', { name: 'Stop section 1', exact: true })).toBeVisible();
  await section.getByRole('button', { name: 'Stop section 1', exact: true }).click();
  const first = section.getByRole('textbox', { name: /^Narration/ }).first();
  await first.fill('You tap Buy on your phone.');
  await section.getByRole('button', { name: 'Save narration', exact: true }).click();
  await expect(section.getByRole('button', { name: 'Save narration', exact: true })).toHaveCount(0);
  expect(requests[0].scene).toBe(doc.scenes[0].id);
  expect(requests[0].edit?.narration[0]).toMatchObject({ id: source.scenes[0].narration[0].id, say: 'You tap Buy on your phone.' });
  await section.getByText('Rewrite narration with a prompt', { exact: true }).click();
  await section.getByRole('textbox', { name: 'Rewrite prompt for section 1', exact: true }).fill('Make the opening more conversational.');
  await section.getByRole('button', { name: 'Suggest new narration', exact: true }).click();
  await expect(first).toHaveValue('Imagine tapping Buy on your phone.');
  // A suggestion alone has not saved anything.
  expect(requests.filter(r => r.edit)).toHaveLength(1);
  await section.getByRole('button', { name: 'Save & generate section audio', exact: true }).click();
  await expect.poll(() => requests.filter(r => !r.edit && !r.prompt).length).toBe(1);
  expect(requests.at(-1)?.scene).toBe(doc.scenes[0].id);
  await page.screenshot({ path: '/tmp/ds-voice-sections.png', fullPage: false });
  expect(errors).toEqual([]);
});

test('the real measured stock storyboard renders its timed 2D frames', async ({ page }) => {
  await page.goto(`/storyboard.html?board=${source.id}`);
  const result = await page.evaluate(async id => {
    const url = '/src/storyboard/sketches/index.ts';
    const { drawSketch, drawnInLook } = await import(url);
    const doc = await (await fetch(`/api/storyboards/${id}`)).json();
    const produced = doc.looks2d.find((l: { id: string }) => l.id === doc.look2d);
    const board = drawnInLook(doc, produced);
    const index = doc.scenes.findIndex((s: { id: string }) => s.id === 'bid-ask-spread');
    const scene = doc.scenes[index];
    const canvas = document.createElement('canvas'); canvas.width = 1600; canvas.height = 900;
    const ctx = canvas.getContext('2d')!;
    let frames = 0;
    for (const [at] of scene.beats) {
      drawSketch(ctx, board, index, (at + 0.8) / (scene.end - scene.start), true);
      if (ctx.getImageData(0, 0, 1600, 900).data.some(v => v !== 0)) frames++;
    }
    canvas.id = 'timing-proof'; document.body.replaceChildren(canvas);
    return { frames, beats: scene.beats.length, measured: !!scene.voiceTiming };
  }, source.id);
  expect(result.measured).toBe(true);
  expect(result.frames).toBe(result.beats);
  await page.locator('#timing-proof').screenshot({ path: '/tmp/ds-stock-timing-frame.png' });
});

test('Qwen selection saves its voice and delivery, and voice previews do not regenerate narration', async ({ page }) => {
  let doc = { ...structuredClone(source), voice: { ...source.voice!, engine: 'kokoro' as const, voice: 'af_heart', speed: 1, instructions: '' } } as StoryboardDoc;
  let previewBody: Record<string, unknown> | undefined, finishPreview: (() => Promise<void>) | undefined, generated = 0;
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => {
    const OriginalAudio = window.Audio;
    window.Audio = class extends OriginalAudio {
      constructor(_src?: string) { super(); }
      override play() { return Promise.resolve(); }
      override pause() {}
    };
  });
  await page.route('**/api/storyboards', r => r.fulfill({ json: [{ name: doc.id, title: doc.title, scenes: doc.scenes.length, shots: 0 }] }));
  await page.route(`**/api/storyboards/${doc.id}`, async r => {
    if (r.request().method() === 'PATCH') doc = { ...doc, ...r.request().postDataJSON() };
    await r.fulfill({ json: doc });
  });
  await page.route('**/api/voice/status*', r => r.fulfill({ json: {
    ready: true, problems: [], voices: ['af_heart'], job: null, last: null, manifest: null,
    engines: { kokoro: { ready: true, problems: [], voices: ['af_heart'] }, qwen: { ready: true, problems: [], voices: ['Ryan', 'Aiden', 'Serena', 'Vivian', 'Uncle_Fu', 'Dylan', 'Eric', 'Ono_Anna', 'Sohee'] } },
  } }));
  await page.route('**/api/voice/preview', async r => {
    previewBody = r.request().postDataJSON();
    finishPreview = () => r.fulfill({ json: { key: 'test', url: '/api/voice/preview/test.wav', seconds: 5 } });
  });
  await page.route('**/api/voice/generate', r => { generated++; return r.fulfill({ json: {} }); });
  await page.goto(`/storyboard.html?board=${doc.id}`);
  await page.getByRole('tab', { name: 'Voice-over', exact: true }).click();
  await page.getByLabel('Voice engine', { exact: true }).selectOption('qwen');
  await expect(page.getByLabel('Narrator voice', { exact: true })).toHaveValue('Ryan');
  await expect(page.getByLabel('Narrator voice').locator('option')).toHaveCount(9);
  await page.getByLabel('Narrator voice').selectOption('Aiden');
  await expect.poll(() => doc.voice?.voice).toBe('Aiden');
  await page.getByLabel('Delivery instructions', { exact: true }).fill('Warm, conversational. Build curiosity.');
  await page.getByRole('button', { name: 'Preview Aiden', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Cancel voice preview', exact: true })).toBeVisible();
  await expect.poll(() => previewBody?.voice).toBe('Aiden');
  expect(previewBody).toMatchObject({ engine: 'qwen', voice: 'Aiden', speed: 1, instructions: 'Warm, conversational. Build curiosity.' });
  await finishPreview!();
  await expect(page.getByRole('button', { name: 'Stop voice preview', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Stop voice preview', exact: true }).click();
  expect(generated).toBe(0);
  expect(doc.voice?.engine).toBe('qwen');
  expect(doc.voice?.instructions).toBe('Warm, conversational. Build curiosity.');
  expect(doc.scenes).toEqual(source.scenes);
  await page.locator('.voice-side').screenshot({ path: '/tmp/ds-qwen-controls.png' });
  await page.getByLabel('Voice engine', { exact: true }).selectOption('kokoro');
  await expect(page.getByLabel('Narrator voice')).toHaveValue('af_heart');
  await expect(page.getByLabel('Delivery instructions', { exact: true })).toHaveCount(0);
  expect(errors).toEqual([]);
});
