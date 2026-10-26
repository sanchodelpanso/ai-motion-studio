import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { dubScript, dubSpoken, dubSummary, dubToSpeak, dubbedBoard, sameMoment } from './dub.ts';
import { applyMeasuredVoice, visualTime, voiceTrackMatches } from './voice-timing.ts';
import { narrationScript } from './narration.ts';
import { checkStoryboard, mergeStoryboard, narrationParts, type Dub, type StoryboardDoc } from './types.ts';
import { resolveProgram } from '../editor/program.ts';
import { speakable } from '../voice/script.ts';
import type { SpokenClip, VoiceManifest } from '../voice/api.ts';

const base = JSON.parse(await readFile(new URL('../../storyboards/what-actually-happens-when-you-buy-a-sto.json', import.meta.url), 'utf8')) as StoryboardDoc;

/** Two scenes laid out from their English audio: sentences of 2, 3 and 1 s around a 1.2 s pause. */
function board(): StoryboardDoc {
  const scene = { ...base.scenes[0], voiceTiming: undefined, visualClocks: undefined, id: 'first', start: 0, end: 12, narration: [
    { id: 'm1', say: 'The order arrives.' }, { id: 'm2', pause: 'Watch it move', seconds: 1.2 },
    { id: 'm3', say: 'The shares move.' }, { id: 'm4', say: 'Done.' },
  ], beats: [[0, 'Arrive', { part: 'm1' }], [7, 'Move', { part: 'm3' }]] } as StoryboardDoc['scenes'][number];
  const doc = { ...base, id: 'dub-test', voice: { script: '', source: 'narration' as const, voice: 'af_heart', speed: 1 }, scenes: [scene, { ...scene, id: 'second', start: 12, end: 24 }], duration: 24,
    animatic: { ...base.animatic!, scenes: { first: 'first-code', second: 'second-code' } }, looks2d: [], edit: undefined };
  const english = narrationScript(doc).clips.map((c): SpokenClip => ({ ...c, seconds: c.id.endsWith('m1') ? 2 : c.id.endsWith('m3') ? 3 : 1, speed: 1, voice: 'af_heart', text: speakable(c.text), file: `clip-${c.id}.wav` }));
  return applyMeasuredVoice(doc, english);
}
const ru: Dub = { id: 'ru', language: 'Russian', voice: { engine: 'xtts', voice: 'Ana Florence', speed: 1.1 }, lines: {
  first__m1: 'Заказ приходит.', first__m3: 'Акции двигаются.', first__m4: 'Готово.', second__m1: 'Заказ приходит.', second__m3: 'Акции двигаются.', second__m4: 'Готово.' } };
/** The dub's audio: `seconds` by clip id, the rest 1 s. */
function spoken(doc: StoryboardDoc, dub: Dub, seconds: Record<string, number>, change: Partial<SpokenClip> = {}): VoiceManifest {
  return { script: 'ru', model: 'coqui/XTTS-v2', track: 'ru.wav', built: 1, clips: dubScript(doc, dub).clips.map(c => ({
    ...c, seconds: seconds[c.id] ?? 1, speed: 1.1, engine: 'xtts', model: 'coqui/XTTS-v2', voice: 'Ana Florence', text: dubSpoken(dub, c.text), file: `clip-${c.id}.wav`, ...change })) };
}

test('a translation that fits starts with the board\'s sentence and changes nothing about the picture', () => {
  const doc = board(), dubbed = dubbedBoard(doc, ru, spoken(doc, ru, { first__m1: 1.5, first__m3: 2 }));
  assert.equal(dubbed.doc.duration, doc.duration);
  assert.equal(dubbed.doc.scenes[0].dubClock, undefined);
  const starts = (scene: StoryboardDoc['scenes'][number]) => narrationParts(scene).map(p => +(p.a * (scene.end - scene.start)).toFixed(3));
  assert.deepEqual(starts(dubbed.doc.scenes[0]), starts(doc.scenes[0]));
  assert.equal(dubbed.scenes[0].lines.every(l => l.late === 0 && l.state === 'spoken'), true);
});

test('a longer translation pushes what follows a breath later, and the picture slows down to wait for it', () => {
  const doc = board(), d = doc.scenes[0].end - doc.scenes[0].start;
  const dubbed = dubbedBoard(doc, ru, spoken(doc, ru, { first__m1: 4 }));
  const first = dubbed.scenes[0], scene = dubbed.doc.scenes[0];
  // m1 runs 2 s longer than the board's; the pause and everything after it start 2 s later.
  assert.equal(first.lines[1].late, 2);
  assert.equal(first.duration, +(d + 2).toFixed(3));
  assert.equal(dubbed.doc.scenes[1].start, first.duration);
  assert.equal(dubbed.doc.duration, +(doc.duration + 2).toFixed(3));
  // The board's beat on m3 still lands on m3, now 2 s later.
  assert.equal(scene.beats![1][0], doc.scenes[0].beats![1][0] + 2);
  // The drawing is sampled as the board plays it: m3's start in the dub draws what m3's start draws there.
  const m3 = narrationParts(doc.scenes[0])[2].a * d, onBoard = (t: number) => visualTime(doc.scenes[0], 'first-code', t);
  assert.ok(Math.abs(visualTime(scene, 'first-code', m3 + 2).seconds - onBoard(m3).seconds) < 0.002);
  assert.equal(visualTime(scene, 'first-code', 1).duration, onBoard(1).duration);
  // Evenly slowed over the long sentence: halfway through it, halfway through the board's.
  const pauseAt = narrationParts(doc.scenes[0])[1].a * d;
  assert.ok(Math.abs(visualTime(scene, 'first-code', (pauseAt + 2) / 2).seconds - onBoard(pauseAt / 2).seconds) < 0.002);
  assert.ok(Math.abs(visualTime(scene, 'new-code', (pauseAt + 2) / 2).seconds - pauseAt / 2) < 0.002);
  // Never sped up: every stretch of the picture plays at least as long as on the board.
  const points = scene.dubClock!.points;
  for (let i = 1; i < points.length; i++) assert.ok(points[i][1] - points[i - 1][1] >= points[i][0] - points[i - 1][0] - 1e-9);
  assert.equal(dubSummary(doc, dubbed).slowed, 1);
});

test('holding instead of slowing plays the gesture at speed, then waits before the next beat', () => {
  const doc = board(), dubbed = dubbedBoard(doc, { ...ru, pacing: 'hold' }, spoken(doc, ru, { first__m1: 4 }));
  const scene = dubbed.doc.scenes[0];
  assert.equal(scene.dubClock!.fill, undefined);
  assert.ok(Math.abs(visualTime(scene, 'new-code', 0.5).seconds - 0.5) < 1e-9);
  assert.ok(Math.abs(visualTime(scene, 'first-code', 0.5).seconds - visualTime(doc.scenes[0], 'first-code', 0.5).seconds) < 1e-9);
});

test('untranslated and reworded sentences keep the board\'s length in silence, and say why', () => {
  const doc = board(), lines = { ...ru.lines, first__m3: 'Акции идут вверх.' };
  delete (lines as Record<string, string>).first__m4;
  const dub = { ...ru, lines }, dubbed = dubbedBoard(doc, dub, spoken(doc, ru, {}));
  assert.deepEqual(dubbed.scenes[0].lines.map(l => l.state), ['spoken', 'stale', 'untranslated']);
  assert.equal(dubbed.scenes[0].duration, doc.scenes[0].end - doc.scenes[0].start);
  assert.ok(!dubbed.voice!.clips.some(c => c.id === 'first__m3' || c.id === 'first__m4'));
  assert.deepEqual(dubToSpeak(dubbed, 'first'), ['first__m3']);
});

test('the dub plays its own clips where it lays them out, from its folder, and only them', () => {
  const doc = board(), dubbed = dubbedBoard(doc, ru, spoken(doc, ru, { first__m1: 4 }));
  const program = resolveProgram(dubbed.doc, { voice: dubbed.voice });
  assert.equal(program.clips.length, 6);
  assert.ok(program.voice.every(v => v.file.startsWith('dubs/ru/clip-')));
  const m3 = program.clips.find(c => c.clip === 'first__m3')!, board3 = narrationScript(doc).clips.find(c => c.id === 'first__m3')!;
  assert.ok(Math.abs(m3.start - (board3.start + 2)) < 0.002);
  assert.ok(voiceTrackMatches(dubbed.doc, { ...dubbed.voice!, track: 'ru.wav' }, { settings: false }));
  // In another voice, it still plays, and says so.
  const other = dubbedBoard(doc, { ...ru, voice: { ...ru.voice, voice: 'Damien Black' } }, spoken(doc, ru, {}));
  assert.equal(other.scenes[0].lines[0].otherVoice, true);
  assert.equal(resolveProgram(other.doc, { voice: other.voice }).clips.length, 6);
});

test('the playhead keeps its moment when the language changes', () => {
  const doc = board(), dubbed = dubbedBoard(doc, ru, spoken(doc, ru, { first__m1: 4 }));
  assert.ok(Math.abs(sameMoment(15, null, dubbed) - 17) < 0.002);
  assert.ok(Math.abs(sameMoment(sameMoment(7.3, null, dubbed), dubbed, null) - 7.3) < 0.002);
});

test('dubs are patched line by line and checked', () => {
  const doc = board(), before = checkStoryboard(doc).errors;
  const added = mergeStoryboard(doc, { dubs: { ru } });
  assert.deepEqual(checkStoryboard(added).errors, before);
  const changed = mergeStoryboard(added, { dubs: { ru: { lines: { first__m1: 'Пришёл заказ.', first__m4: null }, pacing: 'hold' } } });
  assert.equal(changed.dubs![0].lines.first__m1, 'Пришёл заказ.');
  assert.equal(changed.dubs![0].lines.first__m4, undefined);
  assert.equal(changed.dubs![0].pacing, 'hold');
  assert.equal(mergeStoryboard(changed, { dubs: { ru: null } }).dubs, undefined);
  assert.throws(() => mergeStoryboard(doc, { dubs: { de: { lines: {} } } }), /language and voice/);
  assert.ok(checkStoryboard({ ...doc, dubs: [{ ...ru, voice: { ...ru.voice, voice: 'af_heart' } }] }).errors.some(e => e.startsWith('dubs')));
});
