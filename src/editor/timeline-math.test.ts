import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { clampZoom, columnPeaks, editPoints, fitZoom, frameAt, frameTimecode, maxZoom, nextEditPoint, rulerStep, scrollFor, sliderFromZoom, stepFrames, stripStep, zoomFromSlider } from './timeline-math.ts';
import type { StoryboardDoc } from '../storyboard/types.ts';

test('zoom runs from the whole video to 96 px a frame at the board\'s rate, and keeps the time under the cursor in place', () => {
  assert.equal(fitZoom(1200, 60), 20);
  assert.equal(maxZoom(), 24 * 96, '24 fps unless the board says otherwise');
  assert.equal(maxZoom(30), 30 * 96);
  assert.equal(clampZoom(5, 1200, 60), 20);
  assert.equal(clampZoom(1e6, 1200, 60), 2304);
  assert.equal(clampZoom(1e6, 1200, 60, 60), 5760);
  // A short video wider than frame level fits, rather than overflowing.
  assert.equal(clampZoom(10, 3000, 1), 3000);
  // 30 s at 100 px/s sits 400 px in at scroll 2600; zoomed to 400 px/s it must still sit 400 px in.
  const t = (2600 + 400) / 100, scroll = scrollFor(t, 400, 400);
  assert.equal((scroll + 400) / 400, t);
  assert.equal(scrollFor(1, 400, 100), 0, 'never before the start');
  for (const fps of [24, 30, 60]) for (const v of [0, 0.25, 0.5, 1]) assert.ok(Math.abs(sliderFromZoom(zoomFromSlider(v, 20, fps), 20, fps) - v) < 1e-9);
  assert.equal(zoomFromSlider(0, 20), 20);
  assert.equal(zoomFromSlider(1, 20), 2304);
  assert.equal(zoomFromSlider(1, 20, 30), 2880);
});

test('the ruler steps from minutes to single frames as it zooms in, labelling frames when they matter', () => {
  assert.deepEqual(rulerStep(1), { step: 120, minor: 30, frames: false });
  assert.deepEqual(rulerStep(20), { step: 5, minor: 1, frames: false });
  assert.deepEqual(rulerStep(100), { step: 1, minor: 0.1, frames: false });
  // frame steps divide the second, so labels land on whole seconds: 6 frames at 30 fps, 4 at 24
  assert.deepEqual(rulerStep(400, 72, 30), { step: 6 / 30, minor: 1 / 30, frames: true });
  assert.deepEqual(rulerStep(400), { step: 6 / 24, minor: 1 / 24, frames: true });
  assert.deepEqual(rulerStep(1800, 72, 30), { step: 2 / 30, minor: 1 / 30, frames: true });
  assert.deepEqual(rulerStep(2304), { step: 1 / 24, minor: 1 / 24, frames: true }, 'zoomed all the way in, every frame is labelled');
  assert.equal(frameTimecode(75.5, false), '1:15');
  assert.equal(frameTimecode(75.5, true, 30), '1:15:15');
  assert.equal(frameTimecode(75.5, true), '1:15:12', 'half a second is frame 12 at 24 fps');
  assert.equal(frameTimecode(59.999, true), '1:00:00', 'rounds to the nearest frame');
  assert.equal(stepFrames(1, 1, 30), 31 / 30);
  assert.equal(stepFrames(1.01, -1, 30), 29 / 30);
  assert.equal(stepFrames(1, 1), 25 / 24);
});

test('the Frames lane shows every frame once one is wide enough, else runs of frames that nest as it zooms', () => {
  assert.equal(stripStep(2304, 82), 1, '96 px a frame: each frame its own picture');
  assert.equal(stripStep(1968, 82), 1);
  assert.equal(stripStep(1000, 82), 2);
  assert.equal(stripStep(100, 82), 32);
  assert.equal(stripStep(2, 82), 1024, 'a long video fitted to the width');
  // powers of two: every level's frames are among the next closer level's, so zooming in or out reuses pictures
  for (const pps of [3, 30, 300]) assert.equal(stripStep(pps, 82) % stripStep(pps * 2, 82), 0);
  assert.equal(frameAt(1), 24);
  assert.equal(frameAt(25 / 24 - 1e-9), 25, 'a hair before a frame\'s start is that frame');
  assert.equal(frameAt(1.03), 24);
  assert.equal(frameAt(-1), 0);
});

test('a waveform column takes the quietest and loudest bucket it covers', () => {
  // Four buckets of 100 samples at 1000 Hz: 0.1 s each.
  const pairs = Int8Array.from([-10, 20, -127, 127, -5, 5, 0, 64]);
  assert.deepEqual(columnPeaks(pairs, 100, 1000, 0, 0.1), [-10 / 127, 20 / 127]);
  assert.deepEqual(columnPeaks(pairs, 100, 1000, 0.05, 0.25), [-1, 1]);
  assert.deepEqual(columnPeaks(pairs, 100, 1000, 0.3, 0.31), [0, 64 / 127]);
  assert.equal(columnPeaks(pairs, 100, 1000, 0.5, 0.6), null);
  assert.equal(columnPeaks(pairs, 100, 1000, -1, -0.5), null);
});

test('↑ and ↓ go to the cuts between scenes, the markers and the ends of the video', async () => {
  const base = JSON.parse(await readFile(new URL('../../storyboards/what-actually-happens-when-you-buy-a-sto.json', import.meta.url), 'utf8')) as StoryboardDoc;
  const doc = { ...base, scenes: [{ ...base.scenes[0], id: 'a' }, { ...base.scenes[0], id: 'b' }] } as StoryboardDoc;
  const points = editPoints({ ...doc, duration: 9, scenes: [{ ...doc.scenes[0], start: 0, end: 4.5 }, { ...doc.scenes[1], start: 4.5, end: 9 }] });
  assert.deepEqual(points, [0, 4.5, 9]);
  assert.equal(nextEditPoint(points, 0, 1), 4.5);
  assert.equal(nextEditPoint(points, 4.5, 1), 9);
  assert.equal(nextEditPoint(points, 4.5, -1), 0);
  assert.equal(nextEditPoint(points, 9, 1), 9);
  // Markers are stops too; one past the end (left by a shorter cut) is not.
  const marked = editPoints({ ...doc, duration: 9, scenes: [{ ...doc.scenes[0], start: 0, end: 4.5 }, { ...doc.scenes[1], start: 4.5, end: 9 }],
    edit: { version: 1, markers: [{ id: 'm1', t: 2 }, { id: 'm2', t: 4.5 }, { id: 'm3', t: 12 }] } });
  assert.deepEqual(marked, [0, 2, 4.5, 9]);
});
