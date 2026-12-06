// SC 07 · paid-first (round 4, docs/buffett/plans/05-16-staging.md): the machine's second part, counted (a disc with a
// question in it, beside See's); 1967, National Indemnity full screen, the push to its sign, $8,600,000; a cream sheet:
// a few drivers as large cut pieces, their premiums flying as real bills into a navy safe, TODAY; one driver picked out,
// a thousand dollars into the safe, a strip of years from JAN 2026 and a crash, if ever, far along it; the gap in amber.
// Page pixels (1600 × 900).
const S7_PIECES = [['car', 330, 220, 118], ['car', 500, 395, 132], ['car', 320, 570, 126], ['car', 480, 745, 116]];
const S7_ONE = 1, S7_ONE_AT = [380, 300];
const S7_SAFE = { x: 1200, y: 440, w: 340 }, S7_SAFE2 = { x: 1090, y: 300, w: 300 };
const S7_STRIP = { x0: 260, x1: 1340, y: 772, crash: 1205 };
const S7_PERIOD = 1.7, S7_FLY = 1.3;
/** A point on the arc from a to b (bulging up by lift) at u. */
const s7Arc = (a, b, u, lift = 150) => { const mx = (a[0] + b[0]) / 2, my = Math.min(a[1], b[1]) - lift; return [(1 - u) * (1 - u) * a[0] + 2 * u * (1 - u) * mx + u * u * b[0], (1 - u) * (1 - u) * a[1] + 2 * u * (1 - u) * my + u * u * b[1]]; };
function draw(c, p, ch, x) {
  const v = (k, d = 0) => ch[k] === undefined ? d : ch[k];
  c.save(); c.translate(-800, -450);
  // ── the machine's second part, counted beside the first: a question for now ──
  bfPart(c, 2, 380, 150, v('part2'), (g, r) => bfT(g, '?', 0, 6, { size: r * 1.25, col: BF.navy }));
  // ── 1967: National Indemnity full screen, a slow push to its sign ──
  const ni = v('ni'), pp = v('paper'), ndx = 1800 * (1 - bfIO(ni));
  if (ni > 0 && pp < 1) {
    const pu = bfIO(v('push'));
    bfFootage(c, 'national-indemnity-building', 0, { k: 1, dx: ndx, z: 1 + .38 * pu, fx: .5 - .22 * pu, fy: .55 + .32 * pu });
    c.save(); c.translate(ndx, 0);
    bfTag(c, '1967', 120, 116, v('year'), { size: 52 }); bfTag(c, 'OMAHA', 300, 120, v('omaha'), { size: 44, col: BF.card, rot: .02 });
    bfPlate(c, 'NATIONAL INDEMNITY', 470, 790, v('plate'), { size: 44 });
    bfFigure(c, 1190, 700, v('fig'), '$8,600,000', 'THE PRICE', { w: 560, h: 200, size: 88, subSize: 32 });
    c.restore();
  }
  // ── a cream sheet: the drivers, their premiums into the safe ──
  if (pp > 0) {
    const pdx = 1900 * (1 - bfIO(pp)), sh = bfIO(v('shift')), ar = v('arrows'), one = v('one');
    const posOf = (i) => { const q = S7_PIECES[i]; return i === S7_ONE ? [q[1] + (S7_ONE_AT[0] - q[1]) * sh, q[2] + (S7_ONE_AT[1] - q[2]) * sh] : [q[1], q[2] - 150 * sh]; };
    const SF = { x: S7_SAFE.x + (S7_SAFE2.x - S7_SAFE.x) * sh, y: S7_SAFE.y + (S7_SAFE2.y - S7_SAFE.y) * sh, w: S7_SAFE.w + (S7_SAFE2.w - S7_SAFE.w) * sh };
    const srcOf = (i) => { const q = posOf(i); return [q[0] + S7_PIECES[i][3] * 1.05, q[1]]; }, door = [SF.x - SF.w * .14, SF.y];
    bfSheet(c, 800 + pdx, 450, 1800, 1100, BF.cream, { lift: 4 }, (g) => {
      g.save(); g.translate(-800, -450);
      g.fillStyle = 'rgba(31,42,60,.2)'; for (let yy = 12.5; yy < 1000; yy += 25) for (let xx = -87.5; xx < 1700; xx += 25) { g.beginPath(); g.arc(xx, yy, 2.2, 0, Math.PI * 2); g.fill(); }
      if (ar > 0) { g.save(); g.setLineDash([16, 12]); g.lineWidth = 4; g.strokeStyle = BF.navy; g.lineCap = 'round';
        S7_PIECES.forEach((q, i) => { const s0 = srcOf(i), k = clamp(ar * 1.6 - i * .2); if (k <= 0) return; g.globalAlpha = .5 * (i === S7_ONE ? 1 : 1 - one) * (1 - clamp(v('clear') * 3)); if (g.globalAlpha <= 0) return; g.beginPath(); for (let j = 0; j <= 30; j++) { const pt = s7Arc(s0, door, k * j / 30); if (j) g.lineTo(pt[0], pt[1]); else g.moveTo(pt[0], pt[1]); } g.stroke(); });
        g.restore(); }
      g.restore();
    });
    c.save(); c.translate(pdx, 0);
    const cl = bfIO(v('clear'));
    c.save(); c.translate(-1000 * cl, 0);
    // thousands of drivers: a faint crowd of small cars behind the few large ones
    const mn = v('many'); if (mn > 0) for (let r = 0; r < 6; r++) for (let q = 0; q < 6; q++) { const i = r * 6 + q, k = clamp(mn * 3 - hash(i, 91) * 2); if (k <= 0) continue; const cx = 140 + q * 96 + (r % 2) * 48 + (hash(i, 92) - .5) * 30, cy = 160 + r * 124 + (hash(i, 93) - .5) * 24 - 150 * sh; bfIcon(c, 'car', cx, cy, 34, { a: .34 * clamp(k * 2) * (1 - one), lift: 3 }); }
    // the drivers: a few large cut pieces; one is picked out, the rest fade away
    S7_PIECES.forEach((q, i) => { const k = clamp(v('crowd') * 4 - i * .8); if (k <= 0) return; const L = bfLand(k), fade = i === S7_ONE ? 1 : 1 - one, pq = posOf(i); if (fade <= 0) return; c.save(); c.translate(pq[0], pq[1]); c.scale(L.sc, L.sc); bfIcon(c, q[0], 0, 0, q[3], { a: L.a * fade, lift: L.lift + 2 }); c.restore(); });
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
    bfSafe(c, SF.x, SF.y, SF.w, v('safe'), { name: 'PREMIUMS', open: v('dial') });
    bfTag(c, 'TODAY', SF.x, SF.y - SF.w * .45 - 50, v('today') * (1 - sh), { size: 48 });
    if (pay > 0) { const f = clamp(pu * 1.5 - .5), tx = ppt[0] + (SF.x - SF.w * .5 - 120 - ppt[0]) * f, ty = ppt[1] - 84 + (SF.y - 30 - ppt[1] + 84) * f; bfTag(c, '$1,000', tx, ty, clamp(pay * 4 - 1.1), { size: 58, rot: -.04 }); }
    c.restore();
    // the ring round the one driver
    c.save(); c.translate(-1000 * cl, 0);
    const rg = v('ring'); if (rg > 0) { const pq = posOf(S7_ONE); c.save(); c.strokeStyle = BF.amber; c.lineWidth = 10; c.lineCap = 'round'; c.beginPath(); c.ellipse(pq[0], pq[1] - 4, 196, 118, -.06, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * bfOut(rg)); c.stroke(); c.restore(); }
    c.restore();
    c.save(); c.translate(0, 450 * cl);
    // the years: JAN 2026 … 2030; the crash, if it comes, far along; the gap between in amber
    const st = v('strip'), S = S7_STRIP;
    if (st > 0) {
      const gp = v('gap'); if (gp > 0 && cl <= 0) marker(c, [[S.x0, S.y], [S.x0 + (S.crash - S.x0) * bfOut(gp), S.y]], { col: BF.amber, lw: 34, seed: 9 });
      const xe = S.x0 + (S.x1 - S.x0) * bfOut(st); marker(c, [[S.x0, S.y], [xe, S.y]], { col: BF.navy, lw: 6, seed: 3 });
      c.save(); c.fillStyle = BF.navy;
      for (let m = 0; m <= 48; m++) { const xx = S.x0 + (S.x1 - S.x0) * m / 48; if (xx > xe + 1) break; const yr = m % 12 === 0; c.fillRect(xx - (yr ? 2.5 : 1.25), S.y - (yr ? 20 : 9), yr ? 5 : 2.5, yr ? 40 : 18); if (yr) bfT(c, m ? String(2026 + m / 12) : 'JAN 2026', xx, S.y + 58, { size: m ? 42 : 46, col: m ? '#4A5468' : BF.navy, track: 1 }); }
      c.restore();
      c.save(); c.fillStyle = BF.green; c.beginPath(); c.arc(S.x0, S.y, 18 * clamp(st * 6), 0, Math.PI * 2); c.fill(); c.restore();
    }
    const cr = v('crash');
    if (cr > 0) { const L = bfLand(cr), S2 = S7_STRIP; c.save(); c.globalAlpha *= clamp(cr * 3); bfPencil(c, [[S2.crash, S2.y - 22], [S2.crash, S2.y - 70]], { col: BF.red, lw: 6, k: clamp(cr * 2) }); c.restore();
      c.save(); c.translate(S2.crash, S2.y - 150); c.scale(L.sc, L.sc);
      e2Paper(c, 0, 0, 180, 158, { col: BF.red, lift: L.lift, a: L.a, rot: .08, fibre: .5, path: (g, w, h) => { for (let i = 0; i < 18; i++) { const an = i / 18 * Math.PI * 2 - Math.PI / 2, rr = (i % 2 ? .62 : 1) * (1 - .1 * hash(i, 77)); const px = Math.cos(an) * w / 2 * rr, py = Math.sin(an) * h / 2 * rr; if (i) g.lineTo(px, py); else g.moveTo(px, py); } g.closePath(); } }, (g) => bfT(g, '?', 0, 4, { size: 88, col: '#FBF9F3' }));
      c.restore(); }
    c.restore();
    c.restore();
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
