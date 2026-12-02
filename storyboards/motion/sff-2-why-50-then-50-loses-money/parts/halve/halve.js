// Square it, halve it (keyframe 4 #50): a fund's volatility row and its swing; the sum on lined paper: 16 × 16 = 256, ÷ 2,
// ÷ 100, 1.28 points a year. Then episode 1's three investments, each with a crimson strip as long as its drag (22 px a
// point): 0.3, 1.3, 20 points a year; eight times the swing, and the bond's strip sixty-four times over is the tech strip.
const _HV = { bx: 196, by: 300, p: 24.5, base: 752, u: 22, cards: [[330, 'BOND FUND', '8% / yr', 8, '0.3', 604], [730, 'GLOBAL STOCKS', '16% / yr', 16, '1.3', 580], [1238, 'TECH · CRYPTO', '64% / yr', 64, '20', 214]] };
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return; const K = _HV;
  const hd = clamp(ch.head || 0), row = clamp(ch.row || 0), swg = clamp(ch.swing || 0), tl = clamp(ch.tiles || 0), l256 = clamp(ch.n256 || 0), hf = clamp(ch.half || 0), l128 = clamp(ch.n128 || 0), dv = clamp(ch.div || 0), res = clamp(ch.res || 0), out = clamp(ch.out || 0), cs = ch.cards || 0, sq = ch.squares || 0, lb = ch.labels || 0, x8 = clamp(ch.x8 || 0), x64 = clamp(ch.x64 || 0), ln = clamp(ch.line || 0), los = clamp(ch.lose || 0), sides = clamp(ch.sides || 0);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  e2Head(c, 'SQUARE IT, HALVE IT', hd, { y: 104, size: 82 });
  // ── one fund's volatility, squared and halved ──
  const off = -1500 * e2IO(out);
  if (out < 1) {
    c.save(); c.translate(off, 0);
    if (row > 0) { const k = e2Out(row); sheet(c, 1150, 330 - 160 * (1 - k), 700, 150, { rot: .008, lift: 13, a: clamp(row * 3), kx: { col: KX.paper, stack: 1 } }, (g) => { g.fillStyle = 'rgba(60,52,40,.3)'; g.fillRect(-310, -52, 620, 1.4); g.fillRect(-310, 52, 620, 1.4); e2T(g, 'VOLATILITY (ANNUALIZED)', -304, 2, { size: 38, w: 400, align: 'left' }); e2T(g, '16%', 304, 2, { size: 58, w: 700, align: 'right' }); }); }
    let d = pdAbove(c, .4);
    // what the number is: a typical year's swing either side
    if (swg > 0) { const X0 = 800, Y = 560, pts = [], n = 60; for (let i = 0; i <= n; i++) pts.push([X0 + i * 9, Y - (Math.sin(i * .55) * .7 + Math.sin(i * .23 + 1) * .5 + (hash(i, 61) - .5) * .7) * 62]); e2Dash(d, [[X0, Y], [X0 + 550, Y]], { k: clamp(swg * 2), lw: 2.6, dash: [9, 8], a: .7 }); inkLine(d, pts, { col: '#2B2824', lw: 5.5, k: swg }); e2Dim(d, X0 + 592, Y, X0 + 592, Y - 78, '', { k: clamp(swg * 2 - .8), col: E2.cobalt, lw: 4, head: 15 }); e2Dim(d, X0 + 592, Y, X0 + 592, Y + 78, '', { k: clamp(swg * 2 - .8), col: E2.cobalt, lw: 4, head: 15 }); e2T(d, '±16%', X0 + 622, Y, { size: 46, w: 700, col: E2.cobalt, align: 'left', a: clamp(swg * 2 - 1) }); }
    // the sum, written down on lined paper (the creator's review 2026-12-02: no square of tiles here; the square is in SC 03)
    if (tl > 0) { const k = e2Out(tl); sheet(d, 404, 572 + 80 * (1 - k), 600, 352, { rot: -.012, lift: 13 + 30 * (1 - k), a: clamp(tl * 3), kx: { col: KX.paper, rules: 74, pin: [0, -150] } }, (g) => {
      e2T(g, '16 × 16 = 256', 0, -96, { size: 58, w: 600, a: l256 });
      e2Run(g, [['256 ÷ 2 = ', { w: 500 }], ['128', { w: 700 }]], 0, -10, { size: 58, a: l128, k: 2 });
      e2Run(g, [['128 ÷ 100 = ', { w: 500 }], ['1.28', { w: 700, col: E2.crimson, size: 72 }]], 0, 82, { size: 58, a: clamp(dv * 3), k: 1 + clamp(dv * 2 - 1) }); }); d = pdAbove(d, .4); }
    if (res > 0) { e2T(d, 'points a year', 404, 800, { size: 46, w: 600, col: E2.crimson, a: res, rise: 12 }); e2Under(d, 300, 508, 838, clamp(res * 2 - 1), { col: E2.crimson, lw: 6 }); }
    c.restore();
  }
  // ── the three investments ──
  if (cs > 0 || ln > 0) {
    let d = c; K.cards.forEach(([cx, name, v, s, pts, cy], i) => { const k = e2Out(clamp(cs - i)); if (k > 0) sheet(c, cx, cy - 90 * (1 - k), 330, 156, { rot: [-.008, .006, -.004][i], lift: 12 + 30 * (1 - k), a: clamp((cs - i) * 3), kx: { col: KX.paper, stack: 1 } }, (g) => { e2T(g, name, 0, -34, { size: 37, w: 600, track: .5 }); e2T(g, v, 0, 30, { size: 62, w: 700 }); }); });
    d = pdAbove(c, .4);
    K.cards.forEach(([cx, name, v, s, pts, cy], i) => { const k = e2Out(clamp(sq - i)); if (k <= 0) return; const D = s * s / 200 * K.u * k; e2Paper(d, cx, K.base - D / 2, 120, Math.max(1, D), { col: E2.red, lift: 9, edge: .4 }); });
    const f = pdAbove(d, .4);
    if (ln > 0) inkLine(f, [[110, K.base + 3], [1500, K.base + 3]], { col: E2.ink, lw: 5, k: ln });
    K.cards.forEach(([cx, name, v, s, pts], i) => { const k = clamp(lb - i); if (k <= 0) return; e2Run(f, [[pts, { w: 700, size: i === 2 ? 70 : 58, col: E2.crimson }], [i === 0 ? ' points' : ' points', { w: 500, col: E2.crimson, size: 40 }]], cx, K.base + 58, { size: 50, a: clamp(k * 2), k: 2 }); e2T(f, 'a year', cx, K.base + 108, { size: 34, w: 500, col: E2.soft, a: clamp(k * 2 - .8) }); });
    // eight times the swing, sixty-four times the drag: the bond fund's strip, stacked sixty-four times, is the tech strip
    const s1 = 8 * 8 / 200 * K.u, cx3 = K.cards[2][0];
    if (x8 > 0) e2T(f, '8 ×', cx3 - 250, K.cards[2][5] + 30, { size: 58, w: 700, a: clamp(x8 * 2 - .4) });
    if (x64 > 0) { const g64 = pdAbove(f, .3); for (let i = 0; i < 64; i++) { const k = i === 0 ? clamp(x64 * 6) : clamp((x64 - .17) * 90 - (i - 1)); if (k <= 0) continue; const fl = i === 0 ? e2IO(k) : 1, e = e2Out(k), hy = K.base - (i + .5) * s1, bx = K.cards[0][0]; e2Paper(g64, i === 0 ? lerp(bx, cx3, fl) : cx3, i === 0 ? lerp(K.base - s1 / 2, hy, fl) - 120 * Math.sin(Math.PI * fl) : hy - 10 * (1 - e), 132, s1 - 1.4, { col: '#F7F1E2', lift: i === 0 ? 4 + 60 * Math.sin(Math.PI * fl) : 3 + 8 * (1 - e), a: i === 0 ? 1 : clamp(k * 3), edge: .7, fibre: .4 }, (g, ww, hh) => { g.fillStyle = 'rgba(172,36,60,.5)'; g.fillRect(-ww / 2, -hh / 2, ww, hh); }); } e2T(pdAbove(g64, .3), '64 ×', cx3 + 96, K.base - 64 * s1 * .55, { size: 74, w: 700, col: E2.crimson, align: 'left', a: e2Seg(x64, .55, .9) }); }
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
