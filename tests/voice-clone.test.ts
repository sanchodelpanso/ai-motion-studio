import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { wavBytes } from '../src/voice/recording.ts';

// Its own data folder, set before the tools read where renders go.
const data = await mkdtemp(path.join(os.tmpdir(), 'voice-clone-'));
process.env.CS_MOTION_DATA = data;
const { cloneReference, cloneSummary } = await import('../tools/voice-clone.ts');
const { addTake, editTake } = await import('../tools/voice-record.ts');
const { decodeWav } = await import('../tools/wav.ts');
const voiceDir = (board: string) => path.join(data, 'renders', 'voice', board);

const RATE = 48000;
/** Room noise around `speech` seconds of a tone, loud enough to count as speech. */
const take = (speech: number) => Buffer.from(wavBytes(Float32Array.from({ length: Math.round((speech + 1) * RATE) }, (_, i) => {
  const t = i / RATE;
  return (t >= 0.5 && t < 0.5 + speech ? 0.2 * Math.sin(2 * Math.PI * 220 * t) : 0) + 0.001 * Math.sin(i * 12.9898);
}), RATE));

test.after(() => rm(data, { recursive: true, force: true }));

test('the cloned voice is taken from recorded takes on every board, one a line, the board\'s own first, and asks for more when there are too few', async () => {
  await assert.rejects(cloneReference(), /0\.0 s so far, and it needs at least 6 s/);
  await addTake(voiceDir('a'), 'intro__p1', 'One line.', take(2));
  await assert.rejects(cloneReference(voiceDir('a')), /needs at least 6 s/);

  await addTake(voiceDir('a'), 'intro__p1', 'One line.', take(3));
  await editTake(voiceDir('a'), { clip: 'intro__p1', take: 0, use: true });
  await addTake(voiceDir('a'), 'intro__p2', 'Two lines.', take(1.5));
  await addTake(voiceDir('b'), 'cold__p1', 'Another board.', take(4));
  const summary = await cloneSummary(voiceDir('a'));
  assert.equal(summary.takes, 3, 'one take a line: the one in use');

  const clone = await cloneReference(path.join(voiceDir('a'), 'dubs', 'de'));
  assert.equal(clone.files.length, 3);
  const seconds = await Promise.all(clone.files.map(async f => { const pcm = decodeWav(await readFile(f)); return pcm.samples.length / pcm.rate; }));
  assert.ok(seconds[0] > 2 && seconds[0] < 3, `board a's take in use (2 s of speech) first, cut to its trim: ${seconds[0]}`);
  assert.ok(seconds[1] < seconds[0], 'then board a\'s shorter line');
  assert.ok(seconds[2] > 4, 'then the other board\'s');
  assert.equal((await cloneReference(voiceDir('a'))).dir, clone.dir, 'the same takes, the same folder');

  await editTake(voiceDir('a'), { clip: 'intro__p1', take: 1, use: true });
  const after = await cloneReference(voiceDir('a'));
  assert.notEqual(after.dir, clone.dir, 'another take in use is another voice');
  assert.ok(existsSync(after.files[0]));
});
