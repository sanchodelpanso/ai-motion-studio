// SC 13 · the-fright (round 4, docs/buffett/plans/05-16-staging.md): the builder's cut-out lands on the hill; then the
// 2025 annual meeting full screen, a slow push to him on the big screen: 3 MAY 2025, AGE 94, CEO · 1970–2025. A navy
// panel: BRK.B, ten days and then 5 May, the line falling −5.1 %; the shares traded, that day's bar three times the
// rest. An amber ring on the fall ("that was the fright"); scene 1's card, 2 DEC 2026 +0.39 %, slides in small beside
// it ("not the day he died"). Page pixels (1600 × 900).
const S13_SHOT = 'annual-meeting-arena';
// closing prices, ten days before and 5 May 2025 (illustrative), and the shares traded (millions)
const S13_P = [522, 528, 531, 533, 530, 534, 538, 535, 537, 540, 512.3];
const S13_VOL = [4.3, 4.6, 4.1, 4.4, 3.9, 4.2, 4.8, 4.5, 4.0, 4.7, 13.1];
const S13 = { x0: 270, dx: 84, base: 806, sc: 15.5 };
const s13X = (i) => S13.x0 + S13.dx * i;
const s13Y = (p) => 540 - (p - 505) / 40 * 310;
// scene 1's day, small: a gentle climb with a dip at the open
const S13_UP = (() => { const out = []; for (let i = 0; i <= 40; i++) { const u = i / 40; let p = u < .1 ? -.2 * bfIO(u / .1) : -.2 + 1.2 * Math.pow((u - .1) / .9, 1.25); p += (hash(i, 41) - .5) * .08 * Math.min(1, u * 10) * Math.min(1, (1 - u) * 10); out.push([u, p]); } return out; })();
function draw(c, p, ch, x) {
  const v = (k, d = 0) => ch[k] === undefined ? d : ch[k];
  c.save(); c.translate(-800, -450);
  const ar = v('arena'), nv = v('navy');
  // ── the builder: his cut-out lands on the hill ──
  const bu = v('builder');
  if (bu > 0 && ar < 1) { const L = bfLand(bu); bfCut(c, 'cut-buffett', 470, 500, 560 * L.sc, { lift: L.lift + 4, a: L.a }); }
  // ── 3 May 2025: the annual meeting, full screen; a slow push to him on the big screen ──
  if (ar > 0 && nv < 1) {
    const dx = 1800 * (1 - bfIO(ar)), pu = bfIO(v('push'));
    bfFootage(c, S13_SHOT, 0, { k: 1, dx, z: 1.02 + .88 * pu, fx: .5 + .5 * pu, fy: .45 - .33 * pu });   // (to the stage and the big screen, both kept inside)
    c.save(); c.translate(dx, 0);
    bfTag(c, '3 MAY 2025', 300, 118, v('date'), { size: 54 });
    bfTag(c, 'AGE 94', 236, 214, v('age'), { size: 58, col: BF.navy, rot: .025 });
    bfPlate(c, 'CEO · 1970 – 2025', 800, 770, v('ceo'), { size: 58 });
    c.restore();
  }
  // ── the Monday after: a navy panel, the price and the shares traded ──
  if (nv > 0) {
    const nx = 800 + 1900 * (1 - bfIO(nv)), ln = v('line'), dr = v('drop'), bars = v('bars'), tri = v('triple');
    bfSheet(c, nx, 450, 1800, 1100, BF.navy, { lift: 5 }, (g) => {
      g.save(); g.translate(-800, -450);
      cgLedger(g, S13.x0 - 20, 230, s13X(10) + 64, S13.base, { cols: 7, rows: 1, dark: true });
      bfT(g, 'BRK.B · MONDAY 5 MAY 2025', S13.x0 - 20, 150, { size: 50, align: 'left', col: BF.chalk, track: .5 });
      for (const pr of [510, 520, 530, 540]) { bfT(g, '$' + pr, S13.x0 - 34, s13Y(pr), { size: 32, align: 'right', col: 'rgba(237,230,214,.62)' }); g.fillStyle = 'rgba(237,230,214,.16)'; g.fillRect(S13.x0 - 20, s13Y(pr) - 1, 880, 2); }
      // the ten days before, in chalk; then the fall, in red
      const n = 9 * clamp(ln);
      if (ln > 0) { const pts = []; for (let i = 0; i <= 9; i++) pts.push([s13X(i), s13Y(S13_P[i])]); cgPlot(g, pts, clamp(ln), { col: '#EDE6D6', lw: 12, edge: 0 }); cgDot(g, s13X(0), s13Y(S13_P[0]), 9, { col: '#EDE6D6' }); }
      if (dr > 0) { const e = bfOut(dr), xe = s13X(9) + S13.dx * e, ye = s13Y(S13_P[9] + (S13_P[10] - S13_P[9]) * e); cgPlot(g, [[s13X(9), s13Y(S13_P[9])], [xe, ye]], 1, { col: BF.red, lw: 13, edge: 0 }); cgDot(g, xe, ye, 13, { col: BF.red }); }
      // the shares traded: ten days in chalk, that Monday in red, three times as tall
      if (bars > 0) {
        bfT(g, 'SHARES TRADED', S13.x0 - 20, 586, { size: 30, align: 'left', col: 'rgba(237,230,214,.75)', a: clamp(bars * 2), track: 1 });
        S13_VOL.forEach((vol, i) => { const k = i === 10 ? bfOut(tri) : bfOut(clamp(bars * 1.3 - i * .03)); if (k <= 0) return; const hh = vol * S13.sc * k; g.fillStyle = i === 10 ? BF.red : 'rgba(237,230,214,.5)'; g.fillRect(s13X(i) - 24, S13.base - hh, 48, hh); });
        bfT(g, '10 DAYS BEFORE', (s13X(0) + s13X(9)) / 2, S13.base + 30, { size: 28, col: 'rgba(237,230,214,.7)', track: 1, a: clamp(bars * 2) });
        bfT(g, '5 MAY', s13X(10), S13.base + 30, { size: 28, col: '#E8857A', track: 1, a: clamp(tri * 2) });
      }
      // that was the fright: an amber ring round the fall
      const rg = v('ring'); if (rg > 0) cgRing(g, s13X(9.5), (s13Y(S13_P[9]) + s13Y(S13_P[10])) / 2, 78, 136, rg, { lw: 11, seed: 7, rot: -.18, above: false });   // (clear of the −5.1% and 3× blocks)
      g.restore();
    });
    c.save(); c.translate(nx - 800, 0);
    if (v('triple') > .6) cgHi(c, [['3×', 46]], s13X(10) + 84, S13.base - S13_VOL[10] * S13.sc + 30, clamp((v('triple') - .6) * 3), { size: 46, rot: -.03, seed: 51 });
    cgHi(c, [['−5.1%', 62]], s13X(10) + 205, s13Y(S13_P[10]) - 4, v('pct'), { size: 62, col: BF.red, ink: '#FBF9F3', rot: -.03, seed: 54 });   // (a red brush block, the loss colour)
    // not the day he died: scene 1's card, small, lower right
    const cd = v('card');
    if (cd > 0) {
      const cx = 1380 + 560 * (1 - bfIO(cd)), cy = 256, w = 330, h = 250;
      sheet(c, cx, cy, w, h, { lift: 14, rot: .02, kx: { col: '#F1EBDA' } }, (g) => {
        cgLedger(g, -w / 2 + 22, -h / 2 + 64, w / 2 - 18, h / 2 - 22, { cols: 4, rows: 3, crease: null, sheet: [-w / 2, -h / 2, w / 2, h / 2] });
        bfT(g, '2 DEC 2026', -w / 2 + 22, -h / 2 + 36, { size: 34, align: 'left', track: .5, col: CG.ink });
        cgPlot(g, S13_UP.map(([u, pv]) => [-w / 2 + 30 + (w - 60) * u, 40 - pv * 70]), 1, { col: CG.green, lw: 8, edge: 5 });
      });
      cgHi(c, [['+0.39%', 44]], cx + 70, cy + h / 2 - 8, clamp(cd * 2 - .6), { size: 44, rot: -.03, seed: 52 });
    }
    c.restore();
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
