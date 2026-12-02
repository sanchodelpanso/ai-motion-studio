// The swing, squared (keyframe 2 #2): three dollars of ruled paper on one line, each short of a corner as wide as its swing:
// ±10% 1%, ±20% 4%, ±50% 25%. Four of the first hole fill the second. At the third an up and a down of one length cancel,
// and the hole stays: its two sides are the swing.
const _SW = { s: 380, yb: 752, xs: [[118, 10, '1%'], [610, 20, '4%'], [1102, 50, '25%']] };
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return; const K = _SW, s = K.s, YB = K.yb, YT = YB - s;
  const hd = clamp(ch.head || 0), sq = ch.squares || 0, hl = ch.holes || 0, lb = ch.labels || 0, fr = ch.four || 0, tx = clamp(ch.text || 0), up = clamp(ch.up || 0), dn = clamp(ch.down || 0), mt = clamp(ch.meet || 0), sd = ch.sides || 0, ln = clamp(ch.line || 0), dbl = clamp(ch.double || 0);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  e2Head(c, 'THE SWING, SQUARED', hd, { y: 150, size: 80 });
  K.xs.forEach(([x0, v, pc], i) => {
    const k = e2Out(clamp(sq - i)); if (k <= 0) return; const hole = s * v / 100 * e2IO(clamp(hl - i));
    e2Money(c, x0, YB + 60 * (1 - k), s, s, s, { lift: 10 + 40 * (1 - k), a: clamp((sq - i) * 2), path: (g, w, h) => { g.moveTo(-w / 2, -h / 2); g.lineTo(w / 2 - hole, -h / 2); g.lineTo(w / 2 - hole, -h / 2 + hole); g.lineTo(w / 2, -h / 2 + hole); g.lineTo(w / 2, h / 2); g.lineTo(-w / 2, h / 2); g.closePath(); } });
  });
  // what is missing from each
  K.xs.forEach(([x0, v, pc], i) => {
    const q = clamp(hl - i), h = s * v / 100; if (q <= 0) return; const hx = x0 + s - h; hatch(c, (g) => g.rect(hx, YT, h, h), E2.crimson, { gap: [6, 8, 13][i], lw: [1.6, 2.2, 3.2][i], box: [hx, YT, h, h], k: clamp(q * 1.4 - .4), edge: [2.4, 3, 4.5][i] });
    const l = clamp(lb - i); if (l > 0) e2Run(c, [['±' + v + '%', { w: 600 }], ['   ', {}], [pc, { w: 700, col: E2.crimson, size: 58 }]], x0 + s / 2, YB + 66, { size: 52, k: 1 + clamp(l * 2 - .8) * 2, a: clamp(l * 2) });
  });
  if (ln > 0) inkLine(c, [[70, YB + 3], [1530, YB + 3]], { col: E2.ink, lw: 5, k: ln });
  let d = pdAbove(c, .6);
  // the small side, doubled
  if (dbl > 0 && fr < 3.9) { const x1 = K.xs[0][0] + s, x2 = K.xs[1][0] + s; e2Dim(d, x1 - 38, YT - 24, x1, YT - 24, '', { k: clamp(dbl * 2), col: E2.crimson, lw: 2.2, head: 8 }); e2T(d, '10', x1 - 19, YT - 50, { size: 30, w: 600, col: E2.crimson, a: clamp(dbl * 2 - .4) }); e2Dim(d, x2 - 76, YT - 24, x2, YT - 24, '', { k: clamp(dbl * 2 - .7), col: E2.crimson, lw: 2.4, head: 9 }); e2T(d, '20', x2 - 38, YT - 50, { size: 30, w: 600, col: E2.crimson, a: clamp(dbl * 2 - 1) }); }
  // four of the small holes travel over and fill the second
  for (let i = 0; i < 4; i++) { const k = clamp(fr - i); if (k <= 0) continue; const e = e2IO(k), hx = K.xs[0][0] + s - 19, hy = YT + 19, tx1 = K.xs[1][0] + s - 76 + 19 + (i % 2) * 38, ty1 = YT + 19 + Math.floor(i / 2) * 38; e2Paper(d, lerp(hx, tx1, e), lerp(hy, ty1, e) - 90 * Math.sin(Math.PI * e), 36.5, 36.5, { col: '#E9D9D2', lift: 4 + 30 * Math.sin(Math.PI * e), edge: .6, rot: .5 * Math.sin(Math.PI * e) * (i % 2 ? 1 : -1) }, (g) => hatch(g, (q) => q.rect(-18, -18, 36, 36), E2.crimson, { gap: 6, lw: 1.7, box: [-18, -18, 36, 36], edge: 3 })); }
  if (tx > 0) e2T(d, '4 × 1% = 4%', 742, YT + 130, { size: 44, w: 600, col: E2.cobalt, a: tx, rise: 12 });
  // an up and a down of one length; they cancel, and the corner is still gone
  if (up > 0 || dn > 0) {
    const x3 = K.xs[2][0], mid = YT + s / 2, m = e2IO(mt), ax = x3 + 60, bx = x3 + 140, go = 1 - e2Seg(mt, .72, 1), L = s / 2;
    if (go > 0) { if (up > 0) e2PArrow(d, lerp(ax, (ax + bx) / 2, m), mid, lerp(ax, (ax + bx) / 2, m), mid - L * e2Out(up) * (1 - m * .82), { col: E2.pale, hw: 30, a: clamp(up * 3) * go, lift: 10 }); if (dn > 0) e2PArrow(d, lerp(bx, (ax + bx) / 2, m), mid, lerp(bx, (ax + bx) / 2, m), mid + L * e2Out(dn) * (1 - m * .82), { col: E2.red, hw: 30, a: clamp(dn * 3) * go, lift: 10 }); }
    if (mt > .7) { d.save(); d.globalAlpha *= e2Seg(mt, .7, .9) * .9; d.strokeStyle = E2.ink; d.lineWidth = 5; d.lineCap = 'round'; d.beginPath(); d.moveTo(x3 + 70, mid); d.lineTo(x3 + 130, mid); d.stroke(); d.restore(); e2T(d, '0', x3 + 166, mid, { size: 48, w: 700, a: e2Seg(mt, .8, 1) }); }
  }
  // its two sides are the swing
  if (sd > 0) { const x1 = K.xs[2][0] + s, h = s / 2; marker(d, [[x1 - h, YT - 3], [x1, YT - 3]], { col: E2.crimson, lw: 11, k: clamp(sd), seed: 3 }); hand(d, 'swing', x1 - h / 2, YT - 24, { size: 66, col: E2.crimson, align: 'center', k: clamp(sd * 1.6 - .5) }); marker(d, [[x1 + 3, YT], [x1 + 3, YT + h]], { col: E2.crimson, lw: 11, k: clamp(sd - 1), seed: 5 }); d.save(); d.translate(x1 + 34, YT + h / 2); d.rotate(Math.PI / 2); hand(d, 'swing', 0, 0, { size: 66, col: E2.crimson, align: 'center', k: clamp((sd - 1) * 1.6 - .5) }); d.restore(); }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
