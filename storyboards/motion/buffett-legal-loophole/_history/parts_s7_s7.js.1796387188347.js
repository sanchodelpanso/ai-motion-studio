// SC 05 · national-indemnity, in the collage look (docs/buffett2/plan.md, "The look"): 1967, National Indemnity full
// screen as a halftone print, the push to its sign, OMAHA on tape, $8,600,000 on a yellow block; the paper: drivers
// beside their cars as halftone stickers (a crowd of small cars behind), their premiums flying as green bills into the
// insurer's safe under PREMIUMS, TODAY; one driver ringed in yellow marker, a thousand dollars into the safe, a strip of
// years from JAN 1967 and the wreck, if ever, far along it; the gap in yellow. Page pixels (1600 × 900).
// [person sticker, car x, y]: the driver stands left of the car
const S7_PIECES = [['cg-man', 450, 215], ['cg-woman', 470, 445], ['cg-man', 450, 675]];
const S7_ONE = 1, S7_ONE_AT = [480, 300], S7_BUST = 205, S7_CAR = 100;
const S7_SAFE = { x: 1220, y: 530, w: 330 }, S7_SAFE2 = { x: 1110, y: 360, w: 260 };
const S7_STRIP = { x0: 260, x1: 1340, y: 772, crash: 1205 };
const S7_PERIOD = 1.7, S7_FLY = 1.3;
/** A point on the arc from a to b (bulging up by lift) at u. */
const s7Arc = (a, b, u, lift = 150) => { const mx = (a[0] + b[0]) / 2, my = Math.min(a[1], b[1]) - lift; return [(1 - u) * (1 - u) * a[0] + 2 * u * (1 - u) * mx + u * u * b[0], (1 - u) * (1 - u) * a[1] + 2 * u * (1 - u) * my + u * u * b[1]]; };
function draw(c, p, ch, x) {
  const v = (k, d = 0) => ch[k] === undefined ? d : ch[k];
  c.save(); c.translate(-800, -450);
  // ── 1967: National Indemnity full screen, a slow push to its sign ──
  const ni = v('ni'), pp = v('paper'), ndx = 1800 * (1 - bfIO(ni));
  if (ni > 0 && pp < 1) {
    const pu = bfIO(v('push'));
    bfFootage(c, 'national-indemnity-building', 0, { k: 1, dx: ndx, z: 1 + .38 * pu, fx: .5 - .22 * pu, fy: .55 + .32 * pu, ht: .92 });
    c.save(); c.translate(ndx, 0);
    bfTag(c, '1967', 130, 118, v('year'), { size: 64, rot: -.03 }); cgTape(c, 'OMAHA, NEBRASKA', 400, 124, v('omaha'), { size: 50, rot: .012, seed: 8 });
    cgTape(c, 'NATIONAL INDEMNITY', 440, 790, v('plate'), { size: 58, seed: 6 });
    bfFigure(c, 1210, 690, v('fig'), '$8,600,000', 'THE PRICE', { size: 104, subSize: 34, rot: -.025 });
    c.restore();
  }
  // ── a cream sheet: the drivers, their premiums into the safe ──
  if (pp > 0) {
    const pdx = 1900 * (1 - bfIO(pp)), sh = bfIO(v('shift')), ar = v('arrows'), one = v('one');
    const posOf = (i) => { const q = S7_PIECES[i]; return i === S7_ONE ? [q[1] + (S7_ONE_AT[0] - q[1]) * sh, q[2] + (S7_ONE_AT[1] - q[2]) * sh] : [q[1], q[2] - 150 * sh]; };
    const SF = { x: S7_SAFE.x + (S7_SAFE2.x - S7_SAFE.x) * sh, y: S7_SAFE.y + (S7_SAFE2.y - S7_SAFE.y) * sh, w: S7_SAFE.w + (S7_SAFE2.w - S7_SAFE.w) * sh };
    const srcOf = (i) => { const q = posOf(i); return [q[0] + 150, q[1] - 10]; }, door = [SF.x - SF.w * .1, SF.y + 10];
    // the page's own paper slides in over the photograph
    sheet(c, 800 + pdx, 450, 1800, 1100, { lift: 4, kx: { col: CG.paper, bend: 0 } }, (g) => { g.save(); g.translate(-800, -450); g.drawImage(cgPaperCanvas(), 0, 0, 3200, 1800, -100, -100, 1800, 1100); g.restore(); });
    c.save(); c.translate(pdx, 0);
    const cl = bfIO(v('clear'));
    c.save(); c.translate(-1000 * cl, 0);
    // thousands of drivers: a faint crowd of small cars behind the few large ones
    const mn = v('many'); if (mn > 0) for (let r = 0; r < 7; r++) for (let q = 0; q < 6; q++) { const i = r * 6 + q, k = clamp(mn * 3 - hash(i, 91) * 2); if (k <= 0) continue; const cx = 90 + q * 118 + (r % 2) * 59 + (hash(i, 92) - .5) * 30, cy = 110 + r * 118 + (hash(i, 93) - .5) * 24 - 150 * sh; cgSticker(c, 'cg-car', cx, cy, 30, { a: .5 * clamp(k * 2) * (1 - one), lift: 3, flip: hash(i, 94) > .8 }); }
    // the drivers beside their cars: halftone stickers; one pair is picked out, the rest fade away
    S7_PIECES.forEach((q, i) => { const k = clamp(v('crowd') * 4 - i * .8); if (k <= 0) return; const L = bfLand(k), fade = i === S7_ONE ? 1 : 1 - one, pq = posOf(i); if (fade <= 0) return; c.save(); c.translate(pq[0], pq[1]); c.scale(L.sc, L.sc);
      cgSticker(c, q[0], -250, -24, S7_BUST, { a: L.a * fade, lift: L.lift + 2 }); cgSticker(c, 'cg-car', 0, 10, S7_CAR, { a: L.a * fade, lift: L.lift + 3 }); c.restore(); });
    // their premiums: real bills on arcs into the safe, large in the middle of the flight (under the safe as they arrive)
    const fl = v('flow'), stopAt = v('stopAt', 1e9);
    if (fl > 0) S7_PIECES.forEach((q, i) => {
      const s0 = srcOf(i);
      for (let n = 0; n < 40; n++) { const e = n * S7_PERIOD + i * .42; if (e > fl || e > stopAt) break; const u = (fl - e) / S7_FLY; if (u <= 0 || u >= 1) continue;
        const pt = s7Arc(s0, door, u), w = 140 + 80 * Math.sin(u * Math.PI); bfBill(c, pt[0], pt[1], w, { rot: (u - .5) * .5 + (hash(n, i) - .5) * .2, back: (n + i) % 2 === 0, lift: 10 + 14 * Math.sin(u * Math.PI), a: clamp(u * 8) }); }
    });
    // one driver's thousand dollars, a tag riding on it
    const pay = v('pay'), pu = bfIO(pay), ps = srcOf(S7_ONE), ppt = s7Arc(ps, door, Math.min(pu, .999), 170);
    if (pay > 0 && pu < .995) bfBill(c, ppt[0], ppt[1], 170 + 90 * Math.sin(pu * Math.PI), { rot: (pu - .5) * .4, lift: 12 + 16 * Math.sin(pu * Math.PI) });
    c.restore();
    // the safe, TODAY
    c.save(); c.translate(1000 * cl, 0);
    const sfh = bfSafe(c, SF.x, SF.y, SF.w, v('safe'), { name: 'INSURER' }) || SF.w * 1.34;
    cgCaps(c, 'PREMIUMS', SF.x, SF.y - sfh / 2 - 66, { size: 100, a: clamp(v('arrows') * 3) * (1 - sh), track: .5 });
    bfTag(c, 'TODAY', SF.x - SF.w * .55, SF.y - sfh * .3, v('today') * (1 - sh), { size: 56, rot: -.06 });
    if (pay > 0) { const f = clamp(pu * 1.5 - .5), tx = ppt[0] + (SF.x - SF.w * .5 - 120 - ppt[0]) * f, ty = ppt[1] - 84 + (SF.y - 30 - ppt[1] + 84) * f; bfTag(c, '$1,000', tx, ty, clamp(pay * 4 - 1.1), { size: 58, rot: -.04 }); }
    c.restore();
    // the ring round the one driver
    c.save(); c.translate(-1000 * cl, 0);
    const rg = v('ring'); if (rg > 0) { const pq = posOf(S7_ONE); cgRing(c, pq[0] - 105, pq[1] - 14, 330, 150, rg, { lw: 13, seed: 4 }); }
    c.restore();
    c.save(); c.translate(0, 450 * cl);
    // the years: JAN 1967 … 1971; the crash, if it comes, far along; the gap between in amber
    const st = v('strip'), S = S7_STRIP;
    if (st > 0) {
      const gp = v('gap'); if (gp > 0 && cl <= 0) marker(c, [[S.x0, S.y], [S.x0 + (S.crash - S.x0) * bfOut(gp), S.y]], { col: BF.amber, lw: 34, seed: 9 });
      const xe = S.x0 + (S.x1 - S.x0) * bfOut(st); marker(c, [[S.x0, S.y], [xe, S.y]], { col: BF.navy, lw: 6, seed: 3 });
      c.save(); c.fillStyle = CG.ink;
      for (let m = 0; m <= 48; m++) { const xx = S.x0 + (S.x1 - S.x0) * m / 48; if (xx > xe + 1) break; const yr = m % 12 === 0; c.fillRect(xx - (yr ? 2.5 : 1.25), S.y - (yr ? 20 : 9), yr ? 5 : 2.5, yr ? 40 : 18); if (yr) cgCaps(c, m ? String(1967 + m / 12) : 'JAN 1967', xx, S.y + 58, { size: m ? 46 : 50, col: m ? CG.grey : CG.ink, track: .5 }); }
      c.restore();
      c.save(); c.fillStyle = BF.green; c.beginPath(); c.arc(S.x0, S.y, 18 * clamp(st * 6), 0, Math.PI * 2); c.fill(); c.restore();
    }
    const cr = v('crash');
    // the wreck, if it comes: a halftone sticker over its year, a red tick down to the line, a question on yellow
    if (cr > 0) { const S2 = S7_STRIP; c.save(); c.globalAlpha *= clamp(cr * 3); bfPencil(c, [[S2.crash, S2.y - 22], [S2.crash, S2.y - 64]], { col: BF.red, lw: 6, k: clamp(cr * 2) }); c.restore();
      cgLand(c, 'cg-wreck', S2.crash - 10, S2.y - 140, 128, cr, { rot: .04 }); bfTag(c, '?', S2.crash + 150, S2.y - 170, clamp(cr * 2 - .6), { size: 80, rot: .06 }); }
    c.restore();
    c.restore();
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
