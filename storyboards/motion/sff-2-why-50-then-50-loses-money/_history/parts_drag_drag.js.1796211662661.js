// Volatility drag (keyframe 3 #4): on a stacked sheet, money on a scale of equal multiples against flips: the average a
// straight cobalt line, pinned; the typical player a straight stone line at the geometric mean, hinged at $1. Under it a wooden rule with a rider, the
// swing; beside it the coin's two cards and the square of the swing. As the rider goes down the cards reprint, the square
// shrinks and the path swings up onto the average. Between them, hatched, the drag.
const _DG = { x0: 182, x1: 1150, yb: 700, sx: 216, sy: 430, dx: 44.5, v: 128, n: 20, rx: 372, ry: 752, ru: 12.4 };
const _DG_SEQ = [0, 1, 0, 1, 1, 0, 0, 1, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1];
// the typical player: a straight line from $1 at the geometric mean, hinged at $1 (the creator's review 2026-12-02: no sawtooth)
function _dgPath(s) { const g = Math.log(Math.sqrt((1.05 + s) * (1.05 - s))), out = []; for (let i = 0; i <= _DG.n; i++) out.push([_DG.sx + i * _DG.dx, _DG.sy - i * g * _DG.v]); return out; }
const _dgG = (s) => (Math.sqrt((1.05 + s) * (1.05 - s)) - 1) * 100;
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return; const K = _DG;
  const ax = clamp(ch.axes === undefined ? 1 : ch.axes), av = clamp(ch.avg || 0), ty = clamp(ch.typ || 0), rl = clamp(ch.rule || 0), sw = Math.max(0, ch.swing === undefined ? 45 : ch.swing), cd = clamp(ch.cards || 0), sq = clamp(ch.square || 0), pin = clamp(ch.pin || 0), lb = clamp(ch.labels || 0), wg = clamp(ch.wedge || 0), nm = clamp(ch.name || 0), tap = clamp(ch.tap || 0), lvl = clamp(ch.level || 0), gm = clamp(ch.gm || 0), chart = clamp(ch.chart === undefined ? 1 : ch.chart), side = clamp(ch.side === undefined ? 1 : ch.side);
  const run = clamp(ch.run || 0), s = sw / 100, path = _dgPath(s), yAvg = K.sy - Math.log(1.05) * K.n * K.v, xe = K.sx + K.n * K.dx, yTyp = path[K.n][1];
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  // the sheet, its axes
  sheet(c, 656, 432, 1150, 720, { lift: 15, kx: { col: KX.paper, stack: 2 } }, (g) => {
    g.translate(-656, -432); e2Grid(g, K.x0, 112, 960, 588, 48, { col: 'rgba(96,88,70,.24)', lw: 1.3 });
    g.save(); g.globalAlpha = ax; g.strokeStyle = 'rgba(30,26,20,.88)'; g.lineWidth = 3; g.beginPath(); g.moveTo(K.x0, 112); g.lineTo(K.x0, K.yb); g.lineTo(K.x1 - 4, K.yb); g.stroke(); g.restore();
    e2T(g, '$1', K.x0 - 16, K.sy, { size: 38, w: 600, align: 'right' }); e2T(g, '20 flips', xe - 30, K.yb + 34, { size: 34, w: 500 }); g.save(); g.translate(K.x0 - 40, 236); g.rotate(-Math.PI / 2); e2T(g, 'money, log scale', 0, 0, { size: 31, w: 500 }); g.restore();
  });
  // the wedge between them
  if (wg > 0) { hatch(c, (g) => { g.moveTo(K.sx, K.sy); g.lineTo(xe, yAvg); for (let i = K.n; i >= 0; i--) g.lineTo(path[i][0], Math.max(path[i][1], K.sy - Math.log(1.05) * i * K.v)); g.closePath(); }, E2.crimson, { gap: 12, lw: 2.6, box: [K.sx, yAvg, xe - K.sx, 420], k: wg, a: .85 }); }
  e2Dash(c, [[K.x0, K.sy], [K.x1 - 30, K.sy]], { k: lvl, lw: 2.4, dash: [9, 9], a: .6 });
  inkLine(c, path, { col: '#BBA486', lw: 9, k: ty }); inkLine(c, path, { col: '#7C6E56', lw: 3, k: ty, a: .5 });
  inkLine(c, [[K.sx, K.sy], [xe, yAvg]], { col: E2.cobalt, lw: 8, k: av });
  let d = pdAbove(c, .4);
  ball3(d, K.sx, K.sy, 13, 'cobalt', {}); if (av >= 1) ball3(d, xe, yAvg, 13, 'cobalt', {}); if (ty >= 1 && (run <= 0 || run >= 1)) ball3(d, xe, yTyp, 13, 'stone', {});
  if (run > 0 && run < 1) { const f = run * K.n, i0 = Math.min(K.n - 1, Math.floor(f)), u = f - i0; ball3(d, lerp(path[i0][0], path[i0 + 1][0], e2IO(u)), lerp(path[i0][1], path[i0 + 1][1], e2IO(u)), 15, 'stone', { lift: 16 * Math.sin(Math.PI * u) }); }
  if (av > .6) { d.save(); d.translate(K.sx + 8.2 * K.dx, K.sy - Math.log(1.05) * 8.2 * K.v - 32); d.rotate(-Math.atan2(K.sy - yAvg, xe - K.sx)); e2T(d, 'AVERAGE +5% A FLIP', 0, 0, { size: 38, w: 600, col: E2.cobalt, a: e2Seg(av, .6, 1) }); d.restore(); }
  if (lb > 0) { e2T(d, '+5.0%', xe + 24, yAvg, { size: 42, w: 700, col: E2.cobalt, align: 'left', a: lb }); const g0 = _dgG(s), txt = (g0 >= .05 ? '+' : g0 <= -.05 ? '−' : '') + Math.abs(g0).toFixed(1) + '%'; if (sw > 1.2) e2T(d, txt, xe + 24, Math.max(yAvg + 46, yTyp), { size: 42, w: 700, col: '#7C6E56', align: 'left', a: lb * clamp((sw - 1.2) / 3) }); }
  if (gm > 0) e2T(d, 'geometric mean × ' + Math.sqrt((1.05 + s) * (1.05 - s)).toFixed(3), K.x0 + 34, K.yb - 34, { size: 33, w: 500, col: '#7C6E56', align: 'left', a: gm });
  if (pin > 0) { const X = K.sx + 14 * K.dx, Y = K.sy - Math.log(1.05) * 14 * K.v; kxPin(d, X, Y - 120 * (1 - e2Out(pin)), clamp(pin * 3)); if (tap > 0 && tap < 1) { d.save(); d.globalAlpha *= Math.sin(Math.PI * tap); d.strokeStyle = E2.cobalt; d.lineWidth = 5; d.beginPath(); d.arc(X, Y, 18 + 40 * tap, 0, Math.PI * 2); d.stroke(); d.restore(); } }
  if (nm > 0) { const X = K.sx + 12.6 * K.dx, Y = (K.sy - Math.log(1.05) * 12.6 * K.v + path[12][1]) / 2 + 18; e2Paper(d, X + 40, Y, 560 * e2Out(nm), 78, { col: '#F7F1E2', lift: 8, a: clamp(nm * 3) }, (g) => e2T(g, 'VOLATILITY DRAG', 0, 2, { size: 54, w: 700, col: E2.crimson, font: 'serif', track: 1 })); }
  // the rule and its rider
  if (rl > 0) {
    const k = e2Out(rl), X = (v) => K.rx + v * K.ru, yy = K.ry + 150 * (1 - k); e2Rule(d, K.rx - 48, yy, 50 * K.ru + 96, 112, { a: clamp(rl * 3), key: 'swing', paint: (q, w, h) => { for (let v = 0; v <= 50; v++) e2Tick(q, 48 + v * K.ru, v % 10 === 0 ? 42 : v % 5 === 0 ? 32 : 21, v % 10 === 0 ? 2.8 : 1.6); for (let v = 0; v <= 50; v += 10) e2Fig(q, v === 0 ? '0' : '±' + v, 48 + v * K.ru, h * .68, 36); } });
    d = pdAbove(d, .4); const rx = X(sw);
    e2Paper(d, rx, yy + 4, 40, 84, { col: '#C4AE92', lift: 10, a: clamp(rl * 3), path: (g, w, h) => { g.roundRect ? 0 : 0; g.moveTo(-w / 2, -h / 2); g.lineTo(w / 2, -h / 2); g.lineTo(w / 2, h / 2 - 20); g.lineTo(0, h / 2); g.lineTo(-w / 2, h / 2 - 20); g.closePath(); } });
    e2Slip(d, rx, yy - 70, 320, 64, { lift: 8, a: clamp(rl * 3 - 1) }, (g) => e2Run(g, [['SWING ', { w: 500 }], ['±' + Math.round(sw) + '%', { w: 700 }]], 0, 2, { size: 42 }));
  }
  // the coin's two cards, reprinted as it goes
  if (cd > 0) { const card = (yy, hd, v, col, k, ink = '#F8F5EC', fig = col) => { if (k <= 0) return; const e = e2Out(k); e2Paper(d, 1418 + 260 * (1 - e), yy, 270, 148, { col: '#F7F1E2', lift: 12, r: 12, a: clamp(k * 3), rot: yy < 260 ? -.015 : .012, fibre: .5 }, (g, w, h) => { g.fillStyle = col; g.fillRect(-w / 2, -h / 2, w, 52); e2Fibre(g, -w / 2, -h / 2, w, 52, .9); e2T(g, hd, 0, -h / 2 + 28, { size: 33, w: 600, col: ink, track: 1 }); e2T(g, v, 0, 28, { size: 66, w: 700, col: fig }); }); }; const up = Math.round(5 + sw), dn = Math.round(5 - sw); card(176, 'HEADS', '+' + up + '%', E2.pale, clamp(cd * 1.6), '#16337C', '#7FA0E8'); card(350, 'TAILS', (dn < 0 ? '−' : '+') + Math.abs(dn) + '%', dn < 0 ? E2.red : '#7C6E56', clamp(cd * 1.6 - .5)); }
  if (sq > 0) { const q = 4.6 * sw * e2Out(sq), bx = 1320, by = 720; if (q > 2) { e2Paper(d, bx + q / 2, by - q / 2, q, q, { col: '#EFE9DC', lift: 9, a: clamp(sq * 3), edge: .6 }, (g) => hatch(g, (z) => z.rect(-q / 2, -q / 2, q, q), E2.crimson, { gap: 12, lw: 3, box: [-q / 2, -q / 2, q, q], edge: 9 })); e2T(d, 'swing', bx + q / 2, by + 34, { size: 38, w: 600, col: E2.crimson, a: clamp(sq * 2 - .6) }); d.save(); d.translate(bx - 30, by - q / 2); d.rotate(-Math.PI / 2); e2T(d, 'swing', 0, 0, { size: 38, w: 600, col: E2.crimson, a: clamp(sq * 2 - .6) * clamp((q - 60) / 60) }); d.restore(); } }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
