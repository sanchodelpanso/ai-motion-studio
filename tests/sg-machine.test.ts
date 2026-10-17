// Machines in the scene graph (docs/machine-plan.md): a prefab's model is run ahead of time from the instance's
// inputs, the same run for every frame, its state read as m.<var> with numbers gliding and held vars jumping; a part
// takes a tone of the look (its own, or mixed from the palette) by name or by expression; and a scene's camera may
// set its own projection, so a flat look is seen in iso. An orbit camera turns about a point (yaw 45, pitch 35.26 is
// the isometric frame exactly); solids turn; a sorted group draws back to front for each frame's camera, each part
// after what it stands on; faces turned away hide what lies on them; a text lies in its face's plane; a face's
// paints print one over another.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { compile } from '../src/sg/expr.ts';
import { evaluate, groundPoint, projection, toneMaterial, viewOf, type CameraState, type V3 } from '../src/sg/evaluate.ts';
import { runModel, stateAt } from '../src/sg/model.ts';
import type { Prefab, PrefabModel, SceneDoc, Theme } from '../src/sg/types.ts';

// A counter that adds an event's n, and a level that climbs 1 a second while `on`.
const model: PrefabModel = {
  init: { count: 0, level: 0, on: 0, word: '' },
  states: { full: { level: 5 } },
  step: `function step(s, ev, t, dt, facts) {
    for (const e of ev) { if (e.name === 'add') s.count += e.args.n ?? 1; if (e.name === 'on') s.on = 1; if (e.name === 'say') s.word = facts.words[s.count] ?? ''; }
    if (s.on) s.level += dt;
    return s;
  }`,
  facts: { words: ['zero', 'one', 'two', 'three'] },
  held: ['count'],
};

const theme = (over: Partial<Theme> = {}): Theme => ({
  id: 'test', name: 'test', palette: { bg: '#ffffff', ink: '#000000', accent: '#ff0000' }, fonts: { display: 'sans-serif', mono: 'monospace' },
  camera: { projection: 'flat' }, materials: {}, shadows: {}, background: [], prefabs: {}, ...over,
});

test('a model runs once per set of inputs, and every frame reads that run', () => {
  const drive: [number, string, Record<string, unknown>?][] = [[0.5, 'add', { n: 2 }], [1, 'on'], [1.5, 'add'], [1.6, 'say']];
  const run = runModel(model, drive, 3, 7);
  assert.equal(runModel(model, drive, 3, 7), run, 'the same inputs reuse the run');
  assert.equal(run.error, undefined);
  assert.equal(stateAt(run, 0.4).count, 0);
  assert.equal(stateAt(run, 0.6).count, 2);
  assert.equal(stateAt(run, 2).count, 3);
  assert.equal(stateAt(run, 2).word, 'three', 'facts are read by the step');
  assert.ok(Math.abs(Number(stateAt(run, 2).level) - 1) < 0.03, 'the level climbs from the event on');
  // Between two steps a number glides and a held var keeps the earlier step's value.
  const r = runModel(model, [[0.5, 'add', { n: 2 }], [0, 'on']], 1, 7), between = stateAt(r, 0.5 + 0.5 / 60);
  assert.equal(between.count, 2);
  assert.ok(Number(between.level) > 0.5 && Number(between.level) < 0.52);
});

test('a named state starts the run, and a step that throws is reported, not fatal', () => {
  assert.equal(stateAt(runModel(model, [], 1, 1, 'full'), 0).level, 5);
  const bad = runModel({ ...model, step: 'function step(s) { throw new Error("no"); }' }, [], 1, 1);
  assert.match(bad.error ?? '', /no/);
  assert.equal(bad.states.length, 61);
  assert.match(runModel({ ...model, step: 'not code (' }, [], 1, 1).error ?? '', /does not compile/);
});

test('expressions read a field of the state, and nothing it does not own', () => {
  assert.equal(compile('m.count * 2')({ m: { count: 3 } }), 6);
  assert.equal(compile('m.list[1]')({ m: { list: [4, 5] } }), 5);
  assert.equal(compile('m.constructor')({ m: {} }), undefined);
  assert.equal(compile('at.y')({ at: [1, 2, 3] }), 2);
});

test('a machine prefab draws from its state, and its parts take tones by name or by expression', () => {
  const machine: Prefab = {
    params: { lit: '' },
    model,
    children: [
      { id: 'bar', shape: { kind: 'box', w: 10, d: 10, h: 'm.level * 10' }, material: "=lit=='bar' ? 'tone:lit' : 'tone:mid'" },
      { id: 'label', shape: { kind: 'text', text: '=str(m.count)' } },
    ],
  };
  const th = theme({ prefabs: { machine }, tones: { mid: { top: '#123456' } } });
  const doc = (lit: string): SceneDoc => ({ sg: 1, id: 's', look: 'test', duration: 3, root: { children: [{ id: 'engine', use: 'machine', props: { lit }, drive: [[0, 'on'], [1, 'add', { n: 2 }]] }] } });
  const items = (d: SceneDoc, t: number) => evaluate(d, th, t, { prefabs: {} }).scene.flatMap(b => b.items);
  const at2 = items(doc(''), 2);
  assert.ok(Math.abs(Number(at2.find(i => i.id === 'bar')!.shape.h) - 20) < 0.5, 'the bar is as tall as the level');
  assert.equal(at2.find(i => i.id === 'label')!.shape.text, '2');
  assert.equal(at2.find(i => i.id === 'bar')!.material?.top, '#123456', "the look's own tone");
  assert.equal(items(doc('bar'), 2).find(i => i.id === 'bar')!.material?.left, '#ff0000', 'lit: mixed from the accent');
  assert.deepEqual(evaluate(doc(''), th, 2).warnings, []);
});

test('a tone a look leaves out is mixed from its palette, and an unknown one is none', () => {
  const lo = toneMaterial(theme(), 'lo')!, hi = toneMaterial(theme(), 'hi')!;
  assert.match(String(lo.top), /^mix\(bg,ink,/);
  const share = (m: unknown) => Number(/,([\d.]+)\)$/.exec(String(m))![1]);
  assert.ok(share(lo.right) > share(hi.right), 'the base is darker than the subject');
  assert.equal(toneMaterial(theme(), 'shiny'), undefined);
});

test("a scene's camera sets its own projection; without one the theme's holds", () => {
  const th = theme({ camera: { projection: 'flat', circle: [1, 0.5] } });
  const scene = (camera?: object): SceneDoc => ({ sg: 1, id: 's', look: 'test', duration: 1, root: { children: [...(camera ? [{ id: 'camera', camera }] : []), { id: 'b', at: [100, 0, 0], shape: { kind: 'box', w: 10, d: 10, h: 10 } }] } });
  assert.equal(viewOf(scene(), th).projection, 'flat');
  const iso = scene({ projection: 'iso' });
  assert.deepEqual(viewOf(iso, th), { projection: 'iso', circle: [1, 0.5] });
  const f = evaluate(iso, th, 0);
  assert.equal(f.view.projection, 'iso');
  const b = f.scene.flatMap(x => x.items).find(i => i.id === 'b')!;
  assert.ok(Math.abs(b.origin[0] - 86.6) < 0.1 && Math.abs(b.origin[1] - 50) < 0.1, 'placed by the iso projection');
});

// The library's machines: every truth test a machine keeps passes on its model, so what it shows is what was measured.
test('the token engine reaches every value its facts say', () => {
  const machine = JSON.parse(readFileSync(new URL('../library/machines/token-engine.json', import.meta.url), 'utf8'));
  const v = machine.versions.find((x: { id: string }) => x.id === machine.current);
  const model = v.truth.model as PrefabModel;
  for (const tc of v.truth.tests as { name: string; drive: [number, string, Record<string, unknown>?][]; duration: number; start?: string; expect: { t: number; v: string; value: number; tol?: number }[] }[]) {
    const run = runModel(model, tc.drive, tc.duration, 1, tc.start);
    assert.equal(run.error, undefined, tc.name);
    for (const ex of tc.expect) {
      const got = Number(ex.v.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown>)?.[k], stateAt(run, ex.t, model.held)));
      assert.ok(Math.abs(got - ex.value) <= (ex.tol ?? 1e-9), `${tc.name}: ${ex.v} at ${ex.t} s is ${got}, not ${ex.value}`);
    }
  }
});

const cam = (o: Partial<CameraState>): CameraState => ({ at: [800, 450], zoom: 1, eye: [0, -1000, 300], focal: 900, center: [800, 450], yaw: 45, pitch: 35.264, fov: 0, target: groundPoint([800, 450, 0]), ...o });
const near = (a: number[], b: number[], e = 0.05) => a.every((v, i) => Math.abs(v - b[i]) < e);

test('an orbit camera at yaw 45 and pitch 35.26 draws the isometric frame, about any target', () => {
  const iso = projection({ projection: 'iso' }), pts: V3[] = [[0, 0, 0], [120, -40, 30], [-300, 210, 75], [999, 3, -20]];
  for (const target of [groundPoint([800, 450, 0]), groundPoint([300, 700, 120])]) {
    const orbit = projection({ projection: 'orbit' }, cam({ target }));
    for (const p of pts) assert.ok(near(orbit.toScreen(p), iso.toScreen(p), 0.05), `${p} at ${target}`);
    assert.ok(orbit.depth([10, 10, 0]) > orbit.depth([0, 0, 0]), 'nearer the viewer is deeper, as x + y in iso');
  }
});

test('front-on at yaw 0 and pitch 0, a plan at pitch 90, perspective with a field of view', () => {
  const T = groundPoint([800, 450, 0]), front = projection({ projection: 'orbit' }, cam({ yaw: 0, pitch: 0 }));
  const [x0, y0] = front.toScreen(T), k = Math.sqrt(1.5);
  assert.ok(near(front.toScreen([T[0] + 100, T[1] + 500, T[2] + 40]), [x0 + 100 * k, y0 - 40 * k]), 'x across, z up, depth unseen');
  assert.ok(front.faces([0, 0, 0], [0, 1, 0]) && !front.faces([0, 0, 0], [0, 0, 1]), 'the front face shows, the top is edge-on');
  const plan = projection({ projection: 'orbit' }, cam({ pitch: 90 }));
  assert.ok(plan.faces([0, 0, 0], [0, 0, 1]) && !plan.faces([0, 0, 0], [1, 0, 0]) && !plan.faces([0, 0, 0], [0, 1, 0]));
  const lens = projection({ projection: 'orbit' }, cam({ fov: 40 })), ortho = projection({ projection: 'orbit' }, cam({}));
  const toward = (p: V3, d: number): V3 => [p[0] + d * 0.408, p[1] + d * 0.408, p[2] + d * 0.577];
  const spread = (pr: typeof lens, d: number) => { const a = pr.toScreen(toward(T, d)), b = pr.toScreen(toward([T[0] + 100, T[1] - 100, T[2]], d)); return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  assert.ok(spread(lens, 300) > spread(lens, -300), 'nearer is larger through a lens');
  assert.ok(Math.abs(spread(ortho, 300) - spread(ortho, -300)) < 1e-6, 'and the same size without one');
});

const solid = (id: string, at: number[], extra: object = {}) => ({ id, at, shape: { kind: 'box' as const, w: 40, d: 40, h: 40 }, material: 'tone:mid', ...extra });
const orbitScene = (yaw: number, children: object[], pitch = 35.264): SceneDoc => ({ sg: 1, id: 's', look: 'test', duration: 1, root: { children: [{ id: 'camera', camera: { projection: 'orbit', yaw, pitch } }, ...children] } as SceneDoc['root'] });
const order = (doc: SceneDoc) => evaluate(doc, theme(), 0).scene.flatMap(b => b.items).map(i => i.id);

test('a sorted group draws back to front for each frame’s camera, and a part after what it stands on', () => {
  const group = (extra: object = {}) => ({ id: 'g', ground: [800, 450], sort: true, children: [solid('far', [0, -200, 0]), solid('near', [0, 200, 0]), solid('base', [0, 0, -60], { on: undefined, ...extra })] });
  assert.deepEqual(order(orbitScene(45, [group()])).filter(i => i !== 'base'), ['far', 'near']);
  assert.deepEqual(order(orbitScene(225, [group()])).filter(i => i !== 'base'), ['near', 'far'], 'turned round, the other is in front');
  // Standing on a wide plate whose middle is nearer than its own: still drawn after it.
  const plate = { id: 'g', ground: [800, 450], sort: true, children: [{ id: 'cube', on: 'plate', at: [0, -150, 20], shape: { kind: 'box', w: 40, d: 40, h: 40 }, material: 'tone:hi' }, { id: 'plate', at: [0, 0, 0], shape: { kind: 'box', w: 400, d: 400, h: 20 }, material: 'tone:lo' }] };
  assert.deepEqual(order(orbitScene(45, [plate], 20)), ['plate', 'cube']);
  // A panel running away from the camera and a cube beside its far end, overlapping on the frame: by their middles
  // the panel is nearer, but the gap between them along x puts the cube on the camera's side, so the cube draws last.
  const long = { id: 'g', ground: [800, 450], sort: true, children: [solid('cube', [40, -280, 0]), solid('panel', [0, -100, 0], { shape: { kind: 'box', w: 20, d: 400, h: 120 } })] };
  assert.deepEqual(order(orbitScene(30, [long])), ['panel', 'cube']);
  assert.deepEqual(order(orbitScene(210, [long])), ['cube', 'panel'], 'and from the other side, the panel');
  // A repeated child sorts copy by copy.
  const row = { id: 'g', ground: [800, 450], sort: true, children: [{ id: 'r', repeat: { count: 3, as: 'i' }, at: ['i*100 - 100', 0, 0], shape: { kind: 'box', w: 40, d: 40, h: 40 }, material: 'tone:mid' }] };
  assert.deepEqual(order(orbitScene(45, [row])), ['r#0', 'r#1', 'r#2']);
  assert.deepEqual(order(orbitScene(225, [row])), ['r#2', 'r#1', 'r#0']);
});

test('a turn turns a box and its children; a face turned away hides what lies on it', () => {
  const panel = (yaw: number) => orbitScene(yaw, [{ id: 'p', ground: [800, 450], children: [solid('panel', [0, 0, 0], { shape: { kind: 'box', w: 200, d: 10, h: 100 } }), { id: 'dial', at: [0, 6, 50], facing: [0, 1, 0], shape: { kind: 'ellipse', r: 10 }, style: { fill: 'ink' } }] }]);
  assert.ok(order(panel(45)).includes('dial'), 'its face toward the camera');
  assert.ok(!order(panel(225)).includes('dial'), 'its face turned away');
  const turned = evaluate(orbitScene(45, [{ id: 'arm', ground: [800, 450], turn: [0, 0, 90], children: [solid('tip', [100, 0, 0])] }]), theme(), 0).scene.flatMap(b => b.items);
  const tip = turned.find(i => i.id === 'tip')!, base = groundPoint([800, 450, 0]);
  assert.ok(near(tip.world, [base[0], base[1] + 100, 0], 1e-6), 'its child’s place turned a quarter about z');
  assert.ok(tip.basis && near(tip.basis, [0, -1, 0, 1, 0, 0, 0, 0, 1], 1e-9), 'and its box with it');
});

test('a text laid on a face runs along it; a face’s paints are layers; an orbit view is the frame’s', () => {
  const laid = evaluate(orbitScene(45, [{ id: 'l', ground: [800, 450], facing: [0, 1, 0], lay: [1, 0, 0], shape: { kind: 'text', text: 'GPT', size: 20 } }]), theme(), 0).scene.flatMap(b => b.items)[0];
  assert.ok(laid.plane && near(laid.plane, [0.866, 0.5, 0, 1], 1e-3), `along x and down z on the frame: ${laid.plane}`);
  const th = theme({ tones: { mid: { top: ['bg', { pattern: 'hatch', col: 'ink', gap: 4, alpha: 0.4 }], outline: { stroke: 'ink', width: 2 } } } });
  const it = evaluate(orbitScene(45, [solid('b', [800, 450, 0])]), th, 0).scene.flatMap(b => b.items)[0];
  assert.ok(Array.isArray(it.material?.top) && (it.material!.top as { alpha?: number }[])[1].alpha === 0.4);
  assert.equal(it.material?.outline?.width, 2);
  assert.equal(evaluate(orbitScene(45, []), theme(), 0).view.projection, 'orbit');
});
