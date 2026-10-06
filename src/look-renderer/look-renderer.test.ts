import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compare, comparisonStatus, meetsTargets, type Frame } from '../look-lab/compare.ts';
import { project, type OrbitState } from './camera.ts';
import { transformVector } from './geometry-transform.ts';
import { MAX_GRADIENT_STOPS, MAX_SHADOW_BLUR_RADIUS, MAX_SHADOW_HULL_POINTS, MAX_SHADOW_SEGMENTS } from './registry.ts';
import { paintOf, paintUniforms } from './materials.ts';
import { trackValue } from './sample.ts';
import type { Look, Scene, Track } from './schema.ts';
import { convexHull } from './shadows.ts';
import { validateLook, validateScene } from './validate.ts';

const look: Look = {
  schemaVersion: 1, id: 'test', palette: { paper: '#FFFFFF', red: '#FF0000' },
  materials: { fill: { model: 'solid', color: 'red' } },
  shadows: { soft: { model: 'swept-hull', color: 'red', opacity: 0.5, blur: 9, blurUnits: 'output-px' } },
  geometryTransforms: {}, textStyles: {},
};
const scene: Scene = {
  schemaVersion: 1, id: 'test', look: 'test', frame: { width: 1600, height: 900 }, duration: 1, seed: 1,
  background: { space: 'screen', color: 'paper' },
  nodes: [{ id: 'body', kind: 'cylinder', radius: 50, height: 100, position: [0, 0, 0], material: 'fill', shadow: { style: 'soft', sweep: [50, 50] } }],
  graphics: [], tracks: [],
  camera: { projection: 'orthographic', rig: 'orbit', target: [0, 0, 0], distance: 1800, yawDeg: 0, elevationDeg: 30, viewHeight: 900, near: 1, far: 4000 },
};

test('gradient limits fail at validation, while the maximum compiles to uniforms', () => {
  const raw = structuredClone(look);
  for (const count of [MAX_GRADIENT_STOPS, MAX_GRADIENT_STOPS + 1]) {
    raw.materials.gradient = { model: 'gradient', stops: Array.from({ length: count }, (_, i) => [i / (count - 1), 'red']), axis: 'view-x', follow: 'view', dither: 'none' };
    const checked = validateLook(raw);
    assert.equal(checked.ok, count === MAX_GRADIENT_STOPS);
    if (checked.ok) assert.doesNotThrow(() => paintUniforms(paintOf(checked.value!, 'gradient')));
    else assert(checked.findings.some(f => f.path === '$.materials.gradient.stops'));
  }
});

test('accepted shadow footprints and blur stay within the GPU limits', () => {
  const raw = structuredClone(scene);
  const cylinder = raw.nodes[0];
  assert(cylinder.kind === 'cylinder');
  for (const segments of [MAX_SHADOW_SEGMENTS, MAX_SHADOW_SEGMENTS + 1, 128]) {
    cylinder.shadow!.segments = segments;
    const checked = validateScene(raw, look);
    assert.equal(checked.ok, segments <= MAX_SHADOW_SEGMENTS);
    if (!checked.ok) assert(checked.findings.some(f => f.path === '$.nodes[0].shadow.segments'));
  }
  const points: [number, number][] = Array.from({ length: MAX_SHADOW_SEGMENTS }, (_, i) => [Math.cos(i * 2 * Math.PI / MAX_SHADOW_SEGMENTS), Math.sin(i * 2 * Math.PI / MAX_SHADOW_SEGMENTS)]);
  assert(convexHull([...points, ...points.map(([x, y]): [number, number] => [x + 1, y + 1])]).length <= MAX_SHADOW_HULL_POINTS);
  const recipe = structuredClone(look);
  recipe.shadows.soft.blur = MAX_SHADOW_BLUR_RADIUS / 3;
  assert(validateLook(recipe).ok);
  recipe.shadows.soft.blur += 1;
  assert(validateLook(recipe).findings.some(f => f.path === '$.shadows.soft.blur'));
});

test('true-isometric authored axes reproduce isoBox at the 30 degree reference camera', () => {
  const c: OrbitState = { target: [0, 0, 0], distance: 3000, yawDeg: 0, elevationDeg: 30, viewHeight: 900, near: 1, far: 6000 };
  const frame = { width: 1600, height: 900 };
  const transform = { basis: [[Math.cos(Math.PI / 6), 0, 1], [0, 1 / Math.cos(Math.PI / 6), 0], [-Math.cos(Math.PI / 6), 0, 1]] as [[number, number, number], [number, number, number], [number, number, number]] };
  const origin = project(c, [0, 0, 0], frame);
  const delta = (axis: [number, number, number]) => {
    const p = project(c, transformVector(transform, axis), frame);
    return p.map((v, i) => v - origin[i]);
  };
  const close = (actual: number[], expected: number[]) => actual.forEach((v, i) => assert(Math.abs(v - expected[i]) < 1e-9, `${v} != ${expected[i]}`));
  close(delta([1, 0, 0]), [Math.cos(Math.PI / 6), 0.5]);
  close(delta([0, 0, 1]), [-Math.cos(Math.PI / 6), 0.5]);
  close(delta([0, 1, 0]), [0, -1]);
});

test('geometry transforms must be valid look recipes and named by the scene', () => {
  const recipe = structuredClone(look) as unknown as Record<string, unknown>;
  recipe.geometryTransforms = { flat: { basis: [[1, 0, 0], [0, 1, 0], [2, 0, 0]] } };
  assert(validateLook(recipe).findings.some(f => f.path.startsWith('$.geometryTransforms.flat.basis')));

  const raw = structuredClone(scene);
  raw.nodes = [{ id: 'body', kind: 'box', size: [10, 10, 10], position: [0, 0, 0], material: 'fill', geometryTransform: 'missing' }];
  const checked = validateScene(raw, look);
  assert.equal(checked.ok, false);
  assert(checked.findings.some(f => f.path === '$.nodes[0].geometryTransform'));
});

test('track values obey the static property domains and report their JSON paths', () => {
  for (const [property, value] of [['viewHeight', 0], ['distance', -1], ['elevationDeg', 90], ['opacity', 2], ['opacity', -0.1]] as const) {
    const raw = structuredClone(scene);
    raw.tracks = [{ target: property === 'opacity' ? 'body' : '$camera', property, keys: [{ time: 0, value }] }];
    const checked = validateScene(raw, look);
    assert.equal(checked.ok, false, property);
    assert(checked.findings.some(f => f.path === '$.tracks[0].keys[0].value'), property);
  }
});

test('overshoot respects bounded endpoints while positional and yaw motion still overshoot', () => {
  const bounded: [string, string, number, number][] = [
    ['body', 'opacity', 0, 1], ['body', 'opacity', 1, 0],
    ['$camera', 'viewHeight', 900, 0.01], ['$camera', 'distance', 1000, 1],
    ['$camera', 'elevationDeg', 0, 89], ['$camera', 'elevationDeg', 0, -89],
  ];
  for (const [target, property, a, b] of bounded) {
    const track: Track = { target, property, keys: [{ time: 0, value: a }, { time: 1, value: b, ease: 'bout' }] };
    assert(validateScene({ ...scene, tracks: [track] }, look).ok);
    for (let i = 0; i <= 100; i++) {
      const v = trackValue(track, i / 100) as number;
      assert(v >= Math.min(a, b) && v <= Math.max(a, b), `${property}: ${v}`);
    }
  }
  assert((trackValue({ target: '$camera', property: 'yawDeg', keys: [{ time: 0, value: 0 }, { time: 1, value: 45, ease: 'bout' }] }, 0.6) as number) > 45);
  assert((trackValue({ target: 'body', property: 'position', keys: [{ time: 0, value: [0, 0, 0] }, { time: 1, value: [10, 0, 0], ease: 'bout' }] }, 0.6) as number[])[0] > 10);
});

function comparisonFrames(): [Frame, Frame] {
  const width = 200, height = 100, data = new Uint8ClampedArray(width * height * 4).fill(255);
  const ink = (x: number, y: number) => { const i = (y * width + x) * 4; data[i] = data[i + 1] = data[i + 2] = 0; };
  for (let y = 10; y < 90; y++) for (let x = 10; x < 90; x++) ink(x, y);
  const candidate = { data: data.slice(), width, height };
  for (let y = 45; y < 52; y++) ink(150, y);
  return [{ data, width, height }, candidate];
}

test('a missing or extra small glyph cannot hide behind a large matching shape', () => {
  const [a, b] = comparisonFrames();
  for (const [ref, cand] of [[a, b], [b, a]]) {
    const stats = compare(ref, cand);
    assert.equal(stats.edges.p95, 0); // The old whole-frame gate passed this missing/extra component.
    assert.equal(stats.interior.maxDiff, 0);
    assert.equal(stats.edges.componentP95, 7);
    assert.equal(meetsTargets(stats), false);
    assert.equal(comparisonStatus(stats), 'outside-targets');
  }
  assert.equal(comparisonStatus(compare(a, a)), 'exact');
});

test('failing and empty required regions prevent a passing frame status', () => {
  const [a, b] = comparisonFrames();
  const matching = compare(a, a), missingLabel = compare(a, b, [145, 40, 12, 18]);
  assert.equal(comparisonStatus(matching, { label: missingLabel }), 'outside-targets');
  assert.equal(comparisonStatus(matching, { invalidCrop: compare(a, a, [500, 500, 10, 10]) }), 'outside-targets');
  assert.equal(comparisonStatus(matching, { label: compare(a, a, [145, 40, 12, 18]) }), 'exact');
});

test('one-level colour differences do not fail because they cross the edge detector threshold', () => {
  const width = 20, height = 20, a = new Uint8ClampedArray(width * height * 4).fill(255), b = a.slice();
  for (let y = 5; y < 15; y++) for (let x = 5; x < 15; x++) {
    const i = (y * width + x) * 4;
    for (let c = 0; c < 3; c++) { a[i + c] = 249; b[i + c] = 250; }
  }
  const stats = compare({ data: a, width, height }, { data: b, width, height });
  assert.equal(stats.maxDiff, 1);
  assert.equal(stats.edges.componentP95, 7);
  assert.equal(comparisonStatus(stats), 'within-targets');
});
