import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { PRIMITIVES, compile, formatIssues, outline, sample, sampleBase, validateScene, type SceneDoc, type Step } from './index.ts';

const scene = (objects: SceneDoc['objects'], timeline: Step[], extra: Partial<SceneDoc> = {}): SceneDoc =>
  ({ version: 1, title: 'Test', objects, timeline, ...extra });
const at = (doc: SceneDoc, t: number) => sample(compile(doc), t).objects;
const near = (actual: unknown, expected: number[] | number) => {
  const a = Array.isArray(actual) ? actual : [actual as number];
  const e = Array.isArray(expected) ? expected : [expected];
  a.forEach((v, i) => assert.ok(Math.abs(v - e[i]) < 1e-6, `${JSON.stringify(actual)} ≠ ${JSON.stringify(expected)}`));
};

test('steps run sequentially by default and "<" runs with the previous step', () => {
  const c = compile(scene([{ id: 'a', type: 'block' }, { id: 'b', type: 'block', position: [2, 0, 0] }], [
    { do: 'by', target: 'a', props: { position: [1, 0, 0] }, duration: 1 },
    { do: 'by', target: 'b', props: { position: [1, 0, 0] }, duration: 1 },
    { do: 'by', target: 'a', props: { position: [0, 1, 0] }, duration: 1, at: '<' },
    { do: 'wait', duration: 0.5 },
    { do: 'label', name: 'end' },
    { do: 'set', target: 'a', props: { text: 'x' }, at: 'end+0.25' },
  ]));
  assert.deepEqual(c.steps.map(s => [s.start, s.end]), [[0, 1], [1, 2], [1, 2], [2, 2.5], [2.5, 2.5], [2.75, 2.75]]);
  assert.equal(c.duration, 3.75);
  near(sample(c, 2).objects.a.position, [1, 1, 0]);
  assert.equal(sample(c, 2.7).objects.a.text, '');
  assert.equal(sample(c, 2.75).objects.a.text, 'x');
});

test('each step starts from the value at its start, so seeking backward restores earlier state', () => {
  const doc = scene([{ id: 'a', type: 'block', color: '#000000' }], [
    { do: 'to', target: 'a', props: { position: [4, 0, 0] }, duration: 1, ease: 'linear' },
    { do: 'by', target: 'a', props: { position: [0, 2, 0] }, duration: 1, ease: 'linear' },
    { do: 'highlight', target: 'a', color: '#ffffff', duration: 1, ease: 'linear' },
  ]);
  near(at(doc, 0.5).a.position, [2, 0, 0]);
  near(at(doc, 1.5).a.position, [4, 1, 0]);
  assert.equal(at(doc, 2.5).a.color, '#808080');
  assert.equal(at(doc, 0).a.color, '#000000');
  near(at(doc, 0.25).a.position, [1, 0, 0]);
});

test('stagger from the end shifts right-to-left, as an array insertion must', () => {
  const doc = scene(['c0', 'c1', 'c2'].map((id, i) => ({ id, type: 'block', position: [i, 0, 0] })), [
    { do: 'by', target: ['c0', 'c1', 'c2'], props: { position: [1, 0, 0] }, duration: 1, stagger: 1, staggerFrom: 'end', ease: 'linear' },
  ]);
  const c = compile(doc);
  assert.equal(c.steps[0].end, 3);
  near(sample(c, 1).objects.c2.position, [3, 0, 0]);
  near(sample(c, 1).objects.c1.position, [1, 0, 0]);
  near(sample(c, 1).objects.c0.position, [0, 0, 0]);
});

test('an object whose first step is appear starts hidden; disappear restores other props once hidden', () => {
  const doc = scene([{ id: 'a', type: 'block' }, { id: 'b', type: 'block', position: [3, 0, 0] }], [
    { do: 'appear', target: 'a', style: 'pop', duration: 1 },
    { do: 'disappear', target: 'b', style: 'shrink', duration: 1 },
  ]);
  const c = compile(doc);
  assert.equal(sample(c, 0).objects.a.visible, true, 'appear starting at t=0 is visible at t=0');
  assert.equal(c.base.a.visible, false);
  near(sample(c, 0).objects.a.scale, [0.001, 0.001, 0.001]);
  near(sample(c, 1).objects.a.scale, [1, 1, 1]);
  assert.equal(sample(c, 1.5).objects.b.visible, true);
  assert.equal(sample(c, 2).objects.b.visible, false);
  near(sample(c, 2).objects.b.scale, [1, 1, 1]);
});

test('swap exchanges positions and returns to the ground', () => {
  const doc = scene([{ id: 'a', type: 'block' }, { id: 'b', type: 'block', position: [2, 0, 0] }], [{ do: 'swap', target: ['a', 'b'], duration: 1 }]);
  near(at(doc, 1).a.position, [2, 0, 0]);
  near(at(doc, 1).b.position, [0, 0, 0]);
  assert.ok((at(doc, 0.5).a.position as number[])[1] > 1, 'first target hops over');
});

test('highlight with hold returns to the previous look; pulse settles back', () => {
  const doc = scene([{ id: 'a', type: 'block', color: '#111111' }], [
    { do: 'highlight', target: 'a', color: '#e8603c', hold: 1, duration: 0.5 },
    { do: 'pulse', target: 'a', amount: 0.5, duration: 1 },
  ]);
  const c = compile(doc);
  assert.equal(c.steps[0].end, 2);
  assert.equal(sample(c, 1).objects.a.color, '#e8603c');
  assert.equal(sample(c, 2).objects.a.color, '#111111');
  near(sample(c, 2.5).objects.a.scale, [1.5, 1.5, 1.5]);
  near(sample(c, 3).objects.a.scale, [1, 1, 1]);
});

test('move to another object, flip changes text halfway, arrows re-point and draw', () => {
  const doc = scene([
    { id: 'a', type: 'block' }, { id: 'b', type: 'block', position: [3, 1, 0] },
    { id: 'p', type: 'arrow', from: 'a', to: 'b' },
  ], [
    { do: 'draw', target: 'p', duration: 1 },
    { do: 'move', target: 'a', to: 'b', offset: [0, 1, 0], duration: 1 },
    { do: 'flip', target: 'b', text: '99', duration: 1 },
    { do: 'to', target: 'p', props: { to: [0, 0, 0] }, duration: 1, ease: 'linear' },
  ]);
  const c = compile(doc);
  assert.equal(c.base.p.progress, 0);
  near(sample(c, 2).objects.a.position, [3, 2, 0]);
  assert.equal(sample(c, 2.4).objects.b.text, '');
  assert.equal(sample(c, 2.5).objects.b.text, '99');
  assert.deepEqual(sample(c, 3.5).objects.p.to, { mix: ['b', [0, 0, 0]], t: 0.5 });
});

test('camera orbit keeps its distance from the target', () => {
  const doc = scene([], [{ do: 'orbit', degrees: 90, duration: 1 }], { camera: { position: [0, 2, 10], lookAt: [0, 0, 0] } });
  const c = compile(doc);
  near(sample(c, 1).camera.position, [10, 2, 0]);
  const mid = sample(c, 0.5).camera.position;
  near(Math.hypot(mid[0], mid[2]), 10);
});

test('captions are markers and fade in and out', () => {
  const c = compile(scene([{ id: 'a', type: 'block' }], [
    { do: 'caption', text: 'Hello', duration: 2 },
    { do: 'pulse', target: 'a' },
  ]));
  assert.equal(c.steps[1].start, 0);
  assert.equal(sample(c, 1).captions[0].opacity, 1);
  assert.equal(sample(c, 0.125).captions[0].opacity, 0.5);
  assert.equal(sample(c, 2.5).captions.length, 0);
});

test('a delayed caption carries the sequence: following steps start with it', () => {
  const c = compile(scene([{ id: 'a', type: 'block' }], [
    { do: 'pulse', target: 'a', duration: 1 },
    { do: 'caption', text: 'Now', at: '>+0.5', duration: 2 },
    { do: 'pulse', target: 'a', at: '<+0.2' },
    { do: 'caption', text: 'During', at: '<' },
    { do: 'pulse', target: 'a', duration: 1 },
    { do: 'caption', text: 'Later' },
  ]));
  assert.deepEqual(c.steps.map(s => s.start), [0, 1.5, 1.7, 1.7, 2.2, 3.2]);
  assert.equal(c.captions[0].end, 1.75, 'the newer caption (after a minimum 0.25s on screen) at the same position replaces the older one');
  assert.equal(c.captions[2].end, 3.2 + 2.5, 'replacement never extends a caption');
});

test('repeat runs a step back to back; yoyo alternates back to the start', () => {
  const doc = scene([{ id: 'rotor', type: 'group' }, { id: 'ball', type: 'shape', shape: 'sphere', position: [0, 1, 0] }], [
    { do: 'by', target: 'rotor', props: { rotation: [0, 0, 360] }, duration: 1, ease: 'linear', repeat: 3 },
    { do: 'by', target: 'ball', props: { position: [0, 2, 0] }, duration: 0.5, ease: 'linear', repeat: 4, yoyo: true, at: 0 },
  ]);
  const c = compile(doc);
  assert.deepEqual(c.steps.map(s => s.end), [3, 2]);
  near(sample(c, 1.5).objects.rotor.rotation, [0, 0, 540]);
  near(sample(c, 3).objects.rotor.rotation, [0, 0, 1080]);
  near(sample(c, 0.5).objects.ball.position, [0, 3, 0]);
  near(sample(c, 1).objects.ball.position, [0, 1, 0]);
  near(sample(c, 1.25).objects.ball.position, [0, 2, 0]);
  near(sample(c, 2).objects.ball.position, [0, 1, 0]);
  assert.match(outline(c), /×3/);
});

test('a yoyo appear blinks: odd runs restore the hidden state', () => {
  const c = compile(scene([{ id: 'a', type: 'shape' }], [{ do: 'appear', target: 'a', style: 'fade', duration: 1, repeat: 2, yoyo: true }]));
  assert.equal(sample(c, 0.5).objects.a.visible, true);
  assert.equal(sample(c, 2).objects.a.visible, false);
});

test('validation explains mistakes with paths and suggestions', () => {
  const v = validateScene({
    version: 1, title: 'x',
    objects: [{ id: 'a', type: 'blok' }, { id: 'b', type: 'block', colour: '#fff' }, { id: 'b', type: 'text' }, { id: 'c', type: 'block', color: 'red' }],
    timeline: [
      { do: 'tween', target: 'a' },
      { do: 'to', target: 'bb', props: { position: [1, 0, 0] } },
      { do: 'to', target: 'c', props: { size: 2 } },
      { do: 'open', target: 'c' },
      { do: 'set', target: 'c', props: { text: '1' }, at: 'later' },
      { do: 'by', target: 'c', props: { color: '#fff' } },
    ],
  });
  const text = formatIssues(v);
  assert.equal(v.ok, false);
  for (const expected of ['Did you mean "block"', 'Did you mean "color"', 'duplicate id "b"', 'expected a hex color', 'unknown verb "tween"', 'unknown object "bb"', 'expected [x, y, z]', 'only lockers open', 'unknown label "later"', '"by" only works on numbers']) {
    assert.ok(text.includes(expected), `missing: ${expected}\n${text}`);
  }
});

test('validation warns about overlapping visible objects', () => {
  const v = validateScene(scene([{ id: 'a', type: 'block' }, { id: 'b', type: 'block' }, { id: 'c', type: 'block' }], [{ do: 'appear', target: 'c' }]));
  assert.equal(v.ok, true);
  assert.equal(v.warnings.length, 1);
  assert.match(v.warnings[0].message, /on top of "a"/);
});

test('modeling primitives validate and keep their geometry', () => {
  const doc = scene([
    { id: 'star', type: 'extrude', points: [[0, 1], [0.7, -0.7], [-0.7, -0.7]], holes: [], depth: 0.2 },
    { id: 'vase', type: 'lathe', profile: [[0, -1], [0.6, -0.8], [0.4, 0.8], [0, 1]], smooth: true, position: [2, 0, 0] },
    { id: 'pipe', type: 'tube', path: [[-1, 0, 0], [0, 1, 0], [1, 0, 0]], caps: 'round', position: [-2, 0, 0] },
    { id: 'gem', type: 'mesh', vertices: [[-1, 0, -1], [1, 0, -1], [1, 0, 1], [-1, 0, 1], [0, 1.4, 0]], faces: [[3, 2, 1, 0], [0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]], position: [4, 0, 0] },
  ], []);
  const validation = validateScene(doc);
  assert.equal(validation.ok, true, formatIssues(validation));
  const compiled = compile(doc);
  assert.deepEqual(compiled.base.pipe.path, [[-1, 0, 0], [0, 1, 0], [1, 0, 0]]);
  assert.deepEqual((compiled.base.gem.faces as number[][])[0], [3, 2, 1, 0], 'quads survive compilation');
});

test('modeling geometry validation catches what the JSON hides', () => {
  const validation = validateScene(scene([
    { id: 'flat', type: 'extrude', points: [[0, 0], [1, 0]] },
    { id: 'badLathe', type: 'lathe', profile: [[-1, 0], [0, 1]] },
    { id: 'loop', type: 'tube', path: [[0, 0, 0], [1, 0, 0]], closed: true },
    { id: 'broken', type: 'mesh', vertices: [[0, 0, 0], [1, 0, 0], [0, 1, 0]], faces: [[0, 1, 7]] },
  ], []));
  const issues = formatIssues(validation);
  assert.equal(validation.ok, false);
  for (const expected of ['at least 3 points', 'radius must be 0 or more', 'closed tube needs at least 3', 'vertex index 7 is outside 0-2']) assert.match(issues, new RegExp(expected));
});

test('a crossed outline and a stray hole are warnings, not silent mistakes', () => {
  const v = validateScene(scene([
    { id: 'bowtie', type: 'extrude', points: [[-1, -1], [1, 1], [1, -1], [-1, 1]] },
    { id: 'plate', type: 'extrude', points: [[-1, -1], [1, -1], [1, 1], [-1, 1]], holes: [[[1.4, -0.2], [1.8, -0.2], [1.8, 0.2]]], position: [4, 0, 0] },
  ], []));
  assert.equal(v.ok, true, formatIssues(v));
  assert.match(formatIssues(v), /crosses itself/);
  assert.match(formatIssues(v), /outside the outline/);
});

test('model parts may sit inside each other, but a duplicate is still reported', () => {
  const concentric = validateScene(scene([
    { id: 'tyre', type: 'shape', shape: 'torus', size: [2, 2, 1] },
    { id: 'hub', type: 'shape', shape: 'cylinder', size: [0.8, 0.5, 0.8], rotation: [90, 0, 0] },
  ], []));
  assert.deepEqual(concentric.warnings.filter(w => w.path !== 'timeline'), [], 'a hub inside a tyre is how models are built');
  const twice = validateScene(scene([{ id: 'a', type: 'shape' }, { id: 'b', type: 'shape' }], []));
  assert.match(formatIssues(twice), /on top of "a"/);
});

test('geometry morphs point by point when the count matches, and switches when it does not', () => {
  const square = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const doc = scene([{ id: 'plate', type: 'extrude', points: square }], [
    { do: 'to', target: 'plate', props: { points: [[-2, -2], [2, -2], [2, 2], [-2, 2]] }, duration: 1, ease: 'linear' },
    { do: 'to', target: 'plate', props: { points: [[0, 1], [1, -1], [-1, -1]] }, duration: 1, ease: 'linear' },
  ]);
  assert.deepEqual(at(doc, 0.5).plate.points, [[-1.5, -1.5], [1.5, -1.5], [1.5, 1.5], [-1.5, 1.5]]);
  assert.deepEqual(at(doc, 1).plate.points, [[-2, -2], [2, -2], [2, 2], [-2, 2]]);
  assert.deepEqual(at(doc, 1.5).plate.points, [[-2, -2], [2, -2], [2, 2], [-2, 2]], 'a different count holds until the end');
  assert.deepEqual(at(doc, 2).plate.points, [[0, 1], [1, -1], [-1, -1]]);
  const v = validateScene(doc);
  assert.equal(v.ok, true, formatIssues(v));
  assert.match(formatIssues(v), /morphs only when the number of points matches/);
});

test('bones bend the parts skinned to them, and validation explains what a bone drives', () => {
  const rig = (extra: Step[] = []) => scene([
    { id: 'root', type: 'group' },
    { id: 'b0', type: 'bone', parent: 'root' },
    { id: 'b1', type: 'bone', parent: 'b0', position: [0, 1, 0] },
    { id: 'tail', type: 'lathe', parent: 'root', profile: [[0, 0], [0.3, 0], [0.1, 2]], skin: ['b0', 'b1'] },
  ], [{ do: 'to', target: 'b1', props: { rotation: [0, 0, 40] }, duration: 1 }, ...extra]);
  const ok = validateScene(rig());
  assert.equal(ok.ok, true, formatIssues(ok));
  assert.deepEqual(ok.warnings.filter(w => w.path !== 'timeline'), []);

  const wrong = validateScene(scene([
    { id: 'blob', type: 'shape' },
    { id: 'tail', type: 'lathe', skin: ['blob'] },
  ], []));
  assert.equal(wrong.ok, false);
  assert.match(formatIssues(wrong), /is a shape; `skin` takes bones/);

  const moved = validateScene(rig([{ do: 'move', target: 'tail', to: [3, 0, 0] }]));
  assert.match(formatIssues(moved), /skinned to bones/);
  assert.equal(moved.ok, true, 'it still renders, it just will not move');
});

test('geometry that could not be drawn falls back to the default instead of reaching the renderer', () => {
  const c = compile(scene([
    { id: 'bad', type: 'extrude', points: 'nonsense' as unknown as number[][], holes: [[0, 0]] },
    { id: 'worse', type: 'mesh', vertices: [[0, 0, 0]], faces: [[0, 1]] },
  ], []));
  assert.deepEqual(c.base.bad.points, PRIMITIVES.extrude.props.points.default);
  assert.deepEqual(c.base.bad.holes, []);
  assert.deepEqual(c.base.worse.faces, PRIMITIVES.mesh.props.faces.default);
});

test('"play" scrubs a model through its own baked clip, and repeat loops it', () => {
  const doc = scene([{ id: 'robot', type: 'model', src: 'models/r.glb', size: [1, 2, 1] }], [
    { do: 'play', target: 'robot', clip: 'Walk', duration: 2, repeat: 3 },
  ]);
  assert.equal(validateScene(doc).ok, true, formatIssues(validateScene(doc)));
  const c = compile(doc);
  // The clip is a property ramp, so any frame is read from time alone and scrubbing backward is exact.
  assert.equal(at(doc, 0).robot.clip, 'Walk');
  near(at(doc, 0).robot.clipTime, 0);
  near(at(doc, 1).robot.clipTime, 1);
  near(at(doc, 1.999).robot.clipTime, 1.999);
  // Each repeat restarts the clip rather than running on past its end.
  near(at(doc, 2.5).robot.clipTime, 0.5);
  near(at(doc, 4.5).robot.clipTime, 0.5);
  assert.equal(c.contentEnd, 6);
});

test('"play" speed stretches clip time, and a model with no clip named holds its rest pose', () => {
  const half = scene([{ id: 'robot', type: 'model', src: 'models/r.glb' }], [
    { do: 'play', target: 'robot', clip: 'Walk', duration: 2, speed: 0.5 },
  ]);
  near(at(half, 2).robot.clipTime, 1);

  const from = scene([{ id: 'robot', type: 'model', src: 'models/r.glb' }], [
    { do: 'play', target: 'robot', clip: 'Walk', duration: 1, from: 3 },
  ]);
  near(at(from, 0).robot.clipTime, 3);
  near(at(from, 1).robot.clipTime, 4);

  const still = scene([{ id: 'robot', type: 'model', src: 'models/r.glb' }], [{ do: 'wait', duration: 1 }]);
  assert.equal(at(still, 0.5).robot.clip, '');
});

test('setup pose ignores the timeline', () => {
  const c = compile(scene([{ id: 'a', type: 'block', position: [1, 2, 3] }], [{ do: 'to', target: 'a', props: { position: [0, 0, 0] } }]));
  near(sampleBase(c).objects.a.position, [1, 2, 3]);
});

test('every bundled scene is valid', () => {
  const dir = new URL('../../scenes/', import.meta.url);
  const files = readdirSync(dir).filter(f => f.endsWith('.json') && f !== 'scene.schema.json');
  assert.ok(files.length > 0);
  for (const f of files) {
    const v = validateScene(JSON.parse(readFileSync(new URL(f, dir), 'utf8')));
    assert.equal(v.ok, true, `${f}\n${formatIssues(v)}`);
    assert.deepEqual(v.warnings, [], `${f}\n${formatIssues(v)}`);
  }
});

test('the camera focuses on its lookAt until told otherwise, and a focus pull blends between anchors', () => {
  const c = compile(scene([{ id: 'row', type: 'block', position: [0, 1, 0] }], [
    { do: 'camera', aperture: 0.5, duration: 1 },
    { do: 'camera', focus: 'row', duration: 1 },
    { do: 'camera', focus: [0, 0, -4], duration: 1 },
  ]));
  assert.equal(c.cameraBase.aperture, 0);
  assert.equal(c.cameraBase.focus, null);
  near(sample(c, 0.5).camera.aperture!, 0.25);
  assert.equal(sample(c, 1).camera.focus, null, 'the lookAt point until the pull starts');
  assert.equal(sample(c, 2).camera.focus, 'row');
  assert.deepEqual(sample(c, 2.5).camera.focus, { mix: ['row', [0, 0, -4]], t: 0.5 });
  assert.deepEqual(sample(c, 3).camera.focus, [0, 0, -4]);
  assert.match(c.steps[1].summary, /camera focus/);
});

test('the finish and the camera focus are checked like everything else', () => {
  const objects = [{ id: 'row', type: 'block' }];
  assert.ok(validateScene(scene(objects, [], { stage: { ao: 0.8, shadowSoftness: 0.5, vignette: 0.3, grain: 0.2 }, camera: { aperture: 0.4, focus: 'row' } })).ok);
  const bad = validateScene(scene(objects, [{ do: 'camera', focus: 'rwo' }], { stage: { ao: 1.5 }, camera: { focus: 'nope', aperture: 2 } }));
  const text = formatIssues(bad);
  assert.match(text, /stage\.ao: expected a number between 0 and 1/);
  assert.match(text, /camera\.focus: unknown object "nope"/);
  assert.match(text, /camera\.aperture/);
  assert.match(text, /rwo/);
  assert.match(formatIssues(validateScene(scene(objects, [{ do: 'camera' }]))), /needs position, lookAt, fov, aperture or focus/);
});

test('pictures: image, mosaic and part textures take pictures inside scenes/ and nothing else', () => {
  const ok = validateScene(scene([
    { id: 'photo', type: 'image', src: 'refs/gallery.png', width: 16, lit: false, crop: [[0.1, 0.2], [0.6, 0.9]] },
    { id: 'tiles', type: 'mosaic', src: 'refs/gallery.jpg', cols: 24, pixelate: 0, tone: 'grey', values: true, hidden: [[20, 9], [20, 10]] },
    { id: 'crate', type: 'shape', texture: 'images/wood.webp', textureRepeat: [2, 1], color: '#ffffff' },
  ], [{ do: 'to', target: 'tiles', props: { pixelate: 1, dim: 0.5 } }]));
  assert.deepEqual(ok.errors, []);
  const bad = formatIssues(validateScene(scene([
    { id: 'a', type: 'image', src: '../secret.png' },
    { id: 'b', type: 'image', src: 'refs/notes.txt' },
    { id: 'c', type: 'mosaic', src: 'refs/x.png', hidden: [[1, -2]], cols: 500 },
    { id: 'd', type: 'shape', texture: 'wood' },
  ], [])));
  assert.match(bad, /objects\[0\] \(a\)\.src: expected a PNG, JPEG or WebP path/);
  assert.match(bad, /objects\[1\] \(b\)\.src/);
  assert.match(bad, /hidden: expected up to 4096 \[row, col\] pairs/);
  assert.match(bad, /cols/);
  assert.match(bad, /objects\[3\] \(d\)\.texture/);
  // A mesh has no surface coordinates to wrap a picture with.
  assert.match(formatIssues(validateScene(scene([{ id: 'm', type: 'mesh', texture: 'refs/x.png' }], []))), /has no property "texture"|unknown property "texture"|texture/);
});

test('a mosaic animates pixelate and dim, and its picture settings switch at once', () => {
  const c = compile(scene([{ id: 't', type: 'mosaic', src: 'refs/x.png', pixelate: 0 }], [
    { do: 'to', target: 't', props: { pixelate: 1 }, duration: 2 },
    { do: 'set', target: 't', props: { tone: 'grey', hidden: [[0, 0]] } },
  ]));
  near(sample(c, 1).objects.t.pixelate as number, 0.5);
  assert.equal(sample(c, 1).objects.t.tone, 'color');
  assert.deepEqual(sample(c, 2.5).objects.t.hidden, [[0, 0]]);
  assert.deepEqual(sample(c, 0).objects.t.crop, [[0, 0], [1, 1]]);
});
