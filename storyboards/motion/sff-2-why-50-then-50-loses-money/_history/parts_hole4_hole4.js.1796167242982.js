// The coin on the same paper (keyframe 6 #4): a steady 5% twice is a square 1.05 on a side, drawn in cobalt marker on the
// glass round the faint dollar; the thin L between them is what the two gains add. The coin's own paper is 1.5 by 0.6: the
// piece beyond 1.05 turns into the strip on top and leaves a hole 0.45 by 0.45, which two copies of the L fill.
const _H4C = { u: 400, x0: 404, yb: 756 };
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return; const K = _H4C, u = K.u, X0 = K.x0, YB = K.yb, M = u * 1.05, YM = YB - M, XM = X0 + M;
  const gl = clamp(ch.glass === undefined ? 1 : ch.glass), one = clamp(ch.one || 0), st = clamp(ch.steady || 0), lb = clamp(ch.lab || 0), el = clamp(ch.ell || 0), pp = clamp(ch.paper || 0), wd = clamp(ch.wide || 0), dn = clamp(ch.drop || 0), tu = clamp(ch.turn || 0), ho = clamp(ch.hole || 0), dm = clamp(ch.dims || 0), cp = ch.copies || 0, ld = clamp(ch.ledger || 0), pr = ch.pair || 0, half = clamp(ch.half || 0);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  sheet(c, 800, 456, 1200, 790, { lift: 15, kx: { col: '#F6F2E8', stack: 1 } }, (g) => { g.save(); g.globalAlpha = .8; e2Grid(g, -600, -395, 1200, 790, 40, { col: 'rgba(110,120,128,.3)', lw: 1.3 }); g.restore(); });
  // the coin's own paper: one dollar stretched to 1.5 and down to 0.6
  if (pp > 0) {
    const w = u * lerp(1.05, 1.5, e2IO(wd)), h = u * lerp(1.05, .6, e2IO(dn)), main = Math.min(w, M), over = w - main;
    const cut = tu > 0; e2Money(c, X0, YB, cut ? M : w, h, u, { a: clamp(pp * 2) });
    if (cut) { const t = e2IO(tu), ow = u * .45, oh = u * .6, cx0 = XM + ow / 2, cy0 = YB - oh / 2, cx1 = X0 + oh / 2, cy1 = YB - u * .6 - ow / 2, cx = lerp(cx0, cx1, t), cy = lerp(cy0, cy1, t) - 70 * Math.sin(Math.PI * t); e2Paper(c, cx, cy, ow, oh, { col: mixc('#D6C4A1', '#B3C9EA', e2Out(clamp(tu * 3))), rot: -Math.PI / 2 * t, lift: 9 + 50 * Math.sin(Math.PI * t), fibre: .8 }, (g) => { g.save(); g.translate(-ow / 2, -oh / 2); e2Grid(g, 0, 0, ow, oh, u / 100, { col: 'rgba(60,60,60,.16)', lw: .8 }); e2Grid(g, 0, 0, ow, oh, u / 10, { col: 'rgba(60,60,60,.36)', lw: 1.3 }); g.restore(); }); }
  }
  // the dollar, faint; what the two gains add, an L
  const c1 = c; if (one > 0) { e2Dash(c1, [[X0, YB], [X0, YB - u], [X0 + u, YB - u], [X0 + u, YB], [X0, YB]], { k: one, col: 'rgba(60,54,44,.75)', lw: 3, dash: [9, 8] }); if (pp < .5 || true) e2T(c1, '$1.00', X0 + u / 2, YB - u / 2, { size: 50, w: 500, col: 'rgba(70,64,54,.62)', a: one * (1 - clamp(pp * 2)) }); }
  if (ho > 0) hatch(c1, (g) => g.rect(XM - u * .45, YM, u * .45, u * .45), E2.crimson, { gap: 12, lw: 3.2, box: [XM - u * .45, YM, u * .45, u * .45], k: ho, edge: 5 });
  // the glass, and the steady square on it
  let g2 = c; if (gl > 0) g2 = pane(c, X0 + M / 2, YB - M / 2, M + 44, M + 44, { a: clamp(gl * 2.5), lift: 90 * (1 - e2Out(gl)), milk: .03, thick: 12 });
  if (el > 0) hatch(g2, (g) => { g.moveTo(X0, YM); g.lineTo(XM, YM); g.lineTo(XM, YB); g.lineTo(X0 + u, YB); g.lineTo(X0 + u, YB - u); g.lineTo(X0, YB - u); g.closePath(); }, E2.cobalt, { gap: 8, lw: 2.6, box: [X0, YM, M, M], k: el, a: .95 });
  if (st > 0) marker(g2, [[X0, YB], [X0, YM], [XM, YM], [XM, YB], [X0, YB]], { col: E2.cobalt, lw: 8, k: st, seed: 4 });
  let d = pdAbove(g2, .4);
  if (lb > 0) { e2Dim(d, X0 - 70, YB, X0 - 70, YM, '1.05', { k: lb, col: E2.cobalt, size: 42, w: 600 }); e2Dim(d, X0, YB + 34, XM, YB + 34, '1.05', { k: lb * (1 - clamp(wd * 2)), col: E2.cobalt, size: 40, w: 600 }); }
  if (wd > .3) e2Dim(d, X0, YB + 34, X0 + u * 1.5, YB + 34, '1.5', { k: e2Seg(wd, .4, 1) * (1 - clamp(tu * 2)), size: 40 });
  if (dn > .3) e2Dim(d, X0 + u * 1.5 + 40, YB, X0 + u * 1.5 + 40, YB - u * .6, '0.6', { k: e2Seg(dn, .4, 1) * (1 - clamp(tu * 2)), size: 40 });
  if (el > 0) { e2T(d, 'the two gains', 1058, 236, { size: 40, w: 500, col: E2.cobalt, align: 'left', a: el * (1 - clamp(wd * 2)) }); e2T(d, '+0.1025', 1058, 292, { size: 62, w: 700, col: E2.cobalt, align: 'left', a: el * (1 - clamp(wd * 2)) }); handArrow(d, 1046, 272, XM + 8, YM + 78, clamp(el * 2 - .7) * (1 - clamp(wd * 2)), { col: E2.cobalt, lw: 4.5, bend: -.15, head: 20 }); }
  if (dm > 0) { e2T(d, '0.45 × 0.45', XM + 70, YM + 76, { size: 56, w: 600, col: E2.crimson, align: 'left', a: dm, it: true }); e2T(d, '= 0.2025', XM + 70, YM + 142, { size: 56, w: 700, col: E2.crimson, align: 'left', a: clamp(dm * 2 - 1), it: true }); handArrow(d, XM + 58, YM + 92, XM - 30, YM + 104, clamp(dm * 2 - .6), { col: E2.crimson, lw: 4.5, bend: .1, head: 20 }); }
  // two copies of the L, folded straight, dropped into the hole: they nearly fill it
  for (let i = 0; i < 2; i++) { const k = clamp(cp - i); if (k <= 0) continue; const e = e2IO(k), w = u * .45, h = u * .2278, sx = lerp(26, w - 4, e), sy = lerp(u * .9, h - 3, e), fx = XM - 14, fy = YB - u * .5, tx = XM - u * .225, ty = YM + u * .45 - h * (i + .5); e2Paper(d, lerp(fx, tx, e) + 120 * Math.sin(Math.PI * e), lerp(fy, ty, e), sx, sy, { col: '#3E66B4', lift: 7 + 40 * Math.sin(Math.PI * e), a: clamp(k * 5) * .95 }, (g, ww, hh) => e2T(g, '0.1025', 0, 1, { size: 40, w: 600, col: '#F7F3E8', a: e2Seg(k, .75, 1) })); }
  if (ld > 0) { const e = e2Out(ld); e2Slip(d, 1166 + 260 * (1 - e), 560, 470, 116, { rot: -.025, a: clamp(ld * 4), kx: { rules: 0 } }, (g) => e2Run(g, [['1.1025 − 0.2025', { w: 500 }], [' = ', {}], ['0.90', { w: 700 }]], 0, 3, { size: 47, k: 1 + clamp(ld * 2 - 1) * 2 })); }
  // one of each, in either order
  if (pr > 0) { const q = (k, yy, t1, t2) => { if (k <= 0) return; const e = e2Out(k); coin3(d, 1046 + 60 * (1 - e), yy, 42, { turn: t1 ? .5 : 0, a: clamp(k * 3) }); coin3(d, 1150 + 60 * (1 - e), yy, 42, { turn: t2 ? .5 : 0, a: clamp(k * 3) }); e2T(d, '× 0.9', 1218, yy + 2, { size: 54, w: 700, align: 'left', a: clamp(k * 2 - .8) }); }; q(clamp(pr), 676, 0, 1); q(clamp(pr - 1), 786, 1, 0); }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
