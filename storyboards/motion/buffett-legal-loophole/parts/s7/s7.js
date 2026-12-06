// SC 05 · national-indemnity, in the collage look (docs/buffett2/plan.md, "The look"): 1967, National Indemnity as a
// large halftone print on the paper (a slow push inside it toward its sign), 1967 and $8,600,000 on yellow blocks over
// a fan of green bills, OMAHA and its name on tape; a new sheet: drivers beside their cars as large halftone stickers,
// each on a little pile of other drivers' photos (thousands of them), their premiums a stream of green bills into the
// insurer's safe under PREMIUMS, TODAY; one driver ringed in yellow marker, a thousand dollars into the safe, a strip of
// years from JAN 1967 and the wreck, if ever, far along it; the gap in yellow. Page pixels (1600 × 900).
// the building's print: x, y, the picture's width, turn
const S7_PRINT = [640, 470, 1000, -.025];
// [person sticker, pair x, y]: the driver stands left of the car; under each, the pile's two photos
const S7_PIECES = [['cg-man-old', 520, 236, 'cg-pickup'], ['cg-woman', 540, 458, 'cg-car'], ['cg-man-young', 520, 680, 'cg-wagon']];   // (three drivers, three vehicles: nobody repeats)
const S7_ONE = 1, S7_ONE_AT = [600, 340], S7_ONE_SC = 1.22, S7_BUST = 200, S7_CAR = 118;
const S7_SAFE = { x: 1230, y: 505, w: 420 }, S7_SAFE2 = { x: 1280, y: 345, w: 330 };
const S7_STRIP = { x0: 240, x1: 1360, y: 720, crash: 1000 };
const S7_PERIOD = .55, S7_FLY = 1.4;
/** A point on the arc from a to b (bulging up by lift) at u. */
const s7Arc = (a, b, u, lift = 150) => { const mx = (a[0] + b[0]) / 2, my = Math.min(a[1], b[1]) - lift; return [(1 - u) * (1 - u) * a[0] + 2 * u * (1 - u) * mx + u * u * b[0], (1 - u) * (1 - u) * a[1] + 2 * u * (1 - u) * my + u * u * b[1]]; };
function draw(c, p, ch, x) {
  const v = (k, d = 0) => ch[k] === undefined ? d : ch[k];
  c.save(); c.translate(-800, -450);
  // ── 1967: National Indemnity as a print on the paper, a slow push inside it to its sign ──
  const ni = v('ni'), pp = v('paper'), ndx = 1800 * (1 - bfIO(ni));
  if (ni > 0 && pp < 1) {
    const pu = bfIO(v('push')), fg = v('fig'), mid = 160 * (1 - bfIO(clamp(fg * 1.6)));   // (alone, the print sits in the middle; the price pushes it left)
    bfFootage(c, 'national-indemnity-building', 0, { k: 1, go: 1, to: S7_PRINT, dx: ndx + mid, z: 1 + .3 * pu, fx: .5 + .2 * pu, fy: .55 + .3 * pu, ht: .92, tape: false });
    c.save(); c.translate(ndx, 0);
    // the price: a fan of green bills under its yellow block
    [[-.22, -40, -20], [.08, 30, -46], [-.05, -6, 10]].forEach(([r, dx2, dy2], i) => { const k = clamp(fg * 3 - i * .4); if (k <= 0) return; const L = bfLand(k); bfBill(c, 1330 + dx2, 480 + dy2 - (L.lift - 8) * .5, 330 * L.sc, { rot: r, back: i === 1, lift: L.lift, a: L.a }); });
    bfFigure(c, 1320, 634, fg, '$8,600,000', 'THE PRICE', { size: 92, subSize: 34, rot: -.025 });
    c.save(); c.translate(mid, 0);
    bfTag(c, '1967', 214, 164, v('year'), { size: 84, rot: -.04 });
    cgTape(c, 'OMAHA, NEBRASKA', 520, 172, v('omaha'), { size: 54, rot: .012, seed: 8 });
    cgTape(c, 'NATIONAL INDEMNITY', 560, 774, v('plate'), { size: 66, seed: 6, rot: -.01 }); cgCaps(c, 'INSURANCE COMPANY', 560, 838, { size: 34, track: 3, a: clamp(v('plate') * 3 - 1.4) });
    c.restore(); c.restore();
  }
  // ── a new sheet: the drivers, their premiums into the safe ──
  if (pp > 0) {
    const pdx = 1900 * (1 - bfIO(pp)), sh = bfIO(v('shift')), one = v('one');
    const posOf = (i) => { const q = S7_PIECES[i]; return i === S7_ONE ? [q[1] + (S7_ONE_AT[0] - q[1]) * sh, q[2] + (S7_ONE_AT[1] - q[2]) * sh] : [q[1], q[2] - 150 * sh]; };
    const scOf = (i) => i === S7_ONE ? 1 + (S7_ONE_SC - 1) * sh : 1;
    const SF = { x: S7_SAFE.x + (S7_SAFE2.x - S7_SAFE.x) * sh, y: S7_SAFE.y + (S7_SAFE2.y - S7_SAFE.y) * sh, w: S7_SAFE.w + (S7_SAFE2.w - S7_SAFE.w) * sh };
    const srcOf = (i) => { const q = posOf(i), s = scOf(i); return [q[0] + 165 * s, q[1] - 6]; }, door = [SF.x - SF.w * .12, SF.y + 16];
    // the page's own paper slides in over the first
    sheet(c, 800 + pdx, 450, 1800, 1100, { lift: 4, kx: { col: CG.paper, bend: 0 } }, (g) => { g.save(); g.translate(-800, -450); g.drawImage(cgPaperCanvas(), 0, 0, 1800, 1100, -100, -100, 1800, 1100); g.restore(); });
    c.save(); c.translate(pdx, 0);
    const cl = bfIO(v('clear'));
    c.save(); c.translate(-1000 * cl, 0);
    // the drivers beside their cars: halftone stickers, each on a pile of other drivers' photos (thousands of them);
    // one pair is picked out, the rest fade away
    S7_PIECES.forEach((q, i) => { const k = clamp(v('crowd') * 4 - i * .8); if (k <= 0) return; const L = bfLand(k), fade = i === S7_ONE ? 1 : 1 - one, pq = posOf(i), s = scOf(i); if (fade <= 0) return;
      c.save(); c.translate(pq[0], pq[1]); c.scale(L.sc * s, L.sc * s);
      cgSticker(c, q[0], -250, -24, S7_BUST, { a: L.a * fade, lift: L.lift + 2 }); cgSticker(c, q[3] || 'cg-car', 0, 10, S7_CAR, { a: L.a * fade, lift: L.lift + 3 }); c.restore(); });
    // their premiums: a stream of real bills on arcs into the safe (under it as they arrive)
    const fl = v('flow'), stopAt = v('stopAt', 1e9);
    if (fl > 0) S7_PIECES.forEach((q, i) => {
      const s0 = srcOf(i);
      for (let n = 0; n < 80; n++) { const e = n * S7_PERIOD + i * .18; if (e > fl || e > stopAt) break; const u = (fl - e) / S7_FLY; if (u <= 0 || u >= 1) continue;
        const pt = s7Arc(s0, door, u, 120 + 40 * hash(n, i + 7)), w = 150 + 50 * Math.sin(u * Math.PI); bfBill(c, pt[0], pt[1], w, { rot: (u - .5) * .55 + (hash(n, i) - .5) * .3, back: (n + i) % 2 === 0, lift: 8 + 12 * Math.sin(u * Math.PI), a: clamp(u * 8) * (i === S7_ONE ? 1 : 1 - one) }); }
    });
    // one driver's thousand dollars, a tag riding on it
    const pay = v('pay'), pu = bfIO(pay), ps = srcOf(S7_ONE), ppt = s7Arc(ps, door, Math.min(pu, .999), 170);
    if (pay > 0 && pu < .995) bfBill(c, ppt[0], ppt[1], 170 + 80 * Math.sin(pu * Math.PI), { rot: (pu - .5) * .4, lift: 12 + 16 * Math.sin(pu * Math.PI) });
    c.restore();
    // the safe, TODAY
    c.save(); c.translate(1000 * cl, 0);
    const sfh = bfSafe(c, SF.x, SF.y, SF.w, v('safe'), { name: 'INSURER' }) || SF.w * 1.34;
    cgCaps(c, 'PREMIUMS', SF.x, SF.y - sfh / 2 - 62, { size: 104, a: clamp(v('arrows') * 3) * (1 - sh), track: .5 });
    { const ts = bfIO(clamp(sh)), tx = (SF.x - SF.w * .84) * (1 - ts) + (S7_STRIP.x0 + 24) * ts - 1000 * cl * ts, ty = (SF.y - sfh / 2 - 106) * (1 - ts) + (S7_STRIP.y - 74) * ts + 450 * cl * ts;   /* (on the strip it leaves with the strip, down, not right with the safe) */ bfTag(c, 'TODAY', tx, ty, v('today'), { size: 58, rot: -.06 }); }   // (beside PREMIUMS, clear of the safe; then onto JAN 1967, the strip's start, through "for years")
    if (pay > 0) { const f = clamp(pu * 1.5 - .5), tx = ppt[0] + (SF.x - SF.w * .5 - 100 - ppt[0]) * f, ty = ppt[1] - 84 + (SF.y - 20 - ppt[1] + 84) * f; cgHi(c, [['$1,000', 62], ['PREMIUM', 26]], tx, ty, clamp(pay * 4 - 1.1), { size: 62, rot: -.04, seed: 21 }); }
    c.restore();
    // the ring round the one driver and car
    c.save(); c.translate(-1000 * cl, 0);
    const rg = v('ring'); if (rg > 0) { const pq = posOf(S7_ONE), s = scOf(S7_ONE); cgRing(c, pq[0] - 95 * s, pq[1] - 10, 300 * s, 160 * s, rg, { lw: 14, seed: 4 }); }
    c.restore();
    c.save(); c.translate(0, 450 * cl);
    // the years: JAN 1967 … 1971; the crash, if it comes, far along; the gap between in yellow
    const st = v('strip'), S = S7_STRIP;
    if (st > 0) {
      const gp = v('gap'); if (gp > 0 && cl <= 0) marker(c, [[S.x0, S.y], [S.x0 + (S.crash - S.x0) * bfOut(gp), S.y]], { col: BF.amber, lw: 34, seed: 9 });
      const xe = S.x0 + (S.x1 - S.x0) * bfOut(st); marker(c, [[S.x0, S.y], [xe, S.y]], { col: BF.navy, lw: 9, seed: 3 });
      c.save(); c.fillStyle = CG.ink;
      for (let m = 0; m <= 48; m++) { const xx = S.x0 + (S.x1 - S.x0) * m / 48; if (xx > xe + 1) break; const yr = m % 12 === 0; c.fillRect(xx - (yr ? 2.5 : 1.25), S.y - (yr ? 20 : 9), yr ? 5 : 2.5, yr ? 40 : 18); if (yr) cgCaps(c, m ? String(1967 + m / 12) : 'JAN 1967', xx, S.y + 62, { size: m ? 54 : 58, col: m ? CG.grey : CG.ink, track: .5 }); }
      c.restore();
      c.save(); c.fillStyle = BF.green; c.beginPath(); c.arc(S.x0, S.y, 18 * clamp(st * 6), 0, Math.PI * 2); c.fill(); c.restore();
    }
    const cr = v('crash');
    // the wreck, if it comes: a halftone sticker over its year, a red tick down to the line, a question on yellow
    if (cr > 0) { const S2 = S7_STRIP; c.save(); c.globalAlpha *= clamp(cr * 3); bfPencil(c, [[S2.crash, S2.y - 22], [S2.crash, S2.y - 60]], { col: BF.red, lw: 6, k: clamp(cr * 2) }); c.restore();
      cgLand(c, 'cg-wreck', S2.crash - 10, S2.y - 118, 160, cr, { rot: .04 }); bfTag(c, 'CLAIM?', S2.crash + 236, S2.y - 70, clamp(cr * 2 - .6), { size: 56, rot: .05 }); }
    c.restore();
    c.restore();
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
