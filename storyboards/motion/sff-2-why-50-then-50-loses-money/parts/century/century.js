// Ninety-eight real years (keyframe 4 #49): the S&P 500's yearly returns with dividends as 98 strips along one line, up years
// in warm stone, the 26 down years hanging in crimson; the average across them, a pane of glass one standard deviation
// either side, and the rule's sum. Then the same years multiplied: one path on a scale of equal multiples, its growth beside
// the rule's. Then, on a torn black sheet in plain dollars, the average's $5.9 million lit, the real $1.16 million in ivory,
// and the void between them.
const _CY = { x0: 252, dx: 11.7, w: 8.6, y0: 440, u: 5.1, L: 98, py: 650, pu: 44 };
const _cyX = (i) => _CY.x0 + i * _CY.dx;
const _CY_M = (() => { const out = [100]; E2_SP.forEach(r => out.push(out[out.length - 1] * (1 + r / 100))); return out; })();
const _cyP = (v) => _CY.py - Math.log(v / 100) * _CY.pu;
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return; const K = _CY;
  const hd = clamp(ch.head === undefined ? 1 : ch.head), lay = ch.lay || 0, tg = ch.tags || 0, av = clamp(ch.avg || 0), gl = clamp(ch.glass || 0), bd = clamp(ch.band || 0), bel = clamp(ch.bell || 0), typ = clamp(ch.typical || 0), sq = clamp(ch.square || 0), hf = clamp(ch.half || 0), rl = ch.rule || 0, fold = clamp(ch.fold || 0), ac = clamp(ch.actual || 0), tick = clamp(ch.tick || 0), wl = clamp(ch.wline || 0), wg = clamp(ch.wedge || 0), e1 = clamp(ch.end1 || 0), e2 = clamp(ch.end2 || 0), bars = clamp(ch.bars || 0), ate = clamp(ch.ate || 0), small = clamp(ch.small || 0), lo = clamp(ch.loop19 || 0), low = clamp(ch.low === undefined ? 1 : ch.low);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  e2Head(c, 'S&P 500 · 1928–2025 · DIVIDENDS INCLUDED', hd, { y: 80, size: 54 });
  // the strips
  const out = e2IO(clamp(fold * 1.15)), up = [], dn = [];
  if (out < 1) for (let i = 0; i < 98; i++) { const k = e2Out(clamp((lay - i) / 3)); if (k <= 0) continue; const r = E2_SP[i], fd = e2Out(clamp(fold * 1.6 * 98 / 98 - i * .0035)), inB = Math.abs(r - 11.86) <= 19.3, f = Math.max(typ * (inB ? 0 : .72), 0), h = Math.abs(r) * K.u * k * (1 - fd); if (h < .6) continue; if (r >= 0) up.push({ x: _cyX(i), w: K.w, y0: K.y0 - h, y1: K.y0, col: e2Stone(i), fade: f }); else dn.push({ x: _cyX(i), w: K.w, y0: K.y0 + 1, y1: K.y0 + 1 + h, col: E2.red, fade: f }); }
  if (up.length) e2Strips(c, up, { thick: 6, gap: 2 }); if (dn.length) e2Strips(c, dn, { thick: 6, gap: 2 });
  let d = pdAbove(c, .5); const q = 1 - out;
  if (lay > 0 && q > 0) { inkLine(d, [[K.x0 - 12, K.y0], [_cyX(97) + 22, K.y0]], { col: E2.ink, lw: 3.4, k: clamp(lay / 60), a: q }); }
  if (lay > 8 || fold > 0) for (let y = 1930; y <= 2020; y += 10) { const k = clamp((lay - (y - 1928)) / 6); e2T(d, String(y), _cyX(y - 1928) + K.w / 2, lerp(738, 692, out), { size: 30, w: 500, col: E2.soft, a: k }); }
  // years named as they pass: torn clippings of newsprint (episode 1's own newspaper; the creator's review 2026-12-02)
  [[1931, '−43.8%', 1, 395, 826, -.03, 3], [1933, '+50.0%', 0, 236, 214, .028, 8], [2008, '−36.6%', 1, 1165, 822, .022, 5]].forEach(([y, v, down, cx, cy, rot, seed], i) => { const k = clamp(tg - i) * q, gone = e2IO(clamp(ch.tagsOut || 0)); if (k <= 0 || gone >= 1) return; const e = e2Out(k); sheet(d, cx + (cx < 800 ? -560 : 560) * gone, cy + 90 * (1 - e), 320, 148, { rot: rot + .05 * (1 - e) * Math.sign(rot), lift: 12 + 26 * (1 - e), a: clamp(k * 4) * (1 - gone), kx: { torn: 'lrtb', newsprint: 1, col: '#EFE6D2' } }, (g) => { g.fillStyle = 'rgba(40,34,26,.75)'; g.fillRect(-142, -58, 284, 2.2); e2Run(g, [[y + ': ', { col: '#1C1A18' }], [v, { col: down ? E2.red : E2.blue }]], 0, -24, { size: 42, w: 700, font: 'serif' }); g.fillStyle = 'rgba(40,34,26,.6)'; g.fillRect(-142, 4, 284, 1.2); kxPrint(g, -142, 16, 284, 46, 2, seed, 12); }); });
  // the average, and a pane of glass one standard deviation either side of it
  const ya = K.y0 - 11.86 * K.u, sd = 19.3 * K.u;
  if (av > 0 && q > 0) { e2T(d, 'AVERAGE', K.x0 - 24, ya - 22, { size: 34, w: 600, col: E2.cobalt, align: 'right', a: clamp(av * 2) * q }); e2T(d, '+11.9%', K.x0 - 24, ya + 22, { size: 42, w: 700, col: E2.cobalt, align: 'right', a: clamp(av * 2 - .5) * q }); inkLine(d, [[K.x0 - 12, ya], [_cyX(97) + 22, ya]], { col: E2.cobalt, lw: 6, k: av, a: q }); }
  let g2 = d; if (gl > 0 && q > .02) g2 = pane(d, 826, ya, 1180, sd * 2 + 20, { a: clamp(gl * 2.5) * q, lift: 80 * (1 - e2Out(gl)), milk: .04, thick: 11 });
  if (bd > 0 && q > 0) { marker(pdAbove(d, .3), [[K.x0 - 14, ya - sd], [_cyX(97) + 24, ya - sd]], { col: E2.cobalt, lw: 6, k: bd, a: q, seed: 3 }); marker(pdAbove(d, .3), [[K.x0 - 14, ya + sd], [_cyX(97) + 24, ya + sd]], { col: E2.cobalt, lw: 6, k: bd, a: q, seed: 8 }); const ta = clamp(bd * 2 - .8) * q; if (ta > 0) e2Slip(pdAbove(g2, .3), _cyX(97) - 252, ya - sd - 2, 500, 54, { a: ta, lift: 8, rot: -.006 }, (g) => e2T(g, 'STANDARD DEVIATION  19.3%', 0, 2, { size: 33, w: 600, col: E2.cobalt })); }
  { const lz = clamp(ch.lens || 0), lo2 = e2IO(clamp(ch.lensOut || 0)); if (lz > 0 && q > 0 && lo2 < 1) { const drop = 1 - e2Out(lz); const LX = _cyX(80) + K.w / 2 + 300 * lo2, LY = ya + sd + 8, h2 = pdAbove(d, .5); lens(h2, LX, LY, 104, null, { lift: 40 * drop + 40 * lo2, a: clamp(lz * 2.5) * (1 - lo2) * q, m: 1.85 }); } }
  if (bel > 0 && q > 0) { const X = _cyX(97) + 44, pts = []; for (let z = -2.6; z <= 2.6; z += .1) pts.push([X + 118 * Math.exp(-z * z / 2), ya - z * sd]); const f = pdAbove(g2, .3); inkLine(f, pts, { col: E2.cobalt, lw: 5, k: bel, a: q }); e2Dim(f, X + 34, ya, X + 34, ya - sd, '', { k: clamp(bel * 2 - 1), col: E2.cobalt, lw: 3.4, head: 12 }); }
  // square it, halve it, take it off
  d = pdAbove(g2, .4);
  if (low > 0) {
    if (sq > 0 && out < 1) { const e = e2Out(sq); e2Slip(d, 362, 822 + 60 * (1 - e), 512, 100, { a: clamp(sq * 3) * q, lift: 9, rot: -.01 }, (g) => e2Run(g, [['19.3²', { w: 700 }], [' ÷ 2', { w: 600 }], [' ÷ 100', { w: 600 }], [' = ', { w: 600 }], ['1.9', { w: 700, col: E2.crimson }]], 0, 3, { size: 52, k: 1 + hf * 4 })); }
    const cards = clamp(rl); if (cards > 0) { const k = e2Out(cards), off = 260 * e2IO(clamp(ch.cardsOut || 0)); sheet(d, 872, 822 + 120 * (1 - k) + off, 500, 128, { rot: -.008, lift: 11, a: clamp(rl * 3), kx: { col: KX.paper } }, (g) => { e2T(g, 'RULE', -222, -2, { size: 34, w: 700, align: 'left', col: E2.soft }); e2Run(g, [['11.9 − 1.9 = ', { w: 500 }], ['10.0%', { w: 700, col: E2.cobalt }]], 56, 2, { size: 44, k: 1 + clamp(rl - .8) * 2 }); }); if (tick > 0) e2Check(d, 872 + 214, 822 - 54 + off, 34, tick); }
    if (ac > 0) { const k = e2Out(ac), off = 260 * e2IO(clamp(ch.cardsOut || 0)); sheet(d, 1318, 822 + 120 * (1 - k) + off, 350, 128, { rot: .012, lift: 11, a: clamp(ac * 3), kx: { col: KX.paper } }, (g) => { e2T(g, 'ACTUAL', -146, -2, { size: 34, w: 700, align: 'left', col: E2.soft }); e2T(g, '10.0%', 88, 2, { size: 48, w: 700 }); }); if (tick > 0) e2Check(d, 1318 + 142, 822 - 54 + off, 34, clamp(tick * 2 - 1)); }
    if (lo > 0) markerLoop(d, 888, 824 + 260 * e2IO(clamp(ch.cardsOut || 0)), 46, 34, lo, { col: E2.crimson, lw: 6, seed: 4, a: 1 - clamp((ch.cardsOut || 0) * 2) });
  }
  // the years multiplied: one path, and the average's own line above it
  if (fold > 0) {
    e2T(d, '$100', K.x0 - 24, K.py, { size: 40, w: 600, align: 'right', a: clamp(fold * 2) });
    const yrs = clamp(fold * 1.05) * 98, pts = _CY_M.map((v, i) => [_cyX(i), _cyP(v)]);
    if (wg > 0) hatch(d, (g) => { g.moveTo(pts[0][0], pts[0][1]); g.lineTo(_cyX(98), _cyP(100 * Math.pow(1.1186, 98))); for (let i = 98; i >= 0; i--) g.lineTo(pts[i][0], Math.max(pts[i][1], _cyP(100 * Math.pow(1.1186, i)))); g.closePath(); }, E2.crimson, { gap: 12, lw: 2.5, box: [K.x0, 120, 1200, 560], k: wg, a: .8 });
    inkLine(d, pts, { col: '#2B2824', lw: 6.5, k: yrs / 98 });
    if (wl > 0) inkLine(d, [[_cyX(0), K.py], [_cyX(98), _cyP(100 * Math.pow(1.1186, 98))]], { col: E2.cobalt, lw: 7, k: wl });
    if (yrs > 0 && yrs < 97.5) e2T(d, String(1928 + Math.floor(yrs)), _cyX(yrs) + 14, pts[Math.floor(yrs)][1] - 44, { size: 42, w: 700 });
    const yE = _cyP(_CY_M[98]), yW = _cyP(100 * Math.pow(1.1186, 98));
    if (e1 > 0) e2T(d, '$5.9 million', _cyX(98) - 150, yW + 6, { size: 50, w: 700, col: E2.cobalt, align: 'right', a: e1 });
    if (e2 > 0) { e2T(d, '$1.16 million', _cyX(98) + 8, yE + 186, { size: 50, w: 700, align: 'right', a: e2 }); handArrow(d, _cyX(98) - 20, yE + 154, _cyX(98) - 2, yE + 22, clamp(e2 * 1.5 - .4), { col: E2.ink, lw: 4, bend: .06, head: 16 }); }
  }
  // what it cost: the big sum cut in five
  if (bars > 0) {
    const X = 252, Y1 = 742, Y2 = 816, wT = 1140, k = e2Out(bars), s = wT / 5, off = e2IO(clamp(ate * 1.2));
    e2T(d, '$5.9M', X - 20, Y1 + 24, { size: 42, w: 700, align: 'right', a: clamp(bars * 2) }); e2T(d, '$1.16M', X - 20, Y2 + 24, { size: 42, w: 700, align: 'right', a: clamp(bars * 2 - .8) });
    for (let i = 0; i < 5; i++) { const w = Math.max(0, Math.min(s - 4, wT * k - i * s)); if (w < 2) continue; const red = i > 0 ? e2Out(clamp(ate * 3 - i * .35)) : 0; e2Paper(d, X + i * s + w / 2 + (i > 0 ? 26 * off : 0), Y1 + 24 + (i > 0 ? -10 * off : 0), w, 48, { col: mixc('#BBA486', '#F7F1E2', red), lift: 7 + (i > 0 ? 12 * off : 0), rot: i > 0 ? .006 * i * off : 0 }, (g, ww) => { if (red > 0) hatch(g, (z) => z.rect(-ww / 2, -24, ww, 48), E2.crimson, { gap: 10, lw: 2.4, box: [-ww / 2, -24, ww, 48], a: red, edge: 4 }); }); }
    if (bars > .4) e2Paper(d, X + s * .985 / 2 * e2Out(e2Seg(bars, .4, 1)), Y2 + 24, s * .985 * e2Out(e2Seg(bars, .4, 1)), 48, { col: '#BBA486', lift: 7 });
    if (ate > .5) { brace(d, X + s + 26, X + wT + 22, Y1 + 60, { col: E2.crimson, lw: 4.5, h: 12, k: e2Out(e2Seg(ate, .5, 1)), a: e2Seg(ate, .5, .8) }); e2T(d, 'volatility drag', X + s + 26 + (wT - s) / 2, Y1 + 112, { size: 44, w: 700, col: E2.crimson, a: e2Seg(ate, .65, 1) }); }
  }
  if (small > 0) e2T(d, 'no costs, taxes or inflation · data: Damodaran, NYU Stern', K.x0, 132, { size: 26, w: 400, col: E2.soft, align: 'left', a: small });
  // on a black sheet, in plain dollars: the average's $5.9 million lit, the real $1.16 million in ivory, the void between them
  const nt = clamp(ch.night || 0);
  if (nt > 0) {
    const e = e2Out(nt), oy = -1060 * (1 - e), X0 = 150, X1 = 1180, Yb = 772 + oy, Yt = 150 + oy, xs = (t) => X0 + t / 98 * (X1 - X0), ys = (v) => Yb - v / 6e6 * (Yb - Yt);
    sheet(d, 960, 456 + oy, 2040, 940, { lift: 16, rot: .004, kx: { torn: 'lrtb', dark: 1 } }, () => {});
    const f = pdAbove(d, .4), ac = clamp(ch.avgC || 0), rc = clamp(ch.realC || 0), vd = clamp(ch.voidK || 0), A = [], R = [];
    for (let t = 0; t <= 98; t++) { A.push([xs(t), ys(100 * Math.pow(1.1186, t))]); R.push([xs(t), ys(_CY_M[t])]); }
    f.save(); f.globalAlpha *= clamp(nt * 2 - .8); f.strokeStyle = 'rgba(239,230,210,.75)'; f.lineWidth = 3; f.beginPath(); f.moveTo(X0, Yb); f.lineTo(X1 + 20, Yb); f.stroke(); f.restore();
    [1, 3, 5].forEach((m) => { const yy = ys(m * 1e6); e2Dash(f, [[X0, yy], [X1, yy]], { k: clamp(nt * 2 - 1), lw: 1.6, dash: [8, 10], a: .3, col: '#D6C6A6' }); e2T(f, '$' + m + 'M', X0 - 18, yy, { size: 30, w: 500, col: '#D6C6A6', align: 'right', a: clamp(nt * 2 - 1) }); });
    for (let y = 1930; y <= 2020; y += 10) e2T(f, String(y), xs(y - 1928), Yb + 30, { size: 28, w: 500, col: '#D6C6A6', a: clamp(nt * 2 - 1) });
    e2T(f, '$100', X0 - 18, Yb, { size: 34, w: 600, col: '#EFE6D2', align: 'right', a: clamp(nt * 2 - 1) });
    if (vd > 0) hatch(f, (g) => { g.moveTo(A[0][0], A[0][1]); for (const p of A) g.lineTo(p[0], p[1]); for (let i = 98; i >= 0; i--) g.lineTo(R[i][0], R[i][1]); g.closePath(); }, DESK.crimsonLit, { gap: 13, lw: 3, box: [X0, Yt - 30, X1 - X0 + 10, Yb - Yt + 40], a: .95 * e2Out(vd) });
    if (ac > 0) glowLine(f, A, { col: E2.pale, core: '#EFE6D2', lw: 6, k: ac, glow: 16 });
    if (rc > 0) glowLine(f, R, { col: '#EFE6D2', core: '#F8F5EC', lw: 5, k: rc, glow: 9 });
    const cx2 = xs(98) + 34;
    if (ac > .9) e2T(f, '$5.9 million', cx2, ys(5.9e6), { size: 48, w: 700, col: E2.pale, align: 'left', a: e2Seg(ac, .9, 1) });
    if (rc > .9) e2T(f, '$1.16 million', cx2, ys(1.16e6), { size: 46, w: 700, col: '#EFE6D2', align: 'left', a: e2Seg(rc, .9, 1) });
    if (vd > .3) { const y0 = ys(5.9e6) + 34, y1 = ys(1.16e6) - 34, kb = e2Out(e2Seg(vd, .3, .8)); f.save(); f.translate(cx2 + 6, (y0 + y1) / 2); f.rotate(-Math.PI / 2); brace(f, -(y1 - y0) / 2, (y1 - y0) / 2, 0, { col: DESK.crimsonLit, lw: 4.5, h: 14, down: true, k: kb }); f.restore(); e2T(f, '$4.7 million', cx2 + 52, (y0 + y1) / 2, { size: 54, w: 700, col: DESK.crimsonLit, align: 'left', a: e2Seg(vd, .45, .9) }); }
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
