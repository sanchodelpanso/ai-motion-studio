import test from 'node:test';
import assert from 'node:assert/strict';
import { refLine } from '../mg/component-prompt.ts';
import { componentsSource } from '../mg/flat.ts';
import { FIGURE_KIT } from './kit-figures.ts';

// The kit's figures run in a page; here with a path that only takes calls, enough for the colours, bounds and joints.
class Path2D { moveTo() {} lineTo() {} bezierCurveTo() {} quadraticCurveTo() {} arc() {} arcTo() {} ellipse() {} rect() {} roundRect() {} closePath() {} addPath() {} }
const kit = new Function('Path2D', `"use strict";
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)); const lerp = (a, b, p) => a + (b - a) * p;
const P = { robot: '#f7941d', shirt: '#fffaf3' }; const LOOK = { line: { col: '#2e2547', lw: 3 } }; const __look = () => LOOK;
${FIGURE_KIT}
return { tonesOf, rig, poseMix, __svgBounds, thru, skel, skelPose, skin, skelAt };`)(Path2D) as {
  skel(def: unknown): unknown; skelPose(K: unknown, a?: Record<string, number>, o?: unknown): { angles: Record<string, number> }; skin(S: unknown, pts: number[][], o?: unknown): number[][]; skelAt(S: unknown, n: string, p: number[]): number[];
  thru(c: unknown, pts: number[][], o?: { open?: boolean; k?: number }): unknown;
  tonesOf(col: string, k?: number): Record<'base' | 'shade' | 'deep' | 'hi' | 'rim' | 'line', string>;
  rig(c: unknown, x: number, y: number, sc: number, bones: unknown, pose: unknown, o?: { flip?: boolean }): Record<string, { x: number; y: number; jx: number; jy: number; a: number }>;
  poseMix(a: unknown, b: unknown, k: number): unknown;
  __svgBounds(d: string): number[] | null;
};
const lum = (hex: string) => { const n = parseInt(hex.slice(1), 16); return ((n >> 16) & 255) * .3 + ((n >> 8) & 255) * .59 + (n & 255) * .11; };

test('tonesOf: a P key shades darker and lights lighter, its line darkest', () => {
  const t = kit.tonesOf('robot');
  assert.equal(t.base, '#f7941d');
  assert.ok(lum(t.deep) < lum(t.shade) && lum(t.shade) < lum(t.base) && lum(t.base) < lum(t.hi));
  assert.ok(lum(t.line) < lum(t.deep));
  assert.equal(kit.tonesOf('nonsense').shade, 'nonsense');
});

test('an SVG path\'s bounds, absolute and relative, with arcs and closes', () => {
  assert.deepEqual(kit.__svgBounds('M10 20 C 30 0 50 0 70 20 L70 60 h-60 z'), [10, 0, 70, 60]);
  assert.deepEqual(kit.__svgBounds('m0 0 l10 10 v20 a5 5 0 0 1 10 0'), [0, 0, 20, 35]);
});

const bones = {
  hip: { at: [0, 0] },
  torso: { parent: 'hip', at: [0, 0], rot: Math.PI, len: 80 },
  upper: { parent: 'torso', at: [20, 75], rot: Math.PI, len: 40 },
  fore: { parent: 'upper', at: [0, 40], len: 36 },
};
const canvas = { save() {}, restore() {}, translate() {}, scale() {}, transform() {} };

test('rig: bones hang from their joints; reach lands a tip on its point, scaled and mirrored too', () => {
  const rest = kit.rig(canvas, 0, 0, 1, bones, {});
  assert.deepEqual([Math.round(rest.upper.jx), Math.round(rest.upper.jy)], [-20, -75]);
  assert.deepEqual([Math.round(rest.fore.x), Math.round(rest.fore.y)], [-20, 1]);
  const got = kit.rig(canvas, 0, 0, 1, bones, { reach: { fore: [50, -60] } });
  assert.deepEqual([+got.fore.x.toFixed(3), +got.fore.y.toFixed(3)], [50, -60]);
  const flipped = kit.rig(canvas, 100, 50, 2, bones, { reach: { fore: [50, -60] } }, { flip: true });
  assert.deepEqual([+flipped.fore.x.toFixed(3), +flipped.fore.y.toFixed(3)], [0, -70]);
});

test('poseMix blends the short way round, from one pose to the other', () => {
  const a = kit.rig(canvas, 0, 0, 1, bones, {}), b = kit.rig(canvas, 0, 0, 1, bones, { reach: { fore: [50, -60] } });
  const half = kit.rig(canvas, 0, 0, 1, bones, kit.poseMix({}, { reach: { fore: [50, -60] } }, .5));
  assert.ok(half.fore.x > Math.min(a.fore.x, b.fore.x) && half.fore.x < Math.max(a.fore.x, b.fore.x));
  assert.equal(kit.poseMix('a', 'b', 0), 'a');
  assert.equal(kit.poseMix('a', 'b', 1), 'b');
});

test('refLine reads where a part says it is in the creator\'s pictures', () => {
  assert.deepEqual(refLine('// ref: 1 x 22–52, y 54–83\nfunction draw(c, p, ch, x) {}'), { picture: 0, area: [.22, .54, .52, .83] });
  assert.deepEqual(refLine('  // ref: picture 2 x 10% - 40%, y 5% to 60%'), { picture: 1, area: [.1, .05, .4, .6] });
  assert.equal(refLine('// ref: 1 x 50–40, y 0–10'), null);
  assert.equal(refLine('function draw() {}'), null);
});

test('a scene\'s code carries only the traced vectors its parts name', () => {
  const shared = { '__vec:maya': '__VEC["maya"] = 1;', '__vec:granibot-sit': '__VEC["granibot-sit"] = 2;' };
  const src = componentsSource('const P = {}; const LOOK = {};', [{ type: 'a', code: "function draw(c, p, ch, x) { vec(c, 'maya', 0, 0, 100); }" }], shared, 'cut');
  assert.ok(src.includes('__VEC["maya"] = 1;'));
  assert.ok(!src.includes('granibot-sit'));
  assert.ok(componentsSource('', [{ type: 'b', code: 'function draw(c, p, ch, x) { vec(c, "granibot-sit", 0, 0, 9); }' }], shared, 'cut').includes('__VEC["granibot-sit"] = 2;'));
});

test('thru: one curve per side through every point, a corner point with its handles on it', () => {
  const calls: number[][] = [];
  const c = { beginPath() {}, moveTo() {}, closePath() {}, bezierCurveTo(...a: number[]) { calls.push(a); } };
  kit.thru(c, [[0, 0], [10, 0], [10, 10, 1], [0, 10]]);
  assert.equal(calls.length, 4);
  assert.deepEqual(calls.map(a => a.slice(4)), [[10, 0], [10, 10], [0, 10], [0, 0]]);
  // into the corner and out of it, the handle sits on the corner itself
  assert.deepEqual(calls[1].slice(2, 4), [10, 10]);
  assert.deepEqual(calls[2].slice(0, 2), [10, 10]);
  calls.length = 0;
  kit.thru(c, [[0, 0], [5, 5], [10, 0]], { open: true });
  assert.equal(calls.length, 2);
});

test('skel: a turned forearm carries its points about the elbow, the upper arm\'s stay, the joint blends', () => {
  const K = kit.skel({ up: { from: [0, 0], to: [100, 0] }, fore: { parent: 'up', from: [100, 0], to: [200, 0] } });
  const S = kit.skelPose(K, { fore: Math.PI / 2 });
  const near = (a: number[], b: number[]) => b.every((v, i) => Math.abs(a[i] - v) < .5);
  assert.ok(near(kit.skelAt(S, 'fore', [200, 0]), [100, 100]));
  const [shoulder, mid, hand] = kit.skin(S, [[0, 10], [100, 0], [200, 10, 1]]);
  assert.ok(near(shoulder, [0, 10]));
  assert.ok(near(hand, [90, 100]) && hand[2] === 1);
  // at the elbow itself the two bones share the point: it lands between where each would put it
  assert.ok(mid[0] > 95 && mid[0] <= 100 && mid[1] >= 0 && mid[1] < 5);
});

test('skelPose reach: two-bone IK lands the end on the point, bending to the side asked', () => {
  const K = kit.skel({ up: { from: [0, 0], to: [100, 0] }, fore: { parent: 'up', from: [100, 0], to: [200, 0] } });
  for (const side of [1, -1]) {
    const S = kit.skelPose(K, {}, { reach: { fore: [120, 60] }, bend: { fore: side } });
    const end = kit.skelAt(S, 'fore', [200, 0]), elbow = kit.skelAt(S, 'up', [100, 0]);
    assert.ok(Math.hypot(end[0] - 120, end[1] - 60) < .01);
    assert.ok(Math.abs(Math.hypot(elbow[0], elbow[1]) - 100) < .01);
    assert.ok(Math.sign(elbow[0] * 60 - elbow[1] * 120) === side);
  }
});
