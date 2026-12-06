// SC 06–07 · float, paid-to-hold, in the collage look (docs/buffett2/plan.md, "The look"): scene 5's yellow gap rises into
// the float tank, a green drum on a ledger grid (premiums fall in as coins, claims leave by the drain as bills);
// CUSTOMERS' MONEY on tape, Buffett's halftone beside it, a pen arrow to him;
// the plate turns over: FLOAT; the level holds while bills pass through, IN = OUT; his own words at the 2000 meeting, full
// screen, on a slip; a navy panel: a bank pays to hold your money, Berkshire's insurers are paid to hold it ($100 in, $90
// out, +$10); the letter, the highlighter on "get paid for holding it". Page pixels (1600 × 900).
const S8_TK = { x: 820, y: 500, w: 700, h: 500 }, S8_LV = .93;   // (the drum, and its level: nearly full, as in the references' FLOAT POOL)
const S8_BAND = { x: 620, y: 720, w: 760, h: 34 };   // (scene 5's yellow gap on its strip of years)
const S8_SHOT = 'ft-2000-float';
const S8_CARD_SC = 1.12;   // (the two cards on the dark ground: 672 × 762)
// his words as he says them (clip seconds, from the pauses in his voice)
const S8_W = 52;
const S8_WORDS = [['The', S8_W], ['float', S8_W], ['in', S8_W], ['no', S8_W], ['way', S8_W], ['is', S8_W], ['limited', S8_W], ['to', S8_W], ['fixed-income', S8_W], ['securities.', S8_W], ['The', S8_W], ['float', S8_W], ['is', S8_W], ['really', S8_W], ['available', S8_W, 1], ['for', S8_W, 1], ['anything', S8_W, 1], ['that', S8_W], ['we', S8_W], ['feel', S8_W], ['is', S8_W], ['the', S8_W], ['most', S8_W], ['intelligent', S8_W], ['at', S8_W], ['any', S8_W], ['given', S8_W], ['time.', S8_W]];
const s8Mix = (a, b, u) => { const p = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * clamp(u)).toString(16).padStart(2, '0')).join(''); };
/** Scene 5's yellow gap at m (the 'tank' channel): it lifts off its strip of years and arcs over the drum's mouth
 *  (0–.4), then shrinks from both ends as it breaks into coins that fall into the drum onto the money at level lv. */
function s8Gap(c, m, TK, lv) {
  const B = S8_BAND, ry = Math.min(TK.h * .1, TK.w * .13), top = TK.y - TK.h / 2 + ry, bot = TK.y + TK.h / 2 - ry, ys = bot - (bot - top - ry * .6) * lv;
  const u = bfIO(clamp(m / .42)), ex = TK.x, ey = TK.y - TK.h / 2 - 64, cx = (B.x + ex) / 2 - 60, cy = Math.min(B.y, ey) - 150;
  const px = (1 - u) * (1 - u) * B.x + 2 * u * (1 - u) * cx + u * u * ex, py = (1 - u) * (1 - u) * B.y + 2 * u * (1 - u) * cy + u * u * ey;
  const w0 = B.w + (TK.w * .62 - B.w) * u, d = clamp((m - .45) / .35), sw = w0 * (1 - d), rot = -.05 * Math.sin(u * Math.PI) + .015 * u;
  if (sw > 2) bfSheet(c, px, py, sw, B.h, BF.amber, { lift: 4 + 18 * Math.sin(u * Math.PI) + 10 * u, rot });
  // the coins: each leaves the strip as its shrinking ends pass it, and falls into the mouth
  const N = 18, cr = Math.max(24, TK.w * .062) * .85;
  for (let i = 0; i < N; i++) {
    const ox = ((i + .5) / N - .5) * w0 * .92, di = 1 - 2 * Math.abs(ox) / w0, f = (m - (.45 + .33 * di + (ox < 0 ? 0 : .018))) / .13; if (f <= 0 || f >= 1) continue;
    const x0 = px + ox, x1 = TK.x + ox * .45 + (hash(i, 41) - .5) * 60, y = py + (ys - 30 - py) * (.35 * f + .65 * f * f);
    cgCoin(c, x0 + (x1 - x0) * f, y, cr, { tilt: i * 1.3 + f * 5, rot: (hash(i, 7) - .5) * 1.2 + f * 2, lift: 16 - 6 * f, a: clamp((1 - f) * 6) });
  }
}
/** A card of the page's own paper, 600 × 680, landing at x, y (its contents are laid on it as stickers). */
function s8Card(c, L, rot) { sheet(c, 0, 0, 600, 680, { lift: L.lift + 4, a: L.a, rot, kx: { col: CG.paper } }, (g) => g.drawImage(cgPaperCanvas(), 400, 200, 600, 680, -300, -340, 600, 680)); }
/** The bank card: A BANK on tape, a halftone bank, YOU under it; $100 goes up into it, 4% a year comes back down. */
function s8Bank(c, x, y, k, o) {
  if (k <= 0) return; const L = bfLand(k), { dep = 0, intr = 0, tt = 0 } = o;
  c.save(); c.translate(x, y); c.scale(L.sc * S8_CARD_SC, L.sc * S8_CARD_SC);
  s8Card(c, L, -.012);
  cgTape(c, 'A BANK', 0, -276, clamp(k * 2 - .4), { size: 58, seed: 11 });
  cgSticker(c, 'cg-bank', 0, -100, 250, { a: L.a, lift: L.lift + 8 });
  cgSticker(c, 'cg-man', 0, 226, 160, { a: L.a, lift: L.lift + 8 }); cgTape(c, 'YOU', 0, 306, clamp(k * 2 - .6), { size: 34, seed: 12 });
  cgArrow(c, -92, 150, -92, 50, bfOut(dep), { col: CG.green, lw: 8, bend: 0, head: 24 }); cgCaps(c, '$100', -124, 104, { size: 72, align: 'right', col: CG.green, a: clamp(dep * 3 - 1) });
  cgArrow(c, 92, 50, 92, 150, bfOut(intr), { lw: 8, bend: 0, head: 24 }); cgHi(c, [['IT PAYS', 34], ['4%', 78]], 196, 104, clamp(intr * 2 - .4), { size: 78, rot: -.03, seed: 15 });
  if (dep > .9) for (let i = 0; i < 3; i++) { const u = ((tt * .55 + i / 3) % 1); bfBill(c, -92, 150 - 110 * u, 86, { rot: -Math.PI / 2, back: i % 2 === 0, lift: L.lift + 12, a: clamp(u * 6) * clamp((1 - u) * 6) }); }
  if (intr > .9) for (let i = 0; i < 2; i++) { const u = ((tt * .4 + i / 2) % 1); cgCoin(c, 92, 50 + 104 * u, 20, { rot: u * 3, lift: L.lift + 12, a: clamp(u * 6) * clamp((1 - u) * 6) }); }
  c.restore();
}
/** The insurer card: Berkshire's logo, ITS INSURERS; the float tank: $100 in at the tap, $90 out at the drain, +$10 kept. */
function s8Insurer(c, x, y, k, o) {
  if (k <= 0) return; const L = bfLand(k), { inn = 0, out = 0, plus = 0, tt = 0 } = o, lg = _asset('berkshire-hathaway-logo');
  c.save(); c.translate(x, y); c.scale(L.sc * S8_CARD_SC, L.sc * S8_CARD_SC);
  sheet(c, 0, 0, 600, 680, { lift: L.lift + 4, a: L.a, rot: .012, kx: { col: CG.paper } }, (g) => {
    g.drawImage(cgPaperCanvas(), 1800, 200, 600, 680, -300, -340, 600, 680);
    if (lg && lg.img) { const s = Math.min(420 / lg.w, 74 / lg.h); g.drawImage(lg.img, -lg.w * s / 2, -284 - lg.h * s / 2, lg.w * s, lg.h * s); }
  });
  cgCaps(c, 'ITS INSURERS', 0, -222, { size: 38, col: CG.grey, track: 1, a: L.a });
  const tx = -40, ty = 140, tw = 270, th = 260;
  bfTank(c, tx, ty, tw, th, { a: L.a, level: .5 + .16 * bfOut(plus) + .01 * Math.sin(tt * 1.9), tap: inn, inF: tt, drain: out, outF: tt, wave: tt * .3, lift: L.lift + 8, fallH: 210 });   // (the coins start under ITS INSURERS, never across the logo)
  cgCaps(c, '$100 IN', tx - 140, -150, { size: 54, col: CG.green, a: clamp(inn * 3 - .6) });
  cgCaps(c, '$90 OUT', 120, 296, { size: 50, col: CG.ink, a: clamp(out * 3 - .6) });
  cgHi(c, [['IT GETS PAID', 30], ['+$10', 70]], tx, ty + 30, plus, { size: 70, rot: -.04, seed: 22 });
  c.restore();
}
function draw(c, p, ch, x) {
  const v = (k, d = 0) => ch[k] === undefined ? d : ch[k], tt = v('tt');
  c.save(); c.translate(-800, -450);
  const cp = v('clip'), nv = v('navy');
  // ── the gap rises into the tank; the pipes; the streams; the plate turns over ──
  const mo = v('tank'), mu = bfIO(mo), TK = S8_TK, ink = 1 - clamp(cp * 5);
  if (mo > 0 && cp < 1) {
    // a ledger's grid printed behind the tank (the references' FLOAT POOL lies on one)
    if (mu > .5) { c.save(); c.globalAlpha *= clamp((mu - .5) * 2) * ink * .5; c.strokeStyle = CG.ink; c.lineWidth = 2; const gx0 = TK.x - TK.w / 2 - 140, gx1 = TK.x + TK.w / 2 + 140, gy0 = TK.y - TK.h / 2 - 60, gy1 = TK.y + TK.h / 2 + 50; c.strokeRect(gx0, gy0, gx1 - gx0, gy1 - gy0); c.lineWidth = 1.2; for (let gx = gx0 + 136; gx < gx1; gx += 136) { c.beginPath(); c.moveTo(gx, gy0); c.lineTo(gx, gy1); c.stroke(); } for (let gy = gy0 + 82; gy < gy1; gy += 82) { c.beginPath(); c.moveTo(gx0, gy); c.lineTo(gx1, gy); c.stroke(); } c.restore(); }
    const bz = v('buff'), bo = bfIO(v('bout')); if (bz > 0 && bo < 1) { const L = bfLand(bz); bfCut(c, 'cut-buffett', 250 - 700 * bo, 556, 560 * L.sc, { lift: L.lift + 2, a: L.a }); }
    // the drum drops onto the page, empty; scene 5's yellow gap peels off its strip of years, arcs over the drum's
    // mouth and breaks into coins that fall in, the money rising as they land (the creator, 2026-12-05: no flat
    // rectangle cross-fading into the drum)
    const DL = bfLand(clamp((mo - .3) / .3)), fill = bfIO(clamp((mo - .47) / .48));
    if (mo > .3) { c.save(); c.translate(TK.x, TK.y); c.scale(DL.sc, DL.sc); c.translate(-TK.x, -TK.y);
      bfTank(c, TK.x, TK.y, TK.w, TK.h, { a: DL.a, level: S8_LV * fill + (.012 * Math.sin(tt * 1.7) + .006 * Math.sin(tt * 3.1)) * fill, pour: v('pipes'), heap: 12 * v('pipes'), drain: v('pipes'), inF: v('inF'), outF: v('outF'),
        plate: "CUSTOMERS'\nMONEY", plate2: 'FLOAT', plateK: v('plate'), turn: v('turn'), plateX: -TK.w * .15, wave: tt * .3, lift: 12 + DL.lift - 8 });
      c.restore(); }
    if (mo < 1) s8Gap(c, mo, TK, S8_LV * fill);
    const ry = Math.min(TK.h * .1, TK.w * .13), bot = TK.y + TK.h / 2 - ry, top = TK.y - TK.h / 2 + ry, ly = bot - (bot - top - ry * .6) * S8_LV;   // (the money's surface)
    cgTape(c, 'PREMIUMS', 1200, 176, v('tIn'), { size: 54, rot: -.02, seed: 13 });
    cgTape(c, 'CLAIMS', 1446, 588, v('tOut'), { size: 54, rot: .015, seed: 14 });
    // IN = OUT on a yellow block, a pen arrow from it down to the level that holds
    const eq = v('eq'); cgHi(c, [['IN = OUT', 88]], 1362, 330, eq, { size: 88, rot: -.04, seed: 23 });
    if (eq > 0) cgArrow(c, 1330, 408, TK.x + TK.w / 2 + 26, ly + 40, clamp(eq * 1.6 - .5), { lw: 9, bend: -.4, head: 34, a: ink });
    if (ink > 0) {
      const ar = v('arrow') * (1 - clamp(v('bout') * 3)); if (ar > 0) cgArrow(c, TK.x - TK.w / 2 + 70, TK.y - TK.h / 2 - 6, 372, 290, ar, { lw: 8, bend: .35, head: 30, a: ink });
      // (the level is shown by IN = OUT's arrow; the 'level' channel is kept but draws nothing)
    }
  }
  // ── his words, 2000: the meeting full screen, the slip ──
  if (cp > 0 && nv < 1) {
    const dx = 1800 * (1 - bfIO(cp));
    bfFootage(c, S8_SHOT, v('play'), { k: 1, dx, z: 1.1 + .06 * v('cpush'), fx: .3, fy: .3, low: v('low') });
    c.save(); c.translate(dx, 0);
    bfTag(c, 'ANNUAL MEETING · 2000', 286, 118, v('mtg'), { size: 42 });
    const sl = v('slip'); if (sl > 0) bfSlip(c, 800, 728 + 160 * (1 - bfOut(sl)), 1380, 272, S8_WORDS, v('words'), { sw: v('sw'), pad: 56, rot: -.008, a: clamp(sl * 3) });
    c.restore();
  }
  // ── a navy panel: a bank pays to hold your money; Berkshire's insurers are paid to hold it ──
  if (nv > 0) bfNavy(c, nv);
  if (nv >= .999 && v('letterOut') < 1) {
    // (the two cards slide off to the sides before his letter lands, so nothing of them peeks out from under it)
    const co = bfIO(v('cardsOut'));
    s8Bank(c, 420 + 380 * (1 - bfIO(v('bstep'))) - 1300 * co, 455, v('bank'), { dep: v('dep'), intr: v('int'), pays: v('pays'), tt });
    s8Insurer(c, 1180 + 1300 * co, 455, v('ins'), { inn: v('inn'), out: v('out'), plus: v('plus'), tt });
  }
  // ── the evidence: his letter, the highlighter ──
  const lt = v('letter'); if (lt > 0) { cgLand(c, 'cg-policy', 400, 400, 700, clamp(lt * 1.2), { rot: -.09 }); cgLand(c, 'cg-ledger', 1250, 430, 720, lt, { rot: .07 }); cgLand(c, 'cg-kraft', 330, 640, 420, clamp(lt * 1.3 - .1), { rot: -.12 }); [[1436, 150, 38, .6], [1500, 236, 34, 2.2], [1376, 92, 30, 1.1]].forEach((q, i) => { const kk = clamp(lt * 2 - .5 - i * .15); if (kk > 0) cgCoin(c, q[0], q[1] - 30 * (1 - bfOut(kk)), q[2], { rot: i * 1.3, tilt: q[3], lift: 14, a: clamp(kk * 4) }); }); }
  if (lt > 0) bfDoc(c, 800, 470, 1260, 560, lt, { head: 'BERKSHIRE HATHAWAY · LETTER TO SHAREHOLDERS', top: 3, bottom: 3, size: 50, hi: v('hi'),
    lines: [{ t: 'we enjoy the use of free money – and, better yet,', size: 50 }, { t: 'get paid for holding it.', size: 50, hi: [0, .97] }] });
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
