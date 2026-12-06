// SC 09 · the-pipe (round 4, docs/buffett/plans/05-16-staging.md): a cream sheet over the letter; three tanks joined
// (National Indemnity's, GEICO's, General Re's); a navy panel, the float a bar a decade from $19M in 1967 to $178B, the
// tanks shrunk to its corner; the panel leaves: one FLOAT tank, a green pipe from it branching to the Coca-Cola bottle
// (1988), the BNSF train (2010), Apple (2016), green dots running in it; the cash they send back runs home along the
// bottom; a navy panel, the frame: Berkshire as the business, every bill up way 1, one coin down way 2 (1967 · 10¢); the
// panel leaves: the loop turning, smaller, and the machine's parts counted over it: 1, 2 and an empty 3.
// Page pixels (1600 × 900).
const S9_TANKS = [[380, 'NATIONAL INDEMNITY', null], [800, null, 'geico-logo'], [1220, null, 'general-re-logo']];
const S9_FLOAT = [['1967', .019], ['1970', .039], ['1980', .237], ['1990', 1.6], ['2000', 27.9], ['2010', 65.8], ['2020', 138], ['2025', 178]];
const S9_TK = { x: 300, y: 490, w: 330, h: 380 };
const S9_P = { trunk: [[465, 490], [700, 490]], b1: [[700, 490], [700, 190], [893, 190]], b2: [[700, 490], [912, 490]], b3: [[700, 490], [700, 760], [880, 760]], ret: [[1170, 656], [1170, 862], [300, 862], [300, 692]] };
const s9Len = (pts) => pts.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]), 0);
/** Where d px along a path is (null past either end). */
function s9At(pts, d) { if (d < 0) return null; let s = d; for (let i = 0; i + 1 < pts.length; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], l = Math.hypot(x1 - x0, y1 - y0); if (s <= l) return [x0 + (x1 - x0) * s / l, y0 + (y1 - y0) * s / l]; s -= l; } return null; }
/** A path drawn on as k (0…1 of its length). */
function s9Stroke(g, pts, k) { if (k <= 0) return; const L = s9Len(pts) * clamp(k); let s = 0; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 0; i + 1 < pts.length; i++) { const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); if (s + l >= L) { const u = (L - s) / l; g.lineTo(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u); break; } g.lineTo(pts[i + 1][0], pts[i + 1][1]); s += l; } g.stroke(); }
/** The green pipe: a dark rim, the pipe, a light line down it. */
function s9Pipe(g, pts, k, w = 30) { if (k <= 0) return; g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#145C3C'; g.lineWidth = w + 8; s9Stroke(g, pts, k); g.strokeStyle = '#2A9163'; g.lineWidth = w; s9Stroke(g, pts, k); g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = w * .22; g.translate(-w * .18, -w * .18); s9Stroke(g, pts, k); g.restore(); }
/** The loop's place on the page: 1 (as staged) … smaller and lower, room above it for the parts. */
const s9G = (c, u) => { c.translate(800, 450 + 70 * u); c.scale(1 - .2 * u, 1 - .2 * u); c.translate(-800, -450); };
const s9Logo = (id, f = .66) => (g, r) => { const it = _asset(id); if (!it || !it.img) return; const s = Math.min(r * 2 * f / it.w, r * 2 * f / it.h); g.drawImage(it.img, -it.w * s / 2, -it.h * s / 2, it.w * s, it.h * s); };
function draw(c, p, ch, x) {
  const v = (k, d = 0) => ch[k] === undefined ? d : ch[k], tt = v('tt'), lu = bfIO(v('loop'));
  c.save(); c.translate(-800, -450);
  // ── a cream sheet over the letter; the pipe on it ──
  const pp = v('paper');
  if (pp > 0) {
    const pdx = 1900 * (1 - bfIO(pp)), pk = v('pipe'), rk = v('ret');
    bfSheet(c, 800 + pdx, 450, 1800, 1100, BF.cream, { lift: 4 }, (g) => {
      g.save(); g.translate(-800, -450);
      g.fillStyle = 'rgba(31,42,60,.2)'; for (let yy = 12.5; yy < 1000; yy += 25) for (let xx = -87.5; xx < 1700; xx += 25) { g.beginPath(); g.arc(xx, yy, 2.2, 0, Math.PI * 2); g.fill(); }
      s9G(g, lu);
      if (rk > 0) { g.save(); g.setLineDash([22, 14]); g.lineCap = 'round'; g.strokeStyle = '#2A9163'; g.globalAlpha = .75; g.lineWidth = 12; s9Stroke(g, S9_P.ret, rk); g.restore(); }
      if (pk > 0) {
        s9Pipe(g, S9_P.trunk, clamp(pk / .35)); const bk = clamp((pk - .35) / .65); s9Pipe(g, S9_P.b1, bk); s9Pipe(g, S9_P.b2, bk); s9Pipe(g, S9_P.b3, bk);
        const dt = v('dots'); if (dt > 0) { g.save(); g.fillStyle = '#B9F0D2'; for (const br of ['b1', 'b2', 'b3']) { const pts = S9_P.trunk.concat(S9_P[br].slice(1)), L = s9Len(pts); for (let d = (dt * 170) % 70; d < L; d += 70) { const q = s9At(pts, d); if (q && d < L * (pk >= 1 ? 1 : 0)) { g.beginPath(); g.arc(q[0], q[1], 6, 0, Math.PI * 2); g.fill(); } } } g.restore(); }
      }
      g.restore();
    });
    // the pipe's ends: the FLOAT tank, the bottle, the train, Apple, their years (and the cash coming home along the bottom)
    c.save(); c.translate(pdx, 0); s9G(c, lu);
    const rf = v('retF'); if (rf > 0 && rk > 0) { const L = s9Len(S9_P.ret); for (let i = 0; i < 12; i++) { const d = rf * 230 - i * 210; if (d < 0) break; const dd = d % (L + 60); const q = s9At(S9_P.ret, dd); if (q) bfBill(c, q[0], q[1], 96, { back: i % 2 === 0, lift: 8, a: clamp(dd / 50) * clamp((L - dd) / 60) }); } }
    const ft = v('ftank'); if (ft > 0) { const L = bfLand(ft); c.save(); c.translate(S9_TK.x, S9_TK.y); c.scale(L.sc, L.sc); bfTank(c, 0, 0, S9_TK.w, S9_TK.h, { a: L.a, level: .6 + .015 * Math.sin(tt * 1.7), tap: v('ftap'), inF: v('inF'), plate: 'FLOAT', plate2: 'FLOAT', plateK: 1, turn: 1, wave: tt * .3, lift: L.lift + 4 }); c.restore(); }
    const bo = v('bottle'); if (bo > 0) { const L = bfLand(bo); c.save(); c.translate(990, 190); c.scale(L.sc, L.sc); bfPrint(c, 'coca-cola-bottle', 0, 0, 190, 250, { a: L.a, lift: L.lift + 2, rot: -.02, fy: .45 }); c.restore(); }
    const tr = v('train'); if (tr > 0) { const L = bfLand(tr); c.save(); c.translate(1170, 490); c.scale(L.sc, L.sc); bfPrint(c, 'bnsf-freight-train', 0, 0, 500, 320, { a: L.a, lift: L.lift + 2, rot: .015 }); c.restore(); }
    bfLogo(c, 'apple-logo', 1000, 760, 230, 150, v('apple'), { rot: -.02 });
    bfTag(c, '1988', 1150, 150, v('y1'), { size: 50 }); bfTag(c, '2010', 1378, 352, v('y2'), { size: 50, rot: .03 }); bfTag(c, '2016', 1190, 764, v('y3'), { size: 50 });
    c.restore();
  }
  // ── a navy panel: the float, a bar a decade ──
  const n1 = v('navy1');
  if (n1 > 0 && n1 < 2) {
    bfNavy(c, n1); const ox = n1 <= 1 ? 1900 * (1 - bfIO(n1)) : -1900 * bfIO(n1 - 1);
    c.save(); c.translate(ox, 0);
    const X0 = 330, DX = 150, B0 = 760, HM = 540;
    bfT(c, 'THE FLOAT', 468, 190, { size: 46, col: BF.chalk, align: 'left', track: 2, a: clamp(v('bars') * 8) });
    S9_FLOAT.forEach(([yr, val], i) => {
      const k = clamp(v('bars') * 8 - i); if (k <= 0) return; const h = Math.max(7, val / 178 * HM) * bfOut(k), xx = X0 + i * DX;
      bfSheet(c, xx, B0 - h / 2, 96, h, i === 7 ? BF.amber : BF.chalk, { lift: 6 });
      bfT(c, yr, xx, B0 + 44, { size: 34, col: BF.chalk, a: clamp(k * 3), track: 1 });
    });
    const ti = v('tie'); if (ti > 0) { c.save(); c.setLineDash([14, 11]); c.strokeStyle = BF.amber; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(134, 266); c.lineTo(134 + (X0 - 134) * bfOut(ti), 266 + (B0 - 14 - 266) * bfOut(ti)); c.stroke(); c.restore(); }
    if (v('bars') > 0) { c.save(); c.fillStyle = BF.amber; c.beginPath(); c.arc(X0, B0 - 4, 14, 0, Math.PI * 2); c.fill(); c.restore(); }
    bfTag(c, '$19M', X0, B0 - 74, v('f19'), { size: 56 }); bfTag(c, '$178B', X0 + 7 * DX, B0 - HM - 66, v('f178'), { size: 60 });
    c.restore();
  }
  // ── the three tanks, joined (shrinking into the panel's corner, leaving with it) ──
  const t1 = v('tank1');
  if (t1 > 0 && v('tanksOut') < 1) {
    const mu = bfIO(v('mini')), ox = n1 > 1 ? -1900 * bfIO(n1 - 1) : 0;
    c.save(); c.translate(ox, 0); c.translate(800 + (250 - 800) * mu, 540 + (200 - 540) * mu); c.scale(1 - .72 * mu, 1 - .72 * mu); c.translate(-800, -540);
    S9_TANKS.forEach(([tx, name, logo], i) => {
      const k = v('tank' + (i + 1)); if (k <= 0) return; const L = bfLand(k);
      c.save(); c.translate(tx, 540); c.scale(L.sc, L.sc);
      bfTank(c, 0, 0, 330, 380, { a: L.a, level: .58 + .02 * Math.sin(tt * 1.6 + i), drain: i < 2 ? 1 : 0, tap: 1, inF: tt * .8 + i * .37, wave: tt * .3 + i, lift: L.lift + 4 });
      // whose drum it is, on its body: the name on black tape, or the company's logo cut out (style-2's FLOAT POOL tape)
      const nk = clamp(k * 1.6 - .5);
      if (name) { cgTape(c, 'NATIONAL', -6, 76, nk, { size: 40, rot: -.02, seed: 11 }); cgTape(c, 'INDEMNITY', 4, 130, clamp(nk * 1.3 - .2), { size: 40, rot: .012, seed: 12 }); }
      if (logo) cgLogoCut(c, logo, 0, 100, logo === 'geico-logo' ? 44 : 84, nk, { rot: (i - 1.5) * .025 });
      c.restore();
    });
    c.restore();
  }
  // ── a navy panel: the frame; Berkshire as the business; way 1 every time; one coin down way 2 ──
  const n2 = v('navy2');
  if (n2 > 0 && n2 < 2) {
    bfNavy(c, n2); const ox = n2 <= 1 ? 1900 * (1 - bfIO(n2)) : -1900 * bfIO(n2 - 1);
    c.save(); c.translate(ox, 0);
    bfWays(c, { track: v('track'), dash: v('dash'), one: v('one'), two: v('two'), tray: v('tray'), owner: 'SHAREHOLDERS', fill: 0, flow1: v('flow1'), earnings: v('earn'), bizK: v('biz'),
      biz: (cc, xx, yy, w, h, L) => { sheet(cc, xx, yy, w, h, { lift: L.lift + 6, a: L.a, rot: .015, kx: { col: BF.card } }, (g) => { const it = _asset('berkshire-hathaway-logo'); if (it && it.img) { const s = Math.min(w * .82 / it.w, h * .5 / it.h); g.drawImage(it.img, -it.w * s / 2, -it.h * s / 2, it.w * s, it.h * s); } }); } });
    const co = v('coin'); if (co > 0) { const q = bfWayAt(2, s9Len([BF_WAYS.chute, BF_WAYS.fork, [BF_WAYS.tray.x - 40, BF_WAYS.fork[1]]]) * Math.min(.999, bfIO(co))); const at = q || [BF_WAYS.tray.x - 40, BF_WAYS.fork[1]]; bfCoin(c, co >= 1 ? BF_WAYS.tray.x : at[0], co >= 1 ? BF_WAYS.tray.y + 30 : at[1], 26, { lift: 9 }); }
    bfFigure(c, BF_WAYS.tray.x, BF_WAYS.tray.y - 196, v('dime'), '10¢', 'A SHARE · 1967', { w: 300, h: 190, size: 100, subSize: 30 });
    c.restore();
  }
  // ── the machine's parts, counted over the loop: See's, the tank, and one still to come ──
  bfPart(c, 1, 600, 110, v('d12'), s9Logo('see-s-candies-logo', .72));
  bfPart(c, 2, 800, 110, v('d12') * clamp(v('d12') * 2 - .3), (g, r) => { g.fillStyle = '#DCE6E1'; g.fillRect(-r * .42, -r * .46, r * .84, r * .9); g.fillStyle = '#2A9163'; g.fillRect(-r * .42, -r * .08, r * .84, r * .52); g.strokeStyle = BF.navy; g.lineWidth = 6; g.strokeRect(-r * .42, -r * .46, r * .84, r * .9); });
  bfPart(c, 3, 1000, 110, v('d3'), (g, r) => bfT(g, '?', 0, 6, { size: r * 1.25, col: BF.navy }));
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
