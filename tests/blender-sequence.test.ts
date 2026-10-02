// The whole video built as one Blender sequence, against tests/fixtures/fake-blender.mjs: every scene is a frame
// range of one timeline, a run sees all of them (or the shots picked), and a render cuts the timeline into each
// scene's take, which the storyboard then plays. No Blender, GPU or model is needed.
import { after, afterEach, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chmod, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';
import type { ChatClient, ToolCall } from '../src/generator/ollama.ts';
import { sequenceBudget } from '../src/storyboard/api.ts';
import { BLENDER_SEQUENCE_SYSTEM, blenderSequenceBrief, noteSpan, sequenceCaption, sequenceFrame } from '../src/storyboard/prompt.ts';
import { activeTake, blenderFrames, carryProduction, checkStoryboard, mergeStoryboard, openNotes, parseNoteReplies, scenesIn, sequenceFrames, sequenceShots, shotName, videoFrame, type StoryboardDoc } from '../src/storyboard/types.ts';
import { BLENDER_SHOT_MCP } from '../tools/blender-shot-agent.ts';
import { renumber, takeRenderStatus } from '../tools/blender-shot-render.ts';
import { BLENDER_SEQUENCES_DIR, SHOT_ENV, TAKES_DIR, sequenceFile, sequenceSetup, shotVersions } from '../tools/blender-shot-store.ts';
import { ROOT } from '../tools/scene-store.ts';
import { shotJobStatus, startSequenceJob } from '../tools/shot-job.ts';
import { STORYBOARDS_DIR, readStoryboard, updateStoryboard } from '../tools/storyboard-store.ts';

const FAKE = fileURLToPath(new URL('./fixtures/fake-blender.mjs', import.meta.url));
const arrays = JSON.parse(readFileSync(new URL('../storyboards/arrays.json', import.meta.url), 'utf8')) as StoryboardDoc;
const BOARD = 'zz-blender-sequence-test';
const doc: StoryboardDoc = { ...arrays, id: BOARD, look: { notes: '', refs: [] }, voice: undefined, sequence: undefined, scenes: arrays.scenes.map(({ shot: _, ...s }) => s) };
const FOCUS = ['count-from-0', 'whats-next'];
let log = '';

type Content = { type: string; text?: string };
const textOf = (r: { content: Content[] }) => r.content.filter(c => c.type === 'text').map(c => c.text ?? '').join('\n');
const ops = async () => (await readFile(log, 'utf8')).trim().split('\n').map(l => JSON.parse(l)).filter(e => e.op);

const clean = async () => {
  await rm(path.join(BLENDER_SEQUENCES_DIR, BOARD), { recursive: true, force: true });
  await Promise.all(doc.scenes.map((_, i) => rm(path.join(TAKES_DIR, shotName(doc, i)), { recursive: true, force: true })));
  await rm(path.join(STORYBOARDS_DIR, `${BOARD}.json`), { force: true });
};
before(async () => { await chmod(FAKE, 0o755); await clean(); });
after(clean);
beforeEach(async () => {
  log = path.join(await mkdtemp(path.join(os.tmpdir(), 'fake-blender-')), 'calls.ndjson');
  // Port 9 has nothing listening, so no open Blender is ever found and the sequence builds in the fake one.
  Object.assign(process.env, { BLENDER_BIN: FAKE, FAKE_BLENDER_MODE: 'ok', FAKE_BLENDER_LOG: log, BLENDER_MCP_PORT: '9' });
});
afterEach(() => { delete process.env.FAKE_BLENDER_MODE; delete process.env.BLENDER_MCP_PORT; delete process.env.CS_MOTION_REFERENCES; });

test('the storyboard lays end to end on one timeline, each scene as long as its own shot would be', () => {
  const shots = sequenceShots(doc);
  assert.equal(shots.length, doc.scenes.length);
  assert.equal(shots[0].start, 1);
  shots.forEach((s, i) => {
    assert.equal(s.frames, blenderFrames(doc.scenes[i]));
    if (i) assert.equal(s.start, shots[i - 1].start + shots[i - 1].frames, 'no gap and no overlap');
  });
  assert.equal(sequenceFrames(doc), shots.at(-1)!.start + shots.at(-1)!.frames - 1);
  // A moment in a scene is a frame of the timeline, held inside the scene's own range.
  const i = doc.scenes.findIndex(s => s.id === 'count-from-0');
  assert.equal(sequenceFrame(doc, i)(0), shots[i].start);
  assert.equal(sequenceFrame(doc, i)(1), shots[i].start + 30);
  assert.equal(sequenceFrame(doc, i)(999), shots[i].start + shots[i].frames - 1);
  assert.match(sequenceCaption(doc, i)(0.5, 0, 4), new RegExp(`^Shot 05 “.+”, animatic 1 of 4, at 6\\.0 s into the shot \\(frame ${shots[i].start + 180}\\)`));
});

test('the brief gives every shot its range and the picked ones in full, on the timeline\'s frames', () => {
  const at = (id: string) => doc.scenes.findIndex(s => s.id === id), shots = sequenceShots(doc);
  const brief = blenderSequenceBrief({
    doc, direction: 'One dark studio.', fresh: false, file: '/x/sequence.blend', exists: true, built: true, focus: FOCUS,
    references: { look: ['refs/look.png'], shots: { 'count-from-0': { blocking: [0.1, 0.5], refs: [] } } },
    blendOf: i => i === at('count-from-0') ? '/x/shots/count.blend' : null, scenesDir: '/x/scenes',
  });
  assert.match(brief, new RegExp(`Sequence file: /x/sequence\\.blend\\. One Blender scene, frames 1–${sequenceFrames(doc)} at 30 fps`));
  assert.match(brief, /has been built before and is open/);
  assert.match(brief, /This run works on shots 05, 20\. Every other shot is context/);
  // The map lists every shot; only the picked ones are marked and given in full.
  const first = shots[0], count = shots[at('count-from-0')];
  assert.match(brief, new RegExp(`- 01 cold-open · frames 1–${first.frames} · 0:00–0:16 · “`));
  assert.match(brief, new RegExp(`- 05 count-from-0 · frames ${count.start}–${count.start + count.frames - 1} · .*· THIS RUN`));
  assert.match(brief, /### Shot 05 of 20: /);
  assert.match(brief, /### Shot 20 of 20: /);
  assert.doesNotMatch(brief, /### Shot 01 of 20/, 'a shot outside the run is context, not a section');
  assert.match(brief, /## The other shots, for continuity\n- 01 “/);
  assert.match(brief, new RegExp(`s \\(frames ${count.start}–\\d+\\) “`), 'narration is timed on the timeline');
  assert.match(brief, /blender_references with shot 5 shows its animatic at 1\.2 s, 6\.0 s/);
  assert.match(brief, new RegExp(`/x/shots/count\\.blend: bring across what works .*its frame 1 is frame ${count.start} here`));
  assert.match(brief, /"\/x\/scenes\/refs\/look\.png"/);
  assert.match(brief, /One dark studio\./);
  assert.match(BLENDER_SEQUENCE_SYSTEM, /Never change the frame range, frame rate, resolution or the shot markers/);

  const all = blenderSequenceBrief({ doc, direction: '', fresh: true, file: '/x/s.blend', exists: true, built: false, focus: [], references: { look: [], shots: {} }, blendOf: () => null, scenesDir: '/x' });
  assert.match(all, /This run works on the whole video: all 20 shots, in order\./);
  assert.match(all, /call blender_reset first/);
  assert.match(all, /### Shot 01 of 20: /);
  assert.doesNotMatch(all, /THIS RUN|The other shots/);
  assert.equal(sequenceBudget(2), 20);
  assert.equal(sequenceBudget(20), 40, 'a run on the whole video is capped');
});

async function sequenceServer(env: Record<string, string> = {}) {
  const client = new Client({ name: 'blender-sequence-test', version: '0.0.0' });
  await client.connect(new StdioClientTransport({
    command: process.execPath, args: ['--import', 'tsx', 'mcp/blender-server.ts'], cwd: ROOT, stderr: 'ignore',
    env: { ...process.env, ...env, [SHOT_ENV]: JSON.stringify(sequenceSetup(doc)) } as Record<string, string>,
  }));
  return client;
}

test('the sequence opens with its shots marked, and the agent looks at it a shot at a time', async () => {
  const refs = await mkdtemp(path.join(os.tmpdir(), 'sequence-refs-'));
  await writeFile(path.join(refs, 'look-1.png'), Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64'));
  await writeFile(path.join(refs, 'shot-2-animatic-1.png'), await readFile(path.join(refs, 'look-1.png')));
  await writeFile(path.join(refs, 'references.json'), JSON.stringify([
    { file: 'look-1.png', caption: 'Look reference 1 of 1.' },
    { file: 'shot-2-animatic-1.png', caption: 'Shot 02, animatic 1 of 1.', shot: 2 },
  ]));
  const client = await sequenceServer({ CS_MOTION_REFERENCES: refs });
  const shots = sequenceShots(doc);
  try {
    assert.deepEqual((await client.listTools()).tools.map(t => t.name).sort(), [...BLENDER_SHOT_MCP.tools].sort());
    const reference = textOf(await client.callTool({ name: 'blender_reference', arguments: {} }) as { content: Content[] });
    assert.match(reference, /builds the whole video of the storyboard "zz-blender-sequence-test" as one sequence: 20 shots/);
    assert.match(reference, /# Building the whole video as one sequence/);

    // A time in a shot is a frame of the timeline, and the frame says which shot it is.
    const viewed = textOf(await client.callTool({ name: 'blender_view', arguments: { shot: 2, times: [0.5] } }) as { content: Content[] });
    assert.match(viewed, new RegExp(`Frame ${shots[1].start + 15} · shot 02 bookshelf at 0\\.50 s · \\d+\\.\\d+ s into the video`));
    const opened = (await ops()).find(o => o.op === 'shot_open');
    assert.deepEqual([opened.frames, opened.shots], [sequenceFrames(doc), 20], 'the whole timeline, with every shot to mark');
    assert.deepEqual((await ops()).find(o => o.op === 'view').frames, [shots[1].start + 15]);

    const scene = textOf(await client.callTool({ name: 'blender_scene', arguments: {} }) as { content: Content[] });
    assert.match(scene, /Shots \(a timeline marker on each one's first frame/);
    assert.match(scene, /  01 cold-open · frames 1-\d+ · cuts to camera "Cam 01"/);
    assert.match(scene, /  02 bookshelf · frames \d+-\d+ · no camera bound: still shows "Cam 01"/);

    // Pictures one shot at a time: the look without a shot, a shot's own with it.
    const look = textOf(await client.callTool({ name: 'blender_references', arguments: {} }) as { content: Content[] });
    assert.match(look, /Look reference 1 of 1\./);
    assert.doesNotMatch(look, /Shot 02, animatic/);
    assert.match(look, /call blender_references with shot 1 to 20/);
    const two = await client.callTool({ name: 'blender_references', arguments: { shot: 2 } }) as { content: Content[] };
    assert.match(textOf(two), /^Shot 02, animatic 1 of 1\.$/);
    assert.equal(two.content.filter(c => c.type === 'image').length, 1);
    assert.match(textOf(await client.callTool({ name: 'blender_references', arguments: { shot: 3 } }) as { content: Content[] }), /No pictures were sent for shot 03/);
  } finally {
    await client.close();
    await rm(refs, { recursive: true, force: true });
  }
});

test('frames rendered from a range of the timeline are numbered from 1 again', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'renumber-'));
  try {
    for (let f = 2521; f <= 2530; f++) await writeFile(path.join(dir, `${f}.jpg`), String(f));
    await writeFile(path.join(dir, 'notes.txt'), 'not a frame');
    assert.equal(await renumber(dir, 'jpg', 2521), 10);
    const files = (await readdir(dir)).filter(f => f.endsWith('.jpg')).sort();
    assert.deepEqual(files, Array.from({ length: 10 }, (_, k) => `${String(k + 1).padStart(4, '0')}.jpg`));
    assert.equal(await readFile(path.join(dir, '0001.jpg'), 'utf8'), '2521');
    assert.equal(await readFile(path.join(dir, '0010.jpg'), 'utf8'), '2530');
    // Overlapping names (a range starting at 3 over frames 3-12) never overwrite one another.
    await rm(dir, { recursive: true }); await mkdir(dir);
    for (let f = 3; f <= 12; f++) await writeFile(path.join(dir, `${String(f).padStart(4, '0')}.png`), String(f));
    await renumber(dir, 'png', 3);
    assert.deepEqual(await Promise.all(Array.from({ length: 10 }, (_, k) => readFile(path.join(dir, `${String(k + 1).padStart(4, '0')}.png`), 'utf8'))), Array.from({ length: 10 }, (_, k) => String(k + 3)));
  } finally { await rm(dir, { recursive: true, force: true }); }
});

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
async function until<T>(read: () => T | null | undefined, what: string, ms = 60_000): Promise<T> {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(100)) { const v = read(); if (v) return v; }
  throw new Error(`Timed out waiting for ${what}.`);
}
function scripted(turns: { content?: string; toolCalls?: ToolCall[] }[]): ChatClient {
  let n = 0;
  return { async chat() { const t = turns[Math.min(n++, turns.length - 1)]; return { content: t.content ?? '', ...(t.toolCalls && { toolCalls: t.toolCalls }), evalCount: 0, evalSeconds: 0, loadSeconds: 0, totalSeconds: 0 }; } };
}

test('a run on the whole video is recorded on the sequence, and its draft renders each picked shot into that scene\'s take', async () => {
  await rm(path.join(BLENDER_SEQUENCES_DIR, BOARD), { recursive: true, force: true });
  await updateStoryboard(BOARD, () => doc);
  const client = scripted([
    { toolCalls: [{ name: 'blender_script', arguments: { code: '# Shot 05, beat 1: the shelf\nbuild()' } }] },
    { content: 'One dark studio; shots 05 and 20 are lit and animated.' },
  ]);
  const job = startSequenceJob({ doc, engine: 'ollama', model: 'scripted', direction: 'Light them.', fresh: false, focus: FOCUS, blocking: {}, client });
  assert.deepEqual([job.sequence, job.scene, job.shots], [true, '', FOCUS]);
  const done = await until(() => { const s = shotJobStatus(); return s.last?.id === job.id ? s.last : null; }, 'the run');
  assert.equal(done.error, undefined);
  assert.deepEqual([done.ok, done.written, done.sequence, done.rendering], [true, true, true, true]);

  const rendered = await until(() => { const s = takeRenderStatus(); return s.job ? null : s.last; }, 'the draft render');
  assert.equal(rendered.error, undefined);
  assert.deepEqual([rendered.ok, rendered.sequence, rendered.takes], [true, true, 2]);
  // Each picked shot rendered its own range of the timeline, one Blender per shot.
  const renders = (await readFile(log, 'utf8')).trim().split('\n').map(l => JSON.parse(l)).filter(e => e.argv?.includes('-a'));
  const shots = sequenceShots(doc), ranges = renders.map(r => JSON.parse(JSON.parse(/json\.loads\((".*?")\)\n/.exec(r.argv[r.argv.indexOf('--python-expr') + 1])![1])));
  assert.deepEqual(ranges.map(s => [s.first, s.frames]), FOCUS.map(id => { const s = shots.find(x => x.id === id)!; return [s.start, s.frames]; }));
  assert.ok(renders.every(r => r.argv.includes(sequenceFile(BOARD))));

  const board = await readStoryboard(BOARD);
  assert.equal(board.sequence?.runs?.[0].target, 'blender');
  assert.deepEqual(board.sequence?.runs?.[0].shots, FOCUS);
  assert.equal(board.sequence?.runs?.[0].version, 'v1');
  assert.deepEqual((await shotVersions({ sequence: BOARD })).versions.map(v => [v.id, v.kind]), [['v1', 'run']]);
  for (const id of FOCUS) {
    const i = board.scenes.findIndex(s => s.id === id), take = activeTake(board.scenes[i].shot)!;
    assert.deepEqual([take.from, take.version, take.frames, take.quality], ['sequence', 'v1', blenderFrames(board.scenes[i]), 'draft'], id);
    assert.equal(board.scenes[i].shot?.runs, undefined, 'the run is the sequence\'s, not the shot\'s');
    const files = await readdir(path.join(TAKES_DIR, shotName(board, i), 'takes', take.id!));
    assert.equal(files.filter(f => /^\d{4}\.jpg$/.test(f)).length, take.frames);
    assert.ok(files.includes('0001.jpg') && files.includes('preview.mp4'));
  }
  assert.ok(board.scenes.filter(s => !FOCUS.includes(s.id)).every(s => !s.shot), 'shots outside the run are left alone');

  // A storyboard file with a sequence is valid, and a newer cut keeps it.
  assert.deepEqual(checkStoryboard(board).errors, []);
  assert.deepEqual(carryProduction({ ...doc, scenes: doc.scenes.slice(0, 3) }, board).sequence, board.sequence);
  assert.match(checkStoryboard({ ...board, sequence: { runs: 'x' } }).errors.join(' '), /sequence must be/);
});

test('edit notes are added numbered, changed, reopened and deleted, and a range of the video is frames of the timeline', () => {
  const at = (id: string) => doc.scenes.findIndex(s => s.id === id), count = doc.scenes[at('count-from-0')], shots = sequenceShots(doc);
  let next = mergeStoryboard(doc, { notes: { add: [
    { id: 'noteaaaa', start: count.start + 2, end: count.start + 5, text: 'Slower push-in.', at: 1 },
    { id: 'notebbbb', start: count.end - 1, end: count.end + 2, text: 'Carry the shelf across the cut.', at: 2 },
  ] } });
  assert.deepEqual(next.sequence?.notes?.map(n => [n.id, n.n]), [['noteaaaa', 1], ['notebbbb', 2]]);
  assert.deepEqual(checkStoryboard(next).errors, []);
  next = mergeStoryboard(next, { notes: { change: { noteaaaa: { text: 'Much slower push-in.', done: { at: 5 } } }, remove: ['notebbbb'] } });
  next = mergeStoryboard(next, { notes: { add: [{ id: 'notecccc', start: 1, end: 2, text: 'Title earlier.', at: 6 }] } });
  assert.deepEqual(next.sequence?.notes?.map(n => [n.n, n.text, !!n.done]), [[1, 'Much slower push-in.', true], [3, 'Title earlier.', false]], 'a number is never used again');
  assert.deepEqual(openNotes(next).map(n => n.n), [3]);
  next = mergeStoryboard(next, { notes: { change: { noteaaaa: { done: null } } } });
  assert.equal(next.sequence?.notes?.[0].done, undefined, 'reopened');
  assert.match(checkStoryboard({ ...next, sequence: { notes: [{ ...next.sequence!.notes![0], end: 0 }] } }).errors.join(' '), /sequence\.notes must be edit notes/);

  // Frames: a moment of the video is its scene's frame on the timeline; a range ends on the frame before its end.
  assert.equal(videoFrame(doc, count.start), shots[at('count-from-0')].start);
  assert.equal(videoFrame(doc, count.start + 2), shots[at('count-from-0')].start + 60);
  assert.deepEqual(scenesIn(doc, count.end - 1, count.end + 2), [at('count-from-0'), at('count-from-0') + 1]);
  assert.deepEqual(scenesIn(doc, count.start, count.end), [at('count-from-0')], 'a range ending on a cut is in one shot');
  const span = noteSpan(doc, { start: count.start + 2, end: count.start + 5 });
  assert.deepEqual([span.first, span.last], [shots[at('count-from-0')].start + 60, shots[at('count-from-0')].start + 149]);
  assert.match(span.where, /^shot 05 “.+” at 2\.0–5\.0 s$/);
  assert.match(noteSpan(doc, { start: count.end - 1, end: count.end + 2 }).where, /^shots 05–06, from 11\.0 s into shot 05$/);

  // What a run says about each note.
  const replies = parseNoteReplies('Slowed it down.\n\nNote 1: Push-in over 40 frames.\n- **Note 3**: Title now lands at 0:01.\nnote #4 — nothing to change');
  assert.deepEqual([...replies], [[1, 'Push-in over 40 frames.'], [3, 'Title now lands at 0:01.'], [4, 'nothing to change']]);

  const brief = blenderSequenceBrief({
    doc, direction: '', fresh: false, file: '/x/s.blend', exists: true, built: true, focus: ['count-from-0'],
    notes: [{ id: 'noteaaaa', n: 1, start: count.start + 2, end: count.start + 5, text: 'Slower push-in.', at: 1 }],
    references: { look: [], shots: {} }, blendOf: () => null, scenesDir: '/x',
  });
  assert.match(brief, new RegExp(`### Edit notes on the video[\\s\\S]*- Note 1 · shot 05 “.+” at 2\\.0–5\\.0 s · frames ${span.first}–${span.last} \\(\\d:\\d\\d\\.\\d–\\d:\\d\\d\\.\\d in the video\\): “Slower push-in\\.”`));
  assert.match(brief, /one line per note.*"Note 3: /);
  assert.match(brief, /Edit notes on this shot: Note 1/);
  assert.match(brief, /### Direction for this run\nAddress the edit notes above\./);
});

test('a run given notes addresses them with what it said; a run that changed nothing leaves them open', async () => {
  await rm(path.join(BLENDER_SEQUENCES_DIR, BOARD), { recursive: true, force: true });
  const count = doc.scenes.find(s => s.id === 'count-from-0')!, bookshelf = doc.scenes.find(s => s.id === 'bookshelf')!;
  const noted = mergeStoryboard(doc, { notes: { add: [
    { id: 'noteaaaa', start: count.start + 2, end: count.start + 5, text: 'Slower push-in.', at: 1 },
    { id: 'notebbbb', start: bookshelf.start, end: bookshelf.start + 1, text: 'Warmer wood.', at: 2 },
  ] } });
  await updateStoryboard(BOARD, () => noted);
  const [first] = noted.sequence!.notes!;
  const job = startSequenceJob({
    doc: noted, engine: 'ollama', model: 'scripted', direction: '', fresh: false, focus: ['count-from-0'], notes: [first], blocking: {},
    client: scripted([{ toolCalls: [{ name: 'blender_script', arguments: { code: '# Shot 05: slower push-in\nslow()' } }] }, { content: 'Slowed the camera.\nNote 1: The push-in now takes 40 frames.' }]),
  });
  const done = await until(() => { const s = shotJobStatus(); return s.last?.id === job.id ? s.last : null; }, 'the run');
  assert.deepEqual([done.ok, done.written], [true, true]);
  await until(() => { const s = takeRenderStatus(); return s.job ? null : s.last; }, 'the draft render');
  let board = await readStoryboard(BOARD);
  const run = board.sequence!.runs![0];
  assert.deepEqual(run.notes, ['noteaaaa']);
  assert.deepEqual(board.sequence!.notes!.map(n => [n.n, n.done?.run, n.done?.reply]), [[1, run.at, 'The push-in now takes 40 frames.'], [2, undefined, undefined]], 'only the note it was given');

  // Reopened and given again to a run that only looks: the file is unchanged, so the note stays open.
  board = (await updateStoryboard(BOARD, b => mergeStoryboard(b!, { notes: { change: { noteaaaa: { done: null } } } }))).doc;
  const look = startSequenceJob({
    doc: board, engine: 'ollama', model: 'scripted', direction: '', fresh: false, focus: ['count-from-0'], notes: [board.sequence!.notes![0]], blocking: {},
    client: scripted([{ toolCalls: [{ name: 'blender_scene', arguments: {} }] }, { content: 'Note 1: Looks right already.' }]),
  });
  const looked = await until(() => { const s = shotJobStatus(); return s.last?.id === look.id ? s.last : null; }, 'the second run');
  assert.deepEqual([looked.ok, looked.written], [true, false]);
  assert.equal((await readStoryboard(BOARD)).sequence!.notes![0].done, undefined);
});
