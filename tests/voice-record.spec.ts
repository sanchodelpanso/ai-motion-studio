import { test, expect } from '@playwright/test';
import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { narrationScript } from '../src/storyboard/narration.ts';
import { speakable } from '../src/voice/script.ts';
import type { StoryboardDoc } from '../src/storyboard/types.ts';
import { wavBytes, type RecordedTake, type Recordings } from '../src/voice/recording.ts';

const source = JSON.parse(await readFile('storyboards/what-actually-happens-when-you-buy-a-sto.json', 'utf8')) as StoryboardDoc;
const macChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
// A fake microphone, allowed without asking, that "speaks" in bursts like words (Chrome's own beeps are too short to
// count as speech), on a loop.
const voice = path.join(os.tmpdir(), 'voice-record-spec.wav');
await writeFile(voice, Buffer.from(wavBytes(Float32Array.from({ length: 48000 * 3 }, (_, i) => (i % 28800 < 19200 ? 0.3 : 0.002) * Math.sin(i / 48000 * 2 * Math.PI * 180)), 48000)));
test.use({ launchOptions: { executablePath: process.env.CHROME_PATH || (existsSync(macChrome) ? macChrome : undefined),
  args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', `--use-file-for-fake-audio-capture=${voice}`] } });

test('lines are recorded in the booth take by take, read on with Enter, and placed in the voice-over', async ({ page }) => {
  const doc: StoryboardDoc = { ...structuredClone(source), voice: { ...source.voice!, engine: 'mic', voice: 'you', speed: 1, source: 'narration' } };
  const clips = narrationScript(doc).clips;
  const recordings: Recordings = { lines: {} }, files = new Map<string, Buffer>(), generated: { only?: string[] }[] = [];
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/api/storyboards', r => r.fulfill({ json: [{ name: doc.id, title: doc.title, scenes: doc.scenes.length, shots: 0 }] }));
  await page.route(`**/api/storyboards/${doc.id}`, r => r.fulfill({ json: doc }));
  await page.route('**/api/voice/status*', r => r.fulfill({ json: {
    ready: true, problems: [], voices: [], job: null, last: null,
    manifest: { script: doc.title, model: 'test', track: 'full.wav', built: 1, clips: clips.map(c => ({ ...c, text: speakable(c.text), seconds: 2, speed: 1, voice: 'af_heart', engine: 'kokoro', file: `clip-${c.id}.wav` })) },
  } }));
  await page.route('**/api/voice/record/takes*', r => r.fulfill({ json: recordings }));
  await page.route('**/api/voice/record/take?*', async r => {
    const clip = new URL(r.request().url()).searchParams.get('clip')!, body = r.request().postDataBuffer()!;
    const line = recordings.lines[clip] ?? { takes: [] }, n = line.takes.length;
    const seconds = (body.length - 44) / 2 / 48000;
    const take: RecordedTake = { take: n, seconds, recorded: Date.now(), edited: Date.now(), text: decodeURIComponent(r.request().headers()['x-line-text']), trim: [0, seconds], peak: 0.4 };
    recordings.lines[clip] = { use: n, takes: [...line.takes, take] };
    files.set(`${clip}/${n}`, body);
    await r.fulfill({ json: { recordings: structuredClone(recordings), take } });
  });
  await page.route(/\/api\/voice\/record\/[^/]+\/[^/]+\/\d+\.wav/, r => {
    const [, clip, n] = /record\/[^/]+\/([^/]+)\/(\d+)\.wav/.exec(r.request().url())!;
    return r.fulfill({ body: files.get(`${decodeURIComponent(clip)}/${n}`)!, contentType: 'audio/wav' });
  });
  await page.route('**/api/voice/record/edit', r => {
    const edit = r.request().postDataJSON() as { clip: string; take: number; use?: boolean };
    if (edit.use) recordings.lines[edit.clip].use = edit.take;
    return r.fulfill({ json: structuredClone(recordings) });
  });
  await page.route('**/api/voice/generate', r => { generated.push(r.request().postDataJSON()); return r.fulfill({ status: 202, json: { id: 'test', board: doc.id, total: 1, done: [] } }); });

  await page.goto(`/storyboard.html?board=${doc.id}`);
  await page.getByRole('tab', { name: 'Voice-over', exact: true }).click();
  await expect(page.getByRole('combobox', { name: 'Voice engine' })).toHaveValue('mic');
  await page.locator('.voice-side').screenshot({ path: 'test-results/voice-record-side.png' });
  await page.getByRole('button', { name: 'Open the recording studio', exact: true }).click();
  const booth = page.getByRole('dialog');
  await expect(booth.locator('.prompter-line')).toHaveText(clips[0].text);
  await expect(booth.getByRole('button', { name: 'Record a take' })).toBeEnabled();

  // A take of the first line, then on into the second without stopping.
  await page.keyboard.press('Space');
  await expect(booth.getByRole('status')).toContainText('Recording');
  await page.waitForTimeout(2300);
  await page.keyboard.press('Enter');
  await expect(booth.locator('.prompter-line')).toHaveText(clips[1].text);
  await expect(booth.getByRole('status')).toContainText('Recording');
  await page.waitForTimeout(2300);
  await page.keyboard.press('Space');
  await expect(booth.locator('.take-list li')).toHaveCount(1);
  await expect.poll(() => Object.keys(recordings.lines).sort()).toEqual([clips[0].id, clips[1].id].sort());
  expect(recordings.lines[clips[1].id].takes[0].text).toBe(clips[1].text);

  // A second take of the same line is kept beside the first, and becomes the one in use.
  await page.keyboard.press('Space');
  await page.waitForTimeout(1800);
  await page.keyboard.press('Space');
  await expect(booth.locator('.take-list li')).toHaveCount(2);
  await expect(booth.locator('.take-list li.on')).toContainText('Take 2');
  await page.keyboard.press('1');
  await expect.poll(() => recordings.lines[clips[1].id].use).toBe(0);
  await expect(booth.locator('.take-list li.on')).toContainText('Take 1');
  await expect(booth.locator('.wave-box canvas')).toBeVisible();
  // The section strip shows the recorded lines; the page holds the whole section.
  await expect(booth.locator('.strip-line.recorded')).toHaveCount(2);
  await expect(booth.locator('.studio-page li')).not.toHaveCount(0);
  await page.screenshot({ path: 'test-results/voice-record-booth.png' });

  await booth.getByRole('button', { name: 'Place 2 in the voice-over' }).click();
  await expect.poll(() => generated.length).toBe(1);
  expect(generated[0].only?.sort()).toEqual([clips[0].id, clips[1].id].sort());
  expect(errors).toEqual([]);
});

test('Record with your microphone switches a generated voice to the booth, and switching back restores the voice as it was', async ({ page }) => {
  let doc: StoryboardDoc = { ...structuredClone(source), voice: { ...source.voice!, engine: 'kokoro', voice: 'am_michael', speed: 1.15, source: 'narration' } };
  const patches: StoryboardDoc['voice'][] = [];
  await page.route('**/api/storyboards', r => r.fulfill({ json: [{ name: doc.id, title: doc.title, scenes: doc.scenes.length, shots: 0 }] }));
  await page.route(`**/api/storyboards/${doc.id}`, r => {
    if (r.request().method() === 'PATCH') { const voice = r.request().postDataJSON().voice; patches.push(voice); doc = { ...doc, voice }; }
    return r.fulfill({ json: doc });
  });
  await page.route('**/api/voice/status*', r => r.fulfill({ json: { ready: true, problems: [], voices: ['af_heart', 'am_michael'], job: null, last: null, manifest: null } }));
  await page.route('**/api/voice/record/takes*', r => r.fulfill({ json: { lines: {} } }));
  await page.goto(`/storyboard.html?board=${doc.id}`);
  await page.getByRole('tab', { name: 'Voice-over', exact: true }).click();
  await page.getByRole('button', { name: 'Record with your microphone', exact: true }).click();
  await expect(page.getByRole('dialog').locator('.prompter-line')).toBeVisible();
  expect(patches[0]).toMatchObject({ engine: 'mic', voice: 'you', speed: 1, generated: { engine: 'kokoro', voice: 'am_michael', speed: 1.15 } });
  await page.getByRole('dialog').getByRole('button', { name: 'Close', exact: true }).click();
  await page.getByRole('combobox', { name: 'Voice engine' }).selectOption('kokoro');
  await expect.poll(() => patches.length).toBe(2);
  expect(patches[1]).toMatchObject({ engine: 'kokoro', voice: 'am_michael', speed: 1.15 });
  expect(patches[1]).not.toHaveProperty('generated');
});

test('takes are heard in another voice before they are placed: your voice or converted, A/B, and the voice chosen in the studio', async ({ page }) => {
  let doc: StoryboardDoc = { ...structuredClone(source), voice: { ...source.voice!, engine: 'mic', voice: 'you', speed: 1, source: 'narration', generated: { engine: 'kokoro', voice: 'af_heart', speed: 1.15 }, convert: { engine: 'kokoro', voice: 'af_heart' } } };
  const clips = narrationScript(doc).clips, patches: StoryboardDoc['voice'][] = [], converted: { board: string; clip: string; take: number }[] = [];
  const wav = Buffer.from(wavBytes(Float32Array.from({ length: 48000 * 2 }, (_, i) => 0.3 * Math.sin(i / 48000 * 2 * Math.PI * 220)), 48000));
  const recordings: Recordings = { lines: { [clips[0].id]: { use: 0, takes: [{ take: 0, seconds: 2, recorded: 1, edited: 1, text: clips[0].text, trim: [0, 2], peak: 0.4 }] } } };
  const ready = { ready: true, problems: [], voices: [] };
  await page.route('**/api/storyboards', r => r.fulfill({ json: [{ name: doc.id, title: doc.title, scenes: doc.scenes.length, shots: 0 }] }));
  await page.route(`**/api/storyboards/${doc.id}`, r => {
    if (r.request().method() === 'PATCH') { const voice = r.request().postDataJSON().voice; patches.push(voice); doc = { ...doc, voice }; }
    return r.fulfill({ json: doc });
  });
  await page.route('**/api/voice/status*', r => r.fulfill({ json: { ...ready, job: null, last: null, manifest: null,
    engines: { kokoro: { ...ready, voices: ['af_heart', 'am_michael'] }, qwen: { ...ready, ready: false }, silero: { ...ready, ready: false }, xtts: ready, elevenlabs: { ...ready, ready: false }, mic: ready } } }));
  await page.route('**/api/voice/record/takes*', r => r.fulfill({ json: recordings }));
  await page.route('**/api/voice/record/convert', r => { converted.push(r.request().postDataJSON()); return r.fulfill({ json: { url: '/api/voice/record/b/c/0.0123456789abcdef.wav', seconds: 2, cached: false } }); });
  await page.route(/\/api\/voice\/record\/[^/]+\/[^/]+\/\d+(\.[a-f0-9]{16})?\.wav/, r => r.fulfill({ body: wav, contentType: 'audio/wav' }));

  await page.goto(`/storyboard.html?board=${doc.id}`);
  await page.getByRole('tab', { name: 'Voice-over', exact: true }).click();
  await expect(page.getByRole('combobox', { name: 'Hear your recordings as' })).toHaveValue('["kokoro","af_heart",""]');
  await page.getByRole('button', { name: 'Open the recording studio', exact: true }).click();
  const studio = page.getByRole('dialog');
  await expect(studio.getByRole('radio', { name: 'As Heart' })).toHaveAttribute('aria-checked', 'true');
  await studio.locator('.studio-lines button').first().click();

  // Heard as Heart, the take is converted on the server; heard as recorded, it is not.
  await studio.getByRole('button', { name: 'Play take 1' }).click();
  await expect.poll(() => converted).toEqual([{ board: doc.id, clip: clips[0].id, take: 0 }]);
  await page.keyboard.press('a');
  await expect(studio.getByRole('radio', { name: 'Your voice' })).toHaveAttribute('aria-checked', 'true');
  await studio.getByRole('button', { name: 'Play take 1' }).click();
  await page.waitForTimeout(300);
  expect(converted).toHaveLength(1);
  await page.screenshot({ path: 'test-results/voice-record-studio.png' });

  // Another voice chosen in the studio is the board's; the narrator's own takes it away.
  await studio.getByRole('combobox', { name: 'Hear your recordings as' }).selectOption('["kokoro","am_michael",""]');
  await expect.poll(() => patches.at(-1)?.convert).toEqual({ engine: 'kokoro', voice: 'am_michael' });
  await studio.getByRole('combobox', { name: 'Hear your recordings as' }).selectOption('');
  await expect.poll(() => patches.length).toBe(2);
  expect(patches[1]).not.toHaveProperty('convert');
  await expect(studio.getByRole('radio', { name: 'Your voice' })).toHaveCount(0);
});
