// SC 09 · the-pipe (round 4, docs/buffett/plans/05-16-staging.md): a cream sheet over the letter; three tanks joined
// (National Indemnity's, GEICO's, General Re's); a navy panel, the float a bar a decade from $19M in 1967 to $178B, the
// tanks shrunk to its corner; the panel leaves: one FLOAT tank, a green pipe from it branching to the Coca-Cola bottle
// (1988), the BNSF train (2010), Apple (2016), green dots running in it; the cash they send back runs home along the
// bottom; a navy panel, the frame: Berkshire as the business, every bill up way 1, one coin down way 2 (1967 · 10¢); the
// panel leaves: the loop turning, smaller, and the machine's parts counted over it: 1, 2 and an empty 3.
// Page pixels (1600 × 900).
const S9_TANKS = [[380, 'NATIONAL INDEMNITY', null], [800, null, 'geico-logo'], [1220, null, 'general-re-logo']];
const S9_FLOAT = [['1967', .019], ['1970', .039], ['1980', .237], ['1990', 1.6], ['2000', 27.9], ['2010', 65.8], ['2020', 138], ['2025', 178]];
// style-2's circuit (the creator's references, 2026-12-05): the FLOAT drum at the left; the green bands curve straight out
// of it as one die-cut (the middle one on to the train; the top and bottom ones up and down, then right, ending short);
// yellow S-curves come out from under the middle band to the top and bottom rows and run on past the green heads to the
// ends. The ends are footage cards that keep playing (Coca-Cola bottling 1988, a BNSF train 2010) and Apple's logo (2016),
// so nothing flashes by; never a dividend: SHAREHOLDERS, $0; their cash comes home along one yellow band over the top
// and drops into the drum's mouth, its level rising.
const S9_TK = { x: 340, y: 510, w: 330, h: 380 }, S9_TKR = S9_TK.x + S9_TK.w / 2;
const S9_ROWS = [260, 510, 760];
const S9_GREEN = [[[S9_TKR - 8, 436], [590, 436], [590, 260], [730, 260]], [[S9_TKR - 8, 510], [1010, 510]], [[S9_TKR - 8, 584], [590, 584], [590, 760], [730, 760]]];   // (heads' tips ~95 px past the ends; drawn by the drum itself, as its ways: the creator, 2026-12-06, "still did not fixed")
const S9_YELLOW = [[[640, 510], [800, 510], [925, 260], [1000, 260]], [[640, 510], [800, 510], [925, 760], [1000, 760]]];   // (past the green heads, as the references: no overlap)
const S9_RET = [[1170, 760], [1170, 610], [1290, 490], [1290, 96], [365, 96], [365, 300]];   // (from behind Apple, up behind BNSF and Coca-Cola: every company's cash goes home; it rises behind the cards' middles, clear of Coca-Cola's logo on the card's corner: the creator's "fix", 2026-12-06)
// the ends: [footage shot, x, y, width, turn, its second at scene time 0 (it plays at 1×), its logo, the logo's height]
const S9_CARDS = [['br-coke', 1290, 245, 360, -.02, 6.9 - 8.85, 'coca-cola-logo', 54, 24], ['br-bnsf', 1310, 515, 380, .015, 1.5 - 9.85, 'bnsf-railway-logo', 38, 0]];   // (… its logo, the logo's height, how far down from the card's top edge)
const S9_APPLE = [1160, 760, 150], S9_YEARS = [['1988', 1430, 124], ['2010', 1452, 444], ['2016', 1280, 700]];
const S9_SH = { x: 330, y: 798, w: 330, h: 116 };
const s9Mouth = () => [S9_TK.x, S9_TK.y - S9_TK.h / 2 + 30];
const s9Bez = (P, C1, C2, Q, u) => { const m = 1 - u; return [m * m * m * P[0] + 3 * m * m * u * C1[0] + 3 * m * u * u * C2[0] + u * u * u * Q[0], m * m * m * P[1] + 3 * m * m * u * C1[1] + 3 * m * u * u * C2[1] + u * u * u * Q[1]]; };
const s9Len = (pts) => pts.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]), 0);
/** Where d px along a path is (null past either end). */
function s9At(pts, d) { if (d < 0) return null; let s = d; for (let i = 0; i + 1 < pts.length; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], l = Math.hypot(x1 - x0, y1 - y0); if (s <= l) return [x0 + (x1 - x0) * s / l, y0 + (y1 - y0) * s / l]; s -= l; } return null; }
/** A clip's length in seconds (its sheets on the board), to keep a card playing when the scene runs past it. */
const __s9Len = new Map();
function s9ClipLen(shot) { if (__s9Len.has(shot)) return __s9Len.get(shot); const p0 = _asset(shot + '-p0'); if (!p0 || !p0.clip) return 0; let n = 0; while (_asset(shot + '-p' + n)) n++; const L = n * p0.clip.frames / p0.clip.fps; __s9Len.set(shot, L); return L; }
/** The fans drawn on as k: the green out of the drum first (the middle one leading; the drum draws them, as its ways, in
 *  its own cut: s9Ways), then the yellow from under the middle band (drawn before the drum); coins ride them out (dots,
 *  drawn after it), close to the band (a short shadow: the creator's "fix shadows"). */
const s9Ways = (k) => { const gk = [clamp((k - .2) / .45), clamp(k / .55), clamp((k - .2) / .45)]; return S9_GREEN.map((pts, i) => ({ pts: pts.map(p => [p[0] - S9_TK.x, p[1] - S9_TK.y]), k: gk[i] })); };
function s9Yellow(c, k) { const yk = clamp((k - .55) / .45); if (yk > 0) cgRoutes(c, S9_YELLOW.map(pts => ({ pts, k: yk })), { w: 46, col: 'yellow', R: 84, lift: 7 }); }
function s9Fan(c, k, dots, out = 1) {
  // (from the drum's wall, and the yellow ones from where they come out from under the green: no coin fades in mid-band)
  if (dots > 0 && k >= 1 && out > 0) [S9_YELLOW[0], S9_GREEN[1], S9_YELLOW[1]].forEach((pts, i) => { const R = i === 1 ? 70 : 84, L = cgLen(pts, R), d0 = i === 1 ? 6 : 170, d1 = L - 40; for (let j = 0; j < 2; j++) { const u = (dots * .2 + j / 2 + i * .29) % 1, d = d0 + (d1 - d0) * u, q = cgAlong(pts, d, R); const e = clamp((d - d0) / 26) * clamp((d1 - d) / 26); if (q && e > 0) cgCoin(c, q[0], q[1], 19 * (.4 + .6 * e), { sq: .5, rot: q[2] * .3, lift: 4, a: out }); } });   // (a coin pops out at full ink, small to full size: a half-faded coin read as a ghost)
}
/** A footage card at one end, landing as k, playing at 1× from the scene's clock (it loops when a long scene outruns it). */
function s9Card(c, i, k, tt) {
  if (k <= 0) return; const [shot, x, y, w, rot, s0, logo, lh, ldy] = S9_CARDS[i], L = bfLand(k), len = s9ClipLen(shot);
  let t = Math.max(0, s0 + tt); if (len > 4 && t > len - .1) { const a0 = Math.max(0, s0 + 8.8); t = a0 + ((t - a0) % Math.max(1, len - .1 - a0)); }
  c.save(); c.translate(x, y - (L.lift - 8) * .5); c.scale(L.sc, L.sc); c.translate(-x, -y);
  bfFootage(c, shot, t, { k: clamp(k * 1.4), go: 1, to: [x, y, w, rot] });
  c.restore();
  cgLogoCut(c, logo, x - w / 2 + 66 + ldy * 1.2, y - w * 9 / 32 - 4 + ldy, lh, clamp(k * 2 - .7), { rot: -.03 });   // (on its top corner: clear of the card under it)
}
/** Never a dividend: a SHAREHOLDERS card under the drum; DIVIDEND struck out in red, $0 on a yellow block. */
function s9Holders(c, k, xk) {
  if (k <= 0) return; const L = bfLand(k), S = S9_SH, y = S.y - (L.lift - 8) * .5;
  sheet(c, S.x, y, S.w * L.sc, S.h * L.sc, { lift: L.lift + 2, a: L.a, rot: -.015, kx: { col: CG.paper } });
  cgCaps(c, 'SHAREHOLDERS', S.x, y - 22, { size: 38, track: 2, a: L.a });
  cgCaps(c, 'DIVIDEND', S.x - 52, y + 28, { size: 30, col: CG.grey, track: 1, a: L.a });
  if (xk > 0) { marker(c, [[S.x - 132, y + 32], [S.x + 28, y + 22]], { col: BF.red, lw: 9, k: clamp(xk * 1.6), seed: 4 }); cgHi(c, [['$0', 62]], S.x + 104, y + 24, clamp(xk * 1.6 - .5), { size: 62, rot: -.05, seed: 77 }); }
}
/** The cash home: one yellow band from behind the last company, up behind the others, over the top and down into the
 *  drum's mouth (drawn on as k); under the drum's rim. */
function s9Return(c, k) { if (k > 0) cgRoutes(c, [{ pts: S9_RET, k }], { w: 46, col: 'yellow', R: 84, lift: 9 }); }
// its coins: one every 190 px along the band at 400 px a second; out of its end they fall into the pool onto the drum's
// heap (bfTank's, at its lower right), which grows as they land (the creator, 2026-12-06: "should drop coins in pool");
// at f = 0 the band is already full of them
const S9_CASH = { gap: 190, speed: 400 };
const s9HeapTop = () => [S9_TK.x + 62, S9_TK.y + 56];   // (bfTank's pour lands here for a 330-wide drum: its heap's top)
/** The coins coming home at f seconds: drawn riding the band (ride) or falling into the pool (fall); returns how many have landed. */
function s9Cash(c, f, part) {
  if (f <= 0) return 0; const L = cgLen(S9_RET, 84), E = S9_RET.at(-1), H = s9HeapTop(), F = Math.hypot(H[0] - E[0], H[1] - E[1]), s = f * S9_CASH.speed;
  let landed = 0;
  for (let i = -Math.floor(L / S9_CASH.gap); ; i++) {
    const d = s - i * S9_CASH.gap; if (d < 0) break; if (d > L + F) { landed++; continue; }
    if (d <= L) { if (part === 'ride') { const q = cgAlong(S9_RET, d, 84); if (q) cgCoin(c, q[0], q[1], 19, { sq: .5, rot: q[2] * .3, lift: 4 }); } continue; }
    if (part !== 'fall') continue;
    const u = (d - L) / F, p = u * u * .55 + u * .45;   // (it speeds up as it falls, straight down out of the band, then on to the heap)
    const x = E[0] + (H[0] - E[0]) * p * p, y = E[1] + (H[1] - E[1]) * p;
    cgCoin(c, x, y, 19 + 5 * u, { sq: .3 + .6 * Math.abs(Math.cos(u * 5 + i)), rot: (hash(i, 7) - .5) * 1.2, lift: 10 });
  }
  return landed;
}
/** A valve wheel on the drum's tap, turning (its rim the pipes' green, cream between the spokes). */
function s9Valve(c, x, y, tt, a) {
  const r = 40; kxCut(c, x, y, r * 2 + 24, r * 2 + 24, { lift: 16, a, sk: .6 }, (g) => {
    g.fillStyle = CG.sticker; g.beginPath(); g.arc(0, 0, r + 9, 0, Math.PI * 2); g.fill();
    g.strokeStyle = CG.green; g.lineWidth = 11; g.beginPath(); g.arc(0, 0, r - 4, 0, Math.PI * 2); g.stroke();
    g.save(); g.rotate(tt * 1.6); g.lineWidth = 7; g.lineCap = 'round'; for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(0, 0); g.lineTo(r - 6, 0); g.stroke(); } g.restore();
    g.fillStyle = CG.greenDeep; g.beginPath(); g.arc(0, 0, 10, 0, Math.PI * 2); g.fill(); g.fillStyle = CG.yellow; g.beginPath(); g.arc(0, 0, 5, 0, Math.PI * 2); g.fill();
  });
}
/** The loop's place on the page: 1 (as staged) … smaller and lower, room above it for the parts. */
const s9G = (c, u) => { c.translate(800, 450 + 70 * u); c.scale(1 - .2 * u, 1 - .2 * u); c.translate(-800, -450); };
const s9Logo = (id, f = .66) => (g, r) => { const it = _asset(id); if (!it || !it.img) return; const s = Math.min(r * 2 * f / it.w, r * 2 * f / it.h); g.drawImage(it.img, -it.w * s / 2, -it.h * s / 2, it.w * s, it.h * s); };
function draw(c, p, ch, x) {
  const v = (k, d = 0) => ch[k] === undefined ? d : ch[k], tt = v('tt'), lu = bfIO(v('loop'));
  c.save(); c.translate(-800, -450);
  // ── style-2's circuit on cream paper: the FLOAT drum; a green fan and a yellow one over it to three die-cut stickers (the
  //    bottle 1988, the train 2010, Apple 2016), each year on a yellow block; their cash flies home along pen arcs into the
  //    drum's mouth, and its level rises ──
  const pp = v('paper');
  if (pp > 0) {
    const pdx = 1900 * (1 - bfIO(pp)), pk = v('pipe'), rk = v('ret'), rf = v('retF');
    sheet(c, 800 + pdx, 450, 2300, 1100, { lift: 4, kx: { col: CG.paper, bend: 0 } }, (g) => { g.save(); g.translate(-800, -450); g.drawImage(cgPaperCanvas(), 0, 0, 2300, 1100, -350, -100, 2300, 1100); g.restore(); });
    c.save(); c.translate(pdx, 0); s9G(c, lu);
    // the cash home goes under the drum's rim (it drops into the mouth) and under the first card (it starts there)
    s9Return(c, rk); s9Cash(c, rk >= 1 ? rf : 0, 'ride');
    if (pk > 0) s9Yellow(c, pk);   // (out from under the drum's middle way)
    const landed = rk >= 1 ? s9Cash(null, rf, 'count') : 0;
    const ft = v('ftank'); if (ft > 0) { const L = bfLand(ft); c.save(); c.translate(S9_TK.x, S9_TK.y); c.scale(L.sc, L.sc); bfTank(c, 0, 0, S9_TK.w, S9_TK.h, { a: L.a, level: .76 + .12 * clamp(landed / 8) + .015 * Math.sin(tt * 1.7), plate: 'FLOAT', plate2: 'FLOAT', plateK: 1, plateX: -72, turn: 1, wave: tt * .3, lift: L.lift + 4, heap: Math.min(10, 3 + landed), ways: pk > 0 ? s9Ways(pk) : null, waysW: 56, waysR: 70 }); c.restore(); }
    if (rk >= 1) s9Cash(c, rf, 'fall');   // (FLOAT sits left of centre, as style-2's FLOAT POOL: the coins fall in on its right, onto the heap)
    // ($178B on a yellow block over the drum's mouth while the figure is said)
    const fb = v('f178'); if (fb > 0) cgHi(c, [['$178B', 84]], S9_TK.x + 6, 244, fb, { size: 84, rot: -.03, seed: 71 });
    // (autopilot's callback: his cut-out beside the drum; he lifts away and the circuit runs on)
    const bu = v('buff'), bo = bfIO(v('buffOut'));
    if (bu > 0 && bo < 1) bfCut(c, 'cut-buffett', 66, 566 - 90 * bo, 400, { lift: 12 + 80 * bo, a: (1 - bo) * clamp(bu * 3), sc: 1 + .06 * bo, rot: -.02 });
    if (pk > 0) s9Fan(c, pk, v('dots'));
    s9Card(c, 0, v('bottle'), tt); s9Card(c, 1, v('train'), tt);
    const ap = v('apple'); if (ap > 0) cgLogoCut(c, 'apple-logo', S9_APPLE[0], S9_APPLE[1], S9_APPLE[2], ap, { rot: -.03 });
    S9_YEARS.forEach(([yr, yx, yy], i) => cgHi(c, yr, yx, yy, v('y' + (i + 1)), { size: 50, seed: 70 + i }));
    s9Holders(c, v('sh'), v('div'));
    c.restore();
  }
  // ── a navy panel: the float, a bar a decade ──
  const n1 = v('navy1');
  if (n1 > 0 && n1 < 2) {
    bfNavy(c, n1); const ox = n1 <= 1 ? 1900 * (1 - bfIO(n1)) : -1900 * bfIO(n1 - 1);
    c.save(); c.translate(ox, 0);
    const X0 = 330, DX = 150, B0 = 760, HM = 540;
    const bk = clamp(v('bars') * 8);
    cgTape(c, 'THE FLOAT', 860, 150, bk, { size: 54, rot: -.015, seed: 23 });
    // every decade's slot from the start, chalked faintly at its final height (the frame is never empty; the bars fill them)
    if (bk > 0) S9_FLOAT.forEach(([yr, val], i) => {
      const h = Math.max(7, val / 178 * HM), xx = X0 + i * DX, k = clamp(v('bars') * 8 - i);
      c.save(); c.globalAlpha = .3 * bk * (1 - k); c.setLineDash([10, 9]); c.strokeStyle = BF.chalk; c.lineWidth = 3; c.strokeRect(xx - 48, B0 - h, 96, h); c.restore();
      bfT(c, yr, xx, B0 + 44, { size: 34, col: BF.chalk, a: bk * (.4 + .6 * clamp(k * 3)), track: 1 });
    });
    S9_FLOAT.forEach(([yr, val], i) => {
      const k = clamp(v('bars') * 8 - i); if (k <= 0) return; const h = Math.max(7, val / 178 * HM) * bfOut(k), xx = X0 + i * DX;
      bfSheet(c, xx, B0 - h / 2, 96, h, i === 7 ? BF.amber : BF.chalk, { lift: 6 });
    });
    const ti = v('tie'); if (ti > 0) { const ax = 144, ay = 304, bx = X0 - 34, by = B0 - 126; c.save(); c.setLineDash([14, 11]); c.strokeStyle = BF.amber; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(ax, ay); c.lineTo(ax + (bx - ax) * bfOut(ti), ay + (by - ay) * bfOut(ti)); c.stroke(); c.restore(); }   // (from National Indemnity's drum to the top of the $19M tag, never through it)
    if (v('bars') > 0) { c.save(); c.fillStyle = BF.amber; c.beginPath(); c.arc(X0, B0 - 4, 14, 0, Math.PI * 2); c.fill(); c.restore(); }
    bfTag(c, '$19M', X0, B0 - 74, v('f19'), { size: 56 }); bfTag(c, '$178B', X0 + 7 * DX, B0 - HM - 66, v('f178'), { size: 60 });
    c.restore();
  }
  // ── the three tanks, joined (shrinking into the panel's corner, leaving with it) ──
  const t1 = v('tank1');
  if (t1 > 0 && v('tanksOut') < 1) {
    const mu = bfIO(v('mini')), ox = n1 > 1 ? -1900 * bfIO(n1 - 1) : 0;
    c.save(); c.translate(ox, 0); c.translate(800 + (320 - 800) * mu, 540 + (215 - 540) * mu); c.scale(1 - .58 * mu, 1 - .58 * mu); c.translate(-800, -540);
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
