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
import type { ChatClient, ToolCall } from '../src/agents/ollama.ts';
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

test('edit notes are added numbered, changed, reopened and deleted, and a range of the video is frames of the timeline', () => {
  const at = (id: string) => doc.scenes.findIndex(s => s.id === id), count = doc.scenes[at('count-from-0')], shots = sequenceShots(doc);
  let next = mergeStoryboard(doc, { notes: { add: [
    { id: 'noteaaaa', start: count.start + 2, end: count.start + 5, text: 'Slower push-in.', image: 'refs/look-ref-1.png', at: 1 },
    { id: 'notebbbb', start: count.end - 1, end: count.end + 2, text: 'Carry the shelf across the cut.', at: 2 },
  ] } });
  assert.deepEqual(next.sequence?.notes?.map(n => [n.id, n.n, n.image]), [['noteaaaa', 1, 'refs/look-ref-1.png'], ['notebbbb', 2, undefined]]);
  assert.deepEqual(checkStoryboard(next).errors, []);
  next = mergeStoryboard(next, { notes: { change: { noteaaaa: { text: 'Much slower push-in.', image: 'refs/look-ref-2.png', done: { at: 5 } } }, remove: ['notebbbb'] } });
  next = mergeStoryboard(next, { notes: { add: [{ id: 'notecccc', start: 1, end: 2, text: 'Title earlier.', at: 6 }] } });
  assert.deepEqual(next.sequence?.notes?.map(n => [n.n, n.text, n.image, !!n.done]), [[1, 'Much slower push-in.', 'refs/look-ref-2.png', true], [3, 'Title earlier.', undefined, false]], 'a number is never used again');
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
