// SC 09 · the-pipe (round 4, docs/buffett/plans/05-16-staging.md): a cream sheet over the letter; three tanks joined
// (National Indemnity's, GEICO's, General Re's); a navy panel, the float a bar a decade from $19M in 1967 to $178B, the
// tanks shrunk to its corner; the panel leaves: one FLOAT tank, a green pipe from it branching to the Coca-Cola bottle
// (1988), the BNSF train (2010), Apple (2016), green dots running in it; the cash they send back runs home along the
// bottom; a navy panel, the frame: Berkshire as the business, every bill up way 1, one coin down way 2 (1967 · 10¢); the
// panel leaves: the loop turning, smaller, and the machine's parts counted over it: 1, 2 and an empty 3.
// Page pixels (1600 × 900).
const S9_TANKS = [[380, 'NATIONAL INDEMNITY', null], [800, null, 'geico-logo'], [1220, null, 'general-re-logo']];
const S9_FLOAT = [['1967', .019], ['1970', .039], ['1980', .237], ['1990', 1.6], ['2000', 27.9], ['2010', 65.8], ['2020', 138], ['2025', 178]];
// style-2's circuit (docs/buffett2/rollout.md): the FLOAT drum at the left; a green fan (a trunk, three branches) and a
// yellow fan over it to three die-cut stickers; each sticker's cash flies home along a pen arc into the drum's mouth.
const S9_TK = { x: 340, y: 510, w: 330, h: 380 };
const S9_ROWS = [250, 510, 770], S9_FORK = 640, S9_G = 850, S9_Y = 955;
// [sticker, x, y, h, rot, year, its block's x, y, a logo (cut from its own shape)]
const S9_ENDS = [['cut-bottle', 1075, 250, 300, -.04, '1988', 1232, 196, 0], ['cut-train', 1278, 510, 150, .012, '2010', 1440, 384, 0], ['apple-logo', 1068, 768, 150, -.03, '2016', 1232, 760, 1]];
// the arcs home, from each sticker to the drum's mouth: [start, control 1, control 2]
const S9_HOME = [[[1012, 226], [880, 96], [560, 104]], [[1000, 448], [850, 330], [560, 196]], [[1000, 724], [800, 620], [556, 300]]];
const s9Mouth = () => [S9_TK.x + 26, S9_TK.y - S9_TK.h / 2 + 34];
const s9Bez = (P, C1, C2, Q, u) => { const m = 1 - u; return [m * m * m * P[0] + 3 * m * m * u * C1[0] + 3 * m * u * u * C2[0] + u * u * u * Q[0], m * m * m * P[1] + 3 * m * m * u * C1[1] + 3 * m * u * u * C2[1] + u * u * u * Q[1]]; };
const s9Len = (pts) => pts.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]), 0);
/** Where d px along a path is (null past either end). */
function s9At(pts, d) { if (d < 0) return null; let s = d; for (let i = 0; i + 1 < pts.length; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], l = Math.hypot(x1 - x0, y1 - y0); if (s <= l) return [x0 + (x1 - x0) * s / l, y0 + (y1 - y0) * s / l]; s -= l; } return null; }
/** The two fans' paths: green from the drum's side (a trunk, then up, straight, down at the fork); yellow from the trunk
 *  curving out to each row, its head further right. */
function s9Paths() {
  const x0 = S9_TK.x + S9_TK.w / 2 - 24, my = S9_TK.y;
  const green = S9_ROWS.map((ry) => ry === my ? [[x0, my], [S9_G, my]] : [[x0, my], [S9_FORK, my], [S9_FORK, ry], [S9_G, ry]]);
  const yellow = S9_ROWS.map((r0) => { if (r0 === my) return [[S9_FORK - 30, my], [S9_Y - 22, my]]; const ry = r0 + (my - r0) * .13, P = [S9_FORK - 30, my], C1 = [S9_FORK + 150, my], C2 = [S9_FORK + 90, ry], Q = [S9_FORK + 250, ry], out = []; for (let i = 0; i <= 20; i++) out.push(s9Bez(P, C1, C2, Q, i / 20)); out.push([S9_Y, ry]); return out; });
  return { green, yellow };
}
/** One fan as one die-cut: every band's white edge first (so they join), then the colour; a head at each band's end. */
function s9Band(c, paths, ks, hw, col, lift) {
  const live = paths.map((p, i) => ks[i] > 0 ? cgPart(p, ks[i]) : null).filter(p => p && p.length > 1); if (!live.length) return;
  const xs = paths.flat().map(p => p[0]), ys = paths.flat().map(p => p[1]), x0 = Math.min(...xs) - hw * 3, x1 = Math.max(...xs) + hw * 3, y0 = Math.min(...ys) - hw * 3, y1 = Math.max(...ys) + hw * 3, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  kxCut(c, cx, cy, x1 - x0, y1 - y0, { lift, a: 1, sk: .55 }, (g) => {
    const head = (p, grow) => { const [a, b] = [p[p.length - 2], p[p.length - 1]], an = Math.atan2(b[1] - a[1], b[0] - a[0]), L = hw * 2.1 + grow, W = hw * 1.45 + grow; g.save(); g.translate(b[0] - cx, b[1] - cy); g.rotate(an); g.beginPath(); g.moveTo(L, 0); g.lineTo(0, -W); g.lineTo(0, W); g.closePath(); g.fill(); g.restore(); };
    const run = (p, wd) => { g.beginPath(); g.moveTo(p[0][0] - cx, p[0][1] - cy); for (let i = 1; i < p.length; i++) g.lineTo(p[i][0] - cx, p[i][1] - cy); g.lineWidth = wd; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); };
    // (a head only once the band runs along its last stretch, so a branch never points up or down as it grows)
    const done = (p) => { const n = p.length, a = p[n - 2], b = p[n - 1]; return Math.abs(b[1] - a[1]) < Math.abs(b[0] - a[0]) * .6 && Math.hypot(b[0] - a[0], b[1] - a[1]) > 1; };
    g.strokeStyle = g.fillStyle = CG.sticker; g.lineJoin = 'round'; live.forEach(p => { run(p, hw * 2 + 20); if (done(p)) head(p, 12); });
    g.strokeStyle = g.fillStyle = col; live.forEach(p => { run(p, hw * 2); if (done(p)) head(p, 0); });
    // (a print's grain on the colour)
    g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(20,30,20,.10)'; for (let i = 0; i < 900; i++) g.fillRect(x0 - cx + (x1 - x0) * hash(i, 91), y0 - cy + (y1 - y0) * hash(i, 92), 1.6, 1.6); g.restore();
  });
}
/** The circuit's fans drawn on as k: the trunk, then the branches; coins ride the yellow arrows out (dots). */
function s9Fan(c, k, dots, out = 1) {
  const { green, yellow } = s9Paths(), gk = green.map((p, i) => i === 1 ? clamp(k / .7) : clamp((k - .2) / .6)), yk = yellow.map(() => clamp((k - .62) / .38));
  s9Band(c, green, gk, 30, CG.green, 8);
  s9Band(c, yellow, yk, 21, CG.yellow, 14);
  if (dots > 0 && k >= 1 && out > 0) yellow.forEach((p, i) => { const L = s9Len(p); for (let j = 0; j < 2; j++) { const u = (dots * .28 + j / 2 + i * .17) % 1, q = s9At(p, L * u * .92); if (q) cgCoin(c, q[0], q[1], 17, { sq: .35 + .3 * Math.abs(Math.sin(u * 9 + i)), lift: 18, a: out * clamp(u * 10) * clamp((1 - u) * 10) }); } });
}
/** A sticker's cash flying home: a dashed pen arc into the drum's mouth (drawn on as k), coins along it (f: seconds). */
function s9Home(c, i, k, f) {
  const [P, C1, C2] = S9_HOME[i], Q = s9Mouth(), pts = []; for (let j = 0; j <= 40; j++) pts.push(s9Bez(P, C1, C2, Q, j / 40));
  const part = cgPart(pts, k); c.save(); c.setLineDash([16, 13]); c.lineCap = 'round'; c.strokeStyle = 'rgba(36,34,30,.6)'; c.lineWidth = 4.5; c.beginPath(); part.forEach((q, j) => j ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.stroke(); c.restore();
  if (k >= 1) { const b = pts[pts.length - 1], a = pts[pts.length - 4], an = Math.atan2(b[1] - a[1], b[0] - a[0]); c.save(); c.translate(b[0], b[1]); c.rotate(an); c.strokeStyle = 'rgba(36,34,30,.7)'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(-26, -15); c.lineTo(0, 0); c.lineTo(-26, 15); c.stroke(); c.restore(); }
  if (f <= 0) return;
  for (let j = 0; j < 3; j++) { const u = (f * .3 + j / 3 + i * .21) % 1; if (u > k) continue; const q = s9Bez(P, C1, C2, Q, u); cgCoin(c, q[0], q[1], 24, { rot: u * 3 + i, sq: .3 + .6 * Math.abs(Math.cos(u * 7 + j)), lift: 20, a: clamp(u * 12) * clamp((1 - u) * 9) }); }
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
    const ft = v('ftank'); if (ft > 0) { const L = bfLand(ft); c.save(); c.translate(S9_TK.x, S9_TK.y); c.scale(L.sc, L.sc); bfTank(c, 0, 0, S9_TK.w, S9_TK.h, { a: L.a, level: .5 + .26 * clamp(rf / 7) + .015 * Math.sin(tt * 1.7), tap: v('ftap'), inF: v('inF'), plate: 'FLOAT', plate2: 'FLOAT', plateK: 1, turn: 1, wave: tt * .3, lift: L.lift + 4 }); c.restore(); }
    // (the-circuit: $178B on a yellow block over the drum's mouth while the figure is said; gone under the footage)
    const fb = v('f178'); if (fb > 0) cgHi(c, [['$178B', 84]], S9_TK.x + 6, 244, fb, { size: 84, rot: -.03, seed: 71 });
    // (autopilot's callback: his cut-out beside the drum, its tap's valve wheel; he lifts away and the wheel keeps turning)
    const bu = v('buff'), bo = bfIO(v('buffOut'));
    if (bu > 0 && v('ftap') > 0) s9Valve(c, 178, 228, tt, clamp(bu * 3));
    if (bu > 0 && bo < 1) bfCut(c, 'cut-buffett', 66, 566 - 90 * bo, 400, { lift: 12 + 80 * bo, a: (1 - bo) * clamp(bu * 3), sc: 1 + .06 * bo, rot: -.02 });
    if (pk > 0) s9Fan(c, pk, v('dots'), 1 - clamp(rk * 3));   // (the coins riding out give way to the coins flying home)
    S9_ENDS.forEach(([id, x, y, h, rot, yr, yx, yy, logo], i) => { const k = v(['bottle', 'train', 'apple'][i]); if (k > 0) { if (logo) cgLogoCut(c, id, x, y, h, k, { rot }); else cgLand(c, id, x, y, h, k, { rot }); } cgHi(c, yr, yx, yy, v('y' + (i + 1)), { size: 50, seed: 70 + i }); });
    if (rk > 0) for (let i = 0; i < 3; i++) s9Home(c, i, rk, rf);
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
