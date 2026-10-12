import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { cutClip, findSilence, layoutSilences } from './cut.ts';
import { layoutCut } from './layout.ts';
import { resolveProgram } from './program.ts';
import { applyMeasuredVoice, voiceTrackMatches } from '../storyboard/voice-timing.ts';
import { narrationScript } from '../storyboard/narration.ts';
import type { StoryboardDoc } from '../storyboard/types.ts';
import { speakable } from '../voice/script.ts';
import type { SpokenClip, VoiceManifest } from '../voice/api.ts';
import type { Silence } from './analysis.ts';

const near = (a: number, b: number) => Math.abs(a - b) < 1e-9;
// A 3 s sentence with a comma pause (0.4 s) and a word gap (0.1 s).
const silences: Silence[] = [
  { anchor: 'edge:1@0.02', kind: 'edge', start: 0, end: 0.04 },
  { anchor: 'phrase:1@1.20', kind: 'phrase', start: 1.0, end: 1.4 },
  { anchor: 'word:1@2.05', kind: 'word', start: 2.0, end: 2.1 },
  { anchor: 'edge:2@2.96', kind: 'edge', start: 2.92, end: 3 },
];

test('a pause made shorter loses its middle, one made longer gains silence there, and the speech is never cut', () => {
  const plain = cutClip(3, undefined, silences);
  assert.deepEqual(plain.pieces, [{ srcIn: 0, srcOut: 3, at: 0 }]);
  assert.equal(plain.length, 3);
  assert.deepEqual(plain.gaps.map(g => [g.anchor, g.at, +g.length.toFixed(6), g.edited]), [['phrase:1@1.20', 1, 0.4, false], ['word:1@2.05', 2, 0.1, false]]);

  const shorter = cutClip(3, { gaps: { 'phrase:1@1.20': { keep: 0.1 } } }, silences);
  assert.deepEqual(shorter.pieces, [{ srcIn: 0, srcOut: 1.05, at: 0 }, { srcIn: 1.35, srcOut: 3, at: 1.05 }]);
  assert.ok(near(shorter.length, 2.7));
  // The word gap after it plays 0.3 s earlier.
  assert.ok(near(shorter.gaps[1].at, 1.7));
  assert.deepEqual([shorter.gaps[0].length, +shorter.gaps[0].natural.toFixed(6), shorter.gaps[0].edited], [0.1, 0.4, true]);

  const longer = cutClip(3, { gaps: { 'word:1@2.05': { keep: 0.6 } } }, silences);
  assert.deepEqual(longer.pieces, [{ srcIn: 0, srcOut: 2.05, at: 0 }, { srcIn: 2.05, srcOut: 3, at: 2.55 }]);
  assert.ok(near(longer.length, 3.5));

  const gone = cutClip(3, { gaps: { 'phrase:1@1.20': { keep: 0 } } }, silences);
  assert.deepEqual(gone.pieces.map(p => [p.srcIn, p.srcOut]), [[0, 1], [1.4, 3]]);
});

test('trims take the ends off; pauses outside what is kept, or edits of pauses this audio does not have, change nothing', () => {
  const trimmed = cutClip(3, { trimIn: 0.5, trimOut: 1, gaps: { 'word:1@2.05': { keep: 0 }, 'phrase:9@0.5': { keep: 0.1 } } }, silences);
  assert.deepEqual(trimmed.pieces, [{ srcIn: 0.5, srcOut: 2, at: 0 }]);
  assert.ok(near(trimmed.length, 1.5));
  assert.deepEqual(trimmed.unmatched, ['word:1@2.05', 'phrase:9@0.5']);
  // Without the analysis only the trims apply.
  assert.deepEqual(cutClip(3, { trimIn: 0.2, gaps: { 'phrase:1@1.20': { keep: 0 } } }).pieces, [{ srcIn: 0.2, srcOut: 3, at: 0 }]);
  // Spoken again at another pace: the pause is found by its class and number.
  const again = silences.map(s => s.kind === 'phrase' ? { ...s, anchor: 'phrase:1@1.31', start: 1.1, end: 1.52 } : s);
  assert.equal(findSilence(again, 'phrase:1@1.20')?.anchor, 'phrase:1@1.31');
  assert.equal(findSilence(again, 'phrase:2@1.20'), undefined);
});

// Two scenes, each: a sentence, a written pause, two sentences; every clip 1.5 s with one phrase pause in it.
const base = JSON.parse(await readFile(new URL('../../storyboards/what-actually-happens-when-you-buy-a-sto.json', import.meta.url), 'utf8')) as StoryboardDoc;
function voiced(): { doc: StoryboardDoc; voice: VoiceManifest } {
  const scene = { ...base.scenes[0], voiceTiming: undefined, visualClocks: undefined, id: 'first', start: 0, end: 12, beats: [[0.5, 'Title', { part: 'm3' }]], type: [], sfx: [], narration: [
    { id: 'm1', say: 'The order arrives.' }, { id: 'm2', pause: 'Watch it move', seconds: 1.2 }, { id: 'm3', say: 'The shares move.' }, { id: 'm4', say: 'Done.' },
  ] } as StoryboardDoc['scenes'][number];
  const doc = { ...base, id: 'cut-test', edit: undefined, voice: { script: '', source: 'narration', voice: 'af_heart', speed: 1 }, scenes: [scene, { ...scene, id: 'second', start: 12, end: 24 }], duration: 24, looks2d: [], look2d: undefined } as StoryboardDoc;
  const audio = narrationScript(doc).clips.map((c): SpokenClip => ({ ...c, seconds: 1.5, speed: 1, voice: 'af_heart', engine: 'kokoro', model: 'mlx-community/Kokoro-82M-bf16', text: speakable(c.text), file: `clip-${c.id}.wav`,
    silences: [{ anchor: 'phrase:1@0.70', kind: 'phrase', start: 0.6, end: 0.8 }] }));
  const laid = applyMeasuredVoice(doc, audio);
  const clips = narrationScript(laid).clips.map(c => ({ ...audio.find(a => a.id === c.id)!, start: c.start, slot: c.slot }));
  return { doc: laid, voice: { script: laid.title, model: 'kokoro', track: 'cut-test.wav', built: 7, clips } };
}

test('the layout gives each scene its lead, breaths, written pauses and tail, and edits to them move what follows', () => {
  const { doc, voice } = voiced();
  assert.deepEqual(layoutSilences(doc).filter(s => s.scene === 'first').map(s => [s.key, s.kind, s.start, s.end]), [
    ['m2', 'pause', 1.5, 2.7], ['breath:m3', 'breath', 4.2, 4.38], ['tail', 'tail', 5.88, 6.23],
  ]);
  const edited = { ...doc, edit: { version: 1 as const, scenes: { first: { gaps: { lead: 0.5, m2: 0.4, 'breath:m3': 0, tail: 1 } } } } };
  const cut = layoutCut(edited, voice);
  assert.deepEqual(layoutSilences(cut.doc).filter(s => s.scene === 'first').map(s => [s.key, s.start, s.end, s.edited]), [
    ['lead', 0, 0.5, true], ['m2', 2, 2.4, true], ['breath:m3', 3.9, 3.9, true], ['tail', 5.4, 6.4, true],
  ]);
  assert.equal(cut.doc.scenes[0].end, 6.4);
  assert.equal(cut.doc.scenes[1].start, 6.4, 'the next scene follows at once');
  // The beat anchored to m3 lands with it, and the voice's clips are placed where the layout puts them.
  assert.equal(cut.doc.scenes[0].beats![0][0], 2.4);
  assert.deepEqual(cut.voice!.clips.slice(0, 3).map(c => c.start), [0.5, 2.4, 3.9]);
  assert.ok(voiceTrackMatches(cut.doc, cut.voice, { settings: false }));
  // Laying out again changes nothing.
  assert.deepEqual(layoutCut(cut.doc, cut.voice), cut);
});

test('a pause inside a clip made shorter pulls the rest of the scene in; the cut plays as one stretch of pieces', () => {
  const { doc, voice } = voiced();
  const id = voice.clips[0].id;
  const edited = { ...doc, edit: { version: 1 as const, clips: { [id]: { gaps: { 'phrase:1@0.70': { keep: 0.05 } }, gain: -2 } } } };
  const cut = layoutCut(edited, voice), p = resolveProgram(cut.doc, { voice: cut.voice });
  assert.ok(near(cut.doc.scenes[0].end - cut.doc.scenes[0].start, doc.scenes[0].end - doc.scenes[0].start - 0.15));
  const pieces = p.voice.filter(v => v.clip === id);
  assert.deepEqual(pieces.map(v => [v.start, v.srcIn, v.srcOut, v.gain, v.fadeIn, v.fadeOut]), [[0, 0, 0.625, -2, 0, 0.005], [0.625, 0.775, 1.5, -2, 0.005, 0]]);
  assert.equal(p.clips[0].length, 1.35);
  assert.deepEqual(p.clips[0].gaps.map(g => [g.at, g.length, g.edited]), [[0.6, 0.05, true]]);
  // The written pause after it starts where the shortened clip ends.
  assert.equal(layoutSilences(cut.doc)[0].start, 1.35);
});
