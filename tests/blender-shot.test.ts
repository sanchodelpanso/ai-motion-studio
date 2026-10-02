// Storyboard shots built in Blender, against tests/fixtures/fake-blender.mjs: the shot's .blend carries over
// from run to run, a run goes through the shot job and leaves a draft render behind, and the storyboard plays
// the newest take. No Blender, GPU or model is needed.
import { after, afterEach, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chmod, mkdir, mkdtemp, readFile, readdir, rm, stat, utimes, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';
import type { ChatClient, ToolCall } from '../src/generator/ollama.ts';
import { BLENDER_SHOT_SYSTEM, animaticCaption, blenderShotBrief } from '../src/storyboard/prompt.ts';
import { activeTake, beatsOf, blenderFrames, checkStoryboard, keyMoments, takeFrame, takeUrl, type BlenderTake, type StoryboardDoc } from '../src/storyboard/types.ts';
import { BLENDER_SHOT_MCP } from '../tools/blender-shot-agent.ts';
import { renderSetup, startTakeRender, takeRenderStatus } from '../tools/blender-shot-render.ts';
import { BLENDER_SHOTS_DIR, SHOT_ENV, TAKES_DIR, deleteVersion, ensureVersion, restoreVersion, saveVersion, shotFile, shotSetup, shotVersions } from '../tools/blender-shot-store.ts';
import { ROOT } from '../tools/scene-store.ts';
import { shotJobStatus, startShotJob, stepsOf } from '../tools/shot-job.ts';
import { STORYBOARDS_DIR, readStoryboard, updateStoryboard } from '../tools/storyboard-store.ts';

const FAKE = fileURLToPath(new URL('./fixtures/fake-blender.mjs', import.meta.url));
const arrays = JSON.parse(readFileSync(new URL('../storyboards/arrays.json', import.meta.url), 'utf8')) as StoryboardDoc;
// A board written for After Effects, with beats, sound cues and type timed per scene.
const motion = JSON.parse(readFileSync(new URL('../storyboards/arrays-motion.json', import.meta.url), 'utf8')) as StoryboardDoc;
const BOARD = 'zz-blender-shot-test';
const doc: StoryboardDoc = { ...arrays, id: BOARD, look: { notes: '', refs: [] }, voice: undefined, scenes: arrays.scenes.map(({ shot: _, ...s }) => s) };
const INDEX = doc.scenes.findIndex(s => s.id === 'count-from-0');
const NAME = shotSetup(doc, INDEX).name;
let log = '';

type Content = { type: string; text?: string };
const textOf = (r: { content: Content[] }) => r.content.filter(c => c.type === 'text').map(c => c.text ?? '').join('\n');
/** The ops the fake Blender was asked for, in order. */
const ops = async () => (await readFile(log, 'utf8')).trim().split('\n').map(l => JSON.parse(l)).filter(e => e.op);

const clean = async () => {
  await rm(path.join(BLENDER_SHOTS_DIR, NAME), { recursive: true, force: true });
  await rm(path.join(TAKES_DIR, NAME), { recursive: true, force: true });
  await rm(path.join(STORYBOARDS_DIR, `${BOARD}.json`), { force: true });
};
before(async () => { await chmod(FAKE, 0o755); await clean(); });
after(clean);
beforeEach(async () => {
  log = path.join(await mkdtemp(path.join(os.tmpdir(), 'fake-blender-')), 'calls.ndjson');
  // Port 9 has nothing listening, so no open Blender is ever found and shots build in the fake one.
  Object.assign(process.env, { BLENDER_BIN: FAKE, FAKE_BLENDER_MODE: 'ok', FAKE_BLENDER_LOG: log, BLENDER_MCP_PORT: '9' });
});
afterEach(() => { delete process.env.FAKE_BLENDER_MODE; delete process.env.BLENDER_MCP_PORT; });

async function shotServer(fresh = false) {
  const client = new Client({ name: 'blender-shot-test', version: '0.0.0' });
  await client.connect(new StdioClientTransport({
    command: process.execPath, args: ['--import', 'tsx', 'mcp/blender-server.ts'], cwd: ROOT, stderr: 'ignore',
    env: { ...process.env, [SHOT_ENV]: JSON.stringify(shotSetup(doc, INDEX, fresh)) } as Record<string, string>,
  }));
  return client;
}

test('a shot is one .blend that each run opens, changes and saves, and only "start over" replaces', async () => {
  const first = await shotServer();
  try {
    const tools = (await first.listTools()).tools.map(t => t.name).sort();
    assert.deepEqual(tools, [...BLENDER_SHOT_MCP.tools].sort(), 'the shot tools, and no export to the mesh library');
    const ran = await first.callTool({ name: 'blender_script', arguments: { code: 'build_the_set()' } }) as { content: Content[]; isError?: boolean };
    assert.ok(!ran.isError, textOf(ran));
    const viewed = await first.callTool({ name: 'blender_view', arguments: { times: [0.5], frames: [3] } }) as { content: Content[] };
    assert.match(textOf(viewed), /Frame 3 · 0\.07 s/);
    assert.match(textOf(viewed), /Frame 16 · 0\.50 s/, 'a time becomes its frame at 30 fps');
    assert.equal((await first.callTool({ name: 'blender_bake', arguments: {} }) as { isError?: boolean }).isError, undefined);
  } finally { await first.close(); }
  // New: opened, saved at once so it has a place on disk, then saved after every change (script, bake).
  assert.deepEqual((await ops()).map(o => o.op), ['shot_open', 'save', 'script', 'save', 'view', 'bake', 'save']);
  assert.equal((await ops())[0].frames, blenderFrames(doc.scenes[INDEX]));
  await stat(shotFile(NAME));

  // The next run, in a new Blender, opens what the first one saved.
  await rm(log, { force: true });
  const second = await shotServer();
  try {
    const scene = textOf(await second.callTool({ name: 'blender_scene', arguments: {} }) as { content: Content[] });
    assert.match(scene, /Camera: Shot Camera/);
    assert.match(scene, /Frames 1-\d+ at 30 fps/);
  } finally { await second.close(); }
  assert.deepEqual((await ops()).map(o => [o.op, o.fresh]), [['shot_open', false], ['info', undefined]], 'opened as it is, not saved over');

  // Starting over is asked for once, on the first open of that run.
  await rm(log, { force: true });
  const third = await shotServer(true);
  try { await third.callTool({ name: 'blender_script', arguments: { code: 'start()' } }); } finally { await third.close(); }
  assert.deepEqual((await ops()).map(o => [o.op, o.fresh]), [['shot_open', true], ['save', undefined], ['script', undefined], ['save', undefined]]);
});

test('a crowded shot is described by its groups, not object by object', async () => {
  process.env.FAKE_BLENDER_MODE = 'crowd';
  const client = await shotServer();
  try {
    const scene = textOf(await client.callTool({ name: 'blender_scene', arguments: {} }) as { content: Content[] });
    assert.match(scene, /px_r00_c00 … px_r05_c07: 48 mesh objects named "px_r#_c#", size \[0\.9, 0\.9, 0\.9\] each, placed across x 0\.\.7, y 0\.\.0, z 0\.\.5 · materials clay/);
    assert.match(scene, /48 actions named "px_r#_c#Action" \("px_r00_c00Action" … "px_r05_c07Action"\): frames 1-151, one per object/);
    assert.match(scene, /^body \(mesh\)/m, 'a one-off object keeps its own line');
    assert.ok(scene.split('\n').length < 15);
  } finally { await client.close(); }
});

test('a Blender run\'s log says what each script built and where each look was taken', () => {
  const steps = stepsOf([
    { type: 'tool', name: 'blender_script', arguments: { code: '\n# Beat 2, frames 76-150: the photo breaks into pixel blocks\nfor b in blocks: ...' } },
    { type: 'result', name: 'blender_script', ok: true, summary: 'Ran.', detail: '', images: 0 },
    { type: 'tool', name: 'blender_script', arguments: { code: 'scene.camera.data.lens = 85' } },
    { type: 'result', name: 'blender_script', ok: true, summary: 'Ran.', detail: '', images: 0 },
    { type: 'tool', name: 'blender_view', arguments: { times: [2.5, 8], frames: [1] } },
  ]);
  assert.deepEqual(steps, [
    'blender_script · Beat 2, frames 76-150: the photo breaks into pixel blocks',
    'blender_script · scene.camera.data.lens = 85',
    'blender_view · at 2.5, 8 s · frames 1 · unfinished',
  ]);
});

test('the brief gives the shot its file, its frames and the way to bring a neighbour\'s set across', () => {
  const refs = { blocking: [0.1, 0.5], look: ['refs/look.png'], shot: [] };
  const brief = blenderShotBrief({
    doc, index: INDEX, direction: 'Make the cells clay.', fresh: false, built: () => true, references: refs,
    exists: true, file: '/x/shot.blend', blendOf: i => i === INDEX - 1 ? '/x/previous.blend' : null, scenesDir: '/x/scenes',
  });
  const frames = blenderFrames(doc.scenes[INDEX]);
  assert.match(brief, new RegExp(`Shot file: /x/shot\\.blend\\. Frames 1–${frames} at 30 fps`));
  assert.match(brief, /The shot has been built before and is open/);
  const started = blenderShotBrief({ doc, index: INDEX, direction: '', fresh: false, built: () => false, references: refs, exists: true, file: '/x/shot.blend', blendOf: () => null, scenesDir: '/x' });
  assert.match(started, /exists but no run has built it: it may be empty/, 'a file made by "Open in Blender" is not mistaken for a built shot');
  assert.match(brief, /s \(frames 1–\d+\) “/, 'narration is timed in frames too');
  assert.match(brief, /bpy\.data\.libraries\.load\(path, link=False\)/);
  assert.match(brief, /"\/x\/scenes\/refs\/look\.png"/);
  assert.match(brief, /Call blender_references/);
  assert.match(brief, /Make the cells clay\./);
  assert.match(BLENDER_SHOT_SYSTEM, /Never rebuild it unless the brief says to start over/);
  assert.match(BLENDER_SHOT_SYSTEM, /Do not copy that look/);
  assert.match(brief, /### From the 2D animatic to 3D motion design/);
  const fresh = blenderShotBrief({ doc, index: INDEX, direction: '', fresh: true, built: () => false, references: refs, exists: true, file: '/x/shot.blend', blendOf: () => null, scenesDir: '/x' });
  assert.match(fresh, /call blender_reset first/);
});

test('a storyboard written for After Effects reaches the brief as beats, sound cues and type, each on its frame', () => {
  const i = motion.scenes.findIndex(s => s.id === 'cold-open'), scene = motion.scenes[i];
  const brief = blenderShotBrief({ doc: motion, index: i, direction: '', fresh: false, built: () => false, references: { blocking: keyMoments(scene), look: [], shot: [] }, exists: false, file: '/x/shot.blend', blendOf: () => null, scenesDir: '/x' });
  assert.match(brief, /### Beats \(what happens when; the animatic shows each one\)\n- 0\.0 s · frame 1: Phone pops in, photo on screen\n- 2\.5 s · frame 76: Punch-in 1/);
  assert.match(brief, /### Sound cues: land motion on these frames\n- 0\.1 s · frame 4: pop/);
  assert.match(brief, /### Type on screen, verbatim, from these frames\n- 12\.0 s · frame 361: HOW DO WE KEEP THINGS IN ORDER\?/);
  assert.match(brief, /A precomp that scales in with overshoot becomes an object that pops in with weight/);

  // One animatic frame per beat, once it has landed, plus the end; each captioned with its beat.
  const moments = keyMoments(scene);
  assert.equal(moments.length, beatsOf(scene).length + 1);
  assert.ok(moments.every((f, k) => f > (beatsOf(scene)[k]?.[0] ?? 0) / 16));
  const caption = animaticCaption(motion, i)(moments[1], 1, moments.length);
  assert.match(caption, /^Animatic 2 of 7, at 3\.3 s \(frame 100\), beat “Punch-in 1: the photo breaks into pixels”\. A flat 2D sketch/);
  // A board without beats still gets frames, evenly spaced.
  assert.deepEqual(keyMoments(doc.scenes[INDEX]), [0.1, 0.38, 0.66, 0.94]);
});

test('every state of a shot worth going back to is a version, and any version can be the working file again', async () => {
  await rm(path.join(BLENDER_SHOTS_DIR, NAME), { recursive: true, force: true });
  assert.equal(await ensureVersion(NAME), null, 'no file, no version');
  const file = shotFile(NAME);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, 'the shot as a run left it');

  // A file from before versions were kept becomes v1 the first time anything needs a version of it.
  assert.equal(await ensureVersion(NAME), 'v1');
  assert.equal(await ensureVersion(NAME), 'v1', 'an unchanged file is the version it already is');
  assert.deepEqual(await shotVersions(NAME).then(v => [v.working, v.versions[0].label]), ['v1', 'The shot as it was before versions were kept']);

  // Edits made by hand in Blender change the file: they are caught as a version before anything replaces them.
  await writeFile(file, 'with the user\'s edits');
  await utimes(file, new Date(), new Date(Date.now() + 5000));
  assert.equal((await shotVersions(NAME)).working, null, 'the working file has changed since v1');
  assert.equal(await ensureVersion(NAME, 'Before a run'), 'v2');
  await writeFile(file, 'what the next run made');
  await utimes(file, new Date(), new Date(Date.now() + 10000));
  const v3 = await saveVersion(NAME, { label: 'Built the camera move', kind: 'run', run: 42 });
  assert.deepEqual([v3?.id, v3?.kind, v3?.run], ['v3', 'run', 42]);

  // Going back: the file is v1 again, and nothing in between is lost.
  await restoreVersion(NAME, 'v1');
  assert.equal(await readFile(file, 'utf8'), 'the shot as a run left it');
  const now = await shotVersions(NAME);
  assert.equal(now.working, 'v1');
  assert.deepEqual(now.versions.map(v => v.id), ['v3', 'v2', 'v1']);
  assert.equal(await ensureVersion(NAME), 'v1', 'a restored version is not saved again');

  await deleteVersion(NAME, 'v2');
  assert.deepEqual((await shotVersions(NAME)).versions.map(v => v.id), ['v3', 'v1']);
  assert.equal((await saveVersion(NAME, { label: 'again', kind: 'manual' }))?.id, 'v4', 'numbers are never reused');
  await assert.rejects(restoreVersion(NAME, 'v2'), /no version v2/);
  await rm(path.join(BLENDER_SHOTS_DIR, NAME), { recursive: true, force: true });
});

test('the storyboard plays the newest take, at the frame for the moment, unless it is set to the CS Motion scene', () => {
  const take = (quality: 'draft' | 'final', at: number): BlenderTake => ({ quality, at, fps: 30, frames: 90, width: 960, height: 540, ext: 'jpg', engine: 'BLENDER_EEVEE', seconds: 1, source: 0 });
  const takes = [take('final', 2), take('draft', 1)];
  assert.equal(activeTake({ blender: { takes } })?.quality, 'final');
  assert.equal(activeTake({ blender: { takes, take: 'draft' } })?.quality, 'draft', 'the take picked plays');
  assert.equal(activeTake({ blender: { takes, take: 'gone' } })?.quality, 'final', 'a pick that is gone falls back to the newest');
  const kept = { ...take('draft', 3), id: 'draft-abc', version: 'v2' };
  assert.equal(takeUrl('shot-a', kept, 'preview.mp4'), '/api/blender-shots/shot-a/takes/draft-abc/preview.mp4?v=3');
  assert.equal(takeUrl('shot-a', takes[1], 'preview.mp4'), '/api/blender-shots/shot-a/draft/preview.mp4?v=1', 'a take from before ids keeps its folder');
  assert.equal(activeTake({ blender: { takes }, use: 'scene' }), null);
  assert.equal(activeTake({ scene: 'x' }), null);
  assert.equal(takeFrame(takes[0], 0), 1);
  assert.equal(takeFrame(takes[0], 1), 31);
  assert.equal(takeFrame(takes[0], 99), 90, 'past the end it holds the last frame');

  const withTakes = structuredClone(doc);
  withTakes.scenes[INDEX].shot = { use: 'blender', blender: { takes } };
  assert.deepEqual(checkStoryboard(withTakes).errors, []);
  withTakes.scenes[INDEX].shot = { blender: { takes: [{ ...takes[0], ext: 'gif' as 'jpg' }] } };
  assert.match(checkStoryboard(withTakes).errors.join(' '), /takes must be rendered takes/);
});

test('the render setup pins the storyboard\'s frames and the quality\'s engine', () => {
  const draft = renderSetup('draft', 75, '/tmp/out');
  const settings = JSON.parse(JSON.parse(/json\.loads\((".*?")\)\n/.exec(draft)![1]));
  assert.deepEqual(settings, { engine: 'BLENDER_EEVEE', samples: 16, width: 960, height: 540, ext: 'jpg', frames: 75, fps: 30, out: `/tmp/out${path.sep}` });
  assert.match(renderSetup('final', 75, '/tmp/out'), /"CYCLES"/);
});

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
async function until<T>(read: () => T | null | undefined, what: string, ms = 30_000): Promise<T> {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(100)) { const v = read(); if (v) return v; }
  throw new Error(`Timed out waiting for ${what}.`);
}

function scripted(turns: { content?: string; toolCalls?: ToolCall[] }[]): ChatClient {
  let n = 0;
  return { async chat() { const t = turns[Math.min(n++, turns.length - 1)]; return { content: t.content ?? '', ...(t.toolCalls && { toolCalls: t.toolCalls }), evalCount: 0, evalSeconds: 0, loadSeconds: 0, totalSeconds: 0 }; } };
}

test('a Blender run is recorded on the shot and leaves a draft render the storyboard plays', async () => {
  await rm(path.join(BLENDER_SHOTS_DIR, NAME), { recursive: true, force: true });
  await updateStoryboard(BOARD, () => doc);
  const client = scripted([
    { toolCalls: [{ name: 'blender_script', arguments: { code: 'build()' } }] },
    { content: 'Two clay cells on a dark stage; the cyan pulse jumps to slot 4.' },
  ]);
  const job = startShotJob({ doc, index: INDEX, engine: 'ollama', model: 'scripted', direction: 'Build it.', fresh: false, target: 'blender', blocking: [], client });
  assert.equal(job.target, 'blender');
  const done = await until(() => { const s = shotJobStatus(); return s.last?.id === job.id ? s.last : null; }, 'the run');
  assert.equal(done.error, undefined);
  assert.equal(done.ok, true);
  assert.equal(done.written, true);
  assert.equal(done.rendering, true, 'a run that changed the shot starts a draft');

  const rendered = await until(() => takeRenderStatus().last, 'the draft render');
  assert.equal(rendered.error, undefined);
  assert.equal(rendered.take?.quality, 'draft');
  const frames = blenderFrames(doc.scenes[INDEX]);
  const take = rendered.take!;
  assert.match(take.id ?? '', /^draft-[a-z0-9]+$/);
  const files = await readdir(path.join(TAKES_DIR, NAME, 'takes', take.id!));
  assert.equal(files.filter(f => f.endsWith('.jpg')).length, frames);
  assert.ok(files.includes('preview.mp4'));

  const board = await readStoryboard(BOARD);
  const shot = board.scenes[INDEX].shot!;
  assert.equal(shot.scene, undefined, 'a Blender run does not claim a CS Motion scene');
  assert.equal(shot.runs?.[0].target, 'blender');
  assert.equal(activeTake(shot)?.frames, frames);
  // The run left a version, and the draft was rendered from it.
  assert.equal(shot.runs?.[0].version, 'v1');
  assert.equal(take.version, 'v1');
  assert.deepEqual((await shotVersions(NAME)).versions.map(v => [v.id, v.kind, v.label]), [['v1', 'run', 'Two clay cells on a dark stage; the cyan pulse jumps to slot 4.']]);
});

test('an empty shot is refused instead of rendered as minutes of grey', async () => {
  await updateStoryboard(BOARD, () => doc);
  await rm(path.join(TAKES_DIR, NAME), { recursive: true, force: true });
  process.env.FAKE_BLENDER_MODE = 'render-empty';
  await startTakeRender({ doc, index: INDEX, quality: 'draft' });
  const done = await until(() => { const s = takeRenderStatus(); return s.job ? null : s.last; }, 'the render');
  assert.equal(done.ok, false);
  assert.match(done.error ?? '', /The shot is empty.*Build it in Blender first/);
  assert.deepEqual(await readdir(path.join(TAKES_DIR, NAME, 'takes')), []);
});

test('a render that comes up short fails and keeps the take it had', async () => {
  await updateStoryboard(BOARD, () => doc);
  await rm(path.join(TAKES_DIR, NAME), { recursive: true, force: true });
  process.env.FAKE_BLENDER_MODE = 'render-short';
  await startTakeRender({ doc, index: INDEX, quality: 'draft' });
  const done = await until(() => { const s = takeRenderStatus(); return s.job ? null : s.last; }, 'the render');
  assert.equal(done.ok, false);
  assert.match(done.error ?? '', /rendered \d+ of \d+ frames.*no camera/);
  assert.deepEqual(await readdir(path.join(TAKES_DIR, NAME, 'takes')), [], 'nothing half-rendered is left behind');
  assert.equal((await readStoryboard(BOARD)).scenes[INDEX].shot?.blender, undefined);
});
