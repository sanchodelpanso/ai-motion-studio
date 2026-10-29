import { test, expect, type APIRequestContext, type Page } from '@playwright/test';
import { applyEditOps, describeOp, type EditOp } from '../src/editor/ops.ts';
import type { EditStep } from '../src/editor/api.ts';
import { layoutCut } from '../src/editor/layout.ts';
import { applyMeasuredVoice } from '../src/storyboard/voice-timing.ts';
import { narrationScript } from '../src/storyboard/narration.ts';
import { speakable } from '../src/voice/script.ts';
import type { StoryboardDoc } from '../src/storyboard/types.ts';
import type { SpokenClip, VoiceManifest } from '../src/voice/api.ts';

// The cut's timeline, under the 2D animatic's player, on a storyboard from the repository: zoom, the view it remembers,
// the keys that move the playhead, and the Inspector's levels. Nothing is written: the board is only read, and edits are answered here.
const BOARD = 'why-arr-3-is-instant-but-finding-42-is-n';
// Time enough under a full parallel run: a test cut short while an edit is in flight can let it through to the server,
// which would write it to the board.
test.describe.configure({ timeout: 90_000 });

/** The 2D animatic with the cut's timeline open, viewing or editing (it opens viewing, the first time). */
async function openEditor(page: Page, mode: 'View only' | 'Edit' = 'Edit') {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { if (!sessionStorage.getItem('kept')) { localStorage.clear(); sessionStorage.setItem('kept', '1'); } });
  await page.goto(`/storyboard.html?board=${BOARD}&tab=animatic`);
  await page.getByRole('button', { name: 'Timeline', exact: true }).click();
  await page.getByRole('radio', { name: mode, exact: true }).click();
  await expect(page.locator('.editor-viewport')).toBeVisible();
  return errors;
}

/**
 * The board voiced with 1.5 s sentences, each with a 200 ms pause in it; the server's commit is answered here with
 * the same layout (src/editor/layout.ts) the server uses. Returns the edits sent and the clips.
 */
async function voicedBoard(page: Page, request: APIRequestContext) {
  const source = await (await request.get(`/api/storyboards/${BOARD}`)).json() as StoryboardDoc;
  const unvoiced = { ...source, voice: { script: '', source: 'narration' as const, voice: 'af_heart', speed: 1 } };
  const clips = narrationScript(unvoiced).clips.map((c): SpokenClip => ({ ...c, seconds: 1.5, speed: 1, voice: 'af_heart', engine: 'kokoro', model: 'mlx-community/Kokoro-82M-bf16', text: speakable(c.text), file: `clip-${c.id}.wav`,
    silences: [{ anchor: 'phrase:1@0.70', kind: 'phrase', start: 0.6, end: 0.8 }] }));
  let { doc, voice } = layoutCut(applyMeasuredVoice(unvoiced, clips), { script: source.title, model: 'test', track: 'full.wav', built: 1, clips }) as { doc: StoryboardDoc; voice: VoiceManifest };
  const sent: EditOp[][] = [];
  await page.route(`**/api/storyboards/${BOARD}`, r => r.request().method() === 'GET' ? r.fulfill({ json: doc }) : r.continue());
  await page.route('**/api/voice/status*', r => r.fulfill({ json: { ready: true, problems: [], voices: ['af_heart'], job: null, last: null, manifest: voice } }));
  await page.route(`**/api/edit/analysis/${BOARD}`, r => r.fulfill({ json: { clips: {}, music: {}, effects: {}, pending: 0, total: 0, errors: {} } }));
  await page.route(`**/api/voice/${BOARD}/*`, r => r.fulfill({ status: 404, json: { error: 'none' } }));
  await page.route(`**/api/edit/ops/${BOARD}`, async r => {
    const { ops } = r.request().postDataJSON() as { ops: EditOp[] };
    sent.push(ops);
    const edit = applyEditOps(doc.edit, ops), { edit: _, ...rest } = doc;
    ({ doc, voice } = layoutCut(edit ? { ...rest, edit } : rest, voice) as { doc: StoryboardDoc; voice: VoiceManifest });
    await r.fulfill({ json: { doc, voice } });
  });
  return { sent, clips };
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
  // The 2D animatic and its open timeline are where the board was left.
  await page.reload();
  await expect(page.locator('.editor-viewport')).toBeVisible();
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
    await route.fulfill({ json: { doc, voice: null } });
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
  // Saves go one after another, so the last one is sent a moment after the fader shows it.
  await expect.poll(() => sent.at(-1)).toEqual([{ op: 'bus', bus: 'voice', db: 0 }]);
  expect(errors).toEqual([]);
});

test('pauses and sentences are edited on the timeline, heard while dragged, saved when let go, and undone', async ({ page, request }) => {
  const { sent, clips } = await voicedBoard(page, request);
  const errors = await openEditor(page);
  const length = async () => Number(/· ([\d.]+) s/.exec(await page.locator('.editor-item.scene').first().getAttribute('title') ?? '')?.[1]);
  await page.locator('.editor-viewport').click({ position: { x: 5, y: 10 } });
  await page.keyboard.press('Home');
  await page.keyboard.press('Shift+Z');
  const before = await length();
  // The first sentence's pause: drag its end 100 ms shorter.
  const pause = page.locator('.editor-gap.phrase').first();
  await expect(pause).toHaveAttribute('title', /^Pause · 200 ms/);
  const box = (await pause.boundingBox())!;
  const pps = box.width / 0.2;
  await page.mouse.move(box.x + box.width - 1, box.y + 20);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width - 1 - pps * 0.1, box.y + 20, { steps: 4 });
  // While dragged, it is drawn shorter already, and nothing is saved.
  await expect(pause).toHaveAttribute('title', /^Pause · 10\d ms \(as spoken 200 ms\)/);
  expect(sent).toHaveLength(0);
  await page.mouse.up();
  await expect.poll(() => sent.length).toBe(1);
  expect(sent[0][0]).toMatchObject({ op: 'gap', clip: clips[0].id, anchor: 'phrase:1@0.70' });
  await expect.poll(length).toBeLessThan(before - 0.09);
  await expect(page.locator('#editor-inspector')).toContainText('Pause inside a sentence');
  // [ shortens the selected pause by 50 ms; undo puts back the length before each edit.
  await page.keyboard.press(']');
  await expect.poll(() => sent.length).toBe(2);
  expect((sent[1][0] as { keep: number }).keep).toBeCloseTo((sent[0][0] as { keep: number }).keep + 0.05, 3);
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect.poll(() => sent.length).toBe(4);
  expect(sent[3]).toEqual([{ op: 'set', edit: null }]);
  await expect.poll(length).toBe(before);
  // A sentence dragged later lengthens the breath before it; everything after moves with it. ⌘Z undoes it.
  const second = page.locator('.editor-item.clip').nth(1), cb = (await second.boundingBox())!;
  await page.mouse.move(cb.x + cb.width / 4, cb.y + 8);
  await page.mouse.down();
  await page.mouse.move(cb.x + cb.width / 4 + pps * 0.5, cb.y + 8, { steps: 5 });
  await page.mouse.up();
  await expect.poll(() => sent.length).toBe(5);
  expect(sent[4][0]).toMatchObject({ op: 'sceneGap', key: `breath:${clips[0].id.split('__')[1]}` });
  await expect.poll(length).toBeGreaterThan(before + 0.4);
  await expect(page.locator('#editor-inspector')).toContainText('Sentence');
  await page.keyboard.press('ControlOrMeta+z');
  await expect.poll(() => sent.length).toBe(6);
  await expect.poll(length).toBe(before);
  await expect(page.getByRole('button', { name: 'Redo', exact: true })).toBeEnabled();
  // Dragged down to nothing, a pause stays on the page while it is held, so its drag ends and is saved: at 0 ms.
  const whole = (await pause.boundingBox())!;
  await page.mouse.move(whole.x + whole.width - 1, whole.y + 20);
  await page.mouse.down();
  await page.mouse.move(whole.x - 40, whole.y + 20, { steps: 6 });
  await page.mouse.up();
  await expect.poll(() => sent.length).toBe(7);
  expect(sent[6]).toEqual([{ op: 'gap', clip: clips[0].id, anchor: 'phrase:1@0.70', keep: 0 }]);
  expect(errors).toEqual([]);
});

test('C on a sentence opens its comment box; a waiting sentence has a badge whose × cancels it, and Rewrite sends the rest to the agent', async ({ page, request }) => {
  const { clips } = await voicedBoard(page, request);
  // The board as the page was given it, and the comments and rewrites it asks for, answered here.
  let shown: StoryboardDoc | null = null;
  page.on('response', async r => { if (r.request().method() === 'GET' && r.url().endsWith(`/api/storyboards/${BOARD}`)) shown = await r.json(); });
  const asked: unknown[] = [];
  await page.route(`**/api/storyboards/${BOARD}/findings`, async r => {
    const change = r.request().postDataJSON() as { add?: Record<string, unknown>; remove?: string };
    asked.push(change);
    const was = shown!.review?.findings ?? [];
    const findings = change.add ? [...was, { ...change.add, id: `c${asked.length}`, at: 1 }] : was.filter(f => f.id !== change.remove);
    shown = { ...shown!, review: { revision: 0, ...shown!.review, findings } as StoryboardDoc['review'] };
    await r.fulfill({ json: shown });
  });
  let rewrites = 0;
  await page.route(`**/api/storyboards/${BOARD}/shorten`, r => {
    rewrites++;
    const { scene, part } = { scene: clips[1].id.split('__')[0], part: clips[1].id.split('__')[1] };
    return r.fulfill({ json: { doc: { ...shown!, review: { ...shown!.review!, findings: [] } }, voiced: false, lost: [],
      removed: [], lines: [{ scene, part, was: 'a', say: 'b', asked: null, notes: 1, before: 1.5, after: null, tries: 1 }] } });
  });
  const errors = await openEditor(page);
  await page.locator('.editor-viewport').click({ position: { x: 5, y: 10 } });
  await page.keyboard.press('Home');
  await page.keyboard.press('Shift+Z');
  const second = page.locator('.editor-item.clip').nth(1), cb = (await second.boundingBox())!;
  await page.mouse.move(cb.x + cb.width / 4, cb.y + 8);
  await page.mouse.down();
  await page.mouse.up();
  await expect(second).toHaveClass(/selected/);
  await page.keyboard.press('c');
  const box = page.getByRole('textbox', { name: 'Comment on this sentence' });
  await expect(box).toBeFocused();
  await box.fill('Nvidia is said too often');
  await page.keyboard.press('ControlOrMeta+Enter');
  await expect.poll(() => asked.length).toBe(1);
  expect(asked[0]).toMatchObject({ add: { kind: 'note', text: 'Nvidia is said too often', scenes: [clips[1].id.split('__')[0]], anchor: { section: 'narration' }, reword: { part: clips[1].id.split('__')[1] } } });
  await expect(second).toHaveClass(/waiting/);
  await expect(page.locator('.sentence-notes')).toContainText('Nvidia is said too often');
  await expect(second.locator('.editor-wait')).toHaveAttribute('title', /Waits for Rewrite:\n💬 Nvidia is said too often/);
  // Another sentence commented on, then let go from its badge: taken back, and nothing waits on it.
  const third = page.locator('.editor-item.clip').nth(2), tb = (await third.boundingBox())!;
  await page.mouse.move(tb.x + tb.width / 4, tb.y + 8);
  await page.mouse.down();
  await page.mouse.up();
  await page.keyboard.press('c');
  await box.fill('Too long a word here');
  await page.keyboard.press('ControlOrMeta+Enter');
  await expect(third.locator('.editor-wait')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Rewrite 2 sentences' })).toBeVisible();
  await third.getByRole('button', { name: 'Cancel what this sentence waits for' }).click();
  await expect.poll(() => asked.length).toBe(3);
  expect(asked[2]).toEqual({ remove: 'c2' });
  await expect(third.locator('.editor-wait')).toHaveCount(0);
  await page.getByRole('button', { name: 'Rewrite 1 sentence' }).click();
  await expect.poll(() => rewrites).toBe(1);
  await expect(page.getByRole('status').filter({ hasText: 'Rewrote 1 sentence' })).toBeVisible();
  await expect(second).not.toHaveClass(/waiting/);
  await expect(second.locator('.editor-wait')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('music from the library is placed over a scene, follows it, and fades in by its corner', async ({ page, request }) => {
  let doc = await (await request.get(`/api/storyboards/${BOARD}`)).json() as StoryboardDoc;
  const sent: EditOp[][] = [];
  const library = [{ file: 'music/calm.mp3', prompt: 'Calm bed', model: 'uploaded', built: 1 }, { file: 'music/bright.mp3', prompt: 'Bright theme', model: 'uploaded', built: 2 }];
  await page.route(`**/api/storyboards/${BOARD}`, r => r.request().method() === 'GET' ? r.fulfill({ json: doc }) : r.continue());
  await page.route('**/api/sound/status*', r => r.fulfill({ json: { ready: true, musicModel: 'm', effectsModel: 'e', providers: { local: { ready: true, musicModel: 'm', effectsModel: 'e' }, elevenlabs: { ready: false, problem: 'No key', musicModel: 'm', effectsModel: 'e' } },
    manifest: { built: 1, musicVolume: 0.22, effectsVolume: 0.75, music: library[0], library, effects: [] } } }));
  await page.route('**/api/sound/*/music/*', r => r.fulfill({ status: 404, json: { error: 'none' } }));
  await page.route(`**/api/edit/ops/${BOARD}`, async r => {
    const { ops } = r.request().postDataJSON() as { ops: EditOp[] };
    sent.push(ops);
    doc = { ...doc, edit: applyEditOps(doc.edit, ops) };
    await r.fulfill({ json: { doc, voice: null } });
  });
  const errors = await openEditor(page);
  await page.getByRole('button', { name: 'Inspector' }).click();
  // Unedited, the board's track loops under the whole video.
  await expect(page.locator('.editor-item.cue')).toHaveCount(1);
  await page.getByRole('combobox', { name: 'Section to place music over' }).selectOption({ label: `SC 01 ${doc.scenes[0].short || doc.scenes[0].title}` });
  await page.getByRole('combobox', { name: 'Track of the library' }).selectOption('music/bright.mp3');
  await page.getByRole('button', { name: 'Place', exact: true }).click();
  await expect.poll(() => sent.length).toBe(1);
  expect(sent[0][0]).toMatchObject({ op: 'music', cue: { asset: 'music/bright.mp3', anchor: { from: { scene: doc.scenes[0].id } }, start: doc.scenes[0].start, end: doc.scenes[0].end, loop: true } });
  // Placed music replaces the board's track; the cue covers the scene.
  const cue = page.locator('.editor-item.cue');
  await expect(cue).toHaveCount(1);
  const timeline = (await page.locator('.editor-content').boundingBox())!, box = (await cue.boundingBox())!;
  const pps = timeline.width / doc.duration;
  expect(Math.abs(box.width - (doc.scenes[0].end - doc.scenes[0].start) * pps)).toBeLessThan(3);
  // Its fade in: dragged in by its top-left corner.
  await page.mouse.move(box.x + 3, box.y + 3);
  await page.mouse.down();
  await page.mouse.move(box.x + 3 + pps * 1.5, box.y + 3, { steps: 5 });
  await page.mouse.up();
  await expect.poll(() => sent.length).toBe(2);
  expect((sent[1][0] as { cue: { fadeIn: number } }).cue.fadeIn).toBeGreaterThan(1.2);
  await expect(page.locator('#editor-inspector')).toContainText('Plays over');
  await expect(page.getByRole('combobox', { name: 'Plays over' })).toHaveValue(`scene:${doc.scenes[0].id}`);
  expect(errors).toEqual([]);
});

test('a proposal from the AI is looked at on the timeline, kept in part as one step, and taken back by one undo', async ({ page, request }) => {
  const source = await (await request.get(`/api/storyboards/${BOARD}`)).json() as StoryboardDoc;
  const unvoiced = { ...source, voice: { script: '', source: 'narration' as const, voice: 'af_heart', speed: 1 } };
  const clips = narrationScript(unvoiced).clips.map((c): SpokenClip => ({ ...c, seconds: 1.5, speed: 1, voice: 'af_heart', engine: 'kokoro', model: 'mlx-community/Kokoro-82M-bf16', text: speakable(c.text), file: `clip-${c.id}.wav`,
    silences: [{ anchor: 'phrase:1@0.70', kind: 'phrase', start: 0.6, end: 0.8 }] }));
  let { doc, voice } = layoutCut(applyMeasuredVoice(unvoiced, clips), { script: source.title, model: 'test', track: 'full.wav', built: 1, clips }) as { doc: StoryboardDoc; voice: VoiceManifest };
  const sent: EditOp[][] = [], asked: string[] = [];
  await page.route(`**/api/storyboards/${BOARD}`, r => r.request().method() === 'GET' ? r.fulfill({ json: doc }) : r.continue());
  await page.route('**/api/voice/status*', r => r.fulfill({ json: { ready: true, problems: [], voices: ['af_heart'], job: null, last: null, manifest: voice } }));
  await page.route(`**/api/edit/analysis/${BOARD}`, r => r.fulfill({ json: { clips: {}, music: {}, effects: {}, pending: 0, total: 0, errors: {} } }));
  await page.route(`**/api/voice/${BOARD}/*`, r => r.fulfill({ status: 404, json: { error: 'none' } }));
  await page.route('**/api/providers/status*', r => r.fulfill({ json: [{ id: 'claude', state: 'ready', version: '99.0.0' }, { id: 'codex', state: 'ready', version: '99.0.0' }, { id: 'gemini', state: 'missing' }] }));
  await page.route(`**/api/edit/propose/${BOARD}`, async r => {
    asked.push((r.request().postDataJSON() as { ask: string }).ask);
    await r.fulfill({ json: { title: 'Sync with AI', source: 'ai', base: JSON.stringify(doc.edit ?? null), edits: [
      { op: { op: 'sceneGap', scene: doc.scenes[0].id, key: 'tail', seconds: 1.35 }, why: 'Let the opening land for a second.' },
      { op: { op: 'gap', clip: clips[0].id, anchor: 'phrase:1@0.70', keep: 0.05 }, why: 'Run the first sentence on.' },
    ] } });
  });
  await page.route(`**/api/edit/ops/${BOARD}`, async r => {
    const { ops } = r.request().postDataJSON() as { ops: EditOp[] };
    sent.push(ops);
    const edit = applyEditOps(doc.edit, ops), { edit: _, ...rest } = doc;
    ({ doc, voice } = layoutCut(edit ? { ...rest, edit } : rest, voice) as { doc: StoryboardDoc; voice: VoiceManifest });
    await r.fulfill({ json: { doc, voice } });
  });
  const errors = await openEditor(page);
  const length = async () => Number(/· ([\d.]+) s/.exec(await page.locator('.editor-item.scene').first().getAttribute('title') ?? '')?.[1]);
  const before = await length();
  await page.getByRole('button', { name: 'Inspector' }).click();
  await page.getByRole('textbox', { name: 'What the cut needs' }).fill('Give the opening room to land.');
  await page.getByRole('button', { name: 'Sync with AI' }).click();
  const panel = page.getByRole('region', { name: 'Proposed edits' });
  await expect(panel).toContainText('Let the opening land for a second.');
  expect(asked).toEqual(['Give the opening room to land.']);
  // Looked at before anything is saved: both edits are heard and drawn (+1 s of tail, −150 ms of pause).
  await expect.poll(length).toBeCloseTo(before + 0.85, 2);
  expect(sent).toHaveLength(0);
  await panel.getByRole('checkbox', { name: 'Run the first sentence on.' }).uncheck();
  await expect.poll(length).toBeCloseTo(before + 1, 2);
  await panel.getByRole('button', { name: 'Keep 1 edit' }).click();
  await expect.poll(() => sent.length).toBe(1);
  expect(sent[0]).toEqual([{ op: 'sceneGap', scene: doc.scenes[0].id, key: 'tail', seconds: 1.35 }]);
  await expect(panel).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect.poll(() => sent.length).toBe(2);
  expect(sent[1]).toEqual([{ op: 'set', edit: null }]);
  await expect.poll(length).toBe(before);
  expect(errors).toEqual([]);
});

test('markers are set with M, named and stepped to; the History lists the steps saved and goes back to one', async ({ page, request }) => {
  let doc = await (await request.get(`/api/storyboards/${BOARD}`)).json() as StoryboardDoc;
  const sent: EditOp[][] = [], steps: EditStep[] = [];
  await page.route(`**/api/edit/ops/${BOARD}`, async r => {
    const { ops } = r.request().postDataJSON() as { ops: EditOp[] };
    sent.push(ops);
    const before = doc.edit ?? null;
    doc = { ...doc, edit: applyEditOps(doc.edit, ops) };
    steps.unshift({ at: Date.now(), edits: ops.length, what: ops.map(describeOp), before, after: doc.edit ?? null });
    await r.fulfill({ json: { doc, voice: null } });
  });
  await page.route(`**/api/edit/history/${BOARD}`, r => r.fulfill({ json: { steps } }));
  const errors = await openEditor(page);
  const clock = page.locator('.editor-clock');
  await page.locator('.editor-viewport').click({ position: { x: 5, y: 10 } });
  await page.keyboard.press('Home');
  await page.keyboard.press('Shift+ArrowRight');
  await expect(clock).toHaveText('0:01:00');
  await page.keyboard.press('m');
  await expect.poll(() => sent.length).toBe(1);
  const id = (sent[0][0] as { marker: { id: string } }).marker.id;
  expect(sent[0]).toEqual([{ op: 'marker', marker: { id, t: 1 } }]);
  const marker = page.locator('.editor-marker');
  await expect(marker).toHaveCount(1);
  // A marker changes nothing that plays: the cut is still unedited, with no ducking written in.
  await page.getByRole('button', { name: 'Inspector' }).click();
  await expect(page.locator('.cut-summary > .hint').first()).toHaveText('This cut is unedited: it plays exactly as the storyboard lays it out.');
  // ↓ stops at it on the way to the first cut.
  await page.locator('.editor-viewport').click({ position: { x: 5, y: 10 } });
  await page.keyboard.press('Home');
  await page.keyboard.press('ArrowDown');
  await expect(clock).toHaveText('0:01:00');
  await page.keyboard.press('ArrowDown');
  await expect(clock).toHaveText('0:10:15');
  // Selected, it is named in the Inspector.
  await marker.click();
  const name = page.getByRole('textbox', { name: 'Marker name' });
  await name.fill('The turn');
  await name.press('Enter');
  await expect.poll(() => sent.length).toBe(2);
  expect(sent[1]).toEqual([{ op: 'marker', marker: { id, t: 1, text: 'The turn' } }]);
  // The History of the whole cut: the newest step is where the cut is now; going back is a step of its own.
  await page.getByRole('button', { name: /The whole cut/ }).click();
  const history = page.getByRole('list', { name: 'Steps saved, newest first' }).getByRole('listitem');
  await expect(history).toHaveCount(2);
  await expect(history.first()).toContainText('Marker at 1.0 s: The turn');
  await expect(history.first()).toContainText('now');
  await history.nth(1).getByRole('button', { name: 'Go back' }).click();
  await expect.poll(() => sent.length).toBe(3);
  expect(sent[2]).toEqual([{ op: 'set', edit: { version: 1, markers: [{ id, t: 1 }] } }]);
  await expect(history).toHaveCount(3);
  await expect(history.first()).toContainText('The cut as it was at another step');
  expect(errors).toEqual([]);
});

test('I and O mark a range that ⇧Z zooms to; J K L shuttle; N turns snapping off and it stays off', async ({ page }) => {
  const errors = await openEditor(page);
  const clock = page.locator('.editor-clock');
  await page.locator('.editor-viewport').click({ position: { x: 5, y: 10 } });
  await page.keyboard.press('Home');
  await page.keyboard.press('Shift+ArrowRight');
  await page.keyboard.press('i');
  for (let i = 0; i < 4; i++) await page.keyboard.press('Shift+ArrowRight');
  await page.keyboard.press('o');
  await expect(page.locator('.editor-range')).toHaveAttribute('title', /^Range 0:01\.0–0:05\.0 \(4\.00 s\)/);
  await page.keyboard.press('Shift+Z');
  const pps = await page.locator('.editor-content').evaluate((c: HTMLElement) => c.offsetWidth / Number(c.dataset.duration));
  const width = await page.locator('.editor-viewport').evaluate(v => v.clientWidth);
  expect(Math.abs(pps * 4 - width) / width).toBeLessThan(0.15);
  await page.keyboard.press('x');
  await expect(page.locator('.editor-range')).toHaveCount(0);
  // L plays, again twice as fast; K stops; J plays backwards.
  await page.keyboard.press('l');
  await page.keyboard.press('l');
  await expect(clock).toContainText('· 2×');
  await page.keyboard.press('k');
  await expect(clock).not.toContainText('×');
  const at = await clock.innerText();
  await page.keyboard.press('j');
  await expect(clock).toContainText('· −1×');
  await expect.poll(() => clock.innerText()).not.toBe(`${at} · −1×`);
  await page.keyboard.press('k');
  const snap = page.getByRole('button', { name: 'Snap' });
  await expect(snap).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('n');
  await expect(snap).toHaveAttribute('aria-pressed', 'false');
  // The 2D animatic and its open timeline are where the board was left.
  await page.reload();
  await expect(page.locator('.editor-viewport')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Snap' })).toHaveAttribute('aria-pressed', 'false');
  expect(errors).toEqual([]);
});

test('viewing only plays and scrubs: nothing is selected or dragged; chapters and the arrows move the playhead', async ({ page, request }) => {
  const { sent } = await voicedBoard(page, request);
  const errors = await openEditor(page, 'View only');
  await expect(page.getByRole('button', { name: 'Inspector' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Undo', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Snap' })).toHaveCount(0);
  await expect(page.locator('.editor-timeline .editor-handle')).toHaveCount(0);
  const here = page.locator('.editor-item.scene.on .editor-label .n');
  // A sentence pressed and dragged along scrubs: the playhead follows, nothing is selected and nothing is sent.
  const clip = page.locator('.editor-item.clip').nth(3), cb = (await clip.boundingBox())!;
  await page.mouse.move(cb.x + 2, cb.y + 8);
  await page.mouse.down();
  await page.mouse.move(cb.x + 2 + 60, cb.y + 8, { steps: 4 });
  await page.mouse.up();
  expect(await timeAt(page, cb.x + 62)).toBeGreaterThan(0);
  await expect(page.locator('.editor-timeline .selected')).toHaveCount(0);
  await expect(clip).not.toHaveAttribute('role', 'button');
  // M adds no marker while viewing.
  await page.keyboard.press('m');
  await expect(page.locator('.editor-marker')).toHaveCount(0);
  // A scene clicked near its start goes there; → and ← go from scene to scene.
  await page.locator('.editor-item.scene').nth(1).click({ position: { x: 3, y: 6 } });
  const first = await here.innerText();
  await page.keyboard.press('ArrowRight');
  await expect(here).toHaveText(String(Number(first) + 1).padStart(2, '0'));
  await page.keyboard.press('ArrowLeft');
  await expect(here).toHaveText(first);
  expect(sent).toHaveLength(0);
  // Edit gives the timeline its handles and the Inspector back.
  await page.getByRole('radio', { name: 'Edit', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Inspector' })).toBeVisible();
  await expect(page.locator('.editor-timeline .editor-handle').first()).toBeAttached();
  expect(errors).toEqual([]);
});
