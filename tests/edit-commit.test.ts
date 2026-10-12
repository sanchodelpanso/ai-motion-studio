import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { applyMeasuredVoice, voiceTrackMatches } from '../src/storyboard/voice-timing.ts';
import { narrationScript } from '../src/storyboard/narration.ts';
import { applyEditOps } from '../src/editor/ops.ts';
import type { StoryboardDoc } from '../src/storyboard/types.ts';
import type { SpokenClip, VoiceManifest } from '../src/voice/api.ts';
import { speakable } from '../src/voice/script.ts';

// The commits write into a data folder of their own.
const data = mkdtempSync(path.join(os.tmpdir(), 'edit-commit-'));
process.env.CS_MOTION_DATA = data;
const { commitCut, touchesVoice, takeOf } = await import('../tools/edit-commit.ts');
const { decodeWav, encodeWav } = await import('../tools/wav.ts');
const { takeFiles } = await import('../tools/voice-eleven.ts');
const { readEditHistory, recordEdit } = await import('../tools/edit-history.ts');

const RATE = 24000;
const tone = (seconds: number) => Float32Array.from({ length: Math.round(RATE * seconds) }, (_, i) => 0.5 * Math.sin(2 * Math.PI * 220 * i / RATE));
const quiet = (seconds: number) => new Float32Array(Math.round(RATE * seconds));
const join = (...parts: Float32Array[]) => { const out = new Float32Array(parts.reduce((n, p) => n + p.length, 0)); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; } return out; };
/** 0.6 s of speech, a 0.4 s pause, 0.6 s: 1.6 s. */
const sentence = (pause = 0.4) => join(tone(0.6), quiet(pause), tone(0.6));
const base = JSON.parse(await readFile(new URL('../storyboards/what-actually-happens-when-you-buy-a-sto.json', import.meta.url), 'utf8')) as StoryboardDoc;

/** A board of one scene of two sentences, voiced and laid out as a voice run leaves it. */
async function board(id: string, engine: SpokenClip['engine'] = 'kokoro') {
  const scene = { ...base.scenes[0], voiceTiming: undefined, visualClocks: undefined, id: 'one', start: 0, end: 8, beats: [], type: [], sfx: [],
    narration: [{ id: 'm1', say: 'First, then more.' }, { id: 'm2', say: 'Second, and done.' }] } as StoryboardDoc['scenes'][number];
  const doc = { ...base, id, edit: undefined, voice: { script: '', source: 'narration', voice: engine === 'elevenlabs' ? 'JBFqnCBsd6RMkjVDRZzb' : 'af_heart', speed: 1, ...(engine === 'elevenlabs' && { engine }) }, scenes: [scene], duration: 8, looks2d: [], look2d: undefined, animatic: undefined } as StoryboardDoc;
  const dir = path.join(data, 'renders', 'voice', id);
  await mkdir(dir, { recursive: true });
  const clips = narrationScript(doc).clips.map((c): SpokenClip => ({ ...c, seconds: 1.6, speed: 1, voice: doc.voice!.voice, engine, model: engine === 'elevenlabs' ? 'eleven_multilingual_v2' : 'mlx-community/Kokoro-82M-bf16', text: speakable(c.text), file: `clip-${c.id}.wav`, ...(engine === 'elevenlabs' && { take: 0 }) }));
  for (const c of clips) await writeFile(path.join(dir, c.file), encodeWav({ rate: RATE, samples: sentence() }));
  const laid = applyMeasuredVoice(doc, clips);
  const placed = narrationScript(laid).clips.map(c => ({ ...clips.find(a => a.id === c.id)!, start: c.start, slot: c.slot }));
  await writeFile(path.join(dir, `${id}.wav`), encodeWav({ rate: RATE, samples: new Float32Array(RATE) }));
  const manifest: VoiceManifest = { script: laid.title, model: 'kokoro', track: `${id}.wav`, built: 1, clips: placed };
  await writeFile(path.join(dir, 'manifest.json'), JSON.stringify(manifest));
  await mkdir(path.join(data, 'storyboards'), { recursive: true });
  await writeFile(path.join(data, 'storyboards', `${id}.json`), JSON.stringify(laid));
  return { doc: laid, manifest, dir };
}
const rms = (x: Float32Array, from: number, to: number) => { let s = 0; for (let i = Math.round(from * RATE); i < Math.round(to * RATE); i++) s += x[i] ** 2; return Math.sqrt(s / Math.max(1, Math.round((to - from) * RATE))); };

test('a pause made shorter is committed: the scene laid out again, the clips placed, the track mixed to match, and undo puts it back', async () => {
  const { doc, dir } = await board('commit-gap');
  assert.equal(doc.scenes[0].end, 3.73);
  const anchor = 'phrase:1@0.80';
  const { doc: saved, voice } = await commitCut('commit-gap', d => ({ ...d, edit: applyEditOps(d.edit, [{ op: 'gap', clip: 'one__m1', anchor, keep: 0.1 }]) }));
  // The first sentence plays 0.3 s shorter, and the second starts that much sooner.
  assert.equal(saved.scenes[0].end, 3.43);
  assert.deepEqual(voice!.clips.map(c => c.start), [0, 1.48]);
  assert.ok(voice!.clips.every(c => c.silences?.some(s => s.anchor === anchor)), 'the clips keep the pauses the analysis found');
  assert.ok(voiceTrackMatches(saved, voice));
  // The clips are the same files (their version stays, so the page keeps them); the track is mixed again.
  assert.equal(voice!.built, 1);
  assert.ok(voice!.mixed! > 1);
  // The track: speech, 0.1 s of silence, speech; then the breath and the second sentence from 1.48 s.
  const track = decodeWav(await readFile(path.join(dir, voice!.track!))).samples;
  assert.ok(Math.abs(track.length / RATE - 3.43) < 0.01);
  assert.ok(rms(track, 0.62, 0.68) < 1e-3, 'the shortened pause is silent');
  assert.ok(rms(track, 0.75, 1.2) > 0.3, 'and the speech after it comes 0.3 s sooner');
  assert.ok(rms(track, 1.5, 2.0) > 0.3);
  // Undo: the layer before the edit, and the layout and track as they were.
  const back = await commitCut('commit-gap', d => ({ ...d, edit: applyEditOps(d.edit, [{ op: 'set', edit: null }]) }));
  assert.equal(back.doc.edit, undefined);
  assert.equal(back.doc.scenes[0].end, doc.scenes[0].end);
  assert.deepEqual(back.voice!.clips.map(c => c.start), [0, 1.78]);
  assert.ok(Math.abs(decodeWav(await readFile(path.join(dir, back.voice!.track!))).samples.length / RATE - doc.duration) < 0.01);
});

test('levels of music and effects save the board alone; voice levels and timing edits commit the voice too', async () => {
  assert.equal(touchesVoice([{ op: 'bus', bus: 'music', db: -20 }, { op: 'duck', duck: { amount: -14 } }]), false);
  assert.equal(touchesVoice([{ op: 'bus', bus: 'master', db: -1 }]), true);
  assert.equal(touchesVoice([{ op: 'sceneGap', scene: 'one', key: 'tail', seconds: 1 }]), true);
  const { dir } = await board('commit-levels');
  const before = await readFile(path.join(dir, 'manifest.json'), 'utf8');
  const { doc } = await commitCut('commit-levels', d => ({ ...d, edit: applyEditOps(d.edit, [{ op: 'bus', bus: 'music', db: -20 }]) }), { voice: false });
  assert.equal(doc.edit?.buses?.music, -20);
  assert.equal(await readFile(path.join(dir, 'manifest.json'), 'utf8'), before, 'the voice-over is not touched');
});

test('picking an ElevenLabs take copies it in from the cache and lays the cut out on its length', async () => {
  const { manifest, dir } = await board('commit-take', 'elevenlabs');
  const clip = manifest.clips[1], take1 = takeFiles(path.join(dir, 'cache'), takeOf(clip), 1);
  await mkdir(path.dirname(take1.wav), { recursive: true });
  await writeFile(take1.wav, encodeWav({ rate: RATE, samples: sentence(0.9) }));
  const { doc, voice } = await commitCut('commit-take', d => ({ ...d, edit: applyEditOps(d.edit, [{ op: 'clip', clip: clip.id, set: { take: 1 } }]) }));
  const now = voice!.clips[1];
  assert.deepEqual([now.take, now.seconds], [1, 2.1]);
  assert.ok(voice!.built! > 1, 'a clip changed: its version moves on');
  assert.equal(decodeWav(await readFile(path.join(dir, now.file))).samples.length, Math.round(2.1 * RATE));
  assert.equal(doc.scenes[0].end, 4.23);
  await assert.rejects(commitCut('commit-take', d => ({ ...d, edit: applyEditOps(d.edit, [{ op: 'clip', clip: clip.id, set: { take: 4 } }]) })), /no longer kept/);
});

test('undoing a take pick plays the take the voice run spoke again, and a spoken take gone from the cache leaves the audio as it is', async () => {
  const { manifest, dir } = await board('commit-take-undo', 'elevenlabs');
  const clip = manifest.clips[1], cache = path.join(dir, 'cache');
  const take0 = takeFiles(cache, takeOf(clip), 0), take1 = takeFiles(cache, takeOf(clip), 1);
  await mkdir(cache, { recursive: true });
  await writeFile(take0.wav, encodeWav({ rate: RATE, samples: sentence() }));
  await writeFile(take1.wav, encodeWav({ rate: RATE, samples: sentence(0.9) }));
  const picked = await commitCut('commit-take-undo', d => ({ ...d, edit: applyEditOps(d.edit, [{ op: 'clip', clip: clip.id, set: { take: 1 } }]) }));
  assert.deepEqual([picked.voice!.clips[1].take, picked.voice!.clips[1].spoken, picked.voice!.clips[1].seconds], [1, 0, 2.1]);
  const back = await commitCut('commit-take-undo', d => ({ ...d, edit: applyEditOps(d.edit, [{ op: 'set', edit: null }]) }));
  const now = back.voice!.clips[1];
  assert.deepEqual([now.take, now.seconds], [0, 1.6]);
  assert.equal(decodeWav(await readFile(path.join(dir, now.file))).samples.length, Math.round(1.6 * RATE));
  assert.equal(back.doc.scenes[0].end, 3.73);
  // Picked again, then the spoken take pruned: undoing the pick keeps the picked take playing rather than failing.
  await commitCut('commit-take-undo', d => ({ ...d, edit: applyEditOps(d.edit, [{ op: 'clip', clip: clip.id, set: { take: 1 } }]) }));
  await rm(take0.wav);
  const kept = await commitCut('commit-take-undo', d => ({ ...d, edit: applyEditOps(d.edit, [{ op: 'set', edit: null }]) }));
  assert.equal(kept.voice!.clips[1].take, 1);
});

test('a scene given a length is committed condensed: its pauses shortened, and the track mixed at that length', async () => {
  const { dir } = await board('commit-fit');
  // 3.73 s naturally: tail 0.35 → 0.12 and breath 0.18 → 0.08 give 0.33; the rest comes from the 0.4 s pauses.
  const { doc, voice } = await commitCut('commit-fit', d => ({ ...d, edit: applyEditOps(d.edit, [{ op: 'scene', scene: 'one', set: { duration: 3 } }]) }));
  assert.equal(doc.scenes[0].end, 3);
  assert.ok(voiceTrackMatches(doc, voice));
  assert.ok(voice!.clips[1].start < 1.5, 'the second sentence comes sooner');
  const track = decodeWav(await readFile(path.join(dir, voice!.track!))).samples;
  assert.ok(Math.abs(track.length / RATE - 3) < 0.01);
  // Each clip's pause went from 0.4 s to 0.2 s: speech, 0.2 s of silence, speech.
  assert.ok(rms(track, 0.62, 0.78) < 1e-3);
  assert.ok(rms(track, 0.82, 1.3) > 0.3);
});

test('every step saved from the Editor is kept, each layer once on disk, the newest hundred', async () => {
  const a = applyEditOps(undefined, [{ op: 'bus', bus: 'voice', db: -2 }]), b = applyEditOps(a, [{ op: 'gap', clip: 'one__m1', anchor: 'phrase:1@0.80', keep: 0.2 }]);
  await recordEdit('history-test', [{ op: 'bus', bus: 'voice', db: -2 }], undefined, a);
  await recordEdit('history-test', [{ op: 'gap', clip: 'one__m1', anchor: 'phrase:1@0.80', keep: 0.2 }], a, b);
  // Changed elsewhere between steps (the plan regenerated): that step keeps what it was made on.
  await recordEdit('history-test', [{ op: 'set', edit: null }], a, undefined);
  const steps = await readEditHistory('history-test');
  assert.deepEqual(steps.map(s => [s.what, s.edits, s.before, s.after]), [
    [['Voice level −2.0 dB'], 1, null, a], [['Pause to 200 ms'], 1, a, b], [['Every edit undone'], 1, a, null],
  ]);
  const file = JSON.parse(await readFile(path.join(data, 'storyboards', 'revisions', 'history-test.edits.json'), 'utf8')) as { steps: object[] };
  assert.deepEqual(file.steps.map(s => 'before' in s), [true, false, true], 'a layer is written twice only where the cut changed between steps');
  await Promise.all(Array.from({ length: 105 }, (_, i) => recordEdit('history-test', [{ op: 'bus', bus: 'music', db: -i / 10 }], undefined, undefined)));
  const kept = await readEditHistory('history-test');
  assert.equal(kept.length, 100);
  assert.equal(kept.at(-1)!.what[0], 'Music level −10.4 dB', 'one write at a time: none is lost, the oldest go');
  await assert.rejects(readEditHistory('../escape'), /Invalid storyboard name/);
});
