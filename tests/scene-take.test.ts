import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { splitSceneTake } from '../src/voice/scene-take.ts';
import { wavBytes } from '../src/voice/recording.ts';

const data = await mkdtemp(path.join(os.tmpdir(), 'scene-take-'));
process.env.CS_MOTION_DATA = data;
const { addSceneTake } = await import('../tools/voice-record.ts');
test.after(() => rm(data, { recursive: true, force: true }));

const RATE = 16000;
/** Room noise with speech (a tone) in these runs, in seconds. */
const take = (runs: [number, number][], seconds: number) => Float32Array.from({ length: Math.round(seconds * RATE) }, (_, i) => {
  const t = i / RATE;
  return (runs.some(([a, b]) => t >= a && t < b) ? 0.2 * Math.sin(2 * Math.PI * 220 * t) : 0) + 0.001 * Math.sin(i * 12.9898);
});
// Three lines; the second has a short pause inside it, shorter than those between the lines.
const runs: [number, number][] = [[0.3, 1.8], [2.6, 3.4], [3.7, 4.9], [5.8, 7.0]];
const samples = take(runs, 7.5);
const inside = (t: number, a: number, b: number) => t > a && t < b;

test('a take of a whole section is cut into its lines by their words, at the quiet between them', () => {
  const words: ([number, number] | null)[][] = [[[0.3, 1.0], [1.0, 1.8]], [[2.6, 3.4], null, [3.7, 4.9]], [[5.8, 7.0]]];
  const split = splitSceneTake(samples, RATE, 3, { words });
  assert.equal(split.by, 'words');
  assert.equal(split.lines.length, 3);
  assert.equal(split.lines[0][0], 0); assert.equal(split.lines[2][1], 7.5);
  assert.ok(inside(split.lines[0][1], 1.8, 2.6) && inside(split.lines[1][1], 4.9, 5.8), JSON.stringify(split.lines));
  assert.deepEqual(split.lines.slice(1).map(l => l[0]), split.lines.slice(0, -1).map(l => l[1]), 'one after the other');
});

test('without words, the narrator\'s marks cut it, moved to the quiet near them; without either, its longest pauses', () => {
  const marked = splitSceneTake(samples, RATE, 3, { marks: [2.5, 5.7] });
  assert.equal(marked.by, 'marks');
  assert.ok(inside(marked.lines[0][1], 1.8, 2.6) && inside(marked.lines[1][1], 4.9, 5.8), JSON.stringify(marked.lines));
  const paused = splitSceneTake(samples, RATE, 3, { words: [[null], [null], [null]], marks: [3] });
  assert.equal(paused.by, 'pauses', 'words not found and marks too few: the pauses');
  assert.ok(inside(paused.lines[0][1], 1.8, 2.6) && inside(paused.lines[1][1], 4.9, 5.8), 'the short pause inside a line is not a cut');
  assert.throws(() => splitSceneTake(take([[0.3, 7]], 7.5), RATE, 3), /cannot be told where each line is/);
});

test('the server keeps the whole take and adds a take of each line from it, in use', async () => {
  const dir = path.join(data, 'renders', 'voice', 'b');
  const lines = [{ clip: 'cold__p1', text: 'One line here.' }, { clip: 'cold__p2', text: 'Two, then three.' }, { clip: 'cold__p3', text: 'Last.' }];
  let asked: string[] = [];
  const { recordings, split, takes } = await addSceneTake(dir, 'cold', lines, Buffer.from(wavBytes(samples, RATE)), {
    align: async (_file, texts) => { asked = texts; return undefined; },
  });
  assert.deepEqual(asked, lines.map(l => l.text));
  assert.equal(split.by, 'pauses', 'the alignment found nothing: the pauses');
  assert.deepEqual(takes, lines.map(l => ({ clip: l.clip, take: 0 })));
  for (const [i, l] of lines.entries()) {
    const t = recordings.lines[l.clip].takes[0];
    assert.equal(recordings.lines[l.clip].use, 0);
    assert.equal(t.text, l.text);
    assert.ok(Math.abs(t.seconds - (split.lines[i][1] - split.lines[i][0])) < 0.01);
  }
  assert.equal((await readdir(path.join(dir, 'recordings', 'scenes', 'cold'))).length, 1, 'the whole take kept');
});
