import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkMockScene } from './mock-plan.ts';
import type { StoryScene } from './types.ts';

// The scene is only read for its length and beats here.
const scene = { id: 's', start: 0, end: 10, visuals: [], narration: '' } as unknown as StoryScene;
const show = (...ids: string[]) => ids.map(id => [0, 'show', id]);

test('a long type cue is set smaller to fit the frame, not refused', () => {
  const text = 'Not covered: coding agents · apps that run models on your laptop · apps that bundle many models';
  const check = checkMockScene({ objects: [{ id: 'cue', kind: 'label', means: 'what is left out', at: [800, 800], text }], steps: show('cue') }, scene, []);
  assert.deepEqual(check.errors, []);
  const font = check.plan!.objects[0].font!;
  assert.ok(font < 40 && text.length * font * 0.58 <= 1440, `font ${font}`);
  assert.match(check.fixed[0], /cue was set at/);
});

test('a label set to longer words later is sized for the longest', () => {
  const check = checkMockScene({ objects: [{ id: 'n', kind: 'label', means: 'a count', at: [800, 450], text: 'short' }],
    steps: [...show('n'), [2, 'set', 'n', { text: 'x'.repeat(100) }]] }, scene, []);
  assert.ok(check.plan!.objects[0].font! * 100 * 0.58 <= 1440);
});

test('a thing a little off the frame is moved back into title safe', () => {
  const check = checkMockScene({ objects: [{ id: 't', kind: 'label', means: 'a leaf', at: [160, 400], text: 'Reports, contracts, code: Claude', font: 18 }], steps: show('t') }, scene, []);
  assert.deepEqual(check.errors, []);
  assert.ok(check.plan!.objects[0].at![0] > 160);
  assert.match(check.fixed.join(' '), /t ran off the frame/);
});

test('moving an arrow is dropped, not refused', () => {
  const check = checkMockScene({ objects: [
    { id: 'a', kind: 'box', means: 'one', at: [400, 450], text: 'A' }, { id: 'b', kind: 'box', means: 'two', at: [1200, 450], text: 'B' },
    { id: 'line', kind: 'arrow', from: 'a', to: 'b' },
  ], steps: [...show('a', 'b', 'line'), [3, 'move', 'line', { to: [800, 300] }]] }, scene, []);
  assert.deepEqual(check.errors, []);
  assert.ok(!check.plan!.steps.some(s => s[1] === 'move'));
  assert.match(check.fixed[0], /dropped/);
});

test('a box without words is a plain shape, a label without words is refused', () => {
  const line = checkMockScene({ objects: [{ id: 'root-line', kind: 'box', means: 'the root line', at: [800, 820], size: [1200, 6] }], steps: show('root-line') }, scene, []);
  assert.deepEqual(line.errors, []);
  const empty = checkMockScene({ objects: [{ id: 'x', kind: 'label', means: 'nothing', at: [800, 450] }], steps: show('x') }, scene, []);
  assert.match(empty.errors[0], /needs its text/);
});

test('what is bigger than the frame is still refused', () => {
  const check = checkMockScene({ objects: [{ id: 'big', kind: 'box', means: 'too big', at: [400, 450], size: [1500, 400], text: 'B' }], steps: show('big') }, scene, []);
  assert.match(check.errors.join(' '), /runs off the 1600 × 900 frame/);
});
