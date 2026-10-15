// Where a scene's code draws, measured on a stub context that keeps a transform (the page has a real canvas).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { allCalls, appearances, boxOfName, drawTraced, drawWithout, instrument, iou, measureCandidates, sampleTimes, snapTo, traceContext, traceFrame, type Box } from './draw-trace.ts';

/** A 1600 × 900 canvas context that does nothing but keep its transform, state stack and the properties a scene sets. */
function stub() {
  type M = { a: number; b: number; c: number; d: number; e: number; f: number };
  let m: M = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
  const stack: { m: M; alpha: number }[] = [];
  const mul = (n: M): M => ({ a: m.a * n.a + m.c * n.b, b: m.b * n.a + m.d * n.b, c: m.a * n.c + m.c * n.d, d: m.b * n.c + m.d * n.d, e: m.a * n.e + m.c * n.f + m.e, f: m.b * n.e + m.d * n.f + m.f });
  const noop = () => undefined;
  const ctx = {
    canvas: { width: 1600, height: 900 },
    globalAlpha: 1, lineWidth: 1, font: '20px sans-serif', textAlign: 'start', fillStyle: '#000', strokeStyle: '#000',
    getTransform: () => ({ ...m }),
    save() { stack.push({ m: { ...m }, alpha: ctx.globalAlpha }); },
    restore() { const s = stack.pop(); if (s) { m = s.m; ctx.globalAlpha = s.alpha; } },
    translate(x: number, y: number) { m = mul({ a: 1, b: 0, c: 0, d: 1, e: x, f: y }); },
    scale(x: number, y: number) { m = mul({ a: x, b: 0, c: 0, d: y, e: 0, f: 0 }); },
    rotate(r: number) { m = mul({ a: Math.cos(r), b: Math.sin(r), c: -Math.sin(r), d: Math.cos(r), e: 0, f: 0 }); },
    setTransform(a: number, b: number, c: number, d: number, e: number, f: number) { m = { a, b, c, d, e, f }; },
    measureText: (t: string) => ({ width: t.length * 10 }),
    beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop, arc: noop, ellipse: noop, rect: noop, arcTo: noop, quadraticCurveTo: noop, bezierCurveTo: noop,
    fill: noop, stroke: noop, fillRect: noop, strokeRect: noop, fillText: noop, strokeText: noop, clip: noop, clearRect: noop, setLineDash: noop,
  };
  return ctx as unknown as CanvasRenderingContext2D;
}

const STYLE = `const P = { ink: '#111', bg: '#fff', bg2: '#eee', ind: '#fff', muted: '#888', dim: '#aaa', shadow: '#000', deep: '#000', accent: '#f00', warn: '#f80' };
function background(c, s) {}
function badge(c, x, y) { c.fillRect(x - 10, y - 10, 20, 20); }`;
const CAR = `function draw(c, s, d) {
  function wheel(x, y) { c.beginPath(); c.arc(x, y, 20, 0, 7); c.fill(); }
  function car(x, y) { c.fillRect(x - 100, y - 40, 200, 80); wheel(x - 60, y + 40); wheel(x + 60, y + 40); }
  car(800, 450);
  badge(c, 100, 100);
}`;
const near = (got: Box, want: Box) => got.forEach((v, i) => assert.ok(Math.abs(v - want[i]) < 1e-9, `${got} is not ${want}`));
const px = (x: number, y: number, w: number, h: number): Box => [x / 1600, y / 900, w / 1600, h / 900];

test('a call paints inside its span, and a span it calls is nested in it', () => {
  const { spans } = traceFrame(STYLE, CAR, 1, 2, [], { ctx: stub() });
  const car = spans.find(s => s.id === 'car#1')!, wheels = spans.filter(s => s.name === 'wheel');
  near(car.bounds, px(700, 410, 200, 100));
  assert.equal(car.parent, null);
  assert.deepEqual(wheels.map(w => w.id), ['wheel#1', 'wheel#2']);
  assert.ok(wheels.every(w => w.parent === 'car#1'));
  near(wheels[0].bounds, px(720, 470, 40, 40));
  near(boxOfName(spans, 'wheel')!, px(720, 470, 160, 40));
  near(spans.find(s => s.name === 'badge')!.bounds, px(90, 90, 20, 20));
  assert.equal(traceFrame(STYLE, CAR, 1.5, 2, [], { ctx: stub() }).spans.filter(s => s.name === 'car').length, 1, 'drawn again from the compiled scene, still one span per call');
});

test('transforms are applied as each point is added, a stroke is widened, and a draw at alpha 0 or outside a clip is not counted', () => {
  const code = `function draw(c, s, d) {
  function part() {
    c.save(); c.translate(100, 50); c.scale(2, 2); c.fillRect(0, 0, 10, 10); c.restore();
    c.save(); c.translate(500, 500); c.rotate(Math.PI / 2); c.fillRect(0, 0, 20, 10); c.restore();
    c.lineWidth = 10; c.strokeRect(1000, 100, 100, 100);
    c.globalAlpha = 0; c.fillRect(0, 0, 1600, 900);
    c.globalAlpha = 1; c.save(); c.beginPath(); c.rect(1200, 600, 50, 50); c.clip(); c.fillRect(1100, 500, 300, 300); c.restore();
    c.fillRect(0, 800, 5, 5);
  }
  part();
}`;
  const part = traceFrame(STYLE, code, 0, 1, [], { ctx: stub() }).spans.find(s => s.name === 'part')!;
  // 100..120 × 50..70 (scaled), 480..500 × 500..520 (turned), the stroke's 995..1105 × 95..205, the clipped 1200..1250 × 600..650, 0..5 × 800..805.
  near(part.bounds, px(0, 50, 1250, 755));
});

test('text is measured with its alignment, and a function that paints nothing has no span', () => {
  const code = `function draw(c, s, d) { function label() { c.textAlign = 'center'; c.fillText('abcd', 800, 450); } function idle() { const x = 1 + 1; } label(); idle(); }`;
  const { spans } = traceFrame(STYLE, code, 0, 1, [], { ctx: stub() });
  near(spans.find(s => s.name === 'label')!.bounds, px(780, 450 - 16, 40, 20));
  assert.ok(!spans.some(s => s.name === 'idle'));
});

test('lines of the scene are a span of their own; those that cannot be marked are reported', () => {
  const code = [
    'function draw(c, s, d) {',       // 1
    '  c.fillRect(0, 0, 10, 10);',    // 2
    '  c.fillRect(300, 300, 50, 50);', // 3
    '  c.fillRect(400, 300, 50, 50);', // 4
    '  c.fillRect(1500, 800, 10, 10);', // 5
    '}',
  ].join('\n');
  const got = measureCandidates(STYLE, code, 2, [{ id: 'a', at: { lines: [3, 4] } }, { id: 'b', at: { fn: 'nothing' } }, { id: 'c', at: { lines: [6, 6] } }], [1, 1.95], { ctx: stub() });
  near(got.a.bounds['1'], px(300, 300, 150, 50));
  assert.deepEqual(Object.keys(got.a.bounds), ['1', '1.95']);
  assert.match(got.b.problem!, /No function named nothing/);
  assert.match(got.c.problem!, /cannot be marked/);
  assert.equal(got.c.bounds['1'], undefined);
});

test('a function a scene calls from its style is measured by name, all its calls together', () => {
  const got = measureCandidates(STYLE, CAR, 2, [{ id: 'b', at: { fn: 'badge' } }, { id: 'w', at: { fn: 'wheel' } }, { id: 'x', at: { fn: 'wheel' } }], sampleTimes(2), { ctx: stub() });
  assert.deepEqual(Object.keys(got.b.bounds), ['0.6', '1.2', '1.95']);
  near(got.w.bounds['1.2'], px(720, 470, 160, 40));
  assert.deepEqual(allCalls(CAR, STYLE), ['wheel', 'car', 'badge']);
  // Merged: a function and lines of the scene, measured as one box.
  const merged = measureCandidates(STYLE, CAR, 2, [{ id: 'm', at: { fn: 'badge' }, also: [{ fn: 'wheel' }] }], [1.2], { ctx: stub() });
  near(merged.m.bounds['1.2'], px(90, 90, 790, 420));
});

test('instrument keeps the line numbers of the code', () => {
  const code = 'function draw(c, s, d) {\n  a();\n  b();\n}';
  const out = instrument(code, [{ id: 'a', fn: 'a' }, { id: 'ab', lines: [2, 3] }])!;
  assert.equal(out.split('\n').length, 4);
  assert.match(out.split('\n')[0], /typeof a === 'function' && \(a = __wrap\("a", a\)\);/);
  assert.match(out.split('\n')[1], /^__open\("ab"\);\s+a\(\);/);
  assert.match(out.split('\n')[3], /^__close\("ab"\); }/);
  assert.equal(instrument('const draw = (c) => {}', [{ id: 'a', fn: 'a' }]), null);
});

test('a box the creator drew snaps to the call that fits it best: a whole function, or one of its calls', () => {
  const { spans } = traceFrame(STYLE, CAR, 1, 2, [], { ctx: stub() });
  // Stretched over the car: the car, not the wheels.
  assert.equal(snapTo(px(690, 400, 230, 130), spans)!.name, 'car');
  // Round one wheel: the wheel, with all its calls' box.
  const one = snapTo(px(722, 472, 36, 36), spans)!;
  assert.equal(one.name, 'wheel');
  near(one.bounds, px(720, 470, 160, 40));
  // On empty ground: nothing.
  assert.equal(snapTo(px(1200, 100, 100, 100), spans), null);
  assert.equal(iou(px(0, 0, 10, 10), px(5, 0, 10, 10)).toFixed(3), '0.333');
});

test('the context passes drawing through to the one under it', () => {
  const calls: string[] = [], c = stub() as unknown as Record<string, (...a: unknown[]) => unknown>;
  const inner = c.fillRect;
  c.fillRect = (...a: unknown[]) => { calls.push(a.join()); return inner(...a); };
  const t = traceContext(c as unknown as CanvasRenderingContext2D);
  t.open('x'); t.ctx.fillStyle = 'red'; t.ctx.fillRect(1, 2, 3, 4); t.close('x');
  assert.deepEqual(calls, ['1,2,3,4']);
  assert.equal((c as unknown as { fillStyle: string }).fillStyle, 'red');
  assert.equal(t.spans().length, 1);
});

test('a frame drawn without a target paints everything but what that code draws', () => {
  const painted: string[] = [], c = stub() as unknown as Record<string, unknown>;
  c.fillRect = (x: number, y: number) => { painted.push(`${x},${y}`); };
  const ctx = c as unknown as CanvasRenderingContext2D;
  assert.ok(drawWithout(ctx, STYLE, CAR, 1, 2, [{ id: 'car', fn: 'car' }]));
  assert.deepEqual(painted.filter(p => p !== '0,0'), ['90,90'], 'the car and the wheels it draws are left out; the badge is drawn');
  painted.length = 0;
  assert.ok(drawWithout(ctx, STYLE, CAR, 1, 2, [{ id: 'lines:x', lines: [5, 5] }]));
  assert.deepEqual(painted.filter(p => p !== '0,0'), ['700,410'], 'the line that draws the badge is left out');
});

test('a thing first shows whole once it is inside the frame, grown and opaque', () => {
  // A part that slides in from off the left (until s = 1), grows (until 2) and fades in (until 3).
  const code = `function draw(c, s, d) {
  function part() { const k = Math.min(1, s / 2) || .01; c.globalAlpha = Math.min(1, s / 3) || .01; c.fillRect(Math.min(400, -200 + s * 600), 100, 100 * k, 100 * k); c.globalAlpha = 1; }
  part();
}`;
  const run = appearances(STYLE, code, 4, ['part'], .5, { ctx: stub() });
  let r = run.next();
  while (!r.done) r = run.next();
  assert.deepEqual(r.value.part, { first: 0, full: 3, last: 4 });
});

test('a frame drawn and measured in one pass: hidden things are measured, not painted; solo paints only them', () => {
  const painted: string[] = [], c = stub() as unknown as Record<string, unknown>;
  c.fillRect = (x: number, y: number) => { painted.push(`${x},${y}`); };
  const ctx = c as unknown as CanvasRenderingContext2D;
  const spans = drawTraced(ctx, STYLE, CAR, 1, 2, [{ id: 'car', fn: 'car' }, { id: 'badge', fn: 'badge' }], { hide: new Set(['car']) })!;
  near(boxOfName(spans, 'car')!, px(700, 410, 200, 100));
  assert.ok(!painted.includes('700,410') && painted.includes('90,90'), 'the car is measured but not painted');
  painted.length = 0;
  drawTraced(ctx, STYLE, CAR, 1, 2, [{ id: 'car', fn: 'car' }], { solo: new Set(['car']) });
  assert.deepEqual(painted, ['700,410'], 'only the car, not the badge nor the background');
});
