// One day (SC 02). First a ruled card: A up 2%, B down 1%, each cut in half, the halves carried to the mix's place, where
// the red half takes its bite: +½%. Three slips under it, 10% a year each, on one dashed cobalt average. Then the two
// stocks as two coins, a paper square under each. Then four day cards: both up, both down, and the two days they
// disagree, where the two halves fold flat.
const _OD = { cy: 420, base: 500, u: 110, ax: 470, bx: 690, mx: 1010, bw: 150, cx: [236, 612, 988, 1364], cyd: 470 };
const _OD_DAYS = [[1, 1], [0, 0], [1, 0], [0, 1]];
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return; const K = _OD;
  const cd = clamp(ch.card === undefined ? 1 : ch.card), upA = clamp(ch.upA || 0), dnB = clamp(ch.dnB || 0), cut = clamp(ch.cut || 0), mA = clamp(ch.moveA || 0), mB = clamp(ch.moveB || 0), net = clamp(ch.net || 0), lr = clamp(ch.loopR || 0), sl = ch.slips || 0, av = clamp(ch.avg || 0);
  const cn = clamp(ch.coins || 0), ts = clamp(ch.toss || 0), sqA = clamp(ch.sqA || 0), sqB = clamp(ch.sqB || 0), cOut = clamp(ch.coinsOut || 0);
  const cards = ch.cards || 0, mU = clamp(ch.mixU || 0), mD = clamp(ch.mixD || 0), mX = clamp(ch.mixX || 0), fold = clamp(ch.fold || 0), zero = clamp(ch.zero || 0), pulse = clamp(ch.pulse || 0), lp = clamp(ch.loop0 || 0), brc = clamp(ch.brace || 0), dimA = clamp(ch.dimAgree || 0);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  // ── one day on a ruled card ──
  if (cd > 0) {
    c.save(); c.translate(-1750 * e2IO(1 - cd), 0); const B = K.base;
    sheet(c, 800, K.cy, 1160, 700, { lift: 15, kx: { col: KX.paper, stack: 1 } }, (g) => { g.translate(-800, -K.cy); g.strokeStyle = 'rgba(120,110,88,.3)'; g.lineWidth = 1.6; g.beginPath(); for (let i = -6; i <= 4; i++) { if (i === 0) continue; const yy = B + i * 55; g.moveTo(300, yy + .5); g.lineTo(1300, yy + .5); } g.stroke(); });
    inkLine(c, [[300, B], [1300, B]], { col: E2.ink, lw: 4.5 }); e2T(c, '0', 278, B, { size: 38, w: 600, align: 'right' });
    const hA = 2 * K.u * e2Out(upA), hB = K.u * e2Out(dnB), kc = e2IO(cut), ka = e2IO(mA), kb = e2IO(mB), kn = e2IO(net), ax = lerp(K.ax, K.mx, ka), bx = lerp(K.bx, K.mx, kb);
    // where the whole moves stood
    if (cut > 0) for (const [X, y0, y1] of [[K.ax, B - hA, B], [K.bx, B, B + hB]]) e2Dash(c, [[X - K.bw / 2, y0], [X + K.bw / 2, y0], [X + K.bw / 2, y1], [X - K.bw / 2, y1], [X - K.bw / 2, y0]], { col: E2.soft, lw: 2.6, dash: [10, 8], a: .55 * clamp(cut * 2) });
    const up = (m) => 8 + 16 * Math.sin(Math.PI * m);
    if (hA > 2) {
      if (cut <= 0) e2Paper(c, K.ax, B - hA / 2, K.bw, hA, { col: E3.up });
      else { e2Paper(c, ax, B - hA / 8, K.bw, hA / 4, { col: E3.up, lift: up(ka) }); if (kn < 1) e2Paper(c, ax, B - hA * 3 / 8, K.bw, hA / 4, { col: E3.up, lift: up(ka), a: 1 - kn }); if (kc < 1) e2Paper(c, K.ax, B - hA * .75 - 70 * kc, K.bw, hA / 2, { col: E3.up, a: 1 - kc, lift: 8 + 30 * kc }); }
    }
    if (hB > 2) {
      if (cut <= 0) e2Paper(c, K.bx, B + hB / 2, K.bw, hB, { col: E3.down });
      else { if (kn < 1) e2Paper(c, bx, lerp(B + hB / 4, B - K.u + hB / 4, kb), K.bw, hB / 2, { col: E3.down, lift: up(kb) + 3, a: 1 - kn }); if (kc < 1) e2Paper(c, K.bx, B + hB * .75 + 70 * kc, K.bw, hB / 2, { col: E3.down, a: 1 - kc, lift: 8 + 30 * kc }); }
    }
    const d = pdAbove(c, .4);
    e3Tag(d, 'A', K.ax, 150); e3Tag(d, 'B', K.bx, 150, { rot: .04 }); e3Tag(d, 'MIX', K.mx, 150, { w: 112, size: 36, rot: -.02 });
    if (upA > .3) e2T(d, cut < .5 ? '+2%' : '+1%', ax, B - (cut > 0 ? lerp(hA, hA / 2, kc) : hA) - 42, { size: 56, w: 700, a: clamp(upA * 3 - 1) * (1 - kn) * clamp(Math.abs(cut - .5) * 6) });
    if (dnB > .3) { const yb = lerp(B + (cut > 0 ? lerp(hB, hB / 2, kc) : hB) + 42, B - K.u + hB / 4, kb), xb = lerp(K.bx, K.mx - K.bw / 2 - 20, kb); e2T(d, cut < .5 ? '−1%' : '−½%', xb, yb, { size: 56, w: 700, align: kb > .5 ? 'right' : 'center', a: clamp(dnB * 3 - 1) * (1 - kn) * clamp(Math.abs(cut - .5) * 6) * clamp(Math.abs(kb - .5) * 6) }); }
    if (net > 0) e2T(d, '+½%', K.mx + K.bw / 2 + 28, B - 30, { size: 92, w: 700, align: 'left', a: kn, rise: 14 });
    if (lr > 0) markerLoop(d, K.mx + K.bw / 2 + 138, B - 32, 142, 70, lr, { col: E2.cobalt, lw: 7, turns: 1.15, seed: 4 });
    // what each earns in a year, and the one average through them
    [[K.ax, 'A'], [K.bx, 'B'], [K.mx, 'MIX']].forEach(([X, n], i) => { const k = clamp(sl - i); if (k <= 0) return; const e = e2Out(k); e2Slip(d, X, 826 + 110 * (1 - e), 196, 84, { a: clamp(k * 3), rot: [-.02, .015, -.012][i], lift: 9 + 24 * (1 - e) }, (g) => { e2T(g, '10%', -8, 1, { size: 44, w: 700, align: 'right' }); e2T(g, 'A YEAR', 2, 3, { size: 21, w: 600, align: 'left', track: .6 }); }); });
    if (av > 0) { const f = pdAbove(d, .3); e2Dash(f, [[K.ax - 150, 884], [K.mx + 150, 884]], { col: E2.cobalt, lw: 4.5, dash: [16, 12], k: av }); if (av < 1) ball3(f, lerp(K.ax - 150, K.mx + 150, av), 884, 12, 'cobalt', {}); }
    c.restore();
  }
  // ── the two stocks as two coins ──
  if (cn > 0 && cOut < 1) {
    const q = 1 - cOut, dy = -150 * e2IO(cOut), M = coinPath(ts, { h: 320 }), u = M.fly, spn = (u + u * u * (3 - 2 * u)) / 2, D = coinPath(cn, { h: 0, s0: 220, n: 2 });
    const list = []; inkLine(c, [[440, 620 + dy], [680, 620 + dy]], { col: E2.ink, lw: 4, a: cn * q }); inkLine(c, [[920, 620 + dy], [1160, 620 + dy]], { col: E2.ink, lw: 4, a: cn * q });
    if (sqA > 0) list.push({ x: 560, y: 620 - 60 + dy, s: 112 * e2Back(sqA), h: 10, col: E3.up, id: 1, lift: 30 * (1 - sqA) }); if (sqB > 0) list.push({ x: 1040, y: 620 + 60 + dy, s: 112 * e2Back(sqB), h: 10, col: E3.down, id: 2, lift: 30 * (1 - sqB) });
    if (list.length) e2Tiles(c, list, { a: q, pool: 'odc' });
    coin3(c, 560, 340 + dy, 80, { turn: 2 * spn, lift: ts > 0 ? M.lift : D.lift, tilt: ts > 0 ? M.tilt : D.tilt, a: clamp(cn * 6) * q }); coin3(c, 1040, 340 + dy, 80, { turn: 1.5 * spn, lift: ts > 0 ? M.lift * .94 : D.lift, tilt: ts > 0 ? -M.tilt : -D.tilt, a: clamp(cn * 6) * q });
    const d = pdAbove(c, .4); e3Tag(d, 'A', 560, 178 + dy, { a: clamp(cn * 3 - 1.4) * q }); e3Tag(d, 'B', 1040, 178 + dy, { a: clamp(cn * 3 - 1.7) * q, rot: .04 });
    if (sqA > .4) e2T(d, '+1%', 640, 560 + dy, { size: 58, w: 700, align: 'left', a: clamp(sqA * 2 - .8) * q }); if (sqB > .4) e2T(d, '−1%', 1120, 680 + dy, { size: 58, w: 700, align: 'left', a: clamp(sqB * 2 - .8) * q });
  }
  // ── four kinds of day ──
  if (cards > 0) {
    const list = [], Y0 = K.cyd;
    for (let i = 0; i < 4; i++) {
      const k = clamp(cards - i); if (k <= 0) continue; const e = e2Out(k), X = K.cx[i], Y = Y0 - 70 * (1 - e), [ua, ub] = _OD_DAYS[i], same = ua === ub, m = i === 0 ? mU : i === 1 ? mD : clamp(mX * 1.3 - (i - 2) * .3), f = same ? 0 : e2IO(fold), al = (i < 2 ? 1 - .55 * dimA : 1);
      const fig = same ? (ua ? '+1%' : '−1%') : '0', fa = same ? e2Seg(m, .8, 1) : zero;
      e2Slip(c, X, Y, 330, 640, { a: clamp(k * 3) * al, lift: 10 + 34 * (1 - e) }, (g) => {
        e2T(g, 'A', -72, -288, { size: 34, w: 700 }); e2T(g, 'B', 72, -288, { size: 34, w: 700 }); e2T(g, 'MIX', 0, -34, { size: 26, w: 600, col: E2.soft, track: 1.5 });
        g.strokeStyle = E2.ink; g.lineWidth = 3.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(-140, -150); g.lineTo(140, -150); g.moveTo(-100, 120); g.lineTo(100, 120); g.stroke();
        if (f > 0) { g.save(); g.globalAlpha *= .5 * f; g.setLineDash([9, 8]); g.lineWidth = 2.6; g.strokeRect(-54, 120 - 54, 108, 108); g.restore(); }
        if (fa > 0) e2T(g, fig, 0, 276, { size: 58, w: 700, a: fa, col: same ? (ua ? E3.up : E3.down) : E2.ink });
      });
      const pl = i >= 2 ? 22 * Math.sin(Math.PI * clamp(pulse * 2.2 - (i - 2) * .9)) : 0, tm = e2IO(clamp(m)), sA = ua ? -1 : 1, sB = ub ? -1 : 1;
      list.push({ x: X - 72, y: Y - 150 + sA * 48, s: 92 * e, h: 9, col: ua ? E3.up : E3.down, id: i * 10 + 1, lift: pl }); list.push({ x: X + 72, y: Y - 150 + sB * 48, s: 92 * e, h: 9, col: ub ? E3.up : E3.down, id: i * 10 + 2, lift: Math.max(0, i >= 2 ? 22 * Math.sin(Math.PI * clamp(pulse * 2.2 - (i - 2) * .9 - .35)) : 0) });
      if (m > 0) {
        const sy = 54 * (1 - f), hop = 30 * Math.sin(Math.PI * tm);
        if (sy > 1.5) {
          list.push({ x: lerp(X - 72, X, tm), y: lerp(Y - 150 + sA * 23, Y + 120 + sA * 27 * (1 - f), tm), sx: lerp(92, 108, tm), sy: lerp(46, sy, tm), h: lerp(9, 2, f), col: ua ? E3.up : E3.down, id: i * 10 + 3, lift: hop });
          list.push({ x: lerp(X + 72, X, tm), y: lerp(Y - 150 + sB * 23, Y + 120 + sB * (same ? 81 : 27 * (1 - f)), tm), sx: lerp(92, 108, tm), sy: lerp(46, sy, tm), h: lerp(9, 2, f), col: ub ? E3.up : E3.down, id: i * 10 + 4, lift: hop + 2 });
        }
      }
    }
    if (list.length) e2Tiles(c, list, { pool: 'odd' });
    const d = pdAbove(c, .5);
    if (lp > 0) { markerLoop(d, K.cx[2], Y0 + 274, 64, 48, clamp(lp * 2), { col: E2.cobalt, lw: 6, turns: 1.15, seed: 6 }); markerLoop(d, K.cx[3], Y0 + 274, 64, 48, clamp(lp * 2 - 1), { col: E2.cobalt, lw: 6, turns: 1.15, seed: 8 }); }
    if (brc > 0) { brace(d, K.cx[2] - 150, K.cx[3] + 150, 800, { col: E2.ink, lw: 4, h: 13, down: true, k: brc }); e2T(d, '2 DAYS IN 4', (K.cx[2] + K.cx[3]) / 2, 868, { size: 40, w: 600, a: clamp(brc * 2 - 1), track: .8 }); }
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
