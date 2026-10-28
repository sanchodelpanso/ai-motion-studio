import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { SPEECH_LEVEL, placeRecording, sameWords, speechBounds, takeInUse, wavBytes, type RecordedLine } from '../src/voice/recording.ts';
import { addTake, editTake, placeTake, readRecordings } from '../tools/voice-record.ts';
import { decodeWav } from '../tools/wav.ts';
import { runVoice } from '../tools/voice.ts';

const RATE = 48000;
/** Room noise, then a second of "speech" (a 220 Hz tone at this level), then room noise again. */
function take(level = 0.2, lead = 0.6, tail = 0.8) {
  const out = new Float32Array(Math.round((lead + 1 + tail) * RATE));
  let seed = 7;
  for (let i = 0; i < out.length; i++) {
    seed = (seed * 1103515245 + 12345) % 2 ** 31;
    out[i] = (seed / 2 ** 31 - 0.5) * 0.002;
    const t = i / RATE;
    if (t >= lead && t < lead + 1) out[i] += level * Math.sin(2 * Math.PI * 220 * t);
  }
  return out;
}
const rmsOf = (s: Float32Array) => Math.sqrt(s.reduce((n, x) => n + x * x, 0) / s.length);

test('the speech in a take is found, with room kept for a breath before and a word\'s tail after', () => {
  const [from, to] = speechBounds(take(), RATE)!;
  assert.ok(Math.abs(from - (0.6 - 0.12)) < 0.02, `starts at ${from}`);
  assert.ok(Math.abs(to - (1.6 + 0.22)) < 0.02, `ends at ${to}`);
  assert.equal(speechBounds(take(0), RATE), null);
});

test('a placed take is cut to its trim and brought to the spoken clips\' level, never past -1 dBFS', () => {
  for (const level of [0.02, 0.2, 0.9]) {
    const placed = placeRecording(take(level), RATE, [0.5, 1.7]);
    assert.equal(placed.samples.length, Math.round(1.2 * RATE));
    const speech = placed.samples.slice(Math.round(0.2 * RATE), Math.round(1.0 * RATE));
    assert.ok(Math.abs(20 * Math.log10(rmsOf(speech) / SPEECH_LEVEL)) < 1, `level ${level}: ${20 * Math.log10(rmsOf(speech))} dB`);
    assert.ok(Math.max(...placed.samples.map(Math.abs)) <= 10 ** (-1 / 20) + 1e-6);
    assert.equal(Math.abs(placed.samples[0]), 0, 'faded in');
  }
});

test('a take reads its line while the words are the same, punctuation and capitals aside', () => {
  assert.ok(sameWords('Nvidia lost $590 billion — in a day.', 'nvidia lost 590 billion in a day'));
  assert.ok(!sameWords('Nvidia lost 590 billion in a day.', 'Nvidia lost 600 billion in a day.'));
  const line: RecordedLine = { use: 0, takes: [
    { take: 0, seconds: 2, recorded: 1, edited: 1, text: 'One line.', trim: [0, 2], peak: 0.5 },
    { take: 1, seconds: 2, recorded: 2, edited: 2, text: 'One line.', trim: [0, 2], peak: 0.5 },
    { take: 2, seconds: 2, recorded: 3, edited: 3, text: 'Older words.', trim: [0, 2], peak: 0.5 },
  ] };
  assert.equal(takeInUse(line, 'One line!')?.take, 0);
  assert.equal(takeInUse({ ...line, use: undefined }, 'One line.')?.take, 1, 'the newest when none is picked');
  assert.equal(takeInUse({ ...line, use: 2 }, 'One line.')?.take, 1, 'never a take of other words');
  assert.equal(takeInUse(line, 'New words.'), undefined);
});

test('takes are kept, picked, trimmed and put aside on disk, and the one in use is placed in the voice-over', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'voice-record-'));
  try {
    const wav = Buffer.from(wavBytes(take(), RATE));
    const first = await addTake(dir, 'intro__p1', 'Every photo is made of dots.', wav);
    assert.equal(first.take.take, 0);
    assert.ok(Math.abs(first.take.trim[0] - 0.48) < 0.02);
    const second = await addTake(dir, 'intro__p1', 'Every photo is made of dots.', wav);
    assert.equal(second.recordings.lines.intro__p1.use, 1, 'a new take is the one in use');
    await assert.rejects(addTake(dir, 'intro__p1', 'Too short.', Buffer.from(wavBytes(new Float32Array(RATE / 10), RATE))), /too short/);

    let r = await editTake(dir, { clip: 'intro__p1', take: 0, use: true });
    assert.equal(r.lines.intro__p1.use, 0);
    r = await editTake(dir, { clip: 'intro__p1', take: 0, trim: [0.5, 1.5] });
    assert.deepEqual(r.lines.intro__p1.takes[0].trim, [0.5, 1.5]);
    assert.ok(r.lines.intro__p1.takes[0].edited >= r.lines.intro__p1.takes[0].recorded);
    await assert.rejects(editTake(dir, { clip: 'intro__p1', take: 0, trim: [1, 1.05] }), /tenth of a second/);
    r = await editTake(dir, { clip: 'intro__p1', take: 0, discarded: true });
    assert.equal(r.lines.intro__p1.use, undefined, 'putting aside the take in use leaves the newest playing');
    assert.equal(takeInUse(r.lines.intro__p1, 'Every photo is made of dots.')?.take, 1);
    assert.deepEqual(await readRecordings(dir), r);

    const out = path.join(dir, 'placed.wav');
    const placed = await placeTake(dir, r, 'intro__p1', 'Every photo is made of dots.', out);
    assert.equal(placed.take.take, 1);
    assert.equal(decodeWav(await readFile(out)).rate, RATE);

    // Placed through a voice run, a recorded line joins the track like a spoken clip; one not recorded is not asked for.
    const manifest = await runVoice({ engine: 'mic', voice: 'you', out: dir, name: 'board',
      script: { title: 'Board', format: 'narration', clips: [{ id: 'intro__p1', title: 'Intro', start: 0.5, text: 'Every photo is made of dots.' }] } });
    assert.equal(manifest.clips[0].engine, 'mic');
    assert.equal(manifest.clips[0].take, 1);
    assert.equal(manifest.clips[0].recorded, r.lines.intro__p1.takes[1].edited);
    const track = decodeWav(await readFile(path.join(dir, 'board.wav')));
    assert.ok(track.samples.length / track.rate > 0.5 + placed.seconds - 0.01);
  } finally { await rm(dir, { recursive: true, force: true }); }
});
