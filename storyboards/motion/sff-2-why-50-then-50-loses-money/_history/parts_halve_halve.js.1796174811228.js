// Square it, halve it (keyframe 4 #50): a fund's volatility row and its swing; sixteen by sixteen tiles of one per cent, 256;
// half of them slide off, 128; ÷ 100, 1.28 points a year. Then episode 1's three investments, each with the square of its
// swing on one base line, to scale: 0.3, 1.3, 20 points a year; eight times the side, sixty-four times the square.
const _HV = { bx: 196, by: 300, p: 24.5, base: 752, u: 6.0, cards: [[330, 'BOND FUND', '8% / yr', 8, '0.3', 524], [730, 'GLOBAL STOCKS', '16% / yr', 16, '1.3', 492], [1238, 'TECH · CRYPTO', '64% / yr', 64, '20', 268]] };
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
    if (swg > 0) { const X0 = 800, Y = 560, pts = [], n = 60; for (let i = 0; i <= n; i++) pts.push([X0 + i * 9, Y - (Math.sin(i * .55) * .7 + Math.sin(i * .23 + 1) * .5 + (hash(i, 61) - .5) * .7) * 62]); e2Dash(d, [[X0, Y], [X0 + 550, Y]], { k: clamp(swg * 2), lw: 2.6, dash: [9, 8], a: .7 }); inkLine(d, pts, { col: '#25221D', lw: 5.5, k: swg }); e2Dim(d, X0 + 592, Y, X0 + 592, Y - 78, '', { k: clamp(swg * 2 - .8), col: E2.cobalt, lw: 4, head: 15 }); e2Dim(d, X0 + 592, Y, X0 + 592, Y + 78, '', { k: clamp(swg * 2 - .8), col: E2.cobalt, lw: 4, head: 15 }); e2T(d, '±16%', X0 + 622, Y, { size: 46, w: 700, col: E2.cobalt, align: 'left', a: clamp(swg * 2 - 1) }); }
    // the tiles
    if (tl > 0) {
      const list = [], n = tl * 256, h2 = e2IO(hf);
      for (let i = 0; i < Math.ceil(n); i++) { const q = i % 16, r = Math.floor(i / 16), f = clamp(n - i), top = r >= 8, k = top ? e2IO(clamp(h2 * 1.5 - hash(i, 4) * .4)) : 0, vary = .5 + .5 * hash(i, 33); if (k >= 1) continue; list.push({ x: K.bx + (q + .5) * K.p - 760 * k, y: K.by + (15 - r + .5) * K.p - 40 * k, s: K.p - 2.4, h: 6, col: mixc('#C0505C', '#AE3443', vary), lift: (1 - f * f) * 22 + 34 * Math.sin(Math.PI * k) }); }
      e2Tiles(d, list, { pool: 'h' }); d = pdAbove(d, .5);
    }
    const bw = 16 * K.p;
    if (sides > 0 && hf < .4) { const q = 1 - clamp(hf * 3); e2Dim(d, K.bx, K.by - 40, K.bx + bw, K.by - 40, '16', { k: sides * q, size: 46, w: 700, col: E2.ink }); e2Dim(d, K.bx - 46, K.by + bw, K.bx - 46, K.by, '16', { k: sides * q, size: 46, w: 700, col: E2.ink }); }
    const lx = K.bx + bw / 2, ly = K.by + bw + 64;
    if (l256 > 0 && l128 < .5) e2T(d, '16 × 16 = 256', lx, ly, { size: 56, w: 700, a: l256 * (1 - clamp(l128 * 2)), rise: 12 });
    if (l128 > 0) e2Run(d, [['256 ÷ 2 = ', { w: 500 }], ['128', { w: 700 }]], lx, ly, { size: 56, a: clamp(l128 * 2 - 1), k: 2 });
    if (dv > 0) e2Run(d, [['128 ÷ 100 = ', { w: 500 }], ['1.28', { w: 700, col: E2.crimson, size: 76 }]], 1130, 712, { size: 58, k: 1 + clamp(dv * 2 - 1), a: clamp(dv * 3) });
    if (res > 0) { e2T(d, 'points a year', 1290, 792, { size: 46, w: 600, col: E2.crimson, a: res, rise: 12 }); e2Under(d, 1190, 1400, 830, clamp(res * 2 - 1), { col: E2.crimson, lw: 6 }); }
    c.restore();
  }
  // ── the three investments ──
  if (cs > 0 || ln > 0) {
    let d = c; K.cards.forEach(([cx, name, v, s, pts, cy], i) => { const k = e2Out(clamp(cs - i)); if (k > 0) sheet(c, cx, cy - 90 * (1 - k), 330, 156, { rot: [-.008, .006, -.004][i], lift: 12 + 30 * (1 - k), a: clamp((cs - i) * 3), kx: { col: KX.paper, stack: 1 } }, (g) => { e2T(g, name, 0, -34, { size: 37, w: 600, track: .5 }); e2T(g, v, 0, 30, { size: 62, w: 700 }); }); });
    d = pdAbove(c, .4);
    K.cards.forEach(([cx, name, v, s, pts, cy], i) => { const k = e2Out(clamp(sq - i)); if (k <= 0) return; const S = s * K.u * k; e2Paper(d, cx, K.base - S / 2, S, S, { col: '#F5E7DF', lift: 10, edge: .5 }, (g) => hatch(g, (z) => z.rect(-S / 2, -S / 2, S, S), E2.crimson, { gap: [5.5, 8, 14][i], lw: [1.6, 2.4, 3.6][i], box: [-S / 2, -S / 2, S, S], edge: [3, 5, 10][i] })); });
    const f = pdAbove(d, .4);
    if (ln > 0) inkLine(f, [[110, K.base + 3], [1500, K.base + 3]], { col: E2.ink, lw: 5, k: ln });
    K.cards.forEach(([cx, name, v, s, pts], i) => { const k = clamp(lb - i); if (k <= 0) return; e2Run(f, [[pts, { w: 700, size: i === 2 ? 70 : 58, col: E2.crimson }], [i === 0 ? ' points' : ' points', { w: 500, col: E2.crimson, size: 40 }]], cx, K.base + 58, { size: 50, a: clamp(k * 2), k: 2 }); e2T(f, 'a year', cx, K.base + 108, { size: 34, w: 500, col: E2.soft, a: clamp(k * 2 - .8) }); });
    // eight times the side, sixty-four times the square
    const S = 64 * K.u, s8 = 8 * K.u, L = 1238 - S / 2, T0 = K.base - S;
    if (x8 > 0) { for (let i = 0; i < 8; i++) { const k = clamp(x8 * 9 - i); if (k <= 0) continue; marker(f, [[L + i * s8 + 3, K.base - 8], [L + (i + 1) * s8 - 3, K.base - 8]], { col: E2.ink, lw: 9, k, seed: i + 2 }); } e2T(f, '8 ×', L + S + 58, K.base - 30, { size: 58, w: 700, a: clamp(x8 * 2 - 1) }); }
    if (x64 > 0) { for (let i = 0; i < 64; i++) { const k = i === 0 ? clamp(x64 * 6) : clamp((x64 - .17) * 90 - (i - 1)); if (k <= 0) continue; const q = i % 8, r = Math.floor(i / 8), e = e2Out(k), fl = i === 0 ? e2IO(k) : 1, bx = K.cards[0][0], hx = L + (q + .5) * s8, hy = K.base - (r + .5) * s8; e2Paper(f, i === 0 ? lerp(bx, hx, fl) : hx, i === 0 ? lerp(K.base - s8 / 2, hy, fl) - 120 * Math.sin(Math.PI * fl) : hy - 16 * (1 - e), s8 - 3, s8 - 3, { col: '#E7C6BF', lift: i === 0 ? 4 + 60 * Math.sin(Math.PI * fl) : 3 + 12 * (1 - e), a: i === 0 ? 1 : clamp(k * 3), edge: .7, fibre: .5 }, (g) => hatch(g, (z) => z.rect(-s8 / 2, -s8 / 2, s8, s8), E2.crimson, { gap: 6, lw: 1.5, box: [-s8 / 2, -s8 / 2, s8, s8], edge: 2.4 })); } e2T(pdAbove(f, .3), '64 ×', L + S + 78, T0 + S * .4, { size: 74, w: 700, col: E2.crimson, a: e2Seg(x64, .55, .9) }); }
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
