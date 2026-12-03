// Round the fact sheet at the end (SC 09), drawn for a sheet whose values end at page x 878 (fund3 at at.x 500): the three
// things to do with beta, each worked beside the sheet, and the checklist on a pinned card with its ticks.
//  1 multiply: 0.92 × −20% = −18%.  2 in the mix: a strip alone, and what a mix with one that ignores it keeps, 71%.
//  3 the floor: the root key and its slip, small strips on the wooden rule falling to a dashed floor; in a crash the
//    correlation is 1 and every strip stands at its full height again.
const STAGE = { rect: [-800, -450, 2000, 1400] };
const _C3 = { R: 878, y0: 466, dy: 79, X: 1010, n: [1, 2, 5, 10, 30, 100, 1000] };
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return; const K = _C3, Y = (i) => K.y0 + i * K.dy, v = (n) => ch[n] || 0;
  const cd = clamp(v('card')), ln = v('lines'), tk = v('ticks'), ar = clamp(v('arrow')), mu = v('mult'), o1 = clamp(v('out1')), st = v('strips'), cut = clamp(v('cut')), tg = clamp(v('tag')), o2 = clamp(v('out2')), ky = clamp(v('key')), pr = v('press'), sl = v('slips'), br = v('bars'), cr = clamp(v('crash')), slot = clamp(v('slot')), lab1 = clamp(ch.lab1 === undefined ? 1 : ch.lab1);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  // 1 · multiply
  if (o1 < 1 && (ar > 0 || mu > 0 || slot > 0)) {
    const q = 1 - o1; if (slot > 0) { const xm = K.X + 30 + handW('0.92 ×', 100) + 36, wm = handW('−20%', 100), d = pdAbove(c, .3); e2Dash(d, [[xm - 14, 244], [xm + wm + 14, 244], [xm + wm + 14, 350], [xm - 14, 350], [xm - 14, 244]], { col: E2.soft, lw: 3, dash: [11, 9], k: slot, a: q * (1 - clamp(mu - 1)) }); e2T(d, 'MARKET', xm + wm / 2, 216, { size: 22, w: 600, col: E2.soft, track: 2, a: q * clamp(slot * 2 - 1) }); } handArrow(c, K.R + 64, Y(3) - 10, K.X + 76, 378, ar, { col: E2.cobalt, lw: 5, bend: -.2, head: 18, a: q });
    hand(c, '0.92 ×', K.X + 30, 330, { size: 100, k: clamp(mu), a: q }); hand(c, '−20%', K.X + 30 + handW('0.92 ×', 100) + 36, 330, { size: 100, col: E2.crimson, k: clamp(mu - 1), a: q }); hand(c, '= −18%', K.X + 130, 486, { size: 128, col: E2.crimson, k: clamp(mu - 2), a: q });
  }
  // 2 · alone, and in the mix
  if (o2 < 1 && st > 0) {
    const q = 1 - o2, x0 = K.X + 30, w = 560, k1 = clamp(st), k2 = clamp(st - 1), w2 = w * lerp(1, .707, e2IO(cut));
    e2Bar(c, x0, 290 - 40 * (1 - e2Out(k1)), w, 74, { a: q * clamp(k1 * 3) * (1 - .4 * k2) }, (g) => { e2T(g, 'ALONE', -w / 2 + 28, 2, { size: 30, w: 700, align: 'left', track: 1.5, a: lab1 }); e2T(g, '100%', w / 2 - 26, 2, { size: 38, w: 700, align: 'right', a: lab1 }); });
    if (k2 > 0) e2Bar(c, x0, 420 - 40 * (1 - e2Out(k2)), w2, 74, { a: q * clamp(k2 * 3) }, (g) => { e2T(g, 'IN THE MIX', -w2 / 2 + 28, 2, { size: 30, w: 700, align: 'left', track: 1.5 }); e2T(g, Math.round(100 * w2 / w) + '%', w2 / 2 - 26, 2, { size: 38, w: 700, align: 'right' }); });
    if (tg > 0) e3Tag(c, 'CORRELATION 0', x0 + 156, 560, { w: 300, h: 54, size: 29, rot: -.012, a: tg * q });
    if (cut > 0) { const d = pdAbove(c, .3), X1 = x0 + w2 + 6, ww = w - w2 - 6; if (ww > 4) { hatch(d, (z) => z.rect(X1, 420, ww, 74), E2.crimson, { gap: 10, lw: 2.5, box: [X1, 420, ww, 74], k: cut, a: .9 * q }); e2Dash(d, [[X1, 420], [X1 + ww, 420], [X1 + ww, 494], [X1, 494]], { col: E2.crimson, lw: 3.6, k: cut, dash: [11, 8], a: q }); } }
  }
  // 3 · the floor
  if (ky > 0 || br > 0) {
    const e = e2Out(ky), pf = pr - Math.floor(pr), dip = pf > 0 ? Math.sin(Math.PI * pf) : 0, rho = lerp(.2, 1, e2IO(cr)), B = 730, U = 176, H = (n) => U * Math.sqrt((1 + (n - 1) * rho) / n), list = [];
    e2Paper(c, K.X + 92, 336 - 120 * (1 - e), 124, 124, { col: E2.stone[1], lift: 16 - 12 * dip + 30 * (1 - e), a: clamp(ky * 3), r: 14 }, (g) => { e2T(g, '√', -4, 4, { size: 86, w: 700 }); });
    [['0.2', '0.45', E2.ink], ['1', '1', E2.ink]].forEach(([r0, r1, col], i) => { const k = clamp(sl - i); if (k <= 0) return; const ek = e2Out(k); e2Slip(c, K.X + 320, 300 + i * 88 - 70 * (1 - ek), 250, 68, { a: clamp(k * 3), rot: [-.015, .012][i], lift: 9 + 20 * (1 - ek) }, (g) => { e2T(g, r0, -30, 2, { size: 36, w: 600, align: 'right' }); e2T(g, '→', 0, 1, { size: 30, w: 500 }); e2T(g, r1, 30, 2, { size: 38, w: 700, align: 'left', col }); }); });
    if (sl > 1) e3Tag(c, '2008', K.X + 520, 390, { col: '#2B2824', ink: E3.chalk, w: 116, h: 52, size: 30, rot: .02, a: clamp((sl - 1) * 3) });
    if (br > 0) {
      e2Rule(c, K.X + 16, B, 548, 42, { a: clamp(br * 3), key: 'c3', paint: (q, w, h) => { K.n.forEach((n, i) => { e2Tick(q, 54 + i * 73, 9, 2); e2Fig(q, n === 1000 ? '1,000' : '' + n, 54 + i * 73, h * .62, 20); }); } });
      K.n.forEach((n, i) => { const k = clamp(br - i); if (k > 0) list.push({ x: K.X + 16 + 54 + i * 73 - 25, w: 50, y0: B - H(n) * e2Out(k), y1: B, col: E2.stone[i % 3] }); });
      if (list.length) e2Strips(c, list, { thick: 9 });
      const d = pdAbove(c, .4), fy = B - U * Math.sqrt(rho); e2T(d, 'STOCKS', K.X + 578, B + 22, { size: 20, w: 600, col: E2.soft, track: 2, align: 'left', a: clamp(br * 3) }); e2Dash(d, [[K.X + 26, fy], [K.X + 556, fy]], { col: E2.cobalt, lw: 4.5, dash: [16, 12], k: clamp(br / 2) });
    }
  }
  // the checklist
  if (cd > 0) { const k = e2Out(cd), d = pdAbove(c, .3), cx = K.X + 320, cy = 933 + 300 * (1 - k); sheet(d, cx, cy, 660, 262, { rot: .014, lift: 13, a: clamp(cd * 3), kx: { col: KX.paper, rules: 58, pin: [0, -113] } }, (g) => { ['1   MULTIPLY', '2   IN THE MIX?', '3   THE FLOOR'].forEach((t, i) => e2T(g, t, -286, -32 + i * 58, { size: 42, w: 600, align: 'left', a: clamp(ln - i) })); }); const f = pdAbove(d, .3); for (let i = 0; i < 3; i++) { const q = clamp(tk - i); if (q > 0) e2Check(f, cx + 262, cy - 32 + i * 58 + 4, 46, q); } }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
