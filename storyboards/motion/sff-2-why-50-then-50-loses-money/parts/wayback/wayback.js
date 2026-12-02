// The way back (keyframe 1 #4): three cards on one line. On each, what is left of $100 as a warm stone strip under the part
// that was lost (hatched crimson), and beside it the same strip with the piece that has to grow back, in pale blue: the
// same dollars, but more per cent of less. Under them the sum: lost ÷ left.
const _WB = { base: 620, u: 2.55, cards: [[342, 10, '+11%', '10 ÷ 90 = 11%'], [800, 20, '+25%', ''], [1258, 50, '+100%', '50 ÷ 50 = 100%']], cw: 412, ch: 470, cy: 456, bw: 128 };
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return; const K = _WB, hd = clamp(ch.head === undefined ? 1 : ch.head), cs = ch.cards || 0, ls = ch.lost || 0, nd = ch.need || 0, ln = clamp(ch.line || 0), sm = ch.sum || 0, sd = clamp(ch.sides || 0), mk = ch.mark || 0, un = clamp(ch.under || 0), ht = clamp(ch.hold || 0);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  e2Head(c, 'THE WAY BACK', hd, { y: 124, size: 82 });
  K.cards.forEach(([cx, L, need], i) => { const k = e2Out(clamp(cs - i)); if (k <= 0) return; sheet(c, cx, K.cy + 110 * (1 - k), K.cw, K.ch, { lift: 12 + 60 * (1 - k), rot: [-.006, .004, -.003][i], a: clamp((cs - i) * 5), kx: { col: KX.paper, stack: 1 } }); });
  // strips
  const st = []; K.cards.forEach(([cx, L], i) => {
    const k = e2Out(clamp((cs - i - .5) * 2)), lk = clamp(ls - i), nk = clamp(nd - i); if (k <= 0) return; const x1 = cx - 24 - K.bw, x2 = cx + 24, hL = (100 - L * lk) * K.u, full = 100 * K.u * k;
    st.push({ x: x1, w: K.bw, y0: K.base - Math.min(full, (100 - L * e2Out(lk)) * K.u), y1: K.base, col: e2Stone(i * 2 + 1) });
    if (nk > 0) { const h = (100 - L) * K.u * e2Out(clamp(nk * 2)); st.push({ x: x2, w: K.bw, y0: K.base - h, y1: K.base, col: e2Stone(i * 2 + 1) }); }
  });
  if (st.length) e2Strips(c, st, { thick: 9 });
  let d = pdAbove(c, .5);
  K.cards.forEach(([cx, L, need, side], i) => {
    const k = clamp((cs - i - .4) * 2), lk = clamp(ls - i), nk = clamp(nd - i), x1 = cx - 24 - K.bw, x2 = cx + 24, yT = K.base - 100 * K.u, yL = K.base - (100 - L) * K.u; if (k <= 0) return;
    e2Run(d, [['−' + L + '%', { col: E2.crimson, a: 1 }], [i === 2 ? ' / ' : '  /  ', { col: E2.soft, w: 400 }], [need, { col: E2.cobalt }]], cx, K.cy - K.ch / 2 + 54, { size: i === 2 ? 47 : 52, w: 700, k: lk <= 0 ? 0 : nk > .3 ? 3 : 1 + (nk > 0 ? 1 : 0), align: 'center' });
    // what was lost: an empty outline, hatched
    if (lk > 0) { const q = clamp(lk * 1.3); hatch(d, (g) => g.rect(x1, yT, K.bw, yL - yT), E2.crimson, { gap: 11, lw: 2.6, box: [x1, yT, K.bw, yL - yT], k: q, a: .9 }); e2Dash(d, [[x1, yL], [x1, yT], [x1 + K.bw, yT], [x1 + K.bw, yL]], { col: E2.crimson, lw: 3.4, k: q, dash: [11, 8] }); e2T(d, '$' + (100 - L), x1 + K.bw / 2, Math.min(K.base - 34, (yL + K.base) / 2), { size: 40, w: 600, a: clamp(lk * 3 - 1.6) }); }
    // what has to grow back, the same dollars again
    if (nk > .45) { const q = e2Out(clamp((nk - .45) * 2)), h = (yL - yT) * q; e2Paper(d, x2 + K.bw / 2, yL - h / 2, K.bw, h, { col: E2.pale, lift: 7 }, (g) => { if (L > 30) e2T(g, '+$' + L, 0, 0, { size: 40, w: 600, col: '#16337C', a: clamp(q * 2 - 1) }); }); d.save(); d.strokeStyle = E2.cobalt; d.lineWidth = 5; d.globalAlpha *= clamp(q * 2 - .6); d.beginPath(); d.moveTo(x2 - 4, yT); d.lineTo(x2 + K.bw + 4, yT); d.stroke(); d.restore(); if (L <= 30) e2T(d, '+$' + L, x2 + K.bw / 2, yT - 26, { size: 36, w: 600, col: '#16337C', a: clamp(q * 2 - 1) }); e2T(d, '$' + (100 - L), x2 + K.bw / 2, Math.min(K.base - 34, (yL + K.base) / 2), { size: 40, w: 600, a: clamp(nk * 2 - .4) }); }
    { const kk = e2Out(clamp((cs - i - .5) * 2)); if (kk > .6) e2T(d, '$100', x1 + K.bw / 2, K.base - 50 * K.u, { size: 40, w: 600, a: e2Seg(kk, .6, 1) * (1 - clamp(lk * 3)) }); }
    if (sd > 0 && side) e2T(d, side, cx, 738, { size: 42, w: 500, col: E2.soft, a: e2Seg(sd, i ? .45 : 0, i ? 1 : .55), rise: 12 });
  });
  // one line for all three
  if (ln > 0) inkLine(d, [[96, K.base], [1504, K.base]], { col: E2.ink, lw: 5, k: ln });
  // the sum for the middle card: lost, then left, then the figure
  const cx = 800, x1 = cx - 24 - K.bw, yT = K.base - 100 * K.u, yL = K.base - 80 * K.u;
  if (mk > 0) { const m1 = clamp(mk), m2 = clamp(mk - 1); markerLoop(d, x1 + K.bw / 2, (yT + yL) / 2 - 6, 92, 42, m1, { col: E2.crimson, lw: 6, seed: 2, a: 1 - clamp(mk - 2) }); if (m2 > 0) markerLoop(d, x1 + K.bw / 2, (yL + K.base) / 2 + 12, 62, 62, m2, { col: E2.ink, lw: 6, seed: 6, a: 1 - clamp(mk - 2) }); }
  if (sm > 0) { const tot = e2Run(d, [['20 ', { w: 700, col: E2.crimson }], ['LOST', { size: 42 }], ['  ÷  ', { w: 500 }], ['80 ', { w: 700 }], ['LEFT', { size: 42 }], ['  =  ', { w: 500 }], ['25%', { w: 700, col: E2.cobalt, size: 70 }]], 800, 812, { size: 62, w: 500, k: sm }); if (un > 0) e2Under(d, 800 + tot / 2 - 140, 800 + tot / 2 + 2, 858, un, { col: E2.cobalt, lw: 6 }); }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
