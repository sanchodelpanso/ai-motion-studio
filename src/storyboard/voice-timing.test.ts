import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { applyMeasuredVoice, clipMatches, visualTime, voiceTrackMatches } from './voice-timing.ts';
import { narrationClipId, narrationScript } from './narration.ts';
import { narrationParts, type StoryboardDoc } from './types.ts';
import { changedSinceDrawn, drawnStamp } from './staleness.ts';
import { subtitleCues } from '../voice/subtitles.ts';
import { speakable } from '../voice/script.ts';
import type { SpokenClip } from '../voice/api.ts';
import { readNarrationRewrite } from '../../tools/narration-rewrite.ts';

const base = JSON.parse(await readFile(new URL('../../storyboards/what-actually-happens-when-you-buy-a-sto.json', import.meta.url), 'utf8')) as StoryboardDoc;
function fixture(): StoryboardDoc {
  const scene = { ...base.scenes[0], voiceTiming: undefined, visualClocks: undefined, id: 'first', start: 0, end: 12, narration: [
    { id: 'm1', say: 'The order arrives.' }, { id: 'm2', pause: 'Watch it move', seconds: 1.2 },
    { id: 'm3', say: 'The shares move.' }, { id: 'm4', say: 'Done.' },
  ], beats: [[0, 'Arrive', { part: 'm1' }], [8, 'Move', { part: 'm3' }]] } as StoryboardDoc['scenes'][number];
  return { ...base, id: 'voice-test', voice: { script: '', source: 'narration', voice: 'af_heart', speed: 1 }, scenes: [scene, { ...scene, id: 'second', start: 12, end: 24 }], duration: 24, animatic: { ...base.animatic!, scenes: { first: 'original-code', second: 'other-code' } }, looks2d: [] };
}
const recordings = (doc: StoryboardDoc): SpokenClip[] => narrationScript(doc).clips.map(c => ({ ...c, seconds: c.id.endsWith('m1') ? 2.123 : c.id.endsWith('m3') ? 3.456 : 1, speed: 1, voice: 'af_heart', text: speakable(c.text), file: `${c.id}.wav` }));

test('measured audio lays out sentences, explicit pauses and breaths without overlap', () => {
  const doc = fixture(), audio = recordings(doc), next = applyMeasuredVoice(doc, audio);
  assert.equal(new Set(audio.map(c => c.id)).size, 6);
  assert.equal(next.scenes[0].end, 8.309);
  assert.equal(next.scenes[1].start, 8.309);
  assert.equal(next.duration, 16.618);
  const clips = narrationScript(next).clips;
  assert.deepEqual(clips.slice(0, 3).map(c => c.start), [0, 3.323, 6.959]);
  assert.equal(next.scenes[0].beats![1][0], 3.323);
  const parts = narrationParts(next.scenes[0]);
  assert.ok(Math.abs(parts[0].b * 8.309 - 2.123) < 1e-9);
  const mapped = visualTime(next.scenes[0], 'original-code', 3.323);
  assert.ok(Math.abs(mapped.seconds - 8) < 0.001);
  const measured = clips.map(c => ({ ...audio.find(a => a.id === c.id)!, start: c.start, slot: c.slot }));
  assert.ok(measured.every((c, i) => !i || measured[i - 1].start + measured[i - 1].seconds <= c.start));
  const cues = subtitleCues(measured);
  assert.equal(cues[0].end, 2.123);
  assert.equal(cues[1].start, 3.323);
  assert.ok(voiceTrackMatches(next, { script: '', model: '', track: 'full.wav', clips: measured }));
});

test('retiming twice does not accumulate clock drift, and a new drawing uses the new clock', () => {
  const doc = fixture(), audio = recordings(doc), once = applyMeasuredVoice(doc, audio), twice = applyMeasuredVoice(once, audio);
  assert.deepEqual(twice, once);
  assert.equal(visualTime(once.scenes[0], 'new-code', 3).seconds, 3);
  assert.equal(visualTime(once.scenes[0], 'new-code', 3).duration, 8.309);
});

test('a silence cut shorter keeps the picture under the speech as it was, and jumps late in the silence', () => {
  const doc = fixture(), audio = recordings(doc), laid = applyMeasuredVoice(doc, audio);
  const was = (t: number) => visualTime(laid.scenes[0], 'original-code', t).seconds;
  // The written pause (2.123–3.323) cut to 0.2 s: what follows comes a second sooner.
  const cut = applyMeasuredVoice({ ...laid, edit: { version: 1, scenes: { first: { gaps: { m2: 0.2 } } } } }, audio), now = (t: number) => visualTime(cut.scenes[0], 'original-code', t).seconds;
  assert.equal(cut.scenes[0].end, 7.309);
  for (const t of [0.5, 1.5, 2.1]) assert.ok(Math.abs(now(t) - was(t)) < 0.002, `the first sentence at ${t} s`);
  for (const t of [2.5, 4, 5.5]) assert.ok(Math.abs(now(t) - was(t + 1)) < 0.002, `the next sentence at ${t} s`);
  // In the pause: on from the sentence before it, the jump, then its last moment into the next sentence.
  assert.ok(Math.abs(now(2.15) - was(2.15)) < 0.002);
  assert.ok(Math.abs(now(2.3) - was(3.3)) < 0.002);
});

test('a drawing kept for the plan as it is now stops reading as changed, and a later retime does not bring it back', () => {
  const doc = fixture(), audio = recordings(doc), laid = applyMeasuredVoice(doc, audio);
  const s = laid.scenes[0], drawn = drawnStamp(s, 'original-code'), edited = { ...s, beats: s.beats!.map((b, i) => i === 1 ? [b[0], 'As drawn: the shares slide in', b[2]] : b) as typeof s.beats };
  assert.ok(!changedSinceDrawn(s, drawn.hash, 'original-code'), 'retimed alone, it is current');
  assert.ok(changedSinceDrawn(edited, drawn.hash, 'original-code'), 'its plan edited, it is changed');
  const kept = drawnStamp(edited, 'original-code');
  assert.ok(!changedSinceDrawn(edited, kept.hash, 'original-code'));
  const retimed = applyMeasuredVoice({ ...laid, scenes: [edited, ...laid.scenes.slice(1)], edit: { version: 1, scenes: { first: { gaps: { m2: 0.2 } } } } }, audio).scenes[0];
  assert.ok(!changedSinceDrawn(retimed, kept.hash, 'original-code'), 'retimed again, it is still current');
});

test('partial generation retimes only complete scenes; changed words or speed reject old audio', () => {
  const doc = fixture(), audio = recordings(doc);
  const next = applyMeasuredVoice(doc, audio.slice(0, 3));
  assert.ok(Math.abs(next.scenes[1].end - next.scenes[1].start - 12) < 1e-9);
  assert.equal(next.scenes[1].start, 8.309);
  assert.equal(next.scenes[1].voiceTiming, undefined);
  assert.ok(!voiceTrackMatches(next, { script: '', model: '', track: 'full.wav', clips: audio.slice(0, 3) }));
  const changed = structuredClone(doc);
  (changed.scenes[0].narration[0] as { say: string }).say = 'Different wording.';
  assert.equal(applyMeasuredVoice(changed, audio).scenes[0].end, 12);
  assert.ok(!clipMatches({ ...doc, voice: { ...doc.voice!, speed: 0.9 } }, doc.scenes[0], 'm1', audio[0]));
});

test('a later sentence retake moves following sentences, scenes and existing visuals', () => {
  const doc = fixture(), audio = recordings(doc), once = applyMeasuredVoice(doc, audio);
  const changed = audio.map(c => c.id === narrationClipId('first', 'm1') ? { ...c, seconds: 4.123 } : c);
  const next = applyMeasuredVoice(once, changed);
  assert.equal(next.scenes[1].start, 10.309);
  assert.equal(narrationScript(next).clips[1].start, 5.323);
  assert.ok(Math.abs(visualTime(next.scenes[0], 'original-code', 5.323).seconds - 8) < 0.001);
});

test('prompt rewrite preserves IDs, pauses and speed, and rejects missing or reordered parts', () => {
  const original = fixture().scenes[0].narration;
  const rewrite = readNarrationRewrite({ sentences: [{ id: 'm1', say: 'An order arrives.' }, { id: 'm3', say: 'Shares travel.' }, { id: 'm4', say: 'Finished.' }] }, original);
  assert.deepEqual(rewrite[1], original[1]);
  assert.deepEqual(rewrite.map(n => n.id), original.map(n => n.id));
  assert.throws(() => readNarrationRewrite({ sentences: [{ id: 'other', say: 'Oops.' }] }, original));
});

test('a changed final pause invalidates the full track even when every sentence start is unchanged', () => {
  const doc = fixture();
  doc.scenes[1].narration.push({ id: 'm5', pause: 'Read the result', seconds: 1 });
  const audio = recordings(doc), timed = applyMeasuredVoice(doc, audio);
  const manifest = { script: '', model: '', track: 'full.wav', clips: narrationScript(timed).clips.map(c => ({ ...audio.find(a => a.id === c.id)!, start: c.start, slot: c.slot })) };
  assert.ok(voiceTrackMatches(timed, manifest));
  const changed = structuredClone(timed);
  (changed.scenes[1].narration.at(-1)! as { seconds: number }).seconds = 2;
  assert.ok(!voiceTrackMatches(changed, manifest));
});

test('longer speech keeps legacy gestures at normal speed and adds a hold before the next beat', () => {
  const doc = fixture(), audio = recordings(doc);
  audio[0].seconds = 12;
  const timed = applyMeasuredVoice(doc, audio), scene = timed.scenes[0];
  assert.equal(visualTime(scene, 'original-code', 1).seconds, 1);
  const reveal = scene.beats![1][0];
  assert.ok(visualTime(scene, 'original-code', reveal - 0.5).seconds < 8);
  assert.ok(Math.abs(visualTime(scene, 'original-code', reveal).seconds - 8) < 0.001);
});

test('unanchored cues survive measured voice as [time, text], and a board saved with null anchors opens again', async () => {
  const { checkStoryboard } = await import('./types.ts');
  const { upgradeStoryboard } = await import('./upgrade.ts');
  const { contentHash } = await import('./content-hash.ts');
  const doc: StoryboardDoc = { ...fixture(), look2d: undefined };
  doc.scenes = doc.scenes.map(s => ({ ...s, beats: [[0, 'Arrive'], [8, 'Move']], type: [[2, 'ORDER']], sfx: [] }));
  const next = applyMeasuredVoice(doc, recordings(doc));
  assert.ok(next.scenes.every(s => [...s.beats!, ...s.type!].every(c => c.length === 2)));
  // What a voice run saves must be readable again.
  const saved = JSON.parse(JSON.stringify(next));
  assert.deepEqual(checkStoryboard(upgradeStoryboard(saved)).errors, []);
  // A board saved before this fix, with null where no anchor was: repaired on read, its drawings still current.
  const broken = JSON.parse(JSON.stringify({ ...next, scenes: next.scenes.map(s => ({ ...s, beats: s.beats!.map(c => [c[0], c[1], null]) })) }));
  assert.ok(checkStoryboard(broken).errors.length, 'unreadable as it was written');
  const read = checkStoryboard(upgradeStoryboard(broken));
  assert.deepEqual(read.errors, []);
  assert.deepEqual(read.doc!.scenes[0].beats, next.scenes[0].beats);
  assert.equal(contentHash(read.doc!.scenes[0]), contentHash(next.scenes[0]));
});

test('a sentence taken out takes its stretch of the picture with it, and the sentences either side play as fast as before', () => {
  const doc = fixture(), laid = applyMeasuredVoice(doc, recordings(doc)), was = laid.scenes[0];
  // m3 ("The shares move.", 3.456 s) taken out from between the pause and "Done.", its cue moved onto "Done.".
  const cut = { ...laid, scenes: laid.scenes.map((s, k) => k ? s : { ...s, narration: s.narration.filter(n => n.id !== 'm3'), beats: [[0, 'Arrive', { part: 'm1' }], [8, 'Move', { part: 'm4' }]] as typeof s.beats }) };
  const now = applyMeasuredVoice(cut, recordings(doc)).scenes[0];
  const part = (s: typeof was, id: string) => s.voiceTiming!.parts.find(p => p.id === id)!;
  const near = (a: number, b: number) => Math.abs(a - b) < 0.002;
  // Up to where m3 began, the picture plays as it did.
  for (const t of [0.5, 2, part(was, 'm3').start - 0.01]) assert.ok(near(visualTime(now, 'original-code', t).seconds, visualTime(was, 'original-code', t).seconds), `at ${t}`);
  // "Done." shows what it showed before: the picture under m3 is jumped over.
  const done = part(now, 'm4').start + 0.3;
  assert.ok(near(visualTime(now, 'original-code', done).seconds, visualTime(was, 'original-code', part(was, 'm4').start + 0.3).seconds));
});
