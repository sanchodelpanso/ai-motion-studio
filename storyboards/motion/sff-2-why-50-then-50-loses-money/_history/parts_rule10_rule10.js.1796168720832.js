// The rule once more: the formula on its torn slip; two ways to grow faster: its average lifted on an arrow, or the square of
// the swing under it made small.
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return; const up = clamp(ch.up || 0), sh = clamp(ch.shrink || 0), sq = clamp(ch.square || 0), l1 = clamp(ch.l1 || 0), l2 = clamp(ch.l2 || 0);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  sheet(c, 800, 340, 1240, 220, { rot: -.004, lift: 15, kx: { col: '#F9F4E8', torn: 'lrtb', pin: [0, -86] } }, (g) => { e2Run(g, [['GROWTH', { col: '#6F6146' }], ['  ≈  ', { w: 500 }], ['AVERAGE', { col: up > 0 ? 'rgba(36,80,166,' + (1 - .82 * up) + ')' : E2.cobalt }], ['  −  ', { w: 500 }], ['SWING²', { col: E2.crimson }], [' ÷ 2', { col: E2.crimson }]], 0, 12, { size: 64, w: 700 }); });
  const d = pdAbove(c, .5);
  // the average, lifted
  const ax = 782, lift = 84 * e2IO(up); if (up > 0) { e2Paper(d, ax, 352 - lift, 322, 92, { col: '#E1E9F5', lift: 10 + 24 * up, a: clamp(up * 4) }, (g) => e2T(g, 'AVERAGE', 0, 3, { size: 64, w: 700, col: E2.cobalt })); e2PArrow(d, ax, 232 - lift * .4, ax, 232 - lift * .4 - 116 * e2Out(up), { col: E2.blue, hw: 40, a: clamp(up * 3), lift: 12 }); }
  // the square of the swing, shrinking
  if (sq > 0) { const s = lerp(246, 78, e2IO(sh)) * e2Out(sq), cx = 1126, yb = 800; e2Paper(d, cx, yb - s / 2, s, s, { col: '#F5E7DF', lift: 11, edge: .5 }, (g) => hatch(g, (z) => z.rect(-s / 2, -s / 2, s, s), E2.crimson, { gap: 13, lw: 3.2, box: [-s / 2, -s / 2, s, s], edge: 9 })); if (sh > 0) { const f = pdAbove(d, .3), S0 = 246; e2Dash(f, [[cx - S0 / 2, yb], [cx - S0 / 2, yb - S0], [cx + S0 / 2, yb - S0], [cx + S0 / 2, yb]], { col: E2.crimson, lw: 3, dash: [11, 9], a: .7 * sh }); e2PArrow(f, cx + 250, yb - 200, cx + 250, yb - 200 + 130 * e2Out(sh), { col: E2.red, hw: 38, lift: 11, a: clamp(sh * 3) }); } inkLine(pdAbove(d, .2), [[cx, 462], [cx, yb - 262]], { col: E2.crimson, lw: 3, k: sq, a: .6 }); }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
