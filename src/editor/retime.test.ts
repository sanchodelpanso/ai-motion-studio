import test from 'node:test';
import assert from 'node:assert/strict';
import { lengthenMotion } from './retime.ts';
import { mapTime, retimeKey, sceneRetime, visualTime } from '../storyboard/voice-timing.ts';
import type { StoryboardDoc, StoryScene } from '../storyboard/types.ts';

const near = (a: number, b: number) => Math.abs(a - b) < 2e-3;

test('a moving stretch dragged out over the still after it plays slower over all of it, and the rest as laid out', () => {
  // A 10 s scene: motion 2–4 s, still 4–7 s; dragged out to end at 6 s.
  const p = lengthenMotion(undefined, 10, 2, 4, 2, 6)!;
  assert.deepEqual(p, [[0, 0], [2, 2], [6, 4], [6, 6], [10, 10]]);
  assert.ok(near(mapTime(1, p), 1));
  assert.ok(near(mapTime(4, p), 3), 'halfway through the longer stretch is halfway through the motion');
  assert.ok(near(mapTime(6, p), 4));
  // Past it the scene plays as laid out again: the still 4–6 s it jumps over is the motion's last frame.
  assert.ok(near(mapTime(6.001, p), 6.001));
  assert.ok(near(mapTime(8, p), 8));
});

test('dragged out at both ends, and to the scene\'s edges', () => {
  const both = lengthenMotion(undefined, 10, 3, 5, 2, 6)!;
  assert.deepEqual(both, [[0, 0], [2, 2], [2, 3], [6, 5], [6, 6], [10, 10]]);
  assert.ok(near(mapTime(1.5, both), 1.5));
  assert.ok(near(mapTime(4, both), 4));
  assert.ok(near(mapTime(7, both), 7));
  const all = lengthenMotion(undefined, 10, 3, 5, 0, 10)!;
  assert.ok(near(mapTime(0.001, all), 3));
  assert.ok(near(mapTime(5, all), 4));
  assert.ok(near(mapTime(10, all), 5));
});

test('a scene already retimed is retimed again on top of it, as the Motion lane measured it', () => {
  const first = lengthenMotion(undefined, 10, 2, 4, 2, 6)!;
  // Measured with the first retime on, the motion now runs 2–6 s; dragged out to 8 s.
  const second = lengthenMotion(first, 10, 2, 6, 2, 8)!;
  assert.ok(near(mapTime(2, second), 2));
  assert.ok(near(mapTime(5, second), 3), 'halfway through 2–8 s is halfway through the drawn motion 2–4 s');
  assert.ok(near(mapTime(8, second), 4));
  assert.ok(near(mapTime(9, second), 9));
});

test('times off the millisecond grid still jump back onto the scene\'s time after the stretch', () => {
  // As the Motion lane gives them: a scene's start taken off timeline seconds.
  const s0 = 117.886, p = lengthenMotion(undefined, 20.418, 123.1 - s0, 127 - s0, 123.1 - s0, 129 - s0)!;
  assert.ok(near(mapTime(128.999 - s0, p), 127 - s0));
  assert.ok(near(mapTime(129.01 - s0, p), 129.01 - s0), 'after the stretch the scene plays as laid out, not sped up');
  assert.ok(near(mapTime(20, p), 20));
});

test('nothing dragged leaves the scene as laid out', () => {
  assert.equal(lengthenMotion(undefined, 10, 2, 4, 2, 4), undefined);
});

test('the retime plays only while the scene is laid out and drawn as when it was made', () => {
  const scene = { id: 'a', start: 0, end: 10, narration: [], voiceTiming: { signature: '[]', duration: 10, parts: [{ id: 'p', start: 0.2, end: 5 }] } } as unknown as StoryScene;
  const points: [number, number][] = [[0, 0], [2, 2], [6, 4], [10, 10]];
  const doc = { scenes: [scene], edit: { version: 1, scenes: { a: { retime: { points, ...retimeKey(scene, 'draw()') } } } } } as unknown as StoryboardDoc;
  const on = sceneRetime(doc, scene, 'draw()');
  assert.deepEqual(on, points);
  assert.ok(near(visualTime(scene, 'draw()', 4, on).seconds, 3));
  assert.equal(sceneRetime(doc, scene, 'draw2()'), undefined, 'redrawn: it lapses');
  const respoken = { ...scene, voiceTiming: { ...scene.voiceTiming!, parts: [{ id: 'p', start: 0.2, end: 5.4 }] } } as StoryScene;
  assert.equal(sceneRetime(doc, respoken, 'draw()'), undefined, 'laid out again on a new voice: it lapses');
});
