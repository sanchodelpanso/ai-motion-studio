import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { Program } from '../src/editor/program.ts';
import { DEFAULT_DUCK, type StoryboardDoc } from '../src/storyboard/types.ts';
import { applyMeasuredVoice } from '../src/storyboard/voice-timing.ts';
import { narrationScript } from '../src/storyboard/narration.ts';
import { speakable } from '../src/voice/script.ts';
import type { SpokenClip } from '../src/voice/api.ts';

// The export writes into a data folder of its own.
const data = mkdtempSync(path.join(os.tmpdir(), 'mixdown-'));
process.env.CS_MOTION_DATA = data;
const { MASTER_RATE, limit, mixProgram } = await import('../tools/mixdown.ts');
const { encodeWav, mixClips } = await import('../tools/wav.ts');
const { startVideo, appendVideo, finishVideo, VIDEO_DIR } = await import('../tools/video-export.ts');

const R = MASTER_RATE;
const tone = (rate: number, seconds: number, amp: number, freq = 220) => Float32Array.from({ length: Math.round(rate * seconds) }, (_, i) => amp * Math.sin(2 * Math.PI * freq * i / rate));
const rms = (x: Float32Array, from: number, to: number) => { let s = 0; const a = Math.round(from * R), b = Math.round(to * R); for (let i = a; i < b; i++) s += x[i] ** 2; return Math.sqrt(s / Math.max(1, b - a)); };
const db = (x: number) => 20 * Math.log10(x);

test('the cut is mixed at 48 kHz stereo: the voice where it plays, the music lowered under it, every level and fade applied', async () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'mix-'));
  await writeFile(path.join(dir, 'v.wav'), encodeWav({ rate: 24000, samples: tone(24000, 1, 0.5) }));
  await writeFile(path.join(dir, 'm.wav'), encodeWav({ rate: 44100, samples: tone(44100, 0.5, 0.25, 440) }));
  const program = {
    duration: 4, scenes: [], clips: [], effects: [], edited: true, versions: {},
    voice: [{ clip: 'a', file: 'v.wav', start: 1.5, srcIn: 0, srcOut: 1, gain: -6, fadeIn: 0, fadeOut: 0 }],
    music: [{ cue: 'm', file: 'm.wav', start: 0, end: 4, srcIn: 0, loop: true, gain: 0, fadeIn: 0.5, fadeOut: 0, duck: true }],
    buses: { voice: 0, music: -6, effects: 0, master: 0 }, levelsBefore: { voice: 0, music: 0, effects: 0, master: 0 }, duck: DEFAULT_DUCK,
  } as unknown as Program;
  const mix = await mixProgram(program, { voice: dir, sound: dir });
  assert.equal(mix.rate, 48000);
  assert.equal(mix.left.length, 4 * R);
  // The music alone at 0.25 × −6 dB, looping a half-second file; its fade in is equal power (half way, −3 dB).
  const music = 0.25 * 10 ** (-6 / 20) / Math.SQRT2;
  assert.ok(Math.abs(rms(mix.left, 0.8, 1.3) - music) < 0.003);
  assert.ok(Math.abs(db(rms(mix.left, 0.24, 0.26) / music) + 3) < 0.5);
  // Under the voice it is 11 dB down; the voice is at −6 dB, mono in both channels.
  const voiced = mixProgram({ ...program, music: [] }, { voice: dir, sound: dir });
  assert.ok(Math.abs(rms((await voiced).left, 1.7, 2.3) - 0.5 * 10 ** (-6 / 20) / Math.SQRT2) < 0.003);
  const under = await mixProgram({ ...program, voice: [] , duck: { ...DEFAULT_DUCK } }, { voice: dir, sound: dir });
  assert.ok(Math.abs(rms(under.left, 1.7, 2.3) - music) < 0.003, 'with no voice, nothing to duck under');
  const both = await mixProgram(program, { voice: dir, sound: dir }, { on: { voice: false } });
  assert.ok(Math.abs(db(rms(both.left, 1.7, 2.3) / music) + 11) < 0.3, 'the voice still lowers the music when it is left out of the mix');
  assert.deepEqual(both.left.slice(R * 2, R * 2 + 10), both.right.slice(R * 2, R * 2 + 10));
  // A stretch of the timeline alone.
  const part = await mixProgram(program, { voice: dir, sound: dir }, { from: 1, to: 2 });
  assert.equal(part.left.length, R);
});

test('a stretch that starts part-way in has no NaN where a piece starts a rounding error early', async () => {
  // SC02 of every-ai-model-explained-2: from 27.144 s, the first sample of the line at 30.539 s fell 2e-10 samples
  // before it and read the source at −1, and the one NaN failed the export's AAC encode.
  const dir = mkdtempSync(path.join(os.tmpdir(), 'mix-'));
  await writeFile(path.join(dir, 'v.wav'), encodeWav({ rate: R, samples: tone(R, 1, 0.5) }));
  const program = {
    duration: 32, scenes: [], clips: [], music: [], effects: [], edited: true, versions: {},
    voice: [{ clip: 'a', file: 'v.wav', start: 30.539, srcIn: 0, srcOut: 1, gain: 0, fadeIn: 0, fadeOut: 0 }],
    buses: { voice: 0, music: 0, effects: 0, master: 0 }, levelsBefore: { voice: 0, music: 0, effects: 0, master: 0 }, duck: DEFAULT_DUCK,
  } as unknown as Program;
  const mix = await mixProgram(program, { voice: dir, sound: dir }, { from: 27.144, to: 32 });
  assert.ok(mix.left.every(Number.isFinite) && mix.right.every(Number.isFinite));
});

test('the limiter keeps every sample under −1 dBFS and leaves a quiet mix alone', () => {
  const quiet = tone(R, 0.5, 0.5), left = quiet.slice(), right = quiet.slice();
  limit(left, right, R);
  assert.deepEqual(left, quiet);
  const loud = Float32Array.from(tone(R, 1, 0.3), (v, i) => i > R * 0.4 && i < R * 0.6 ? v * 5 : v), l = loud.slice(), r = loud.slice();
  limit(l, r, R);
  assert.ok(Math.max(...l.map(Math.abs)) <= 10 ** (-1 / 20) + 1e-6);
  assert.ok(Math.abs(rms(l, 0.1, 0.3) - rms(loud, 0.1, 0.3)) < 1e-6, 'well before the loud part, untouched');
});

test('a voice track is built at the highest rate of its clips, whichever comes first', () => {
  const draft = { rate: 24000, samples: tone(24000, 0.5, 0.5) }, eleven = { rate: 44100, samples: tone(44100, 0.5, 0.5, 6000) };
  const track = mixClips([{ pcm: draft, start: 0 }, { pcm: eleven, start: 1 }], 2);
  assert.equal(track.rate, 44100);
  assert.equal(track.samples.length, 2 * 44100);
  // The 44.1 kHz clip is copied in as it is, not taken down to 24 kHz and back.
  for (const i of [100, 1000, 10000]) assert.ok(Math.abs(track.samples[44100 + i] - eleven.samples[i]) < 1e-6);
});

test('an export carries the cut as edited: one mixed track, and subtitles timed where the lines play now', async () => {
  // A board of one scene of two sentences, its voice spoken, and the second sentence trimmed by the Editor.
  const base = JSON.parse(await readFile(new URL('../storyboards/what-actually-happens-when-you-buy-a-sto.json', import.meta.url), 'utf8')) as StoryboardDoc;
  const scene = { ...base.scenes[0], voiceTiming: undefined, visualClocks: undefined, id: 'one', start: 0, end: 5, beats: [], type: [], sfx: [], narration: [{ id: 'm1', say: 'First line.' }, { id: 'm2', say: 'Second line.' }] } as StoryboardDoc['scenes'][number];
  const doc0 = { ...base, id: 'export-test', voice: { script: '', source: 'narration', voice: 'af_heart', speed: 1 }, scenes: [scene], duration: 5, looks2d: [], look2d: undefined, animatic: undefined,
    edit: { version: 1, duck: DEFAULT_DUCK, clips: { one__m2: { trimIn: 0.5 } } } } as StoryboardDoc;
  const voiceDir = path.join(data, 'renders', 'voice', 'export-test');
  await mkdir(voiceDir, { recursive: true });
  const clips = narrationScript(doc0).clips.map((c): SpokenClip => ({ ...c, seconds: 1.5, speed: 1, voice: 'af_heart', engine: 'kokoro', model: 'mlx-community/Kokoro-82M-bf16', text: speakable(c.text), file: `clip-${c.id}.wav` }));
  for (const c of clips) await writeFile(path.join(voiceDir, c.file), encodeWav({ rate: 24000, samples: tone(24000, 1.5, 0.4) }));
  const doc = applyMeasuredVoice(doc0, clips, { settings: false });
  const placed = narrationScript(doc).clips.map(c => ({ ...clips.find(a => a.id === c.id)!, start: c.start, slot: c.slot }));
  await writeFile(path.join(voiceDir, 'export-test.wav'), encodeWav({ rate: 24000, samples: new Float32Array(24000) }));
  await writeFile(path.join(voiceDir, 'manifest.json'), JSON.stringify({ script: doc.title, model: 'kokoro', track: 'export-test.wav', built: 1, clips: placed }));
  await mkdir(path.join(data, 'storyboards'), { recursive: true });
  await writeFile(path.join(data, 'storyboards', 'export-test.json'), JSON.stringify(doc));
  // The second sentence starts 1.68 s in and plays 1 s (its first half second trimmed).
  assert.equal(doc.scenes[0].voiceTiming!.parts[1].start, 1.68);

  const frames = execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', `color=c=black:s=64x64:d=${doc.duration}:r=24`, '-c:v', 'libx264', '-f', 'h264', 'pipe:1'], { maxBuffer: 1 << 26 });
  const { id } = await startVideo({ board: 'export-test', width: 64, height: 64, fps: 24, from: 0, to: doc.duration, volume: 1, subtitles: true, label: 'Export test' });
  const { Readable } = await import('node:stream');
  await appendVideo(id, Readable.from([frames]) as never);
  const file = await finishVideo(id);
  const probe = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-of', 'json', path.join(VIDEO_DIR, file.name)], { encoding: 'utf8' })) as { streams: { codec_type: string; codec_name: string; sample_rate?: string; channels?: number }[] };
  const audio = probe.streams.find(s => s.codec_type === 'audio')!;
  assert.deepEqual([audio.codec_name, audio.sample_rate, audio.channels], ['aac', '48000', 2]);
  assert.ok(probe.streams.some(s => s.codec_type === 'subtitle'));
  const srt = await readFile(path.join(VIDEO_DIR, file.subtitles!.split('/').pop()!), 'utf8');
  assert.match(srt, /00:00:01,680 --> 00:00:02,680\nSecond line\./);
});
