import assert from 'node:assert/strict';
import test from 'node:test';
import { parseSrt } from '../voice/subtitles.ts';
import {
  cuesOnShort, fillWidth, keyWindow, mainCurve, measureFrame, measuredPath, mergeCurves, momentAt, neverRising, normalizeCamera, normalizePicks, normalizeSegments, parseRetentionCsv,
  retentionPeaks, retentionRows, shortDuration, snapToCues, stageSize, viewersOf, windowAt, type FrameSample,
} from './shorts.ts';

const ALL = `Video position (%),Absolute audience retention (%)\n${[72.41, 51.72, 43.1, 31.03, 32.76, 32.76, 31.03, 29.31, 24.14, 25.86, 18.97, 24.14].map((v, i) => `${i},${v}`).join('\n')}\n`;
const ORGANIC = `Video position (%),Absolute audience retention (%),Compared to other videos (%)\n${[72.41, 51.72, 43.1, 31.03, 32.76, 32.76, 31.03, 29.31, 24.14, 25.86, 18.97, 24.14].map((v, i) => `${i},${v},${(40 - i * 5).toFixed(2)}`).join('\n')}\n`;
const SUBS = 'Video position (%),Subscription status,Absolute audience retention (%)\n0,Subscribed,23.08\n0,Not subscribed,86.67\n1,Not subscribed,62.22\n';

test('YouTube Studio retention exports read as curves, one per audience', () => {
  const [all] = parseRetentionCsv(ALL, 'All.csv');
  assert.equal(all.name, 'All');
  assert.equal(all.values.length, 100);
  assert.equal(all.values[0], 72.41);
  assert.equal(all.values[50], 0);
  const subs = parseRetentionCsv(SUBS, 'Subscribers and non-subscribers.csv');
  assert.deepEqual(subs.map(c => c.name), ['Subscribed', 'Not subscribed']);
  assert.equal(subs[0].values[1], 0, 'a point an audience has no row at is 0');
  assert.throws(() => parseRetentionCsv('a,b\n1,2', 'x.csv'), /not an audience retention export/);
});

test('the main curve is All, with the comparison of an identical curve', () => {
  const curves = mergeCurves([...parseRetentionCsv(ALL, 'All.csv'), ...parseRetentionCsv(ORGANIC, 'Organic.csv'), ...parseRetentionCsv(SUBS, 'Subs.csv')]);
  const main = mainCurve(curves)!;
  assert.equal(main.name, 'All');
  assert.equal(main.compared?.[0], 40);
});

test('the viewers a curve counts are read from its smallest step', () => {
  assert.equal(viewersOf([72.41, 51.72, 50, 48.28]), 58);
  assert.equal(viewersOf([50, 49.99, 49.98]), undefined);
});

test('the never-rising curve pools every rise with what came before it', () => {
  const fit = neverRising([10, 8, 9, 7]);
  assert.deepEqual(fit.map(v => Math.round(v * 100) / 100), [10, 8.5, 8.5, 7]);
  assert.ok(fit.every((v, i) => !i || v <= fit[i - 1]));
});

test('each point is a span of the source after the cut, and rises stand out as peaks', () => {
  const rows = retentionRows(parseRetentionCsv(ALL, 'All.csv'), { offset: 47.5, length: 1000 });
  assert.equal(rows[0].from, 47.5);
  assert.equal(rows[1].from, 57.5);
  assert.ok(Math.abs(rows[11].rise - 5.17) < 0.01);
  const peaks = retentionPeaks(rows);
  assert.ok(peaks.length > 0);
  assert.ok(peaks.some(p => p.first <= 11 && p.last >= 11), 'the rewatch at 11% is a peak');
});

test('a window never leaves the frame sideways and keeps the whole frame in view when pulled back', () => {
  const frame = { width: 3840, height: 2160 }, fill = fillWidth(frame);
  assert.ok(Math.abs(fill - 0.3164) < 0.001);
  const tight = keyWindow({ x: 0, y: 0, w: fill }, frame);
  assert.equal(tight.left, 0);
  assert.equal(tight.top, 0);
  assert.ok(Math.abs(tight.height - 2160) < 0.5);
  const whole = keyWindow({ x: 0.9, y: 0.1, w: 1 }, frame);
  assert.equal(whole.left, 0);
  assert.equal(whole.width, 3840);
  assert.ok(whole.top <= 0 && whole.top + whole.height >= 2160, 'the frame stays inside a window taller than it');
});

test('the camera eases between keys and holds where two keys match', () => {
  const frame = { width: 1600, height: 900 };
  const keys = [{ t: 0, x: 0.2, y: 0.5, w: 0.3164 }, { t: 2, x: 0.2, y: 0.5, w: 0.3164 }, { t: 3, x: 0.8, y: 0.5, w: 0.3164 }];
  assert.equal(windowAt(keys, 1, frame).left, windowAt(keys, 0, frame).left);
  const mid = windowAt(keys, 2.5, frame), a = keyWindow(keys[1], frame), b = keyWindow(keys[2], frame);
  assert.ok(Math.abs(mid.left - (a.left + b.left) / 2) < 0.01);
  assert.equal(windowAt(keys, 9, frame).left, b.left);
});

test('camera keys from the model are sorted, clamped and run the whole Short', () => {
  const keys = normalizeCamera([{ t: 5, x: 45, y: 0.5, w: 0.5 }, { t: -1, x: 0.1, y: 2, w: 5 }, { t: 'x', x: 1, y: 1, w: 1 }], 10);
  assert.deepEqual(keys.map(k => k.t), [0, 5, 10]);
  assert.equal(keys[1].x, 0.45);
  assert.equal(keys[0].w, 0.18, 'a w past 1 is read as percent, then held to the narrowest window');
  assert.equal(normalizeCamera('nope', 10).length, 0);
});

test('picks snap to sentence starts and ends inside the upload, and never overlap', () => {
  const cues = parseSrt('1\n00:00:47,900 --> 00:00:51,543\nWhen you type into ChatGPT.\n\n2\n00:00:51,884 --> 00:01:05,186\nBut peel the app apart.\n\n3\n00:01:05,500 --> 00:01:20,000\nThe engine.\n');
  assert.equal(cues.length, 3);
  assert.deepEqual(snapToCues(48.3, 64, cues), [47.9, 65.186]);
  const picks = normalizePicks({ shorts: [{ title: 'A', from: 48, to: 80, hook: 'h', why: 'w' }, { title: 'B', from: 52, to: 79 }, { title: 'C', from: 10, to: 30 }] }, { start: 47.5, end: 100, cues });
  assert.deepEqual(picks.map(p => p.title), ['A']);
  assert.equal(picks[0].from, 47.9);
  assert.equal(picks[0].to, 80);
});

/** A paper-coloured RGBA frame with dark boxes on it, each [x0, y0, x1, y1] in pixels. */
function frame(w: number, h: number, boxes: number[][]) {
  const px = new Uint8ClampedArray(w * h * 4);
  for (let q = 0; q < w * h; q++) {
    const x = q % w, y = Math.floor(q / w), ink = boxes.some(([a, b, c, d]) => x >= a && x < c && y >= b && y < d);
    px.set(ink ? [30, 30, 30, 255] : [236, 233, 226, 255], q * 4);
  }
  return px;
}

test('a frame is measured for where its ink and what moved are', () => {
  const a = frame(160, 90, [[16, 18, 48, 72]]), b = frame(160, 90, [[16, 18, 48, 72], [120, 30, 140, 50]]);
  const first = measureFrame(a, 160, 90);
  assert.ok(first.ink && first.ink.x0 >= 0.09 && first.ink.x1 <= 0.31, 'the ink is the card on the left');
  assert.equal(first.motion, null);
  const next = measureFrame(b, 160, 90, a);
  assert.ok(next.motion && next.motion.x0 >= 0.74, 'what moved is the new card on the right');
});

test('the measured path holds on the ink and pulls back when it spreads wide', () => {
  const frameSize = { width: 1600, height: 900 }, fill = fillWidth(frameSize);
  const samples: FrameSample[] = Array.from({ length: 20 }, (_, i) => ({ t: i / 2, motion: null,
    ink: i < 10 ? { x0: 0.1, x1: 0.25, y0: 0.2, y1: 0.8 } : { x0: 0.05, x1: 0.95, y0: 0.3, y1: 0.7 } }));
  const keys = measuredPath(samples, 10, frameSize);
  assert.equal(keys[0].t, 0);
  assert.ok(Math.abs(keys[0].w - fill) < 0.01 && keys[0].x < 0.3, 'it opens on the card, filling the height');
  assert.ok(keys[keys.length - 1].w > 0.9, 'it ends pulled back over the wide row');
});

test('the stage is drawn big enough for the window to land sharp', () => {
  const out = { width: 1080, height: 1920 }, frameSize = { width: 1600, height: 900 };
  assert.deepEqual(stageSize([{ t: 0, x: 0.5, y: 0.5, w: 1 }], out, frameSize), { width: 3414, height: 1920 });
  assert.ok(stageSize([{ t: 0, x: 0.5, y: 0.5, w: 0.2 }], out, frameSize).width <= 5120);
});

test('a Short cut from stretches plays them end to end, a crossfade blending across the join', () => {
  const segments = [{ from: 100, to: 110 }, { from: 300, to: 306, fade: 1 }, { from: 50, to: 54 }];
  assert.equal(shortDuration(segments), 20);
  assert.deepEqual(momentAt(segments, 2), { segment: 0, at: 102 });
  const before = momentAt(segments, 9.75);
  assert.equal(before.segment, 0);
  assert.ok(Math.abs(before.at - 109.75) < 1e-9 && Math.abs(before.with! - 299.75) < 1e-9 && Math.abs(before.mix! - 0.25) < 1e-9, 'the next stretch fades in from before its start');
  const after = momentAt(segments, 10.25);
  assert.equal(after.segment, 1);
  assert.ok(Math.abs(after.at - 110.25) < 1e-9 && Math.abs(after.with! - 300.25) < 1e-9 && Math.abs(after.mix! - 0.75) < 1e-9, 'the stretch before plays on past its end');
  assert.deepEqual(momentAt(segments, 16.5), { segment: 2, at: 50.5 }, 'a cut is a cut');
  const cues = cuesOnShort([{ start: 301, end: 303, text: 'B' }, { start: 51, end: 52, text: 'C' }], segments);
  assert.deepEqual(cues.map(c => [c.start, c.end, c.text]), [[11, 13, 'B'], [17, 18, 'C']]);
});

test('stretches from the editor snap to sentences, stay inside the video and make a Short\'s length', () => {
  const cues = [{ start: 10, end: 14, text: 'a' }, { start: 14.5, end: 30, text: 'b' }, { start: 200, end: 212, text: 'c' }];
  const segments = normalizeSegments([{ from: 10.2, to: 29.5, fade: 0.4 }, { from: 199, to: 213, fade: 3 }, { from: 'x', to: 2 }], { duration: 400, cues });
  assert.deepEqual(segments, [{ from: 10, to: 30 }, { from: 200, to: 212, fade: 1 }]);
  assert.deepEqual(normalizeSegments([{ from: 10, to: 14 }], { duration: 400, cues }), [], 'too short to be a Short');
});

test('a key that jumps holds the window before it until its moment', () => {
  const frame = { width: 1600, height: 900 };
  const keys = normalizeCamera([{ t: 0, x: 0.2, y: 0.5, w: 0.32 }, { t: 5, x: 0.8, y: 0.5, w: 0.32, jump: true }, { t: 8, x: 0.8, y: 0.5, w: 0.32 }], 8);
  assert.equal(keys[1].jump, true);
  assert.equal(windowAt(keys, 4.99, frame).left, keyWindow(keys[0], frame).left);
  assert.equal(windowAt(keys, 5, frame).left, keyWindow(keys[1], frame).left);
});

test('the measured path does not travel across a cut', () => {
  const frameSize = { width: 1600, height: 900 };
  const samples: FrameSample[] = Array.from({ length: 20 }, (_, i) => ({ t: i / 2, motion: null, ink: i < 10 ? { x0: 0.05, x1: 0.2, y0: 0.2, y1: 0.8 } : { x0: 0.75, x1: 0.95, y0: 0.2, y1: 0.8 } }));
  const keys = measuredPath(samples, 10, frameSize, [5]);
  const at5 = keys.find(k => k.t === 5);
  assert.ok(at5?.jump && at5.x > 0.7, 'the second stretch is framed at once, at the cut');
});
