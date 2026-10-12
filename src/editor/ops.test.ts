import test from 'node:test';
import assert from 'node:assert/strict';
import { applyEditOps, describeOp } from './ops.ts';
import { duckGain, fadeAt, voiceSpans } from './envelope.ts';
import { piecesDue, playablePieces } from './ProgramPlayer.ts';
import { DEFAULT_DUCK, type StoryEdit } from '../storyboard/types.ts';
import type { Program } from './program.ts';

test('the first edit starts the layer with ducking written in; fields merge, and null takes one away', () => {
  const a = applyEditOps(undefined, [{ op: 'bus', bus: 'voice', db: -2 }])!;
  assert.deepEqual(a, { version: 1, duck: DEFAULT_DUCK, buses: { voice: -2 } });
  const b = applyEditOps(a, [{ op: 'clip', clip: 's__m1', set: { gain: -3, fadeIn: 0.1 } }, { op: 'clip', clip: 's__m1', set: { fadeIn: null, trimOut: 0.2 } }])!;
  assert.deepEqual(b.clips, { s__m1: { gain: -3, trimOut: 0.2 } });
  const c = applyEditOps(b, [{ op: 'gap', clip: 's__m1', anchor: 'phrase:1@0.59', keep: 0.12 }, { op: 'gap', clip: 's__m2', anchor: 'word:2@1.10', keep: 0 }])!;
  assert.deepEqual(c.clips, { s__m1: { gain: -3, trimOut: 0.2, gaps: { 'phrase:1@0.59': { keep: 0.12 } } }, s__m2: { gaps: { 'word:2@1.10': { keep: 0 } } } });
  const d = applyEditOps(c, [{ op: 'gap', clip: 's__m2', anchor: 'word:2@1.10', keep: null }, { op: 'clip', clip: 's__m1', reset: true }])!;
  assert.equal(d.clips, undefined, 'nothing left: the record goes too');
  const e = applyEditOps(d, [{ op: 'sceneGap', scene: 's', key: 'tail', seconds: 0.2 }, { op: 'scene', scene: 's', set: { duration: 9.5 } }])!;
  assert.deepEqual(e.scenes, { s: { gaps: { tail: 0.2 }, duration: 9.5 } });
  const f = applyEditOps(e, [{ op: 'music', cue: { id: 'b', asset: 'music/b.mp3', start: 10, end: 20 } }, { op: 'music', cue: { id: 'a', asset: 'music/a.mp3', start: 0, end: 12 } },
    { op: 'music', cue: { id: 'b', asset: 'music/b.mp3', start: 11, end: 20, fadeIn: 1 } }])!;
  assert.deepEqual(f.music!.map(m => [m.id, m.start]), [['a', 0], ['b', 11]]);
  assert.deepEqual(applyEditOps(f, [{ op: 'musicRemove', id: 'a' }, { op: 'musicRemove', id: 'b' }])!.music, [], 'no cues at all: the music is gone, not back to the loop');
  // Undo and redo set the whole layer; null removes it.
  assert.deepEqual(applyEditOps(f, [{ op: 'set', edit: a }]), a);
  assert.equal(applyEditOps(f, [{ op: 'set', edit: null }]), undefined);
});

test('markers: a layer begun by one has no ducking written in; kept in time order, named or not', () => {
  const a = applyEditOps(undefined, [{ op: 'marker', marker: { id: 'm2', t: 8 } }, { op: 'marker', marker: { id: 'm1', t: 3, text: '  The turn  ' } }])!;
  assert.deepEqual(a, { version: 1, markers: [{ id: 'm1', t: 3, text: 'The turn' }, { id: 'm2', t: 8 }] });
  const b = applyEditOps(a, [{ op: 'marker', marker: { id: 'm1', t: 9, text: ' ', extra: 1 } as never }])!;
  assert.deepEqual(b.markers, [{ id: 'm2', t: 8 }, { id: 'm1', t: 9 }], 'moved past the other, its name cleared, nothing else kept');
  assert.deepEqual(applyEditOps(b, [{ op: 'markerRemove', id: 'm1' }, { op: 'markerRemove', id: 'm2' }]), { version: 1 });
  assert.throws(() => applyEditOps(b, [{ op: 'marker', marker: { id: 'm3', t: -1 } }]), /edit.markers/);
  assert.throws(() => applyEditOps(b, [{ op: 'marker', marker: { id: 'a b', t: 1 } }]), /needs an id/);
  assert.equal(applyEditOps(b, [{ op: 'bus', bus: 'voice', db: -1 }])!.duck, undefined, 'a later edit adds no ducking to a layer already begun');
});

test('each edit reads in a few words in the history', () => {
  assert.equal(describeOp({ op: 'bus', bus: 'music', db: -4.25 }), 'Music level −4.3 dB');
  assert.equal(describeOp({ op: 'gap', clip: 'a__m1', anchor: 'phrase:1@0.75', keep: 0.35 }), 'Pause to 350 ms');
  assert.equal(describeOp({ op: 'gap', clip: 'a__m1', anchor: 'phrase:1@0.75', keep: null }), 'Pause as spoken');
  assert.equal(describeOp({ op: 'clip', clip: 'a__m1', set: { gain: 2, fadeIn: 0.1 } }), 'Sentence m1: gain, fadeIn');
  assert.equal(describeOp({ op: 'scene', scene: 'a', set: { duration: 4.5 } }), 'Scene a to 4.50 s');
  assert.equal(describeOp({ op: 'scene', scene: 'a', set: { duration: null } }), 'Scene a at its natural length');
  assert.equal(describeOp({ op: 'sceneGap', scene: 'a', key: 'breath:m1', seconds: 0.25 }), 'The breath of a to 0.25 s');
  assert.equal(describeOp({ op: 'music', cue: { id: 'c', asset: 'music/bed.mp3', start: 0, end: 12, anchor: { from: { chapter: 'c1' } } } }), 'Music bed.mp3 over its section');
  assert.equal(describeOp({ op: 'marker', marker: { id: 'm', t: 12.34, text: 'Turn' } }), 'Marker at 12.3 s: Turn');
  assert.equal(describeOp({ op: 'set', edit: null }), 'Every edit undone');
});

test('edits that name nothing sensible, or would make an invalid layer, are refused', () => {
  const edit: StoryEdit = { version: 1 };
  assert.throws(() => applyEditOps(edit, [{ op: 'nope' } as never]), /No such edit/);
  assert.throws(() => applyEditOps(edit, [{ op: 'clip', clip: '__proto__', set: { gain: 1 } }]), /cannot be edited/);
  assert.throws(() => applyEditOps(edit, [{ op: 'clip', clip: 'a b', set: { gain: 1 } }]), /cannot be edited/);
  assert.throws(() => applyEditOps(edit, [{ op: 'bus', bus: 'drums' as never, db: 0 }]), /No bus/);
  assert.throws(() => applyEditOps(edit, [{ op: 'bus', bus: 'voice', db: 40 }]), /edit.buses/);
  assert.throws(() => applyEditOps(edit, [{ op: 'gap', clip: 'a', anchor: 'x', keep: -1 }]), /edit.clips/);
  assert.throws(() => applyEditOps(edit, [{ op: 'music', cue: { id: 'm', asset: 'x', start: 5, end: 1 } }]), /edit.music/);
});

test('fades: straight for voice and effects, equal power for music; ducking dips under the voice and recovers', () => {
  assert.equal(fadeAt(0.5, 0, 10, 1, 0, 'linear'), 0.5);
  assert.ok(Math.abs(fadeAt(0.5, 0, 10, 1, 0, 'power') - Math.SQRT1_2) < 1e-12);
  assert.equal(fadeAt(9.75, 0, 10, 0, 1, 'linear'), 0.25);
  assert.equal(fadeAt(5, 0, 10, 1, 1, 'linear'), 1);
  assert.equal(fadeAt(11, 0, 10, 0, 0, 'linear'), 0);
  // Two words 0.2 s apart are one span (shorter than the release); a pause of a second is not.
  const voice = (start: number, length: number) => ({ clip: `c${start}`, file: '', start, srcIn: 0, srcOut: length, gain: 0, fadeIn: 0, fadeOut: 0 });
  const program = { voice: [voice(1, 1), voice(2.2, 1), voice(4.2, 1)], duck: DEFAULT_DUCK } as unknown as Program;
  const spans = voiceSpans(program);
  assert.deepEqual(spans, [[1, 3.2], [4.2, 5.2]]);
  const low = 10 ** (-11 / 20);
  assert.equal(duckGain(spans, DEFAULT_DUCK, 0.5), 1);
  assert.ok(duckGain(spans, DEFAULT_DUCK, 0.97) < 1, 'it starts down before the voice (look-ahead)');
  assert.ok(Math.abs(duckGain(spans, DEFAULT_DUCK, 1.5) - low) < 1e-12);
  assert.ok(Math.abs(duckGain(spans, DEFAULT_DUCK, 3) - low) < 1e-12, 'held between words');
  const recovering = duckGain(spans, DEFAULT_DUCK, 3.4);
  assert.ok(recovering > low && recovering < 1);
  assert.ok(duckGain(spans, DEFAULT_DUCK, 4) > 0.99, 'all but back up before the next sentence');
  assert.equal(duckGain(spans, { ...DEFAULT_DUCK, on: false }, 1.5), 1);
});

test('the player schedules only what sounds in the stretch ahead and has not started yet', () => {
  const program = {
    voice: [{ clip: 's__m1', file: 'clip-s__m1.wav', start: 1, srcIn: 0.1, srcOut: 1.1, gain: -2, fadeIn: 0, fadeOut: 0 }],
    music: [{ cue: 'music', file: 'music.mp3', start: 0, end: 30, srcIn: 0, loop: true, gain: 0, fadeIn: 0, fadeOut: 0, duck: true }],
    effects: [{ id: 's-0', file: 'effects/s-0.wav', start: 5, srcIn: 0, gain: 0 }],
    versions: { voice: 7, sound: 9 },
  } as unknown as Program;
  const pieces = playablePieces('b', program);
  assert.deepEqual(pieces.map(p => [p.key, p.url, p.start, p.end]), [
    ['voice:s__m1:0.1', '/api/voice/b/clip-s__m1.wav?v=7', 1, 2],
    ['music:music', '/api/sound/b/music.mp3?v=9', 0, 30],
    ['effect:s-0', '/api/sound/b/effects/s-0.wav?v=9', 5, Infinity],
  ]);
  assert.deepEqual(piecesDue(pieces, 0, 0.15, new Set()).map(p => p.key), ['music:music']);
  assert.deepEqual(piecesDue(pieces, 0.9, 1.05, new Set(['music:music'])).map(p => p.key), ['voice:s__m1:0.1']);
  assert.deepEqual(piecesDue(pieces, 2.5, 2.65, new Set(['music:music'])).map(p => p.key), [], 'the voice clip is over');
  assert.deepEqual(piecesDue(pieces, 7, 7.15, new Set(['music:music'])).map(p => p.key), ['effect:s-0'], 'an effect plays to the end of its file');
});
