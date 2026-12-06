// SC 10 · three-shares (round 4, docs/buffett/plans/05-16-staging.md): a cream sheet; the real Cities Service certificate,
// tags on each word (AGE 11, 1942, 3 SHARES, $38), the one print fanning into three; a graph-paper card: the price line
// 38 → 27 → 40, SOLD tied to the 40; then the card rescales as the line runs on to 202, the gap between 40 and 202 in
// amber. Page pixels (1600 × 900).
// the price, as the narration tells it: [where along the line 0…1, $]
const S10_P = [[0, 38], [.06, 34], [.12, 31], [.2, 27], [.27, 29], [.34, 33], [.42, 37], [.5, 40], [.58, 52], [.66, 71], [.74, 96], [.82, 124], [.9, 160], [1, 202]];
const s10Price = (t) => { for (let i = 0; i + 1 < S10_P.length; i++) { const [a, pa] = S10_P[i], [b, pb] = S10_P[i + 1]; if (t <= b) return pa + (pb - pa) * clamp((t - a) / (b - a)); } return 202; };
function draw(c, p, ch, x) {
  const v = (k, d = 0) => ch[k] === undefined ? d : ch[k];
  c.save(); c.translate(-800, -450);
  // ── a cream sheet; the certificate, fanned into three ──
  const pp = v('paper');
  if (pp > 0 && v('cardOut') < 1) {
    const pdx = 1900 * (1 - bfIO(pp)); bfSheet(c, 800 + pdx, 450, 1800, 1100, BF.cream, { lift: 4 }, (g) => { g.save(); g.translate(-800, -450); g.fillStyle = 'rgba(31,42,60,.2)'; for (let yy = 12.5; yy < 1000; yy += 25) for (let xx = -87.5; xx < 1700; xx += 25) { g.beginPath(); g.arc(xx, yy, 2.2, 0, Math.PI * 2); g.fill(); } g.restore(); });
    const ce = v('cert'), fan = bfIO(v('fan')), pu = v('push');
    if (ce > 0) {
      const L = bfLand(ce), sc = 1 + .06 * pu;
      c.save(); c.translate(800 + pdx, 470); c.scale(L.sc * sc, L.sc * sc);
      for (const [dx, dy, r, a] of [[-150 * fan, -24 * fan, -.1 * fan, fan], [150 * fan, -24 * fan, .1 * fan, fan], [0, 0, -.015, 1]]) if (a > 0) bfPrint(c, 'cities-service-share-certificate', dx, dy, 860, 580, { a: L.a * clamp(a * 3), lift: L.lift + (a < 1 ? 2 : 8), rot: r, m: 10, tape: a >= 1 && fan < .5 });
      c.restore();
      c.save(); c.translate(pdx, 0);
      bfTag(c, 'AGE 11', 330, 168, v('age'), { size: 56 }); bfTag(c, '1942', 560, 164, v('year'), { size: 56, col: BF.card, rot: .02 });
      bfTag(c, '3 SHARES', 1240, 170, v('three'), { size: 50, col: BF.card, rot: .025 });
      bfFigure(c, 1200, 742, v('price'), '$38', 'A SHARE', { w: 300, h: 196, size: 112, subSize: 32 });
      c.restore();
    }
  }
  // ── a graph-paper card: the price line; SOLD at 40; then it runs on to 202 and the card rescales ──
  const cd = v('card');
  if (cd > 0) {
    const cdx = 1800 * (1 - bfIO(cd)), ru = bfIO(v('rescale')), ymax = 50 + (215 - 50) * ru, xmax = .55 + .45 * ru;
    const X0 = 290, X1 = 1330, B0 = 760, TOP = 200, xOf = (t) => X0 + (X1 - X0) * t / xmax, yOf = (pr) => B0 - (B0 - TOP) * pr / ymax;
    const ln = clamp(v('line')), sold = v('sold'), gap = v('gap');
    sheet(c, 800 + cdx, 470, 1300, 760, { lift: 12, rot: -.008, kx: { col: '#F8F6EE' } }, (g) => {
      g.save(); g.translate(-800, -470);
      g.strokeStyle = 'rgba(110,140,170,.26)'; g.lineWidth = 1; for (let gx = 170; gx <= 1430; gx += 30) { g.beginPath(); g.moveTo(gx, 110); g.lineTo(gx, 830); g.stroke(); } for (let gy = 110; gy <= 830; gy += 30) { g.beginPath(); g.moveTo(170, gy); g.lineTo(1430, gy); g.stroke(); }
      bfT(g, 'CITIES SERVICE · PRICE OF A SHARE', 196, 140, { size: 40, align: 'left', track: .5 });
      // the price levels: $10 apart while the line is low, $50 apart once it has run away
      for (const [step, a] of [[10, 1 - ru], [50, ru]]) { if (a <= .02) continue; for (let pr = step; pr <= 200 && yOf(pr) >= TOP - 6; pr += step) { const yy = yOf(pr); g.save(); g.globalAlpha = a; g.strokeStyle = 'rgba(31,42,60,.22)'; g.lineWidth = 2; g.beginPath(); g.moveTo(X0, yy); g.lineTo(X1, yy); g.stroke(); g.restore(); bfT(g, '$' + pr, X0 - 16, yy, { size: 34, align: 'right', col: '#5C6474', a }); } }
      g.fillStyle = BF.navy; g.fillRect(X0, B0, X1 - X0, 3); bfT(g, '1942', X0, B0 + 34, { size: 30, col: '#4A5468' });
      // what selling early cost: the gap between 40 and the line, in amber
      if (gap > 0) { g.save(); g.globalAlpha = .55 * clamp(gap * 2); g.fillStyle = BF.amber; g.beginPath(); g.moveTo(xOf(.5), yOf(40)); const te = .5 + .5 * Math.min(ln >= 1 ? 1 : (ln - .5) / .5, bfOut(gap)); for (let t = .5; t <= te + 1e-6; t += .01) g.lineTo(xOf(t), yOf(s10Price(t))); g.lineTo(xOf(te), yOf(40)); g.closePath(); g.fill(); g.restore(); g.save(); g.setLineDash([12, 9]); g.strokeStyle = BF.goldDeep; g.lineWidth = 3; g.beginPath(); g.moveTo(xOf(.5), yOf(40)); g.lineTo(xOf(1), yOf(40)); g.stroke(); g.restore(); }
      if (ln > 0) { g.save(); g.strokeStyle = BF.navy; g.lineWidth = 8; g.lineJoin = 'round'; g.lineCap = 'round'; g.beginPath(); g.moveTo(xOf(0), yOf(38)); for (let t = .005; t <= ln + 1e-6; t += .005) g.lineTo(xOf(t), yOf(s10Price(t))); g.stroke(); g.restore();
        g.fillStyle = BF.navy; g.beginPath(); g.arc(xOf(0), yOf(38), 11, 0, Math.PI * 2); g.fill(); bfT(g, '$38', xOf(0) + 16, yOf(38) - 34, { size: 36, align: 'left' });
        if (ln >= .2) bfT(g, '$27', xOf(.2), yOf(27) + 40, { size: 36, col: BF.red });
        g.fillStyle = BF.amber; g.beginPath(); g.arc(xOf(ln), yOf(s10Price(ln)), 14, 0, Math.PI * 2); g.fill(); }
      g.restore();
    });
    c.save(); c.translate(cdx, 0);
    if (sold > 0) { const sx = xOf(.5), sy = yOf(40); bfStamp(c, 'SOLD\n$40', sx + 10, sy - 110 * (1 - ru) + 84 * ru, sold, { size: 52, rot: -.1, solid: true }); }
    bfFigure(c, xOf(1) - 250, yOf(202) + 14, v('f202'), '$202', '', { w: 260, h: 140, size: 104 });
    c.restore();
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
