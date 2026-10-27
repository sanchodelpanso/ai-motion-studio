import test from 'node:test';
import assert from 'node:assert/strict';
import { cutStill, motionSpans, type MotionSpan } from './motion.ts';
import type { LayoutSilence } from './cut.ts';
import type { Program } from './program.ts';
import type { StoryboardDoc } from '../storyboard/types.ts';

const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;

test('a scene\'s samples become still, moving and busy stretches, short ones folded into what is around them', () => {
  // Four samples a second over 6 s: still 1 s, moving 2 s with a still quarter second in it, busy 1.5 s, still 1.5 s.
  const levels = Uint8Array.from([...Array(4).fill(0), 20, 30, 0, 25, 40, 30, 20, 10, ...Array(6).fill(150), ...Array(6).fill(1)]);
  const spans = motionSpans([{ scene: 'a', start: 10, end: 16, levels }]);
  assert.deepEqual(spans.map(s => [s.kind, s.start, s.end]), [['still', 10, 11], ['moving', 11, 13], ['busy', 13, 14.5], ['still', 14.5, 16]]);
  assert.ok(near(spans[2].level, 0.15));
  // A busy moment shorter than a second is part of the motion.
  const blip = motionSpans([{ scene: 'b', start: 0, end: 2, levels: Uint8Array.from([20, 200, 200, 20, 20, 20, 20, 20]) }]);
  assert.deepEqual(blip.map(s => s.kind), ['moving']);
});

const doc = { scenes: [], edit: undefined } as unknown as StoryboardDoc;
const program = (clips: Program['clips'] = [], scenes: Program['scenes'] = []) => ({ clips, scenes }) as unknown as Program;
const still = (start: number, end: number, scene = 'a'): MotionSpan => ({ scene, start, end, kind: 'still', level: 0 });

test('cutting a still stretch shortens only the silence under it, down to its floor', () => {
  const silences: LayoutSilence[] = [
    { scene: 'a', key: 'breath:p1', kind: 'breath', start: 2, end: 2.5, edited: false },
    { scene: 'a', key: 'tail', kind: 'tail', start: 6, end: 9, edited: false },
  ];
  const spans = [{ ...still(0, 1), kind: 'moving' as const }, still(2.2, 3), still(5, 9)];
  const plan = cutStill(doc, program(), silences, spans, [[0, 10]]);
  // The breath's still part (2.2–2.5) goes; the tail down to its floor; the speech (2.5–6) stays.
  assert.deepEqual(plan.ops, [{ op: 'sceneGap', scene: 'a', key: 'breath:p1', seconds: 0.2 }, { op: 'sceneGap', scene: 'a', key: 'tail', seconds: 0.15 }]);
  assert.ok(near(plan.cut, 0.3 + 2.85));
  assert.ok(near(plan.still, 0.8 + 4));
  // Only the part of the range dragged.
  const part = cutStill(doc, program(), silences, spans, [[7, 8]]);
  assert.deepEqual(part.ops, [{ op: 'sceneGap', scene: 'a', key: 'tail', seconds: 2 }]);
  // From both ends of one stretch at once: the tail loses what both ends cover.
  assert.deepEqual(cutStill(doc, program(), silences, spans, [[5, 6.5], [8.5, 9]]).ops, [{ op: 'sceneGap', scene: 'a', key: 'tail', seconds: 2 }]);
  // Nothing still: nothing to cut.
  assert.deepEqual(cutStill(doc, program(), silences, spans, [[0, 1]]).ops, []);
});

test('pauses inside a sentence are cut too, and a scene given a length is shortened instead', () => {
  const clips = [{ clip: 'a__p1', file: '', start: 1, length: 3, seconds: 3, unmatched: [], gaps: [
    { anchor: 'phrase:1@1.2', kind: 'phrase' as const, at: 1, length: 0.6, natural: 0.6, edited: false },
    { anchor: 'word:1@2', kind: 'word' as const, at: 1.7, length: 0.1, natural: 0.1, edited: false },
  ] }];
  const plan = cutStill(doc, program(clips), [], [still(2.2, 2.9)], [[0, 5]]);
  assert.deepEqual(plan.ops, [{ op: 'gap', clip: 'a__p1', anchor: 'phrase:1@1.2', keep: 0.2 }]);
  const fitted = { scenes: [], edit: { version: 1, scenes: { a: { duration: 8 } } } } as unknown as StoryboardDoc;
  const tail: LayoutSilence[] = [{ scene: 'a', key: 'tail', kind: 'tail', start: 6, end: 8, edited: false }];
  assert.deepEqual(cutStill(fitted, program([], [{ scene: 'a', start: 0, end: 8, clock: [] }]), tail, [still(6, 8)], [[6, 8]]).ops, [{ op: 'scene', scene: 'a', set: { duration: 6.15 } }]);
});
