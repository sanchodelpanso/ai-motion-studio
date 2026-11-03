import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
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

test('the generated read a recording is placed over is kept beside it, through every placing after', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'voice-record-'));
  try {
    const text = 'Every photo is made of dots.';
    const script = { title: 'Board', format: 'narration' as const, clips: [{ id: 'intro__p1', title: 'Intro', start: 0, text }] };
    const read = Buffer.from(wavBytes(take(0.1, 0.1, 0.1), 24000));
    await writeFile(path.join(dir, 'clip-intro__p1.wav'), read);
    await writeFile(path.join(dir, 'manifest.json'), JSON.stringify({ script: 'Board', model: 'kokoro', clips: [
      { id: 'intro__p1', title: 'Intro', start: 0, seconds: 1.2, speed: 1, voice: 'af_heart', engine: 'kokoro', model: 'kokoro', text, file: 'clip-intro__p1.wav' }] }));
    const wav = Buffer.from(wavBytes(take(), RATE));
    await addTake(dir, 'intro__p1', text, wav);
    const first = await runVoice({ engine: 'mic', voice: 'you', out: dir, name: 'board', script });
    assert.deepEqual(first.clips[0].generated, { engine: 'kokoro', model: 'kokoro', voice: 'af_heart', speed: 1, seconds: 1.2, text, file: 'clip-intro__p1.generated.wav' });
    assert.deepEqual(await readFile(path.join(dir, 'clip-intro__p1.generated.wav')), read, 'the read as it was spoken');
    assert.notDeepEqual(await readFile(path.join(dir, 'clip-intro__p1.wav')), read, 'the clip is the take now');

    await addTake(dir, 'intro__p1', text, wav);
    const again = await runVoice({ engine: 'mic', voice: 'you', out: dir, name: 'board', script });
    assert.equal(again.clips[0].take, 1);
    assert.deepEqual(again.clips[0].generated, first.clips[0].generated, 'carried on, not the first take');
    assert.deepEqual(await readFile(path.join(dir, 'clip-intro__p1.generated.wav')), read);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test('a recording heard in an ElevenLabs voice is changed once, within its credits, and placed in that voice', async () => {
  process.env.ELEVENLABS_API_KEY = 'test-key';
  const { setElevenTransport } = await import('../tools/voice-eleven.ts');
  const { convertedPath, conversionKey } = await import('../tools/voice-convert.ts');
  const dir = await mkdtemp(path.join(os.tmpdir(), 'voice-convert-'));
  const calls: { url: string; form: FormData; type: string | null }[] = [];
  // The voice changer answers with 24 kHz PCM: the take's second of speech, an octave up.
  setElevenTransport(async (url, init) => {
    calls.push({ url, form: init.body as FormData, type: new Headers(init.headers).get('content-type') });
    const pcm = Buffer.alloc(24000 * 2);
    for (let i = 0; i < 24000; i++) pcm.writeInt16LE(Math.round(Math.sin(i / 24000 * 2 * Math.PI * 440) * 9000), i * 2);
    return new Response(pcm);
  }, async () => undefined);
  try {
    const { recordings, take: t } = await addTake(dir, 'intro__p1', 'Every photo is made of dots.', Buffer.from(wavBytes(take(), RATE)));
    const to = { engine: 'elevenlabs' as const, voice: 'JBFqnCBsd6RMkjVDRZzb' };
    const script = { title: 'Board', format: 'narration' as const, clips: [{ id: 'intro__p1', title: 'Intro', start: 0, text: 'Every photo is made of dots.' }] };
    await assert.rejects(runVoice({ engine: 'mic', voice: 'you', out: dir, name: 'board', script, convert: to, budget: 5 }), /needs 23 ElevenLabs credits/);
    assert.equal(calls.length, 0, 'nothing is sent past the budget');

    const manifest = await runVoice({ engine: 'mic', voice: 'you', out: dir, name: 'board', script, convert: to, budget: 23 });
    assert.equal(calls.length, 1);
    assert.match(calls[0].url, /\/v1\/speech-to-speech\/JBFqnCBsd6RMkjVDRZzb\?output_format=pcm_24000/);
    assert.equal(calls[0].form.get('model_id'), 'eleven_multilingual_sts_v2');
    assert.ok(calls[0].form.get('audio') instanceof Blob);
    assert.equal(calls[0].type, null, 'the form sets its own multipart type');
    assert.equal(manifest.clips[0].converted, '["elevenlabs","JBFqnCBsd6RMkjVDRZzb","[0.5,0.75,0,true,\\"\\"]"]');
    const clip = decodeWav(await readFile(path.join(dir, 'clip-intro__p1.wav')));
    assert.equal(clip.rate, 24000, 'the clip is the changed voice');
    assert.ok(existsSync(convertedPath(dir, 'intro__p1', t.take, conversionKey(to, recordings.lines.intro__p1.takes[0]))));

    // Placed again, the take changed before costs nothing; trimmed anew, it is changed again.
    await runVoice({ engine: 'mic', voice: 'you', out: dir, name: 'board', script, convert: to, budget: 0 });
    assert.equal(calls.length, 1);
    await editTake(dir, { clip: 'intro__p1', take: 0, trim: [0.5, 1.5] });
    await runVoice({ engine: 'mic', voice: 'you', out: dir, name: 'board', script, convert: to, budget: 100 });
    assert.equal(calls.length, 2);
    // Back in the narrator's own voice, the take is placed as recorded.
    const own = await runVoice({ engine: 'mic', voice: 'you', out: dir, name: 'board', script });
    assert.equal(own.clips[0].converted, undefined);
    assert.equal(decodeWav(await readFile(path.join(dir, 'clip-intro__p1.wav'))).rate, RATE);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

// OpenVoice itself, when XTTS-v2's environment is set up on this Mac: VOICE_LOCAL=1 npm test.
test('a recording heard in a local voice is spoken again by OpenVoice, as long as the take', { skip: !process.env.VOICE_LOCAL }, async () => {
  const { convertTakes } = await import('../tools/voice-convert.ts');
  const { xttsPython } = await import('../tools/voice.ts');
  const dir = await mkdtemp(path.join(os.tmpdir(), 'voice-openvoice-'));
  try {
    const { take: t } = await addTake(dir, 'intro__p1', 'Every photo is made of dots.', Buffer.from(wavBytes(take(), RATE)));
    const reference = path.join(dir, 'reference.wav');
    await writeFile(reference, Buffer.from(wavBytes(take(0.3, 0.2, 0.2), RATE)));
    const files = await convertTakes(dir, { engine: 'kokoro', voice: 'af_heart' }, [{ clip: 'intro__p1', take: t }], { reference: async () => [reference], python: xttsPython() });
    const out = decodeWav(await readFile(files.get('intro__p1')!));
    const kept = t.trim[1] - t.trim[0];
    assert.ok(Math.abs(out.samples.length / out.rate - kept) < 0.1, `${out.samples.length / out.rate} s of ${kept}`);
  } finally { await rm(dir, { recursive: true, force: true }); }
});
