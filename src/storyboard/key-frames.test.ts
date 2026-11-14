import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_FRAMES, narrationText, pickKeyFrames, sheetFile, sheetLayout, thumbOf, type Thumb } from './key-frames.ts';

const W = 192, H = 108;
type Box = { x: number; y: number; w: number; h: number; rgb?: [number, number, number] };
/** A frame: a cream ground with boxes on it. */
function frame(boxes: Box[], ground: [number, number, number] = [236, 230, 216]): Thumb {
  const px = new Uint8ClampedArray(W * H * 4);
  for (let p = 0; p < W * H; p++) px.set([...ground, 255], p * 4);
  for (const b of boxes) for (let y = Math.max(0, b.y); y < Math.min(H, b.y + b.h); y++) for (let x = Math.max(0, b.x); x < Math.min(W, b.x + b.w); x++) px.set([...(b.rgb ?? [40, 60, 160]), 255], (y * W + x) * 4);
  return thumbOf(px, W, H);
}
const STEP = 0.25;
const scene = (seconds: number, at: (t: number) => Box[]) => Array.from({ length: Math.round(seconds / STEP) + 1 }, (_, k) => frame(at(k * STEP)));

test('a scene that never changes is one frame', () => {
  assert.deepEqual(pickKeyFrames(scene(12, () => [{ x: 40, y: 30, w: 60, h: 40 }]), STEP).length, 1);
});

test('a scene that changes once is two frames, each the state it settles into', () => {
  const thumbs = scene(10, t => t < 5 ? [{ x: 20, y: 20, w: 40, h: 40 }] : [{ x: 20, y: 20, w: 40, h: 40 }, { x: 110, y: 30, w: 50, h: 50 }]);
  const picks = pickKeyFrames(thumbs, STEP);
  assert.equal(picks.length, 2);
  assert.ok(picks[0] * STEP < 5 && picks[1] * STEP >= 5, `${picks}`);
  // the stillest of the hold, the later of equals: just before the change, and the scene's end
  assert.equal(picks[1], thumbs.length - 1);
});

test('a short label appearing counts as a change', () => {
  const picks = pickKeyFrames(scene(8, t => t < 4 ? [] : [{ x: 80, y: 50, w: 12, h: 5 }]), STEP);
  assert.equal(picks.length, 2);
});

test('a slow drift of a pixel or two is not a change', () => {
  const picks = pickKeyFrames(scene(10, t => [{ x: 40 + Math.round(t / 5), y: 30, w: 60, h: 40 }]), STEP);
  assert.equal(picks.length, 1);
});

test('a camera drifting slowly through a hold is one frame', () => {
  // everything grows and slides by 4 px over 10 s, as a slow push-in does
  const picks = pickKeyFrames(scene(10, t => [{ x: 40 + Math.round(t * .4), y: 30, w: 60 + Math.round(t * .4), h: 40 }, { x: 130 + Math.round(t * .4), y: 20, w: 40, h: 20, rgb: [30, 30, 30] }]), STEP);
  assert.equal(picks.length, 1);
});

test('something small moving all the time in a hold is one frame', () => {
  // a glowing dot running round a loop while the rest holds
  const picks = pickKeyFrames(scene(10, t => [{ x: 40, y: 30, w: 60, h: 40 }, { x: 120 + Math.round(20 * Math.cos(t * 3)), y: 60 + Math.round(20 * Math.sin(t * 3)), w: 3, h: 3, rgb: [255, 90, 60] }]), STEP);
  assert.equal(picks.length, 1);
});

test('a scene that ends moving shows where it gets to', () => {
  // a hold, then a box sliding for the last 3 s
  const thumbs = scene(8, t => [{ x: Math.round(t < 5 ? 10 : 10 + (t - 5) * 40), y: 30, w: 40, h: 40 }]), picks = pickKeyFrames(thumbs, STEP);
  assert.equal(picks.at(-1), thumbs.length - 1);
  assert.ok(picks[0] * STEP < 5);
});

test('a scene that ends on a quick change shows the change', () => {
  // a card flips in the last half second
  const thumbs = scene(10, t => [{ x: 40, y: 30, w: 60, h: 40 }, ...(t > 9.6 ? [{ x: 130, y: 20, w: 40, h: 20, rgb: [30, 30, 30] as [number, number, number] }] : [])]);
  const picks = pickKeyFrames(thumbs, STEP);
  assert.equal(picks.length, 2);
  assert.equal(picks.at(-1), thumbs.length - 1);
});

test('a quick move between two holds is not shown midway', () => {
  // a box slides 80 px in half a second at 3 s, then holds
  const x = (t: number) => t < 3 ? 10 : t < 3.5 ? 10 + (t - 3) / .5 * 80 : 90;
  const thumbs = scene(8, t => [{ x: Math.round(x(t)), y: 30, w: 40, h: 40 }]), picks = pickKeyFrames(thumbs, STEP);
  assert.equal(picks.length, 2);
  assert.ok(picks.every(k => k * STEP < 3 || k * STEP > 3.5), `${picks.map(k => k * STEP)}`);
});

test('a long move is shown through, within the limit', () => {
  // a box travels the width over 12 s, never resting
  const picks = pickKeyFrames(scene(12, t => [{ x: Math.round(t * 12), y: 30, w: 30, h: 30 }]), STEP);
  assert.ok(picks.length >= 4 && picks.length <= MAX_FRAMES, `${picks.length}`);
  assert.deepEqual(picks, [...picks].sort((a, b) => a - b));
});

test('a scene with more pictures than the limit is held to it', () => {
  // a new box every half second for 22 s: 44 pictures, each new box about 2% of the frame
  const picks = pickKeyFrames(scene(22, t => Array.from({ length: Math.floor(t * 2) + 1 }, (_, i) => ({ x: (i % 9) * 21, y: Math.floor(i / 9) * 21, w: 20, h: 20 }))), STEP);
  assert.ok(picks.length <= MAX_FRAMES && picks.length >= 10, `${picks.length}`);
});

test('a card whose text changes while the camera drifts shows both texts', () => {
  // the camera pushes in slowly (everything slides and grows), and at 6 s the card's text changes
  const thumbs = scene(10, t => {
    const k = Math.round(t * .5);
    return [{ x: 30 + k, y: 30, w: 50 + k, h: 40 }, { x: 110 + k, y: 20, w: 50, h: 24, rgb: [240, 240, 240] }, ...(t < 6 ? [{ x: 114 + k, y: 28, w: 14, h: 6, rgb: [30, 30, 30] as [number, number, number] }] : [{ x: 132 + k, y: 28, w: 22, h: 6, rgb: [30, 30, 30] as [number, number, number] }])];
  });
  const picks = pickKeyFrames(thumbs, STEP);
  assert.equal(picks.length, 2, `${picks.map(k => k * STEP)}`);
  assert.ok(picks[0] * STEP < 6 && picks[1] * STEP >= 6);
});

test('sheets fit the size a reviewing model takes, as near 3:2 as they come', () => {
  for (const n of [1, 2, 3, 5, 8, 12, 16]) for (const f of [[1600, 900], [900, 1600], [1000, 1000]] as const) {
    const l = sheetLayout(n, f);
    assert.ok(l.width <= 2048 && l.height <= 2048, `${n} × ${f}: ${l.width}×${l.height}`);
    assert.ok(l.cols * l.rows >= n && (l.cols - 1) * l.rows < n, `${n}: ${l.cols}×${l.rows}`);
  }
  assert.deepEqual([sheetLayout(16, [1600, 900]).cols, sheetLayout(16, [1600, 900]).rows], [4, 4]);
  assert.equal(sheetLayout(1, [1600, 900]).cell.w, 1280);
  assert.equal(sheetLayout(1, [900, 1600]).cell.h, 1280);
});

test('the narration lists the frames on screen while each line is said', () => {
  const text = narrationText({
    title: 'Memory', board: 'memory', total: 3, voiced: true, made: new Date(2026, 10, 14, 9, 5),
    scenes: [{ n: 2, id: 'the-gap', title: 'The gap', chapter: 'The wait', start: 10, end: 20, image: sheetFile(2, 'the-gap'), frames: [11, 14.5, 19] }],
    cues: [{ start: 9, end: 12, text: 'Six minutes.' }, { start: 12, end: 18, text: 'Four days.' }, { start: 21, end: 23, text: 'Later.' }],
  });
  assert.match(text, /SC 02 · The gap — 0:10\.0–0:20\.0 \(10\.0 s\) · chapter "The wait"/);
  assert.match(text, /Image: sc02-the-gap\.jpg · 3 frames: #1 0:11\.0, #2 0:14\.5, #3 0:19\.0/);
  assert.match(text, /0:09\.0–0:12\.0 {2}Six minutes\. {2}\[#1\]/);
  assert.match(text, /0:12\.0–0:18\.0 {2}Four days\. {2}\[#2\]/);
  assert.doesNotMatch(text, /Later/);
});
