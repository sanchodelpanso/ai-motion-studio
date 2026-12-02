// The Nasdaq's five years as money (keyframe 6 #3): six warm stone strips on a wooden rule of years, each grown from the one
// before: $100, $186, $113, $89, $61, $91. Over them a slip that adds the five returns and divides by five; under the rule
// a slip that multiplies them. Then all but the $61 strip sink, and the last year's +50% lands on it: $30.
const _FY = { base: 610, u: 2.12, x0: 250, dx: 196, w: 132, ry: 613 };
const _fyX = (i) => _FY.x0 + i * _FY.dx;
const _FY_F = ['1.856', '0.607', '0.789', '0.685', '1.500'];
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return; const K = _FY, gr = ch.grow || 0, sk = clamp(ch.sink || 0), rt = ch.rets || 0, av = ch.avg || 0, ml = ch.mult || 0, d1 = clamp(ch.hundred || 0), pc = clamp(ch.piece || 0), rg = clamp(ch.ring || 0), rl = clamp(ch.rule === undefined ? 1 : ch.rule);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  if (rl > 0) { e2Rule(c, 120, K.ry, 1400, 122, { key: 'years', paint: (q, w, h) => { for (let m = -6; m <= 66; m++) { const px = _fyX(0) + K.w / 2 - 120 + m * K.dx / 12; if (px < 8 || px > w - 8) continue; e2Tick(q, px, m % 12 === 0 ? 40 : m % 6 === 0 ? 28 : 18, m % 12 === 0 ? 2.8 : 1.5); } for (let i = 0; i < 6; i++) e2Fig(q, 'end of ' + (1998 + i), _fyX(i) + K.w / 2 - 120, h * .64, 31, { w: 500 }); } }); c = pdAbove(c, .4); }
  // the strips: each starts as high as the one before and grows (or falls) to its own
  const val = (i) => { const k = clamp(gr - i); if (k <= 0) return 0; if (i === 0) return 100 * e2Out(k); return lerp(E2_NQY[i - 1], E2_NQY[i], e2IO(clamp(k * 1.4 - .2))); };
  const st = []; for (let i = 0; i < 6; i++) { const v = val(i); if (v <= 0) continue; const pulse = ml > 0 && ml < 5.6 ? Math.max(0, 1 - Math.abs(ml - i) * 2.2) : 0; st.push({ x: _fyX(i), w: K.w, y0: K.base - v * K.u, y1: K.base, col: mixc(e2Stone(i + 3), '#E2CFA8', pulse * .5), fade: i === 4 ? 0 : sk }); }
  if (st.length) e2Strips(c, st, { thick: 10 });
  const d = pdAbove(c, .5);
  for (let i = 0; i < 6; i++) { const v = val(i), k = clamp((gr - i - .5) * 2); if (k <= 0) continue; e2T(d, '$' + Math.round(v), _fyX(i) + K.w / 2, K.base - 38, { size: 46, w: 700, col: i === 5 || i === 0 ? E2.ink : E2.ink, a: k * (i === 4 ? 1 : 1 - sk * .72) }); }
  // from strip to strip: the year's return, then its factor
  for (let i = 0; i < 5; i++) {
    const r = clamp(rt - i), f = clamp(ml - i), X = (_fyX(i) + K.w / 2 + _fyX(i + 1) + K.w / 2) / 2, top = K.base - Math.max(E2_NQY[i], E2_NQY[i + 1]) * K.u, Y = Math.max(190, top - 34), pos = E2_NQR[i] > 0;
    const fa = 1 - clamp(sk * 1.6); if (r > 0 && f <= 0) e2T(d, (pos ? '+' : '−') + Math.abs(E2_NQR[i]).toFixed(1) + '%', X, Y, { size: 42, w: 600, col: pos ? E2.cobalt : E2.crimson, a: r * fa, rise: 14 });
    if (f > 0) e2T(d, '× ' + _FY_F[i], X, Y, { size: 42, w: 600, col: pos ? E2.cobalt : E2.crimson, a: f * fa, rise: 8 });
  }
  // the average of the returns, on its slip
  if (av > 0 && sk < 1) { const k = e2Out(clamp(av * 2)) * (1 - e2IO(sk) * 1.6); e2Slip(d, 586, 92 - 90 * (1 - k), 760, 98, { rot: -.004, a: clamp(av * 4) }, (g) => e2Run(g, [['85.6 − 39.3 − 21.1 − 31.5 + 50.0 = ', {}], ['43.7', { w: 700 }]], 0, 2, { size: 40, w: 500, k: 1 + clamp(av * 4 - 1) })); const k2 = e2Out(clamp((av - .5) * 2.4)) * (1 - e2IO(sk) * 1.6); if (av > .5) e2Slip(d, 1216 + 60 * (1 - k2), 94 - 20 * (1 - k2), 440, 98, { rot: .006, a: clamp((av - .5) * 5) }, (g) => e2Run(g, [['43.7', { w: 700 }], [' ÷ 5 = ', { w: 500 }], ['+8.7%', { w: 700, col: E2.cobalt, size: 52 }]], 0, 2, { size: 42, w: 500, k: clamp((av - .5) * 4) + clamp((av - .7) * 4) + clamp((av - 1.1) * 2) })); }
  // the product, on its slip
  if (ml > 0 && sk < 1) { const k = e2Out(clamp(ml * 2)) * (1 - e2IO(sk) * 1.8); e2Slip(d, 800, 812 + 110 * (1 - k), 1120, 98, { rot: .003, a: clamp(ml * 4) }, (g) => e2Run(g, [..._FY_F.flatMap((f, i) => [[(i ? '  ×  ' : '') + f, { col: E2_NQR[i] > 0 ? E2.cobalt : E2.crimson }]]), ['  ≈  ', { w: 500 }], ['0.91', { w: 700, size: 54, col: E2.ink }]], 0, 2, { size: 43, w: 600, k: ml })); }
  // a full 50%, of sixty-one dollars
  if (d1 > 0) { e2Dash(d, [[_fyX(0) - 70, K.base - 100 * K.u], [_fyX(5) + K.w + 40, K.base - 100 * K.u]], { col: E2.ink, lw: 3.2, k: d1, dash: [14, 10] }); e2T(d, '$100', _fyX(5) + K.w + 60, K.base - 100 * K.u, { size: 44, w: 600, align: 'left', a: clamp(d1 * 2 - 1) }); }
  if (rg > 0) markerLoop(d, _fyX(4) + K.w / 2, K.base - 38, 82, 44, rg, { col: E2.ink, lw: 6, seed: 8 });
  if (pc > 0) { const k = e2Out(pc), h = 30.46 * K.u, yy = K.base - 60.91 * K.u - h / 2 - 170 * (1 - k); e2Paper(d, _fyX(4) + K.w / 2, yy, K.w, h, { col: E2.pale, lift: 8 + 40 * (1 - k), a: clamp(pc * 3) }, (g) => e2T(g, '+$30', 0, 2, { size: 44, w: 700, col: '#1E3C7C' })); }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
