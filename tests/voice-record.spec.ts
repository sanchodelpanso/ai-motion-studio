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
  const reads: string[] = [], read = Buffer.from(wavBytes(Float32Array.from({ length: 24000 * 2 }, (_, i) => 0.3 * Math.sin(i / 24000 * 2 * Math.PI * 200)), 24000));
  await page.route(`**/api/voice/${doc.id}/clip-*.wav`, r => { reads.push(decodeURIComponent(new URL(r.request().url()).pathname.split('/').pop()!)); return r.fulfill({ body: read, contentType: 'audio/wav' }); });

  await page.goto(`/storyboard.html?board=${doc.id}`);
  await page.getByRole('tab', { name: 'Voice-over', exact: true }).click();
  await expect(page.getByRole('combobox', { name: 'Voice engine' })).toHaveValue('mic');
  await page.locator('.voice-side').screenshot({ path: 'test-results/voice-record-side.png' });
  await page.getByRole('button', { name: 'Open the recording studio', exact: true }).click();
  const booth = page.getByRole('region', { name: 'Recording studio' });
  await expect(booth.locator('.prompter-line')).toHaveText(clips[0].text);
  await expect(booth.getByRole('button', { name: 'Record a take' })).toBeEnabled();

  // The line's generated read plays beside its takes to compare (G, again to stop), and the section's run of them.
  await expect(booth.locator('.take-list.generated')).toContainText('Generated · Kokoro af_heart · 2.0 s');
  await page.keyboard.press('g');
  await expect(booth.getByRole('button', { name: 'Stop the generated read' })).toBeVisible();
  expect(reads).toEqual([`clip-${clips[0].id}.wav`]);
  await page.keyboard.press('g');
  await expect(booth.getByRole('button', { name: 'Play the generated read' })).toBeVisible();
  const section = await booth.locator('.studio-page li:not(.studio-next)').count();
  await booth.getByRole('button', { name: 'Play the section generated' }).click();
  await expect(booth.getByRole('button', { name: 'Stop', exact: true })).toBeVisible();
  await expect.poll(() => new Set(reads).size).toBe(section);
  await booth.getByRole('button', { name: 'Stop', exact: true }).click();
  await booth.getByRole('button', { name: 'Record a take' }).focus();

  // A take of the first line, then on into the second without stopping.
  await page.keyboard.press('Space');
  await expect(booth.getByRole('status')).toContainText('Recording');
  await page.waitForTimeout(2300);
  await page.keyboard.press('Enter');
  await expect(booth.locator('.prompter-line')).toHaveText(clips[1].text);
  await expect(booth.getByRole('status')).toContainText('Recording');
  await page.waitForTimeout(2300);
  await page.keyboard.press('Space');
  await expect(booth.locator('.take-list:not(.generated) li')).toHaveCount(1);
  await expect.poll(() => Object.keys(recordings.lines).sort()).toEqual([clips[0].id, clips[1].id].sort());
  expect(recordings.lines[clips[1].id].takes[0].text).toBe(clips[1].text);

  // A second take of the same line is kept beside the first, and becomes the one in use.
  await page.keyboard.press('Space');
  await page.waitForTimeout(1800);
  await page.keyboard.press('Space');
  await expect(booth.locator('.take-list:not(.generated) li')).toHaveCount(2);
  await expect(booth.locator('.take-list:not(.generated) li.on')).toContainText('Take 2');
  await page.keyboard.press('1');
  await expect.poll(() => recordings.lines[clips[1].id].use).toBe(0);
  await expect(booth.locator('.take-list:not(.generated) li.on')).toContainText('Take 1');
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
  await expect(page.getByRole('region', { name: 'Recording studio' }).locator('.prompter-line')).toBeVisible();
  expect(patches[0]).toMatchObject({ engine: 'mic', voice: 'you', speed: 1, generated: { engine: 'kokoro', voice: 'am_michael', speed: 1.15 } });
  await expect(page.getByRole('tab', { name: 'Recording studio' })).toHaveAttribute('aria-selected', 'true');
  await page.getByRole('tab', { name: 'Voice', exact: true }).click();
  await page.getByRole('combobox', { name: 'Voice engine' }).selectOption('kokoro');
  await expect.poll(() => patches.length).toBe(2);
  expect(patches[1]).toMatchObject({ engine: 'kokoro', voice: 'am_michael', speed: 1.15 });
  expect(patches[1]).not.toHaveProperty('generated');
});

test('the voice takes are placed in is chosen on the Voice view; the studio plays them as recorded and has no voice to choose', async ({ page }) => {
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
  // The first line is in the voice-over as its take, the read it replaced kept beside it.
  const placed = { ...clips[0], text: speakable(clips[0].text), seconds: 2, speed: 1, voice: 'you', engine: 'mic', file: `clip-${clips[0].id}.wav`, take: 0, recorded: 1, converted: '["kokoro","af_heart",""]',
    generated: { engine: 'kokoro', voice: 'af_heart', speed: 1.15, seconds: 1.8, text: speakable(clips[0].text), file: `clip-${clips[0].id}.generated.wav` } };
  await page.route('**/api/voice/status*', r => r.fulfill({ json: { ...ready, job: null, last: null, manifest: { script: doc.title, model: 'test', built: 1, clips: [placed] },
    engines: { kokoro: { ...ready, voices: ['af_heart', 'am_michael'] }, qwen: { ...ready, ready: false }, silero: { ...ready, ready: false }, xtts: ready, elevenlabs: { ...ready, ready: false }, mic: ready } } }));
  await page.route('**/api/voice/record/takes*', r => r.fulfill({ json: recordings }));
  await page.route('**/api/voice/record/convert', r => { converted.push(r.request().postDataJSON()); return r.fulfill({ json: { url: '/api/voice/record/b/c/0.0123456789abcdef.wav', seconds: 2, cached: false } }); });
  await page.route(/\/api\/voice\/record\/[^/]+\/[^/]+\/\d+(\.[a-f0-9]{16})?\.wav/, r => r.fulfill({ body: wav, contentType: 'audio/wav' }));

  await page.goto(`/storyboard.html?board=${doc.id}`);
  await page.getByRole('tab', { name: 'Voice-over', exact: true }).click();
  await expect(page.getByRole('combobox', { name: 'Hear your recordings as' })).toHaveValue('["kokoro","af_heart",""]');
  await page.getByRole('button', { name: 'Open the recording studio', exact: true }).click();
  const studio = page.getByRole('region', { name: 'Recording studio' });
  await expect(page.getByRole('tab', { name: 'Recording studio' })).toHaveAttribute('aria-selected', 'true');
  await expect(studio.getByRole('combobox', { name: 'Hear your recordings as' })).toHaveCount(0);
  await expect(studio.getByRole('radiogroup', { name: 'Listen to' })).toHaveCount(0);
  await studio.locator('.studio-page li:not(.studio-next) button').first().click();
  await expect(studio.locator('.take-list.generated')).toContainText('Generated · Kokoro af_heart · 1.8 s');

  // Heard as recorded: nothing is converted.
  await studio.getByRole('button', { name: 'Play take 1' }).click();
  await page.waitForTimeout(300);
  expect(converted).toHaveLength(0);
  await page.screenshot({ path: 'test-results/voice-record-studio.png' });

  // Another voice chosen on the Voice view is the board's; the narrator's own takes it away.
  await page.getByRole('tab', { name: 'Voice', exact: true }).click();
  const as = page.getByRole('combobox', { name: 'Hear your recordings as' });
  await as.selectOption('["kokoro","am_michael",""]');
  await expect.poll(() => patches.at(-1)?.convert).toEqual({ engine: 'kokoro', voice: 'am_michael' });
  await as.selectOption('');
  await expect.poll(() => patches.length).toBe(2);
  expect(patches[1]).not.toHaveProperty('convert');
});

test('XTTS-v2 speaks in your voice, taken from your takes: the Voice tab says how much there is, and what to record when it is too little', async ({ page }) => {
  const doc: StoryboardDoc = { ...structuredClone(source), voice: { ...source.voice!, engine: 'xtts', voice: 'you', speed: 1, source: 'narration' } };
  let clone = { seconds: 2.4, takes: 1 };
  const ready = { ready: true, problems: [], voices: [] };
  await page.route('**/api/storyboards', r => r.fulfill({ json: [{ name: doc.id, title: doc.title, scenes: doc.scenes.length, shots: 0 }] }));
  await page.route(`**/api/storyboards/${doc.id}`, r => r.fulfill({ json: doc }));
  await page.route('**/api/voice/status*', r => r.fulfill({ json: { ...ready, job: null, last: null, manifest: null, clone,
    engines: { kokoro: ready, qwen: ready, silero: ready, xtts: ready, elevenlabs: ready, mic: ready } } }));
  await page.route('**/api/voice/record/takes*', r => r.fulfill({ json: { lines: {} } }));
  await page.goto(`/storyboard.html?board=${doc.id}`);
  await page.getByRole('tab', { name: 'Voice-over', exact: true }).click();
  const voice = page.getByRole('combobox', { name: 'Narrator voice' });
  await expect(voice).toHaveValue('you');
  await expect(voice.locator('option:checked')).toHaveText('Your voice');
  await expect(page.locator('.voice-side .warn-text')).toContainText('2 s so far, and it needs at least 6 s');
  clone = { seconds: 48.2, takes: 9 };
  await page.reload();
  await page.getByRole('tab', { name: 'Voice-over', exact: true }).click();
  await expect(page.locator('.voice-side')).toContainText('taken from 9 of your recorded takes (48 s');
  await expect(page.getByRole('button', { name: 'Preview Your voice' })).toBeEnabled();
  await page.locator('.voice-side').screenshot({ path: 'test-results/voice-cloned.png' });
});

test('on the Voice view, the lines not recorded are spoken in your cloned voice, the recorded ones left alone; the studio has no cloned voice', async ({ page }) => {
  const doc: StoryboardDoc = { ...structuredClone(source), voice: { ...source.voice!, engine: 'mic', voice: 'you', speed: 1, source: 'narration' } };
  const clips = narrationScript(doc).clips;
  const recordings: Recordings = { lines: { [clips[0].id]: { use: 0, takes: [{ take: 0, seconds: 9, recorded: 1, edited: 1, text: clips[0].text, trim: [0, 9], peak: 0.4 }] } } };
  const wav = Buffer.from(wavBytes(Float32Array.from({ length: 24000 * 2 }, (_, i) => 0.3 * Math.sin(i / 24000 * 2 * Math.PI * 200)), 24000));
  const asked: { board: string; text: string }[] = [], generated: { only?: string[]; cloned?: boolean }[] = [];
  const ready = { ready: true, problems: [], voices: [] };
  await page.route('**/api/storyboards', r => r.fulfill({ json: [{ name: doc.id, title: doc.title, scenes: doc.scenes.length, shots: 0 }] }));
  await page.route(`**/api/storyboards/${doc.id}`, r => r.fulfill({ json: doc }));
  await page.route('**/api/voice/status*', r => r.fulfill({ json: { ...ready, job: null, last: null, clone: { seconds: 9, takes: 1 },
    manifest: { script: doc.title, model: 'test', built: 1, clips: clips.map(c => ({ ...c, text: speakable(c.text), seconds: 2, speed: 1, voice: 'af_heart', engine: 'kokoro', file: `clip-${c.id}.wav` })) },
    engines: { kokoro: ready, qwen: ready, silero: ready, xtts: ready, elevenlabs: ready, mic: ready } } }));
  await page.route('**/api/voice/record/takes*', r => r.fulfill({ json: recordings }));
  await page.route('**/api/voice/clone/line', r => { asked.push(r.request().postDataJSON()); return r.fulfill({ json: { key: 'k', url: '/api/voice/preview/0123456789abcdef0123456789abcdef.wav', seconds: 2.4 } }); });
  await page.route('**/api/voice/preview/*.wav', r => r.fulfill({ body: wav, contentType: 'audio/wav' }));
  await page.route('**/api/voice/generate', r => { generated.push(r.request().postDataJSON()); return r.fulfill({ status: 202, json: { id: 'test', board: doc.id, total: 1, done: [] } }); });

  await page.goto(`/storyboard.html?board=${doc.id}`);
  await page.getByRole('tab', { name: 'Voice-over', exact: true }).click();
  await expect(page.locator('.voice-side')).toContainText('Your cloned voice9 s of takes');
  page.once('dialog', d => d.accept());
  await page.getByRole('button', { name: `Speak ${clips.length - 1} not recorded in your cloned voice` }).click();
  await expect.poll(() => generated.length).toBe(1);
  expect(generated[0].cloned).toBe(true);
  expect(generated[0].only).toEqual(clips.slice(1).map(c => c.id));
  await page.locator('.voice-side').screenshot({ path: 'test-results/voice-record-cloned.png' });

  await page.getByRole('tab', { name: 'Recording studio' }).click();
  const studio = page.getByRole('region', { name: 'Recording studio' });
  await expect(studio.locator('.prompter-line')).toBeVisible();
  await expect(studio.getByRole('list', { name: 'This line in your cloned voice' })).toHaveCount(0);
  await page.keyboard.press('c');
  await page.waitForTimeout(300);
  expect(asked).toEqual([]);
});

test('with the microphone, lines whose words changed and have no take are spoken in the voice before it, from the panel or as a section is saved', async ({ page }) => {
  const doc: StoryboardDoc = { ...structuredClone(source), voice: { ...source.voice!, engine: 'mic', voice: 'you', speed: 1, source: 'narration', generated: { engine: 'kokoro', voice: 'am_michael', speed: 1 } } };
  const clips = narrationScript(doc).clips;
  // The second line was spoken with other words; the first has a take of its own.
  const recordings: Recordings = { lines: { [clips[0].id]: { use: 0, takes: [{ take: 0, seconds: 9, recorded: 1, edited: 1, text: clips[0].text, trim: [0, 9], peak: 0.4 }] } } };
  const generated: { only?: string[]; standIn?: boolean }[] = [], edits: { scene: string }[] = [];
  const ready = { ready: true, problems: [], voices: [] };
  await page.route('**/api/storyboards', r => r.fulfill({ json: [{ name: doc.id, title: doc.title, scenes: doc.scenes.length, shots: 0 }] }));
  await page.route(`**/api/storyboards/${doc.id}`, r => r.fulfill({ json: doc }));
  await page.route(`**/api/storyboards/${doc.id}/edit`, r => { edits.push(r.request().postDataJSON()); return r.fulfill({ json: { doc, warnings: [] } }); });
  await page.route('**/api/voice/status*', r => r.fulfill({ json: { ...ready, job: null, last: null,
    manifest: { script: doc.title, model: 'test', built: 1, clips: clips.map((c, i) => ({ ...c, text: i === 1 ? 'Words said before.' : speakable(c.text), seconds: 2, speed: 1, voice: 'af_heart', engine: 'kokoro', file: `clip-${c.id}.wav` })) },
    engines: { kokoro: ready, qwen: ready, silero: ready, xtts: ready, elevenlabs: ready, mic: ready } } }));
  await page.route('**/api/voice/record/takes*', r => r.fulfill({ json: recordings }));
  await page.route('**/api/voice/generate', r => { generated.push(r.request().postDataJSON()); return r.fulfill({ status: 202, json: { id: 'test', board: doc.id, total: 1, done: [] } }); });

  await page.goto(`/storyboard.html?board=${doc.id}`);
  await page.getByRole('tab', { name: 'Voice-over', exact: true }).click();
  await page.getByRole('button', { name: 'Speak 1 changed lines in Kokoro · Michael' }).click();
  await expect.poll(() => generated).toEqual([{ board: doc.id, only: [clips[1].id], standIn: true }]);

  // A part of another section reworded: saved, then spoken with that section's.
  const [scene, part] = clips[2].id.split('__');
  const index = doc.scenes.findIndex(s => s.id === scene), section = page.locator('.voice-section').nth(index);
  await section.getByRole('textbox', { name: `Narration ${part} in section ${index + 1}` }).fill('A line said in new words.');
  await section.getByRole('button', { name: 'Save & speak changed lines' }).click();
  await expect.poll(() => edits.length).toBe(1);
  await expect.poll(() => generated.length).toBe(2);
  expect(generated[1].standIn).toBe(true);
  expect(generated[1].only).toContain(clips[2].id);
});

test('an input chosen before that is no longer there falls back to the system\'s microphone, and the inputs there are are listed', async ({ page }) => {
  const doc: StoryboardDoc = { ...structuredClone(source), voice: { ...source.voice!, engine: 'mic', voice: 'you', speed: 1, source: 'narration' } };
  const ready = { ready: true, problems: [], voices: [] };
  await page.addInitScript(() => localStorage.setItem('ems.booth', JSON.stringify({ deviceId: 'an-input-unplugged-since' })));
  await page.route('**/api/storyboards', r => r.fulfill({ json: [{ name: doc.id, title: doc.title, scenes: doc.scenes.length, shots: 0 }] }));
  await page.route(`**/api/storyboards/${doc.id}`, r => r.fulfill({ json: doc }));
  await page.route('**/api/voice/status*', r => r.fulfill({ json: { ...ready, job: null, last: null, manifest: null, engines: { kokoro: ready, qwen: ready, silero: ready, xtts: ready, elevenlabs: ready, mic: ready } } }));
  await page.route('**/api/voice/record/takes*', r => r.fulfill({ json: { lines: {} } }));
  await page.goto(`/storyboard.html?board=${doc.id}`);
  await page.getByRole('tab', { name: 'Voice-over', exact: true }).click();
  await page.getByRole('button', { name: 'Open the recording studio', exact: true }).click();
  const studio = page.getByRole('region', { name: 'Recording studio' });
  await expect(studio.getByRole('button', { name: 'Record a take' })).toBeEnabled();
  await expect(studio.getByRole('alert')).toHaveCount(0);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('ems.booth')!).deviceId)).toBeUndefined();
  await studio.getByRole('button', { name: 'Studio settings' }).click();
  const input = page.getByRole('group', { name: 'Studio settings' }).getByRole('combobox', { name: 'Input' });
  await expect(input).toHaveValue('');
  await expect.poll(() => input.locator('option').count()).toBeGreaterThan(1);
});

test('a section is read in one take beside its scene, over a timeline of its runs and pauses, and cut into its lines', async ({ page }) => {
  const doc: StoryboardDoc = { ...structuredClone(source), voice: { ...source.voice!, engine: 'mic', voice: 'you', speed: 1, source: 'narration' } };
  // A section with a pause: the-order speaks four parts, then holds.
  const scene = doc.scenes.find(s => s.id === 'the-order')!, clips = narrationScript(doc).clips, ids = clips.filter(c => c.id.startsWith(`${scene.id}__`)).map(c => c.id);
  const recordings: Recordings = { lines: {} }, asked: { scene: string | null; lines: string[]; marks: number[]; bytes: number }[] = [];
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  const ready = { ready: true, problems: [], voices: [] };
  await page.route('**/api/storyboards', r => r.fulfill({ json: [{ name: doc.id, title: doc.title, scenes: doc.scenes.length, shots: 0 }] }));
  await page.route(`**/api/storyboards/${doc.id}`, r => r.fulfill({ json: doc }));
  await page.route('**/api/voice/status*', r => r.fulfill({ json: { ...ready, job: null, last: null, manifest: null, engines: { kokoro: ready, qwen: ready, silero: ready, xtts: ready, elevenlabs: ready, mic: ready } } }));
  await page.route('**/api/voice/record/takes*', r => r.fulfill({ json: recordings }));
  await page.route('**/api/voice/record/scene?*', r => {
    const h = r.request().headers();
    asked.push({ scene: new URL(r.request().url()).searchParams.get('scene'), lines: JSON.parse(decodeURIComponent(h['x-lines'])), marks: JSON.parse(decodeURIComponent(h['x-marks'])), bytes: r.request().postDataBuffer()!.length });
    for (const id of ids) recordings.lines[id] = { use: 0, takes: [{ take: 0, seconds: 1.5, recorded: 1, edited: 1, text: clips.find(c => c.id === id)!.text, trim: [0, 1.5], peak: 0.4 }] };
    return r.fulfill({ json: { recordings: structuredClone(recordings), split: { by: 'marks', lines: [] }, takes: [] } });
  });

  await page.goto(`/storyboard.html?board=${doc.id}`);
  await page.getByRole('tab', { name: 'Voice-over', exact: true }).click();
  await page.getByRole('button', { name: 'Open the recording studio', exact: true }).click();
  const studio = page.getByRole('region', { name: 'Recording studio' });
  // The scenes in one row, as on the other tabs: each says how many of its lines are recorded.
  const strip = studio.getByRole('navigation', { name: 'Scenes' });
  await expect(strip.locator('.chip').nth(doc.scenes.indexOf(scene))).toContainText(`0 of ${ids.length} recorded`);
  await strip.locator('.chip').nth(doc.scenes.indexOf(scene)).click();
  // However many scenes the strip holds, the studio stays as wide as the window: the strip is clipped and moves.
  const width = page.viewportSize()!.width;
  await page.setViewportSize({ width: 1000, height: 900 });
  const [w, ...widths] = await page.evaluate(() => { const d = document.querySelector('.record-studio')!; return [d.clientWidth, ...[...d.querySelectorAll('.scene-strip, .studio-body')].map(el => Math.round(el.getBoundingClientRect().width)), d.scrollWidth, document.documentElement.scrollWidth]; });
  expect(widths).toEqual([w - 40, w, w, 1000]);
  await page.screenshot({ path: 'test-results/voice-record-narrow.png' });
  await page.setViewportSize({ width, height: 900 });
  await expect(studio.locator('.prompter-line')).toHaveText(clips.find(c => c.id === ids[0])!.text);

  // The scene beside the script, and its narration as runs and pauses.
  const picture = studio.locator('.studio-picture');
  await expect(picture.getByRole('img', { name: 'The scene these lines are said over' })).toBeVisible();
  const timeline = picture.getByRole('list', { name: 'The scene\'s narration: runs and pauses' });
  await expect(timeline.locator('.tl-run')).toHaveCount(ids.length);
  await expect(timeline.locator('.tl-pause')).toHaveCount(1);
  await expect(timeline.locator('.tl-run.at')).toHaveCount(1);
  await timeline.locator('.tl-run').nth(2).click();
  await expect(studio.locator('.prompter-line')).toHaveText(clips.find(c => c.id === ids[2])!.text);

  // The whole section in one take, Enter as each line begins: the picture runs from the scene's start. Space records
  // in the mode chosen (W switches it too), and the mode is kept.
  await expect(studio.getByRole('button', { name: 'Record a take' })).toBeEnabled();
  // The time the line has in the scene, and what reading it in that time asks.
  await expect(studio.getByRole('group', { name: 'Pace' })).toHaveCount(0);
  await expect(studio.locator('.pace-facts')).toContainText('Time in the scene');
  await expect(studio.locator('.pace-facts')).toContainText('wpm or faster');
  const mode = studio.getByRole('radiogroup', { name: 'What a take reads' });
  await expect(mode.getByRole('radio', { name: 'Line by line' })).toHaveAttribute('aria-checked', 'true');
  await page.keyboard.press('w');
  await expect(mode.getByRole('radio', { name: 'Whole section' })).toHaveAttribute('aria-checked', 'true');
  await page.keyboard.press('w');
  await mode.getByRole('radio', { name: 'Whole section' }).click();
  await expect(studio.getByRole('button', { name: 'Record the whole section' })).toBeVisible();
  await expect(studio.getByRole('status').filter({ hasText: `Whole section · ${ids.length} lines in one take` })).toBeVisible();
  await studio.locator('.studio-page li[aria-current="true"] button').focus();
  await page.keyboard.press(' ');
  await expect(studio.getByRole('status').filter({ hasText: 'Recording the whole section · line 1 of' })).toBeVisible();
  await expect(studio.locator('.prompter-line')).toHaveText(clips.find(c => c.id === ids[0])!.text);
  await expect.poll(async () => parseFloat((await picture.locator('.picture-head span').nth(1).textContent())!.split(':')[1])).toBeGreaterThan(0.3);
  await page.screenshot({ path: 'test-results/voice-record-whole.png' });
  // The script stays on the line being read until Enter says the next one begins: it never moves on by itself.
  await page.waitForTimeout(1500);
  await expect(studio.locator('.prompter-line')).toHaveText(clips.find(c => c.id === ids[0])!.text);
  await page.keyboard.press('Enter');
  await expect(studio.locator('.prompter-line')).toHaveText(clips.find(c => c.id === ids[1])!.text);
  for (let k = 2; k < ids.length; k++) { await page.waitForTimeout(150); await page.keyboard.press('Enter'); }
  await expect(studio.getByRole('status').filter({ hasText: `line ${ids.length} of ${ids.length}` })).toBeVisible();
  await page.screenshot({ path: 'test-results/voice-record-pace.png' });
  await page.waitForTimeout(300);
  await page.keyboard.press(' ');
  await expect.poll(() => asked.length).toBe(1);
  expect(asked[0].scene).toBe(scene.id);
  expect(asked[0].lines).toEqual(ids);
  expect(asked[0].marks).toHaveLength(ids.length - 1);
  expect(asked[0].marks.every((m, i) => !i || m > asked[0].marks[i - 1])).toBe(true);
  await expect(studio.getByText(`cut into its ${ids.length} lines by your Enter presses`)).toBeVisible();
  await expect(timeline.locator('.tl-run.recorded')).toHaveCount(ids.length);
  await expect(mode.getByRole('radio', { name: 'Whole section' })).toHaveAttribute('aria-checked', 'true');
  // Each take against its line's time in the scene: these runs are shorter than their time.
  await expect(studio.locator('.take-list:not(.generated) .take-flag.under')).toHaveText(/^−\d+\.\d s$/);
  await expect(studio.locator('.pace-facts')).toContainText('Your take1.5 s');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('ems.booth')!).whole)).toBe(true);
  await expect(strip.locator('.chip').nth(doc.scenes.indexOf(scene))).toContainText(`${ids.length} of ${ids.length} recorded`);
  await studio.getByRole('button', { name: 'Studio settings' }).click();
  await expect(page.getByRole('group', { name: 'Studio settings' })).toBeVisible();
  await page.screenshot({ path: 'test-results/voice-record-settings.png' });
  expect(errors).toEqual([]);
});

test('the Voice tab copies the narration of the selected scene, its chapter or the whole video, pauses as SSML breaks', async ({ page }) => {
  const doc: StoryboardDoc = structuredClone(source);
  // A pause in the first scene, to see it copied as a break.
  doc.scenes[0].narration = [...doc.scenes[0].narration, { id: 'pz', pause: 'Beat', seconds: 1.2 }, { id: 'px', say: 'And then it fell.' }];
  const ready = { ready: true, problems: [], voices: [] };
  await page.addInitScript(() => { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t: string) => { (window as unknown as { copied: string[] }).copied.push(t); } } }); (window as unknown as { copied: string[] }).copied = []; });
  await page.route('**/api/storyboards', r => r.fulfill({ json: [{ name: doc.id, title: doc.title, scenes: doc.scenes.length, shots: 0 }] }));
  await page.route(`**/api/storyboards/${doc.id}`, r => r.fulfill({ json: doc }));
  await page.route('**/api/voice/status*', r => r.fulfill({ json: { ...ready, job: null, last: null, manifest: null, engines: { kokoro: ready, qwen: ready, silero: ready, xtts: ready, elevenlabs: ready, mic: ready } } }));
  await page.goto(`/storyboard.html?board=${doc.id}`);
  await page.getByRole('tab', { name: 'Voice-over', exact: true }).click();
  const copied = () => page.evaluate(() => (window as unknown as { copied: string[] }).copied);

  await page.getByRole('button', { name: 'Copy narration' }).click();
  const menu = page.getByRole('menu', { name: 'Copy narration of' });
  await expect(menu.getByRole('menuitem')).toHaveCount(3);
  await page.screenshot({ path: 'test-results/voice-copy-narration.png' });
  await menu.getByRole('menuitem', { name: /^Scene 01/ }).click();
  await expect.poll(copied).toHaveLength(1);
  const [one] = await copied();
  expect(one).toContain('<break time="1.2s" /> And then it fell.');
  expect(one).not.toContain('\n');
  await expect(page.getByRole('button', { name: 'Copy narration' })).toContainText('Copied: Scene 01');

  await page.getByRole('button', { name: 'Copy narration' }).click();
  await menu.getByRole('menuitem', { name: /^Chapter 1/ }).click();
  await page.getByRole('button', { name: 'Copy narration' }).click();
  await menu.getByRole('menuitem', { name: /^Whole video/ }).click();
  await expect.poll(copied).toHaveLength(3);
  const [, chapter, all] = await copied();
  const inChapter = doc.scenes.filter(s => s.chapter === doc.scenes[0].chapter && s.narration.some(n => 'say' in n)).length;
  expect(chapter.split('\n\n')).toHaveLength(inChapter);
  expect(all.split('\n\n')).toHaveLength(doc.scenes.filter(s => s.narration.some(n => 'say' in n)).length);
  expect(all.startsWith(one)).toBe(true);
});
