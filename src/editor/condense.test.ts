import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { solveScene } from './condense.ts';
import { layoutCut } from './layout.ts';
import { layoutSilences } from './cut.ts';
import { resolveProgram } from './program.ts';
import { applyMeasuredVoice, shotClock, takeClock, visualTime, voiceTrackMatches } from '../storyboard/voice-timing.ts';
import { changedSinceDrawn } from '../storyboard/staleness.ts';
import { contentHash } from '../storyboard/mock-plan.ts';
import { narrationScript } from '../storyboard/narration.ts';
import type { SceneEdit, StoryboardDoc } from '../storyboard/types.ts';
import { speakable } from '../voice/script.ts';
import type { SpokenClip, VoiceManifest } from '../voice/api.ts';

// One scene: a sentence, a written pause of 1.2 s, two sentences. Every sentence 1.5 s with a 200 ms pause in it.
// Laid out: 1.5 + 1.2 + 1.5 + 0.18 + 1.5 + 0.35 = 6.23 s.
const base = JSON.parse(await readFile(new URL('../../storyboards/what-actually-happens-when-you-buy-a-sto.json', import.meta.url), 'utf8')) as StoryboardDoc;
function voiced(seconds = 1.5): { doc: StoryboardDoc; voice: VoiceManifest } {
  const scene = { ...base.scenes[0], voiceTiming: undefined, visualClocks: undefined, id: 's', start: 0, end: 7, beats: [], type: [], sfx: [], narration: [
    { id: 'm1', say: 'The order arrives.' }, { id: 'm2', pause: 'Watch it move', reason: 'read', seconds: 1.2 }, { id: 'm3', say: 'The shares move.' }, { id: 'm4', say: 'Done.' },
  ] } as StoryboardDoc['scenes'][number];
  const doc = { ...base, id: 'condense-test', edit: undefined, voice: { script: '', source: 'narration', voice: 'af_heart', speed: 1 }, scenes: [scene], duration: 7, looks2d: [], look2d: undefined } as StoryboardDoc;
  const audio = narrationScript(doc).clips.map((c): SpokenClip => ({ ...c, seconds, speed: 1, voice: 'af_heart', engine: 'kokoro', model: 'mlx-community/Kokoro-82M-bf16', text: speakable(c.text), file: `clip-${c.id}.wav`,
    silences: [{ anchor: 'phrase:1@0.70', kind: 'phrase', start: 0.6, end: 0.8 }] }));
  const laid = applyMeasuredVoice(doc, audio);
  return { doc: laid, voice: { script: '', model: 'kokoro', track: 't.wav', built: 1, clips: narrationScript(laid).clips.map(c => ({ ...audio.find(a => a.id === c.id)!, start: c.start, slot: c.slot })) } };
}
const asking = (doc: StoryboardDoc, scene: SceneEdit) => ({ ...doc, edit: { version: 1 as const, scenes: { s: scene } } });
const length = (doc: StoryboardDoc) => +(doc.scenes[0].end - doc.scenes[0].start).toFixed(6);
const clipsOf = (voice: VoiceManifest) => new Map(voice.clips.map(c => [c.id, c]));

test('shorter takes the written pauses first, then the tail, the breaths and the pauses inside sentences, each to its floor', () => {
  const { doc, voice } = voiced();
  assert.equal(length(doc), 6.23);
  const asked = asking(doc, { duration: 5 }), plan = solveScene(asked, asked.scenes[0], clipsOf(voice)).plan!;
  assert.deepEqual(plan, { natural: 6.23, target: 5, missing: 0, tiers: {
    pause: { count: 1, seconds: -0.8 }, tail: { count: 1, seconds: -0.23 }, breath: { count: 1, seconds: -0.1 }, phrase: { count: 3, seconds: -0.1 } } });
  const cut = layoutCut(asked, voice);
  assert.equal(length(cut.doc), 5);
  // (The layout counts in milliseconds; the last of them lands in the tail, so the scene is exactly as long as asked.)
  assert.deepEqual(layoutSilences(cut.doc).map(s => [s.key, +(s.end - s.start).toFixed(2)]), [['m2', 0.4], ['breath:m3', 0.08], ['tail', 0.12]]);
  assert.ok(voiceTrackMatches(cut.doc, cut.voice));
  // The pauses inside the sentences each give a third of the last 100 ms, and play that way.
  const p = resolveProgram(cut.doc, { voice: cut.voice });
  assert.deepEqual(p.clips.map(c => [c.length, +c.gaps[0].length.toFixed(4), c.gaps[0].fitted, c.gaps[0].edited]), [[1.467, 0.1667, true, false], [1.467, 0.1667, true, false], [1.467, 0.1667, true, false]]);
  assert.deepEqual(p.voice.filter(v => v.clip === 's__m1').map(v => [+v.srcIn.toFixed(4), +v.srcOut.toFixed(4)]), [[0, 0.6833], [0.7167, 1.5]]);
  // Solved again from the same edits, nothing moves.
  assert.deepEqual(layoutCut(cut.doc, cut.voice), cut);
});

test('a length the floors cannot reach goes as far as they allow and says what is missing; hand-set silences are kept', () => {
  const { doc, voice } = voiced();
  const short = asking(doc, { duration: 3 }), plan = solveScene(short, short.scenes[0], clipsOf(voice)).plan!;
  assert.equal(plan.missing, 1.86);
  assert.equal(length(layoutCut(short, voice).doc), 4.86, 'speech 3.9 s and every silence at its floor');
  // The written pause set by hand at 1 s stays; the rest gives what it can.
  const kept = asking(doc, { duration: 5, gaps: { m2: 1 } }), cut = layoutCut(kept, voice);
  assert.equal(layoutSilences(cut.doc).find(s => s.key === 'm2')!.end - layoutSilences(cut.doc).find(s => s.key === 'm2')!.start, 1);
  assert.equal(length(cut.doc), 5.46);
});

test('longer adds to the written pauses, then the breaths, and the tail takes the rest', () => {
  const { doc, voice } = voiced();
  const cut = layoutCut(asking(doc, { duration: 8 }), voice);
  assert.equal(length(cut.doc), 8);
  assert.deepEqual(layoutSilences(cut.doc).map(s => [s.key, +(s.end - s.start).toFixed(3)]), [['m2', 2.9], ['breath:m3', 0.25], ['tail', 0.35]]);
  assert.equal(length(layoutCut(asking(doc, { duration: 20 }), voice).doc), 20);
});

test('part of a scene given a length is solved from its own silences; spoken again, the same length holds', () => {
  const { doc, voice } = voiced();
  const asked = asking(doc, { ranges: [{ from: 'm3', to: 'm4', length: 3 }] });
  const solution = solveScene(asked, asked.scenes[0], clipsOf(voice));
  assert.deepEqual(solution.ranges.map(r => [r.from, r.to, r.plan.natural, r.plan.missing]), [['m3', 'm4', 3.18, 0]]);
  const cut = layoutCut(asked, voice), parts = cut.doc.scenes[0].voiceTiming!.parts;
  const m3 = parts.find(p => p.id === 'm3')!, m4 = parts.find(p => p.id === 'm4')!;
  assert.equal(+(m4.end - m3.start).toFixed(6), 3);
  assert.equal(+(parts.find(p => p.id === 'm2')!.end - parts.find(p => p.id === 'm2')!.start).toFixed(6), 1.2, 'the pause before the range is not touched');
  // The voice spoken again slower: the scene's length asked for still holds, solved on the new audio.
  const slower = voiced(1.8), again = layoutCut(asking(slower.doc, { duration: 6 }), slower.voice);
  assert.equal(length(again.doc), 6);
});

test('a picture made before its scene was fitted plays through a clock and is not out of date; an edit to the scene is', () => {
  const { doc, voice } = voiced();
  // A 2D drawing made for the voiced timing, a 3D shot built then, and a Blender take rendered then.
  const take = { id: 't1', quality: 'preview' as const, at: 5, fps: 24, frames: 150, width: 1280, height: 720, ext: 'jpg' as const };
  const drawn = { ...doc, animatic: { compiled: true, scenes: { s: 'draw(c, t) {}' } }, mockPlan: { scenes: { s: { plan: {}, hash: contentHash(doc.scenes[0]), at: 1 } } },
    scenes: [{ ...doc.scenes[0], shot: { scene: 'condense-test-s', runs: [{ at: 9, engine: 'x', model: 'y', direction: '', fresh: true, ok: true, summary: '', seconds: 1 }], blender: { takes: [take] } } }] } as unknown as StoryboardDoc;
  const fitted = layoutCut(asking(drawn, { duration: 5 }), voice).doc, scene = fitted.scenes[0];
  assert.equal(changedSinceDrawn(scene, contentHash(doc.scenes[0]), 'draw(c, t) {}'), false, 'only retimed: the drawing plays through its clock');
  assert.equal(scene.visualClocks?.length, 3, 'the drawing, the 3D shot and the take each have a clock');
  // m3 started at 2.7 s; fitted, it starts at 1.867 s, and the picture made for 2.7 s is shown then.
  const m3 = scene.voiceTiming!.parts.find(p => p.id === 'm3')!.start;
  assert.equal(m3, 1.867);
  for (const code of ['draw(c, t) {}', shotClock(scene), takeClock(take)]) assert.ok(Math.abs(visualTime(scene, code, m3).seconds - 2.7) < 1e-6, code);
  const reworded = { ...scene, narration: scene.narration.map(n => n.id === 'm1' ? { ...n, say: 'An order arrives.' } : n) };
  assert.equal(changedSinceDrawn(reworded, contentHash(doc.scenes[0]), 'draw(c, t) {}'), true, 'edited: it needs drawing again');
  // Slowed evenly rather than held before beats.
  const slow = layoutCut(asking(drawn, { duration: 8, fill: 'stretch' }), voice).doc.scenes[0];
  assert.equal(slow.visualClocks?.[0].fill, 'stretch');
  const held = layoutCut(asking(drawn, { duration: 8 }), voice).doc.scenes[0];
  // Inside the lengthened pause (1.5 s to 4.4 s now, made for 1.5 s to 2.7 s): held, the picture plays on and waits
  // before the next beat; slowed, it creeps through.
  assert.ok(Math.abs(visualTime(held, 'draw(c, t) {}', 3).seconds - 2.45) < 1e-6);
  assert.ok(Math.abs(visualTime(slow, 'draw(c, t) {}', 3).seconds - (1.5 + 1.5 * 1.2 / 2.9)) < 1e-3);
});
