// SC 12 · the-snowball (round 4, docs/buffett/plans/05-16-staging.md): a graph-paper card, his fortune by age, as a
// share of what he ended with (the narration's own numbers: under 1 % at 50, 3 % at 65, the other 97 % after). ×1.2 A
// YEAR; $1 at the start, $56,000 at the end. A tiny snowball rides the head of the line, so the flat years move; dots at
// 50 and 65; the line turns up, amber under it. Then the card tilts: the line becomes a long hill of white paper, the
// ages planted on it as flags; the snowball rolls down it, growing, a bill, See's and the float sticking to it as it
// goes; the ages light as it passes; the machine's three parts land, the third the snowball. Page pixels (1600 × 900).
const S12 = { X0: 250, X1: 1380, B0: 740, TOP: 190 };
// his fortune, as a share of what he ended with, by age
const S12_F = [[35, .0002], [40, .0007], [45, .0019], [50, .0055], [55, .011], [60, .019], [65, .03], [70, .052], [75, .09], [80, .16], [85, .28], [90, .49], [93, .69], [96, 1]];
const s12F = (a) => { if (a <= 35) return S12_F[0][1]; for (let i = 0; i + 1 < S12_F.length; i++) { const [a0, f0] = S12_F[i], [a1, f1] = S12_F[i + 1]; if (a <= a1) return Math.exp(Math.log(f0) + (Math.log(f1) - Math.log(f0)) * (a - a0) / (a1 - a0)); } return 1; };
/** Across, at age a (the hill is a little shorter than the chart, so the snowball ends inside the frame). */
const s12X = (a, u = 0) => S12.X0 + (S12.X1 - 130 * u - S12.X0) * (a - 35) / 61;
const s12Hill = (a) => { const t = clamp((a - 35) / 61); return 250 + 360 * t + 130 * t * t * t * t; };
/** The line's height at age a; u 0 the chart, 1 the hill (the tilt in between). */
const s12Y = (a, u) => { const w = u <= 0 || u >= 1 ? u : clamp(u * (1 + .6 * clamp((a - 35) / 61))); return (S12.B0 - (S12.B0 - S12.TOP) * s12F(a)) * (1 - w) + s12Hill(a) * w; };   // (the right end tips first: no bump at 96 mid-tilt)
/** The snowball's radius at age a: tiny on the chart, full on the hill. */
const s12R = (a, u) => (30 + 76 * Math.pow(clamp((a - 35) / 61), 1.3)) * (.35 + .65 * u);
/** Where the snowball's middle is when it sits on the line at age a, r its radius. */
const s12On = (a, u, r) => { const x = s12X(a, u), y = s12Y(a, u), s = (s12Y(a + .2, u) - s12Y(a - .2, u)) / (s12X(a + .2, u) - s12X(a - .2, u)), L = Math.hypot(1, s); return [x + r * s / L, y - r / L]; };
const s12Mix = (a, b, k) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b); return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * clamp(k))).join(',') + ')'; };
const s12Logo = (id, f = .66) => (g, r) => { const it = _asset(id); if (!it || !it.img) return; const s = Math.min(r * 2 * f / it.w, r * 2 * f / it.h); g.drawImage(it.img, -it.w * s / 2, -it.h * s / 2, it.w * s, it.h * s); };
const s12TankIn = (g, r) => { const w = r * .9, h = r * 1.0, ry = w * .16; g.fillStyle = CG.sticker; g.beginPath(); g.roundRect(-w / 2 - 6, -h / 2 - ry - 6, w + 12, h + ry * 2 + 12, ry + 4); g.fill(); g.fillStyle = CG.green; g.beginPath(); g.moveTo(-w / 2, -h / 2); g.lineTo(-w / 2, h / 2); g.ellipse(0, h / 2, w / 2, ry, 0, Math.PI, 0, true); g.lineTo(w / 2, -h / 2); g.closePath(); g.fill(); g.fillStyle = '#F1ECD9'; g.beginPath(); g.ellipse(0, -h / 2, w / 2, ry, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#F4DC44'; for (const [dx, dy] of [[-.16, .02], [.12, -.04], [0, -.12]]) { g.beginPath(); g.ellipse(dx * w, -h / 2 + dy * w, w * .13, w * .06, 0, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#6B5514'; g.lineWidth = 1.5; g.stroke(); } };
const s12BallIn = (g, r) => { const rr = r * .5; g.beginPath(); g.arc(0, 0, rr, 0, Math.PI * 2); g.fillStyle = '#FBFAF6'; g.fill(); const gr = g.createRadialGradient(-rr * .35, -rr * .4, rr * .1, 0, 0, rr * 1.05); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(128,112,86,.5)'); g.fillStyle = gr; g.fill(); g.strokeStyle = 'rgba(40,36,28,.5)'; g.lineWidth = 2.5; g.stroke(); };
/** An arrowed line in g from (x0, y) to (x1, y), its words in a gap in the middle. */
function s12Span(g, x0, x1, y, text, k) {
  if (k <= 0) return; const mx = (x0 + x1) / 2, reach = (x1 - x0) / 2 * bfOut(k), gap = 120;
  g.save(); g.globalAlpha *= clamp(k * 3); g.strokeStyle = g.fillStyle = CG.ink; g.lineWidth = 3; g.lineCap = 'round';
  if (reach > gap) { g.beginPath(); g.moveTo(mx - gap, y); g.lineTo(mx - reach, y); g.moveTo(mx + gap, y); g.lineTo(mx + reach, y); g.stroke(); }
  for (const s of [-1, 1]) { const hx = mx + s * reach; g.beginPath(); g.moveTo(hx - s * 16, y - 8); g.lineTo(hx, y); g.lineTo(hx - s * 16, y + 8); g.stroke(); }
  g.restore(); bfT(g, text, mx, y + 1, { size: 36, track: 1, col: CG.ink, a: clamp(k * 2 - .4) });
}
function draw(c, p, ch, x) {
  const v = (k, d = 0) => ch[k] === undefined ? d : ch[k];
  c.save(); c.translate(-800, -450);
  const pp = v('paper'), pdx = 1900 * (1 - bfIO(pp)), u = bfIO(v('tilt')), chartA = 1 - clamp(v('tilt') * 2.5), hillA = clamp(v('tilt') * 1.6);
  const age = Math.max(35, v('age', 35)), drawn = v('age') > 35.01 || v('own') >= 1, ba = v('own') >= 1 ? v('ball', 96) : age;
  if (pp > 0) {
    // the page's own paper, and on it the chart on ledger paper (style-1's BRK.B panel)
    sheet(c, 800 + pdx, 450, 1800, 1100, { lift: 4, kx: { col: CG.paper, bend: 0 } }, (g) => { g.save(); g.translate(-800, -450); g.drawImage(cgPaperCanvas(), 0, 0, 1800, 1100, -100, -100, 1800, 1100); g.restore(); });
    sheet(c, 800 + pdx, 470, 1400, 800, { lift: 12, rot: -.005, kx: { col: '#F1EBDA' } }, (g) => {
      g.save(); g.translate(-800, -470);
      cgLedger(g, S12.X0, S12.TOP, S12.X1, S12.B0, { cols: 8, rows: 4, crease: 815, sheet: [100, 70, 1500, 870], a: .35 + .65 * chartA });
      bfT(g, 'HIS FORTUNE · BY AGE', 180, 128, { size: 42, align: 'left', track: .5, col: CG.ink, a: chartA });
      // share of what he ended with: 0, 50 %, 100 %
      for (const [f, t] of [[0, '0'], [.5, '50%'], [1, '100%']]) { const yy = S12.B0 - (S12.B0 - S12.TOP) * f; bfT(g, t, S12.X0 - 18, yy, { size: 32, align: 'right', col: CG.grey, a: chartA }); }
      // the ages along the bottom; 65 turns amber on "retired"
      const rt = v('ret');
      for (const A of [35, 50, 65, 80, 96]) { const xx = s12X(A); bfT(g, String(A), xx, 785, { size: 32, col: CG.ink, a: chartA }); if (A === 65 && rt > 0) cgRing(g, xx, 786, 44, 30, rt, { lw: 8, seed: 12, above: false, a: chartA }); }
      bfT(g, 'AGE', S12.X0 - 18, 785, { size: 26, align: 'right', col: CG.grey, a: chartA });
      s12Span(g, S12.X0, S12.X1, 832, '60 YEARS', v('span') * (1 - clamp(v('spanOut'))) * chartA);
      // $1 → $56,000: a dashed arc, start to end
      const ar = v('arrow') * (1 - clamp(v('dollarOut') * 2)) * chartA;
      if (ar > 0) { g.save(); g.globalAlpha = clamp(ar * 3); g.setLineDash([14, 11]); g.strokeStyle = CG.ink; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); const a0 = [470, 500], a1 = [990, 330], cp = [620, 240], n = 40, m = Math.round(n * bfOut(ar)); g.moveTo(a0[0], a0[1]); for (let i = 1; i <= m; i++) { const t = i / n; g.lineTo((1 - t) * (1 - t) * a0[0] + 2 * t * (1 - t) * cp[0] + t * t * a1[0], (1 - t) * (1 - t) * a0[1] + 2 * t * (1 - t) * cp[1] + t * t * a1[1]); } g.stroke(); g.setLineDash([]);
        if (m >= n) { g.beginPath(); g.moveTo(a1[0] - 26, a1[1] - 4); g.lineTo(a1[0], a1[1]); g.lineTo(a1[0] - 14, a1[1] + 22); g.stroke(); } g.restore(); }
      // what arrives after 65, in amber under the line
      const fl = v('fill') * chartA;
      // (no area fill: the years after 65 a swipe of yellow marker along the axis)
      if (fl > 0 && age > 65) cgUnder(g, [[s12X(65) + 4, S12.B0 + 1], [s12X(Math.min(age, 96)) - 4, S12.B0 - 1]], 1, { lw: 22, seed: 9, above: false, a: clamp(fl * 3) * chartA });
      // the dashed line at 65: when most people have retired
      if (rt > 0) { g.save(); g.globalAlpha = .75 * clamp(rt * 3) * chartA; g.setLineDash([12, 10]); g.strokeStyle = CG.ink; g.lineWidth = 3; g.beginPath(); g.moveTo(s12X(65), S12.B0); g.lineTo(s12X(65), S12.B0 - (S12.B0 - S12.TOP) * bfOut(rt) - 10); g.stroke(); g.restore(); }
      // the line, as far as it has come
      if (drawn) { const pts = [[s12X(35, u), s12Y(35, u)]]; for (let a = 35.25; a <= age + 1e-6; a += .25) pts.push([s12X(a, u), s12Y(a, u)]); pts.push([s12X(age, u), s12Y(age, u)]); cgPlot(g, pts, 1, { col: CG.green, lw: 14 - 4 * u, edge: 9 - 3 * u }); }
      for (const [A, k] of [[50, v('d50')], [65, v('d65')]]) if (k > 0) cgDot(g, s12X(A), s12Y(A, 0), 12 * bfOut(k), { col: CG.ink, a: clamp(k * 3) * chartA });
      g.restore();
    });
    // the tags (they go as the card tilts)
    c.save(); c.translate(pdx, 0);
    bfLogo(c, 'berkshire-hathaway-logo', 1250, 132, 380, 104, v('brk') * chartA * (1 - clamp(v('fill') * 2)), { rot: .02, pad: .07 });
    // ×1.2 A YEAR: large in the middle of the empty card, then up beside the title
    const ru = bfIO(v('rateUp')); bfTag(c, '×1.2 A YEAR', 800 + (900 - 800) * ru, 400 + (132 - 400) * ru, v('rate') * chartA, { size: 46, rot: -.02, sc: 2.4 - 1.4 * ru });
    c.restore();
    const dOut = 1 - clamp(v('dollarOut') * 2);
    if (v('one') > 0 && dOut > 0) { const L = bfLand(v('one')); bfBill(c, 400, 640 - L.lift, 280, { rot: -.07, lift: 8 + L.lift, a: L.a * dOut }); bfTag(c, '$1', 360, 520, v('one') * dOut, { size: 84, rot: -.03 }); }
    bfFigure(c, 1150, 330, v('big') * dOut, '$56,000', '', { w: 440, h: 170, size: 112 });
    // the values on yellow blocks, a pen leader down to each dot
    cgCallout(c, [['<1%', 66]], s12X(50) - 30, s12Y(50, 0) - 190, s12X(50) - 4, s12Y(50, 0) - 30, v('d50') * chartA, { size: 66, rot: -.03, seed: 31 });
    cgCallout(c, [['3%', 66]], s12X(65) + 40, s12Y(65, 0) - 200, s12X(65) + 4, s12Y(65, 0) - 32, v('d65t') * chartA, { size: 66, rot: .02, seed: 32 });
    cgCallout(c, [['97%', 104], ['AFTER 65', 32]], 1000, 400, s12X(86) - 26, s12Y(86, 0) + 6, v('f97') * chartA, { size: 104, rot: -.03, seed: 33, bend: -.25 });
  }
  // ── the hill: the line, tilted, a long hill of white paper; the ages planted on it ──
  if (hillA > 0) {
    const fk = clamp((u - .6) * 2.5), lit = v('rolling') >= 1;
    kxCut(c, 810, 465, 1340, 740, { lift: 10, a: hillA, sk: .45 }, (g) => {
      g.save(); g.translate(-810, -465);
      const xe = s12X(96, u) + 70 + 130 * u;
      g.beginPath(); g.moveTo(S12.X0 - 70, 830); g.lineTo(S12.X0 - 70, s12Y(35, u)); let i = 0; for (let a = 35; a <= 96 + 1e-6; a += .5) g.lineTo(s12X(a, u), s12Y(a, u) + (hash(i++, 7) - .5) * 2.4); g.lineTo(xe, s12Y(96, u)); g.lineTo(xe, 830); g.closePath();
      g.save(); g.clip(); g.fillStyle = '#F3EEDF'; g.fillRect(100, 100, 1420, 720);
      const gr = g.createLinearGradient(0, 250, 0, 830); gr.addColorStop(0, 'rgba(118,100,72,0)'); gr.addColorStop(1, 'rgba(118,100,72,.3)'); g.fillStyle = gr; g.fillRect(100, 100, 1420, 720);
      g.fillStyle = 'rgba(112,98,74,.42)'; for (let j = 0; j < 90; j++) { const a = 35 + 61 * hash(j, 71), top = s12Y(a, u); g.beginPath(); g.arc(s12X(a, u) + (hash(j, 72) - .5) * 20, top + 26 + (800 - top) * hash(j, 73), 2 + 2 * hash(j, 74), 0, Math.PI * 2); g.fill(); }
      g.restore();
      { const pts = [[S12.X0 - 70, s12Y(35, u)]]; for (let a = 35; a <= 96 + 1e-6; a += .25) pts.push([s12X(a, u), s12Y(a, u)]); pts.push([xe, s12Y(96, u)]); cgPlot(g, pts, 1, { col: CG.green, lw: 14 - 4 * u, edge: 9 - 3 * u }); }
      // the ages marked along it, just under the crest; each turns amber as the snowball passes
      if (fk > 0) for (const A of [35, 50, 65, 80, 96]) {
        const xx = s12X(A, u), yy = s12Y(A, u), lk = lit ? clamp((ba - A + .6) / 1.6) : 0, ly = yy + 30 + 26 * bfOut(fk), sc = 1 + .18 * Math.sin(Math.PI * lk);
        g.save(); g.globalAlpha = clamp(fk * 2); g.strokeStyle = CG.ink; g.lineWidth = 4; g.beginPath(); g.moveTo(xx, yy + 10); g.lineTo(xx, ly - 22); g.stroke();
        g.translate(xx, ly); g.scale(sc, sc); g.fillStyle = CG.sticker; g.beginPath(); g.roundRect(-46, -28, 92, 56, 10); g.fill(); g.fillStyle = s12Mix('#F1EBDA', CG.yellow, lk); g.beginPath(); g.roundRect(-40, -22, 80, 44, 6); g.fill(); g.restore();
        bfT(g, String(A), xx, ly + 1, { size: 32, col: CG.ink, a: clamp(fk * 2) });
      }
      g.restore();
    });
  }
  // ── the snowball: riding the head of the line; then rolling down the hill ──
  if (pp >= 1 && (drawn || v('own') >= 1)) {
    const pop = v('pop'), r = s12R(ba, u) * (1 + .4 * Math.sin(Math.PI * clamp(pop))), [bx, by] = s12On(ba, u, r), spin = (ba - 35) * .24;
    bfSnowball(c, bx, by, r, { spin, lift: 12 });
    // what sticks to it: a bill (the cash), See's, the float
    const items = [['cash', -2.2], ['sees', -.5], ['tank', 1.1]];
    items.forEach(([id, base], i) => {
      const k = v(id); if (k <= 0) return; const an = spin + base, sx = bx + Math.cos(an) * r * .55, sy = by + Math.sin(an) * r * .55, q = bfIO(k);
      const x0 = bx + 300 - 80 * i, y0 = by - 380, px = x0 + (sx - x0) * q, py = y0 + (sy - y0) * q - 120 * Math.sin(Math.PI * q), rot = .7 * (1 - q) + an * .25 * q;
      if (id === 'cash') bfBill(c, px, py, 104, { rot, lift: 16, a: clamp(k * 4) });
      else if (id === 'sees') bfLogo(c, 'see-s-candies-logo', px, py, 124, 66, clamp(k * 4), { rot });
      else { c.save(); c.translate(px, py); c.rotate(rot); c.scale(.3, .3); bfTank(c, 0, 0, 300, 270, { level: .62, lift: 14, a: clamp(k * 4) }); c.restore(); }
    });
  }
  // ── the machine's three parts: the third is the snowball ──
  bfPart(c, 1, 930, 170, v('p1'), s12Logo('see-s-candies-logo', .72), { r: 66 });
  bfPart(c, 2, 1100, 170, v('p2'), s12TankIn, { r: 66 });
  bfPart(c, 3, 1270, 170, v('p3'), s12BallIn, { r: 66 });
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
