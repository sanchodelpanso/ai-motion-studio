import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EASING } from '../engine/math.ts';
import { SPRING_DEFAULT, SPRING_PRESETS, springAt, springConfig, springEase, springSettle } from '../engine/spring.ts';
import { compile } from '../sg/expr.ts';
import { animaticSource, transitionOf, type AnimaticScene, type Transition } from './animatic.ts';
import type { StoryScene } from './types.ts';

// Remotion's spring() at frames 5, 10, 20 and 30 of a 30 fps video, from its own frame-by-frame stepping.
const REMOTION = {
  default: [0.695892, 1.155286, 0.978909, 1.002170],
  smooth: [0.496332, 0.845413, 0.990243, 0.999501],
  bouncy: [0.753927, 1.252667, 0.936777, 1.015650],
};

test('the spring moves as Remotion\'s does', () => {
  for (const [name, values] of Object.entries(REMOTION)) {
    const config = name === 'default' ? SPRING_DEFAULT : SPRING_PRESETS[name as 'smooth' | 'bouncy'];
    [5, 10, 20, 30].forEach((frame, i) => assert.ok(Math.abs(springAt(frame / 30, config) - values[i]) < 1e-6, `${name} at frame ${frame}`));
  }
  assert.equal(springAt(0, SPRING_DEFAULT), 0);
  assert.equal(springAt(-1, SPRING_DEFAULT), 0);
});

test('a spring has settled when it says so, and not before', () => {
  for (const config of [SPRING_DEFAULT, ...Object.values(SPRING_PRESETS)]) {
    const settle = springSettle(config);
    for (let t = settle; t < settle + 4; t += 1 / 60) assert.ok(Math.abs(1 - springAt(t, config)) < 0.005, `settled at ${t.toFixed(3)} s`);
    const before = Array.from({ length: 30 }, (_, k) => Math.abs(1 - springAt(settle - 0.01 - k / 120, config)));
    assert.ok(before.some(d => d >= 0.005), 'still moving just before');
  }
  assert.ok(springSettle(SPRING_PRESETS.snappy) < springSettle(SPRING_PRESETS.bouncy));
});

test('spring configs fall back to the default for what is missing or unusable', () => {
  assert.deepEqual(springConfig(), SPRING_DEFAULT);
  assert.deepEqual(springConfig('bouncy'), SPRING_PRESETS.bouncy);
  assert.deepEqual(springConfig('nonsense'), SPRING_DEFAULT);
  assert.deepEqual(springConfig({ damping: -3, stiffness: Number.NaN, mass: 2 }), { ...SPRING_DEFAULT, mass: 2 });
});

test('spring eases land on 1 as the span ends: smooth never overshoots, bouncy does', () => {
  for (const name of ['springSmooth', 'springSnappy', 'springBouncy'] as const) {
    assert.equal(EASING[name](0), 0);
    assert.equal(EASING[name](1), 1);
    assert.ok(Math.abs(EASING[name](0.999) - 1) < 0.01, `${name} has all but settled by the end`);
  }
  const smooth = Array.from({ length: 101 }, (_, k) => springEase(k / 100, SPRING_PRESETS.smooth));
  smooth.slice(1).forEach((v, k) => assert.ok(v >= smooth[k] && v <= 1, 'smooth only closes in'));
  assert.ok(Math.max(...Array.from({ length: 101 }, (_, k) => EASING.springBouncy(k / 100))) > 1.1);
});

test('scene graph expressions have the spring and its eases', () => {
  const at = (src: string, t: number) => compile(src)({ t }) as number;
  assert.equal(at("spring(t, 1, 'smooth')", 1), 0);
  assert.ok(Math.abs(at("spring(t, 1, 'smooth')", 1 + 10 / 30) - REMOTION.smooth[1]) < 1e-6);
  assert.equal(at("spring(t, 1, 'bouncy', 0.5)", 1.5), 1);
  assert.ok(at("spring(t, 1, 'bouncy', 0.5)", 1.2) > 1, 'a bouncy spring fitted to half a second overshoots on the way');
  assert.ok(Math.abs(at('spring(t, 0, 200)', 10 / 30) - REMOTION.smooth[1]) < 1e-6, 'a number is a damping');
  assert.equal(at('bouncy(1)', 0), 1);
  assert.equal(at('smooth(0)', 0), 0);
});

/** A canvas context that records what is drawn, with save() and restore() keeping its state as a browser's does. */
function recorder() {
  const calls: { name: string; args: unknown[]; alpha: number }[] = [];
  const state: Record<string | symbol, unknown> = { globalAlpha: 1, canvas: { width: 1600, height: 900 } };
  const saved: Record<string | symbol, unknown>[] = [];
  const ctx = new Proxy(state, {
    get(target, key) {
      if (key in target) return target[key];
      if (key === 'save') return () => saved.push({ ...target });
      if (key === 'restore') return () => { const s = saved.pop(); if (s) Object.assign(target, s); };
      if (key === 'measureText') return (text: string) => ({ width: String(text).length * 20 });
      return (...args: unknown[]) => { calls.push({ name: String(key), args, alpha: target.globalAlpha as number }); };
    },
    set(target, key, value) { target[key] = value; return true; },
  }) as unknown as CanvasRenderingContext2D;
  return { ctx, calls };
}

const STYLE = `const P = { bg: '#111', bg2: '#222', ink: '#eee', ind: '#000', muted: '#888', dim: '#444', shadow: '#000', deep: '#050505', accent: '#f80', warn: '#f00' };
function background(c, s) { c.fillStyle = P.bg; c.fillRect(0, 0, W, H); }`;
const scene = (code: string, transition: Transition = 'cut') => new Function(animaticSource(STYLE, code, transition).source)() as AnimaticScene;

test('the kit\'s spring is the engine\'s', () => {
  scene('function draw(c, s, d) {}\nglobalThis.__kit = { spring, measureSpring };');
  const kit = (globalThis as unknown as { __kit: { spring(s: number, t: number, o?: unknown): number; measureSpring(o?: unknown): number } }).__kit;
  for (const name of [undefined, 'smooth', 'snappy', 'bouncy', 'heavy'] as const) {
    const config = springConfig(name);
    assert.equal(kit.measureSpring(name), springSettle(config));
    for (let s = 0; s < 3; s += 0.05) assert.ok(Math.abs(kit.spring(s + 2, 2, name) - springAt(s, config)) < 1e-12, `${name ?? 'default'} at ${s.toFixed(2)} s`);
  }
  assert.equal(kit.spring(1, 2), 0, 'nothing before it starts');
  assert.equal(kit.spring(2.6, 2, { damping: 12, dur: 0.6 }), 1, 'fitted to dur, it lands at t + dur');
  assert.equal(kit.spring(5, 2, { preset: 'bouncy', from: 300, to: 800, dur: 1 }), 800);
  assert.ok(kit.spring(2.25, 2, { preset: 'bouncy', clamp: true }) <= 1, 'clamped, it never passes the target');
});

test('typeOn\'s caret fades once the line is typed, so a hold stays still', () => {
  const typed = scene("function draw(c, s, d) { typeOn(c, 'hello', 100, 100, s, 1, { cps: 10 }); }");
  const draw = (s: number) => { const r = recorder(); typed.frame(r.ctx, s, 6); return r.calls; };
  const caret = (s: number) => draw(s).filter(c => c.name === 'fillRect' && c.args[0] !== 0);
  assert.equal(caret(1.2).length, 1, 'the caret leads the typing');
  assert.ok(caret(1.65)[0].alpha < 1 && caret(1.65)[0].alpha > 0, 'and fades after the last letter');
  assert.equal(caret(2).length, 0);
  assert.deepEqual(draw(2), draw(2.5), 'nothing blinks over the hold');
});

test('a transition in shows the previous scene\'s last frame, and only while it runs', () => {
  const prev = { previous: 'frame' };
  const shown = (tr: Transition, s: number, with_: unknown) => {
    const r = recorder();
    scene('function draw(c, s, d) { box(c, 800, 450, 200, 100); }', tr).frame(r.ctx, s, 4, with_ as CanvasImageSource);
    return r.calls.filter(c => c.name === 'drawImage' && c.args[0] === prev);
  };
  for (const tr of ['iris', 'wipe', 'clock', 'whip', 'slide', 'dissolve'] as const) {
    assert.equal(shown(tr, 0.1, prev).length, 1, `${tr} shows it`);
    assert.equal(shown(tr, 0.7, prev).length, 0, `${tr} is over by 0.7 s`);
    assert.equal(shown(tr, 0.1, null).length, 0, `${tr} without it opens over the deep colour`);
  }
  for (const tr of ['cut', 'fade', 'punch'] as const) assert.equal(shown(tr, 0.1, prev).length, 0, `${tr} never shows it`);
  // A dissolve starts on the previous frame and mixes it out.
  const dissolve = (s: number) => { const r = recorder(); scene('function draw(c, s, d) {}', 'dissolve').frame(r.ctx, s, 4, prev as unknown as CanvasImageSource); return r.calls.find(c => c.name === 'drawImage')?.alpha; };
  assert.equal(dissolve(0), 1);
  assert.ok(dissolve(0.25)! < 1 && dissolve(0.25)! > 0);
});

test('camera notes name the transition in', () => {
  const tr = (transition: string) => transitionOf({ camera: { transition } } as StoryScene);
  assert.equal(tr('Cross-dissolve from the bookshelf'), 'dissolve');
  assert.equal(tr('crossfade'), 'dissolve');
  assert.equal(tr('Slide in from the right'), 'slide');
  assert.equal(tr('Clock wipe to the next idea'), 'clock');
  assert.equal(tr('Wipe left'), 'wipe');
  assert.equal(tr('Fade up from black'), 'fade');
  assert.equal(tr('Hard cut, no fade'), 'cut');
  assert.equal(tr('Iris in'), 'iris');
  assert.equal(tr('Punch in'), 'punch');
});

test('the canvas drawers are told about springs and what each transition shows', async () => {
  const { ANIMATIC_SYSTEM } = await import('./animatic.ts');
  for (const name of ['spring(s, t, o)', 'measureSpring(o)']) assert.ok(ANIMATIC_SYSTEM.includes(name), `the kit reference lists ${name}`);
  for (const tr of ['dissolve', 'slide', 'whip', 'wipe', 'clock', 'iris', 'punch', 'fade']) assert.match(ANIMATIC_SYSTEM, new RegExp(`\\b${tr} \\(`), `the kit reference says what ${tr} looks like`);
  assert.match(ANIMATIC_SYSTEM, /never draw the previous scene yourself/);
});

test('connecting a cut says what its transition already shows of the scene before', async () => {
  const { connectPrompt } = await import('./animatic.ts');
  const { readFileSync } = await import('node:fs');
  const board = JSON.parse(readFileSync(new URL('../../storyboards/arrays.json', import.meta.url), 'utf8'));
  const withTr = (transition: string) => ({ ...board, scenes: board.scenes.map((s: StoryScene, i: number) => i === 1 ? { ...s, camera: { ...s.camera, transition } } : s) });
  const prompt = (transition: string) => connectPrompt({ doc: withTr(transition), index: 1, style: '', code: '', before: '' });
  assert.match(prompt('Slide in'), /nothing has to start where it was/);
  assert.match(prompt('Cross-dissolve'), /mixes into this one/);
  assert.doesNotMatch(prompt('Cut'), /last frame of the scene before (mixes|stays|out)/);
});

test('the visual director chooses each scene\'s transition, within what the canvas draws', async () => {
  const { readFileSync } = await import('node:fs');
  const { DIRECTOR_SYSTEM, directorPrompt, readDirection } = await import('./direction.ts');
  const { beatsOf } = await import('./types.ts');
  const doc = { ...JSON.parse(readFileSync(new URL('../../storyboards/arrays.json', import.meta.url), 'utf8')), entities: [] };
  const reply = (extra: Record<string, Record<string, unknown>>) => ({
    vocabulary: [], continuity: [],
    scenes: Object.fromEntries(doc.scenes.map((s: StoryScene) => [s.id, { view: 'overview', why: 'sets it up', composition: 'centred', camera: 'holds', beats: beatsOf(s).map(() => 'shown'), opens: 'a row', closes: 'a row', ...extra[s.id] }])),
  });
  const [first, second, third] = doc.scenes.map((s: StoryScene) => s.id);
  const meta = { engine: 'test', model: 'test', at: 0 };

  assert.match(DIRECTOR_SYSTEM, /most cuts are cuts/);
  assert.match(directorPrompt(doc, { name: 'Look', notes: '', pictures: 0 }), /"transition": one of "cut", "fade", "dissolve"/);

  const read = readDirection(reply({ [second]: { transition: 'Dissolve' }, [third]: { transition: 'slide' } }), doc, meta);
  assert.deepEqual(read.errors, []);
  assert.equal(read.direction!.scenes[second].transition, 'dissolve');
  assert.equal(read.direction!.scenes[third].transition, 'slide');
  assert.equal(read.direction!.scenes[first].transition, undefined, 'left out, the plan\'s transition stands');

  assert.match(readDirection(reply({ [second]: { transition: 'morph' } }), doc, meta).errors.join(), /"morph" is not one of cut, fade/);
  assert.match(readDirection(reply({ [second]: { transition: 'slide', carries: ['array'] } }), doc, meta).errors.join(), /cannot open on a slide/);
  assert.deepEqual(readDirection(reply({ [second]: { transition: 'dissolve', carries: ['array'] } }), doc, meta).errors, [], 'a dissolve may carry things over');
});

test('a try directs only its scenes, and a later run extends the direction keeping what was decided', async () => {
  const { readFileSync } = await import('node:fs');
  const { directorPrompt, readDirection } = await import('./direction.ts');
  const { beatsOf } = await import('./types.ts');
  const doc = { ...JSON.parse(readFileSync(new URL('../../storyboards/arrays.json', import.meta.url), 'utf8')), entities: [{ id: 'array', name: 'Array', means: 'a row of boxes' }] };
  const ids: string[] = doc.scenes.map((s: StoryScene) => s.id), [first, second] = ids;
  const shot = (s: StoryScene) => ({ view: 'overview', why: 'sets it up', composition: 'centred', camera: 'holds', beats: beatsOf(s).map(() => 'shown'), opens: `${s.id} opens`, closes: `${s.id} closes` });
  const scenesOf = (only: string[]) => Object.fromEntries(doc.scenes.filter((s: StoryScene) => only.includes(s.id)).map((s: StoryScene) => [s.id, shot(s)]));
  const meta = { engine: 'test', model: 'test', at: 0 }, look = { name: 'Look', notes: '', pictures: 0 };

  const tryPrompt = directorPrompt(doc, look, { only: [second] });
  assert.match(tryPrompt, new RegExp(`"scenes": \\{"${second}": \\{…\\}\\}`), 'the reply asks for the tried scene alone');
  assert.match(tryPrompt, /"vocabulary"/, 'and the whole vocabulary: that is the look');
  assert.match(tryPrompt, /not directed in this reply/);
  const tried = readDirection({ vocabulary: [{ entity: 'array', depiction: 'paper tiles' }], continuity: ['left to right'], scenes: scenesOf([second]) }, doc, meta, { only: [second] });
  assert.deepEqual(tried.errors, [], 'the scenes not asked for are not missing');
  assert.deepEqual(Object.keys(tried.direction!.scenes), [second]);

  const rest = ids.filter(id => id !== second), fixed = tried.direction!;
  const extendPrompt = directorPrompt(doc, look, { only: rest, fixed });
  assert.doesNotMatch(extendPrompt, /"vocabulary": \[/, 'extending asks for scenes only');
  assert.match(extendPrompt, /Decided already[\s\S]*paper tiles/);
  assert.match(extendPrompt, new RegExp(`directed already, kept as it is\\)\\nView: overview\\. Opens: ${second} opens`));
  const extended = readDirection({ scenes: scenesOf(rest) }, doc, meta, { only: rest, fixed });
  assert.deepEqual(extended.errors, []);
  assert.deepEqual(Object.keys(extended.direction!.scenes).sort(), [...ids].sort());
  assert.equal(extended.direction!.vocabulary[0].depiction, 'paper tiles', 'the depictions are kept');
  assert.deepEqual(extended.direction!.continuity, ['left to right']);
  assert.match(readDirection({ scenes: scenesOf(rest.filter(id => id !== first)) }, doc, meta, { only: rest, fixed }).errors.join(), new RegExp(`"${first}" is missing`));
});

test('a look staged anew plays each scene on its directed transition; the mock keeps the plan\'s', async () => {
  const { readFileSync } = await import('node:fs');
  const { drawnInLook } = await import('./sketches/index.ts');
  const { connectPrompt } = await import('./animatic.ts');
  const doc = JSON.parse(readFileSync(new URL('../../storyboards/arrays.json', import.meta.url), 'utf8'));
  const id = doc.scenes[1].id, shot = { view: '', why: '', composition: '', camera: '', beats: [], opens: '', closes: '', hash: '', transition: 'clock' as const };
  const look = { id: 'l', name: 'Look', notes: '', refs: [], style: '', scenes: {}, at: 0, engine: 'test', model: 'test', direction: { vocabulary: [], continuity: [], scenes: { [id]: shot }, engine: 'test', model: 'test', at: 0 } };
  assert.equal(transitionOf(drawnInLook(doc, { ...look, staging: 'free' }).scenes[1]), 'clock');
  assert.equal(transitionOf(drawnInLook(doc, { ...look, staging: 'keep' }).scenes[1]), transitionOf(doc.scenes[1]), 'in the mock\'s layout there is no direction to follow');
  assert.equal(transitionOf(doc.scenes[1], shot), 'clock');
  assert.match(connectPrompt({ doc, index: 1, style: '', code: '', before: '', shots: { [id]: { ...shot, transition: 'slide' } } }), /\(slide, drawn for you\).*nothing has to start where it was/);
});
