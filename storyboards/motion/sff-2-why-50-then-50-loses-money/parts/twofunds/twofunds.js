// Thirty years at the same 10% average (the creator's review 2026-12-02: the drag in dollars, not another square or chart):
// $100 in each of the three investments, a warm stone stack of money that grows year by year at the rule's growth: the bond
// fund (±8%) to $1,599, global stocks (±16%) to $1,228; tech or crypto (±64%) shrinks to $3.61. A dashed line: no swing, $1,745.
const _TF = { base: 760, u: .3, xs: [400, 800, 1200], w: 190, g: [.0968, .0872, -.1048], names: [['BOND FUND', '±8%'], ['GLOBAL STOCKS', '±16%'], ['TECH · CRYPTO', '±64%']] };
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return; const K = _TF;
  const bs = clamp(ch.base || 0), nm = ch.names || 0, yr = Math.max(0, Math.min(30, ch.year || 0)), sl = clamp(ch.slip || 0), rf = clamp(ch.ref || 0), vl = ch.vals || 0, lp = clamp(ch.loop || 0);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  // the stacks of money, $1 is 0.3 px
  const list = []; K.xs.forEach((cx, i) => { const k = clamp(nm - i); if (k <= 0) return; const v = 100 * Math.pow(1 + K.g[i], yr), h = Math.max(.8, v * K.u * e2Out(k)); list.push({ x: cx - K.w / 2, w: K.w, y0: K.base - 4 - h, y1: K.base - 4, col: E2.stone[i % 3] }); });
  if (list.length) e2Strips(c, list, { thick: 10 });
  const d = pdAbove(c, .4);
  if (bs > 0) inkLine(d, [[160, K.base + 2], [1440, K.base + 2]], { col: E2.ink, lw: 5, k: bs });
  K.xs.forEach((cx, i) => { const k = clamp(nm - i); if (k <= 0) return; e2T(d, K.names[i][0], cx, K.base + 44, { size: 36, w: 600, a: clamp(k * 2), track: .5 }); e2T(d, K.names[i][1], cx, K.base + 92, { size: 40, w: 700, col: E2.soft, a: clamp(k * 2 - .5) }); });
  // all three on the same average; the years counted
  if (sl > 0) { const k = e2Out(sl); e2Slip(d, 1330, 566 - 80 * (1 - k), 330, 128, { a: clamp(sl * 3), lift: 10, rot: -.006 }, (g) => { e2T(g, 'AVERAGE 10%', 0, -24, { size: 40, w: 700, col: E2.cobalt }); e2Run(g, [['YEAR ', { w: 500 }], [String(Math.floor(yr + 1e-6)), { w: 700 }]], 0, 30, { size: 40 }); }); }   // (two lines, right of the third fund: clear of the 10% line's label)
  // no swing at all
  if (rf > 0) { const y = K.base - 4 - 1744.94 * K.u; e2Dash(d, [[220, y], [1380, y]], { k: rf, lw: 3, dash: [12, 10], a: .7, col: E2.soft }); e2T(d, 'no swing  $1,745', 1380, y + 30, { size: 34, w: 600, col: E2.soft, align: 'right', a: clamp(rf * 2 - 1) }); }
  // what each one is worth
  K.xs.forEach((cx, i) => { const k = clamp(vl - i); if (k <= 0) return; const v = 100 * Math.pow(1 + K.g[i], yr), top = K.base - 4 - v * K.u, txt = '$' + (v >= 100 ? thou(Math.round(v)) : v.toFixed(2)); e2T(d, txt, cx + K.w / 2 + 16, i === 2 || v * K.u < 90 ? top - 30 : top + 30, { size: i === 2 ? 60 : 54, w: 700, col: i === 2 ? E2.crimson : E2.ink, align: 'left', a: clamp(k * 2) }); });
  if (lp > 0) markerLoop(d, K.xs[2], K.base - 14, 140, 32, lp, { col: E2.crimson, lw: 6, seed: 5 });
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
