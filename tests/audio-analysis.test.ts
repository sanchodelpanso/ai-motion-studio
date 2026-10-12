import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { mkdir, readdir, stat, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { decodePeaks, innerSilences, levelFor, summariseVoice } from '../src/editor/analysis.ts';

// The board tests write into a data folder of their own.
const data = mkdtempSync(path.join(os.tmpdir(), 'analysis-'));
process.env.CS_MOTION_DATA = data;
const { analyseBoard, analysedBoard, analysePcm, findSilences, loudness } = await import('../tools/audio-analysis.ts');
const { encodeWav } = await import('../tools/wav.ts');

const tone = (rate: number, seconds: number, amp = 0.5, freq = 220) => Float32Array.from({ length: Math.round(rate * seconds) }, (_, i) => amp * Math.sin(2 * Math.PI * freq * i / rate));
const quiet = (rate: number, seconds: number, noise = 0) => Float32Array.from({ length: Math.round(rate * seconds) }, (_, i) => noise * Math.sin(i * 12.9898) * 0.5);
const join = (...parts: Float32Array[]) => { const out = new Float32Array(parts.reduce((n, p) => n + p.length, 0)); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; } return out; };
/** 40 ms in, 0.5 s of speech, a 100 ms gap, 0.4 s, a 360 ms pause, 0.5 s, 80 ms out. */
const sentence = (rate = 24000, amp = 0.5, noise = 0) => ({ rate, samples: join(quiet(rate, 0.04, noise), tone(rate, 0.5, amp), quiet(rate, 0.1, noise), tone(rate, 0.4, amp), quiet(rate, 0.36, noise), tone(rate, 0.5, amp), quiet(rate, 0.08, noise)) });

test('pauses are found, classed by length and given anchors that do not depend on the loudness', () => {
  const a = analysePcm(sentence());
  assert.deepEqual(a.silences, [
    { anchor: 'edge:1@0.02', kind: 'edge', start: 0, end: 0.04 },
    { anchor: 'word:1@0.59', kind: 'word', start: 0.54, end: 0.64 },
    { anchor: 'phrase:1@1.22', kind: 'phrase', start: 1.04, end: 1.4 },
    { anchor: 'edge:2@1.94', kind: 'edge', start: 1.9, end: 1.98 },
  ]);
  assert.equal(a.duration, 1.98);
  assert.equal(a.words, undefined, 'music and effects have no words');
  // Quieter speech over a little noise: the threshold follows the speech, so the pauses are the same.
  assert.deepEqual(analysePcm(sentence(24000, 0.1, 0.0005)).silences, a.silences);
  // A gap under 60 ms inside the speech is not a pause.
  const short = { rate: 24000, samples: join(tone(24000, 0.3), quiet(24000, 0.04), tone(24000, 0.3)) };
  assert.deepEqual(findSilences(short), []);
});

test('without timings, words are spread over the speech and land between the pauses they were spoken between', () => {
  const a = analysePcm(sentence(), { text: 'One two three, four five six.' });
  const words = a.words!;
  assert.deepEqual(words.map(w => w.text), ['One', 'two', 'three,', 'four', 'five', 'six.']);
  assert.ok(words.every(w => w.source === 'estimated'));
  assert.equal(words[0].start, 0.04);
  assert.equal(words[1].end, 0.54);
  // The phrase pause goes after "three," (punctuation), not after "four", though "four" is nearer by length alone.
  assert.deepEqual([words[2].start, words[2].end], [0.64, 1.04]);
  assert.equal(words[3].start, 1.4);
  assert.equal(words[5].end, 1.9);
  assert.ok(words.every((w, i) => w.end >= w.start && (!i || w.start >= words[i - 1].end)));
  // A short pause the estimate puts after a comma is a phrase pause, as it would be with exact timings.
  const comma = analysePcm({ rate: 24000, samples: join(quiet(24000, 0.04), tone(24000, 0.3), quiet(24000, 0.15), tone(24000, 0.6), quiet(24000, 0.08)) }, { text: 'Hi, there you' });
  assert.deepEqual(innerSilences(comma).map(s => s.anchor), ['phrase:1@0.42']);
  assert.deepEqual(comma.words!.map(w => [w.text, w.start, w.end]), [['Hi,', 0.04, 0.34], ['there', 0.49, 0.85], ['you', 0.85, 1.09]]);
});

test('with ElevenLabs timings, words are exact and the word before a pause decides its class', () => {
  const text = 'Hi, you there', chars = [...text];
  const at = [0.04, 0.2, 0.4, 0.54, 0.64, 0.8, 0.95, 1.04, 1.4, 1.5, 1.6, 1.7, 1.8];
  const a = analysePcm(sentence(), { text, alignment: { characters: chars, starts: at, ends: at.map((t, i) => at[i + 1] ?? 1.9) } });
  assert.deepEqual(a.words, [
    { text: 'Hi,', start: 0.04, end: 0.54, source: 'elevenlabs' },
    { text: 'you', start: 0.64, end: 1.04, source: 'elevenlabs' },
    { text: 'there', start: 1.4, end: 1.9, source: 'elevenlabs' },
  ]);
  // 100 ms after "Hi," is a phrase pause; 360 ms between "you" and "there" is only a gap between words.
  assert.deepEqual(innerSilences(a).map(s => [s.kind, s.anchor]), [['phrase', 'phrase:1@0.59'], ['word', 'word:1@1.22']]);
});

test('the waveform comes at four levels of detail for a clip, as min/max pairs', () => {
  const pcm = sentence(), a = analysePcm(pcm, { text: 'x' });
  assert.deepEqual(a.peaks.map(p => p.bucket), [64, 256, 1024, 4096]);
  for (const level of a.peaks) assert.equal(decodePeaks(level).length, Math.ceil(pcm.samples.length / level.bucket) * 2);
  const fine = decodePeaks(a.peaks[0]);
  assert.equal(Math.max(...fine), 64);
  assert.equal(Math.min(...fine), -64);
  assert.deepEqual([fine[0], fine[1]], [0, 0], 'the quiet start');
  assert.equal(levelFor(a.peaks, 300)!.bucket, 256);
  assert.equal(levelFor(a.peaks, 10)!.bucket, 64);
  assert.deepEqual(analysePcm(pcm).peaks.map(p => p.bucket), [256, 1024, 4096]);
});

test('loudness is measured as BS.1770 does at any rate: a full-scale 1 kHz tone reads −3 LUFS', () => {
  for (const rate of [48000, 44100, 24000]) {
    const l = loudness({ rate, samples: tone(rate, 3, 1, 1000) });
    assert.ok(Math.abs(l.lufs! - -3.01) < 0.05, `${rate}: ${l.lufs}`);
    assert.ok(Math.abs(l.peak) < 0.01);
  }
  assert.ok(Math.abs(loudness({ rate: 48000, samples: tone(48000, 3, 0.1, 1000) }).lufs! - -23.01) < 0.05);
  assert.deepEqual(loudness({ rate: 48000, samples: new Float32Array(48000) }), { lufs: null, peak: -120 });
  assert.notEqual(loudness({ rate: 48000, samples: tone(48000, 0.2, 0.5, 1000) }).lufs, null, 'shorter than one block is still measured');
});

const ffmpeg = spawnSync(process.env.FFMPEG_PATH || 'ffmpeg', ['-version']).status === 0;

test('a board\'s clips, music and effects are analysed in the background, cached, and redone only when they change', { skip: !ffmpeg && 'needs ffmpeg' }, async () => {
  const voice = path.join(data, 'renders', 'voice', 'demo'), sound = path.join(data, 'renders', 'sound', 'demo');
  await mkdir(path.join(sound, 'effects'), { recursive: true });
  await mkdir(voice, { recursive: true });
  const clip = (id: string) => ({ id, title: 'T', start: 0, seconds: 1.98, speed: 1, voice: 'af_heart', text: 'One two three, four five six.', file: `clip-${id}.wav` });
  await writeFile(path.join(voice, 'clip-a__m1.wav'), encodeWav(sentence()));
  await writeFile(path.join(voice, 'clip-a__m2.wav'), encodeWav(sentence(24000, 0.3)));
  const chars = [...'One two three, four five six.'];
  await writeFile(path.join(voice, 'clip-a__m2.align.json'), JSON.stringify({ source: 'elevenlabs', characters: chars, starts: chars.map((_, i) => 0.04 + i * 0.06), ends: chars.map((_, i) => 0.1 + i * 0.06) }));
  await writeFile(path.join(voice, 'manifest.json'), JSON.stringify({ script: 'T', model: 'm', clips: [clip('a__m1'), clip('a__m2')] }));
  spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=330:duration=2', path.join(sound, 'music.mp3')]);
  spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=880:duration=0.5', '-c:a', 'pcm_f32le', path.join(sound, 'effects', 's-0.wav')]);
  await writeFile(path.join(sound, 'manifest.json'), JSON.stringify({ built: 1, musicVolume: 0.22, effectsVolume: 0.75, music: { file: 'music.mp3', prompt: 'p', model: 'm', built: 1 },
    effects: [{ id: 's-0', scene: 's', cue: 0, at: 1, text: 'ping', prompt: 'ping', file: 'effects/s-0.wav', model: 'm', built: 1 }, { id: 'evil', scene: 's', cue: 1, at: 2, text: 'x', prompt: 'x', file: '../../../../etc/hostname', model: 'm', built: 1 }] }));

  const first = await analyseBoard('demo');
  assert.equal(first.total, 4, 'two clips, the music and one effect; a file outside the board is never read');
  assert.equal(first.pending, 4);
  const done = await analysedBoard('demo');
  assert.equal(done.pending, 0);
  assert.deepEqual(done.errors, {});
  assert.deepEqual(Object.keys(done.clips).sort(), ['a__m1', 'a__m2']);
  assert.equal(done.clips.a__m1.words![0].source, 'estimated');
  assert.equal(done.clips.a__m2.words![0].source, 'elevenlabs');
  assert.ok(Math.abs(done.music['music.mp3'].duration - 2) < 0.06);
  assert.equal(done.music['music.mp3'].rate, 44100, 'decoded by ffmpeg');
  assert.ok(Math.abs(done.effects['effects/s-0.wav'].duration - 0.5) < 0.01, 'a float WAV is read by ffmpeg');

  // Unchanged files come from the cache; a changed clip is analysed again and its old analysis removed.
  const cache = path.join(voice, 'analysis'), before = await readdir(cache), stamp = (await stat(path.join(cache, before.find(f => f.startsWith('a__m2.'))!))).mtimeMs;
  await writeFile(path.join(voice, 'clip-a__m1.wav'), encodeWav({ rate: 24000, samples: join(tone(24000, 1), quiet(24000, 0.5)) }));
  const again = await analysedBoard('demo');
  const after = await readdir(cache);
  assert.equal(after.filter(f => f.startsWith('a__m1.')).length, 1);
  assert.notDeepEqual(after.find(f => f.startsWith('a__m1.')), before.find(f => f.startsWith('a__m1.')));
  assert.equal((await stat(path.join(cache, after.find(f => f.startsWith('a__m2.'))!))).mtimeMs, stamp);
  assert.ok(Math.abs(again.clips.a__m1.duration - 1.5) < 0.001);
});

test('the Inspector sums up the voice that plays: pauses, words, and loudness averaged by length', () => {
  const loud = analysePcm({ rate: 48000, samples: tone(48000, 2, 0.5, 1000) }, { text: 'one two' });
  const quietClip = analysePcm({ rate: 48000, samples: tone(48000, 1, 0.05, 1000) }, { text: 'three' });
  const paused = analysePcm(sentence(), { text: 'One two three, four five six.' });
  const board = { clips: { a: loud, b: quietClip, c: paused }, music: {}, effects: {}, pending: 0, total: 3, errors: {} };
  const v = summariseVoice(['a', 'b', 'c', 'missing'], board);
  assert.deepEqual([v.clips, v.analysed, v.phrase, v.word, v.words, v.exact], [4, 3, 1, 1, 9, 0]);
  assert.deepEqual([v.quietest, v.loudest], [quietClip.loudness.lufs, loud.loudness.lufs]);
  // Power-averaged: two seconds at about −9 LUFS outweigh one at about −29.
  assert.ok(v.lufs! > loud.loudness.lufs! - 2 && v.lufs! < loud.loudness.lufs!);
  assert.equal(summariseVoice([], board).lufs, null);
});
