// A hundred days (SC 03). A hundred paper squares dealt out, one a day, while the two coins flip; sorted into the days
// both went up, both went down, and the fifty they disagreed (pale and flat). A sum in the hand, struck out. A close look:
// a day that moved is a whole square, a flat day is none. Then one printed mat of a hundred cells and the wooden rule
// along its foot: one stock fills it (side 1); for the mix the fifty flat days leave, the half that is left is pressed
// into a square, and its side reads 0.71.
const _D1 = { gx: 800, gy: 516, gp: 62, gs: 54, sp: 60, ss: 52, sy: 480, gxs: [250, 640, 1190], mx: 520, my: 440, mp: 50, ms: 44, ry: 697, cx: 900 };
let _D1_D = null;
function _d1Days() {
  if (_D1_D) return _D1_D; const n = [0, 0, 0], o = [];
  for (let i = 0; i < 100; i++) o.push([hash(i, 913), i < 25 ? 0 : i < 50 ? 1 : 2]);
  o.sort((p, q) => p[0] - q[0]); _D1_D = o.map((q) => ({ v: q[1], r: n[q[1]]++ })); return _D1_D;
}
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return; const K = _D1, D = _d1Days();
  const deal = ch.deal === undefined ? 100 : ch.deal, cn = clamp(ch.coins || 0), srt = [clamp(ch.sortU || 0), clamp(ch.sortD || 0), clamp(ch.sortF || 0)], cnt = ch.counts || 0, prs = ch.pairs || 0, ask = clamp(ch.ask || 0), no = clamp(ch.no || 0), topOut = clamp(ch.topOut || 0), wave = clamp(ch.wave || 0), dm = clamp(ch.dim || 0), sqr = ch.sqr || 0, rip = ch.rip || 0, rph = rip > 0 && rip < 2 ? (rip <= 1 ? rip : rip - 1) : 0, macOut = clamp(ch.macroOut || 0);
  const mat = clamp(ch.mat || 0), toMat = clamp(ch.toMat || 0), rl = clamp(ch.rule || 0), one = clamp(ch.one || 0), gone = clamp(ch.gone || 0), root = clamp(ch.root || 0), sq = clamp(ch.sq || 0), m1 = clamp(ch.mark1 || 0), m1o = clamp(ch.mark1Out || 0), m7 = clamp(ch.mark71 || 0), tab = clamp(ch.tab || 0), tags = ch.tags || 0, rows = ch.rows || 0, rowsOut = clamp(ch.rowsOut || 0), sum = ch.sum || 0, lp = clamp(ch.loop || 0);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  const L0 = K.mx - 250, B0 = K.my + 250;
  // ── the mat of a hundred cells, and the rule along its foot ──
  if (mat > 0) {
    const e = e2Out(mat);
    sheet(c, K.mx - 1300 * (1 - e), K.my, 566, 566, { lift: 10, rot: -.003, kx: { col: KX.paper } }, (g) => {
      g.strokeStyle = E2.grid; g.lineWidth = 1.6; g.beginPath(); for (let i = 1; i < 10; i++) { g.moveTo(-250 + i * 50, -250); g.lineTo(-250 + i * 50, 250); g.moveTo(-250, -250 + i * 50); g.lineTo(250, -250 + i * 50); } g.stroke();
      g.strokeStyle = E2.gridHard; g.lineWidth = 2.6; g.strokeRect(-250, -250, 500, 500);
    });
  }
  if (rl > 0) { const e = e2Out(rl); e2Rule(c, L0 - 40 - 1100 * (1 - e), K.ry, 580, 96, { key: 'd100', a: clamp(rl * 3), paint: (q, w, h) => { for (let i = 0; i <= 20; i++) e2Tick(q, 40 + i * 25, i % 10 === 0 ? 40 : i % 2 === 0 ? 27 : 17, i % 10 === 0 ? 2.8 : 1.6); e2Fig(q, '0', 40, h * .71, 36); e2Fig(q, '0.5', 290, h * .71, 36); e2Fig(q, '1', 540, h * .71, 36); } }); }
  // ── the hundred days ──
  const live = [], flat = [], er = e2IO(root), kx = lerp(1, Math.SQRT1_2, er), ky = lerp(1, Math.SQRT2, er);
  for (let i = 0; i < 100; i++) {
    const kd = clamp(deal - i); if (kd <= 0) continue; const { v, r } = D[i], n = v < 2 ? 25 : 50;
    const es = e2IO(clamp(srt[v] * 1.5 - r / n * .5)), em = e2IO(clamp(toMat * 1.4 - hash(i, 5) * .4));
    const rx = K.gx + (i % 10 - 4.5) * K.gp, ry = K.gy + (Math.floor(i / 10) - 4.5) * K.gp;
    const sx0 = v < 2 ? K.gxs[v] + (r % 5 - 2) * K.sp : K.gxs[2] + (r % 10 - 4.5) * K.sp, sy0 = K.sy + (Math.floor(r / (v < 2 ? 5 : 10)) - 2) * K.sp;
    const mx0 = v < 2 ? K.mx + (r % 5 + v * 5 - 4.5) * K.mp : K.mx + (r % 10 - 4.5) * K.mp, my0 = v < 2 ? K.my + (.5 + Math.floor(r / 5)) * K.mp : K.my + (Math.floor(r / 10) - 4.5) * K.mp;
    let X = lerp(lerp(rx, sx0, es), mx0, em), Y = lerp(lerp(ry, sy0, es), my0, em), s = lerp(lerp(K.gs, K.ss, es), K.ms, em) * e2Back(kd), lift = 44 * (1 - e2Out(kd)) + 26 * Math.sin(Math.PI * es) + 34 * Math.sin(Math.PI * em);
    if (v < 2) {
      if (wave > 0) lift += 20 * Math.sin(Math.PI * clamp(wave * 1.9 - (r % 5 + Math.floor(r / 5)) * .1 - (v ? 0 : .12)));
      const sx = lerp(s, K.mp * Math.SQRT1_2 - .5, er), sy = lerp(s, K.mp * Math.SQRT2 - .5, er);
      live.push({ x: L0 + (X - L0) * kx, y: B0 - (B0 - Y) * ky, sx, sy, h: 8, col: er > 0 ? mixc(v ? E3.down : E3.up, E2.stone[1], er) : (v ? E3.down : E3.up), id: i, lift });
    } else {
      const ko = clamp(one * 1.5 - r / 50 * .5), full = ko > .5, eg = e2IO(clamp(gone * 1.3 - (r % 10) * .03));
      flat.push({ x: X + 30 * eg, y: Y - 250 * eg, sx: s, sy: s * Math.max(.06, Math.abs(Math.cos(Math.PI * ko))), h: full ? 8 : 2.5, col: full ? (hash(i, 77) < .5 ? E3.up : E3.down) : E3.flat, id: i, lift: lift + 22 * Math.sin(Math.PI * ko) + 30 * eg + (rph > 0 ? 16 * Math.sin(Math.PI * clamp(rph * 1.9 - (r % 10) * .09 - Math.floor(r / 10) * .02)) : 0) });
    }
  }
  if (flat.length) e2Tiles(c, flat, { a: 1 - gone, pool: 'd1b' });
  if (live.length) e2Tiles(c, live, { a: 1 - sq, pool: 'd1a' });
  if (sq > 0) e2Paper(c, L0 + 250 * Math.SQRT1_2, B0 - 250 * Math.SQRT1_2, 500 * Math.SQRT1_2, 500 * Math.SQRT1_2, { col: E2.stone[1], a: sq, lift: 7 });
  // ── the two coins, flipping while the days are dealt ──
  if (cn > 0) {
    const e = e2Out(cn), y = 118 - 170 * (1 - e), fl = deal < 100 ? 1 : 0, bob = (f) => 10 + 20 * fl * Math.abs(Math.sin(deal * Math.PI * f));
    coin3(c, 700, y, 44, { turn: deal * .12, lift: bob(.12), a: clamp(cn * 4) }); coin3(c, 900, y, 44, { turn: deal * .09, lift: bob(.09), a: clamp(cn * 4) });
    e3Tag(c, 'A', 612, y, { a: clamp(cn * 4), w: 56, h: 52, size: 34 }); e3Tag(c, 'B', 988, y, { a: clamp(cn * 4), rot: .04, w: 56, h: 52, size: 34 });
  }
  // what the two coins showed on the days of each group
  if (prs > 0 && topOut < 1) [[0, 0], [.5, .5], [0, .5]].forEach((t, g) => { const k = clamp(prs - g); if (k <= 0) return; const e = e2Out(k), y = K.sy - 150 - 64, al = clamp(k * 3) * (1 - topOut); coin3(c, K.gxs[g] - 36, y, 28, { turn: t[0], lift: 40 * (1 - e), a: al }); coin3(c, K.gxs[g] + 36, y, 28, { turn: t[1], lift: 40 * (1 - e), a: al }); });
  // the 0.71 mark, a paper tab on the rule
  if (tab > 0) { const e = e2Out(tab); e2Slip(c, L0 + 500 * Math.SQRT1_2, K.ry + 66 + 60 * (1 - e), 106, 50, { a: clamp(tab * 3), rot: -.03, lift: 9 + 22 * (1 - e) }, (g) => e2T(g, '0.71', 0, 2, { size: 36, w: 700 })); }
  if (tags > 0) { e3Tag(c, 'ONE STOCK', K.cx + 108, 226, { w: 222, h: 54, size: 30, rot: -.015, a: clamp(tags) * (1 - rowsOut) }); e3Tag(c, 'MIX', K.cx + 56, 480, { w: 116, h: 54, size: 32, rot: .02, a: clamp(tags - 1) * (1 - rowsOut) }); }
  const d = pdAbove(c, .4);
  // how many days of each kind
  if (cnt > 0 && toMat < .34) ['25', '25', '50'].forEach((t, g) => hand(d, t, K.gxs[g], K.sy + 150 + 92, { size: 78, align: 'center', k: clamp(cnt - g), a: 1 - toMat * 3 }));
  // half the days flat: half the swing? no
  if (ask > 0 && topOut < 1) { hand(d, '20% → 10% ?', K.gxs[2], 172, { size: 78, align: 'center', k: ask, a: 1 - topOut }); e2Strike(d, K.gxs[2] - 236, 156, K.gxs[2] + 150, 138, no, { a: 1 - topOut }); }
  // close up: a day that moved is a whole square, a flat day none
  if (dm > 0 && macOut < 1) {
    const q = 1 - macOut, ya = K.sy - 2 * K.sp - 26;
    for (const [X, t, k] of [[K.gxs[1] + 2 * K.sp, '1%', dm], [K.gxs[2] - 4.5 * K.sp, '0%', clamp(dm * 2 - 1)]]) { inkLine(d, [[X - 26, ya - 6], [X - 26, ya - 14], [X + 26, ya - 14], [X + 26, ya - 6]], { col: E2.ink, lw: 2.6, k: clamp(k * 2), a: q }); e2T(d, t, X, ya - 36, { size: 30, w: 700, a: clamp(k * 2 - .6) * q }); }
  }
  if (sqr > 0 && macOut < 1) { hand(d, '1² = 1', K.gxs[1] - 44, 314, { size: 50, align: 'center', k: clamp(sqr), a: 1 - macOut }); hand(d, '0² = 0', K.gxs[2] - 96, 314, { size: 50, align: 'center', k: clamp(sqr - 1), a: 1 - macOut }); }
  // the side on the rule
  if (m1 > 0 && m1o < 1) { marker(d, [[L0, B0 + 3], [L0 + 500 * m1, B0 + 2]], { col: E2.cobalt, lw: 8, seed: 5, a: 1 - m1o }); if (m1 >= 1) markerLoop(d, L0 + 500, K.ry + 68, 34, 32, 1, { col: E2.cobalt, lw: 5, turns: 1.1, seed: 9, a: 1 - m1o }); }
  if (m7 > 0) marker(d, [[L0, B0 + 3], [L0 + 500 * Math.SQRT1_2 * m7, B0 + 2]], { col: E2.cobalt, lw: 8, seed: 5 });
  // the sums beside it
  if (rows > 0 && rowsOut < 1) {
    const q = 1 - rowsOut;
    hand(d, '100 ÷ 100 = 1', K.cx, 330, { size: 58, k: clamp(rows), a: q }); hand(d, '√1 = 1', K.cx, 404, { size: 58, k: clamp(rows - 1), a: q });
    hand(d, '50 ÷ 100 = ½', K.cx, 584, { size: 58, k: clamp(rows - 2), a: q }); hand(d, '√½ = 0.71', K.cx, 658, { size: 58, k: clamp(rows - 3), a: q });
  }
  if (sum > 0) {
    const S = 68, y = 300, w1 = e2W(d, '71%', S, 700) + 24, w2 = e2W(d, '× 20%', S, 700) + 24;
    e2T(d, '71%', K.cx, y, { size: S, w: 700, align: 'left', a: clamp(sum), rise: 12 }); e2T(d, '× 20%', K.cx + w1, y, { size: S, w: 700, align: 'left', a: clamp(sum - 1), rise: 12 }); e2T(d, '= 14%', K.cx + w1 + w2, y, { size: S, w: 700, align: 'left', a: clamp(sum - 2), rise: 12 });
    if (lp > 0) { const w3 = e2W(d, '14%', S, 700), x0 = K.cx + w1 + w2 + e2W(d, '= ', S, 700); markerLoop(d, x0 + w3 / 2 + 12, y - 2, w3 / 2 + 14, 52, lp, { col: E2.cobalt, lw: 7, turns: 1.15, seed: 4 }); }
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
