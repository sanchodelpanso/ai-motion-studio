// SC 02 · cigar-butt (round 2): the mill leaves for 1962: BUFFETT, 32, his partnership's card, the house in Omaha as a
// print; his professor Graham (cut-out, the book), three unwanted share certificates, one picked; the navy panel brings
// the mill back large and named, its plants crossed out one after another, $7.50 a share; on the cream page a brass
// balance (a photograph cut into stand, beam and pans) weighs that price against what is inside the mill: real dollar
// bills, a bolt of cloth, unpaid invoices: $10.25; CIGAR BUTTS, the butt itself, one free puff: +$2.75.
// Page pixels (1600 × 900). Plan: docs/buffett/plans/01-04-pilot.md, scene 2.
const S2_START = [800, 430, 640], S2_MID = [800, 470, 760], S2_BIG = [520, 470, 720], S2_SMALL = [270, 540, 420];   // the mill: [x, y, width]
const S2_FIG = { x: 1245, y: 672 };                                   // $7.50 on the navy panel
const S2_B = { x: 990, y: 204, s: .8, x2: 1250, s2: .55 };            // the balance's pivot and scale; where it steps to for the cigar butt
const S2_MINI = [[1040, 252], [1245, 252], [1450, 252], [1040, 428], [1245, 428], [1450, 428]];
const S2_CERTS = [[200, 'SANBORN MAP CO.', '−40%', -.03], [512, 'BERKSHIRE HATHAWAY', '−30%', .015], [824, 'DEMPSTER MILL MFG.', '−50%', -.02]];
const s2Mix = (p, q, k) => p.map((v, i) => v + (q[i] - v) * k);
/** A figure on an amber tag: the figure large, a line of caps under it (sc scales the whole tag). */
function s2Figure(c, x, y, k, top, sub, o = {}) {
  const { w = 400, h = 250, size = 132, subSize = 44, sc = 1, rot = -.03 } = o; if (k <= 0) return; const L = bfLand(k);
  c.save(); c.translate(x, y); c.scale(L.sc * sc, L.sc * sc);
  e2Paper(c, 0, 0, w, h, { col: BF.amber, rot, lift: L.lift, a: L.a, fibre: .55, sk: .5 }, (g) => { bfT(g, top, 0, -h * .12, { size, track: 1 }); bfT(g, sub, 0, h * .3, { size: subSize, track: 2 }); });
  c.restore();
}
/** A share certificate w wide (the same engraving as scene 3's; grey border unless o.col). */
function s2Cert(c, x, y, k, name, o = {}) {
  const { rot = 0, w = 300, col = '#8A929C' } = o; if (k <= 0) return; const L = bfLand(k), s = w / 264;
  c.save(); c.translate(x, y - 40 * (1 - bfOut(k))); c.scale(L.sc * s, L.sc * s);
  e2Paper(c, 0, 0, 264, 172, { col: '#F4F0E4', lift: L.lift * .7 + 4, a: L.a, rot, fibre: .5 }, (g) => {
    g.strokeStyle = col; g.lineWidth = 8; g.strokeRect(-118, -72, 236, 144); g.lineWidth = 2; g.strokeRect(-105, -59, 210, 118);
    bfT(g, name, 0, -30, { size: 17.5, track: 1, col: BF.navy }); bfT(g, 'COMMON STOCK', 0, -6, { size: 13, track: 2, col: '#4A5468' });
    g.globalAlpha = .5; g.fillStyle = col; g.beginPath(); g.arc(64, 30, 17, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1; g.fillStyle = 'rgba(31,42,60,.35)'; g.fillRect(-76, 18, 100, 6); g.fillRect(-76, 36, 76, 6);
  });
  c.restore();
}
function draw(c, p, ch, x) {
  const v = (k, d = 0) => ch[k] === undefined ? d : ch[k];
  c.save(); c.translate(-800 - 1900 * bfIO(v('exit')), -450);
  const nk = v('navy'), navIn = nk <= 1 ? 1900 * (1 - bfIO(nk)) : 0, navX = nk <= 1 ? navIn : -1900 * bfIO(nk - 1);
  // ── before the panel: scene 1's mill leaves; 1962, Buffett, the partnership, Omaha; Graham; the unwanted shares ──
  if (nk < 1) {
    const mo = bfIO(v('millOut')); if (nk <= 0 && mo < 1) bfMill(c, S2_START[0] - 1500 * mo, S2_START[1], S2_START[2], { labelK: 1 });
    const ady = 1100 * bfIO(v('aOut'));
    const hs = v('house'); if (hs > 0 && ady < 1100) { const L = bfLand(hs); c.save(); c.translate(1150, 440 + ady); c.scale(L.sc, L.sc); bfPrint(c, 'print-omaha', 0, 0, 640, 480, { rot: .02, lift: L.lift + 4, a: L.a }); bfTag(c, 'OMAHA, NEBRASKA', -190, -236, v('houseTag'), { size: 40, col: BF.card, rot: -.015 }); c.restore(); }
    const bz = v('biz'); if (bz > 0 && ady < 1100) { const L = bfLand(bz); c.save(); c.translate(400, 640 + ady); c.scale(L.sc * 1.14, L.sc * 1.14);
      sheet(c, 0, 0, 540, 220, { lift: L.lift, rot: .03, a: L.a, kx: { col: '#FBFAF6' } }, (g) => { bfT(g, 'BUFFETT PARTNERSHIP, LTD.', 0, -46, { size: 31, font: 'serif', w: 600, track: 1.5 }); g.fillStyle = BF.navy; g.fillRect(-150, -14, 300, 2); bfT(g, 'Warren E. Buffett, General Partner', 0, 20, { size: 23, font: 'serif', it: true, col: '#2D2A26' }); bfT(g, 'OMAHA, NEBRASKA', 0, 66, { size: 19, track: 4, col: '#5C6474' }); });
      c.restore(); }
    bfCard(c, 'BUFFETT, 32', 460, 330, v('card'), { size: 112 });
    const gr = v('graham');
    if (gr > 0) {
      const gx = 1200 + 700 * (1 - bfOut(gr));
      bfCut(c, 'cut-graham', gx, 420, 580, { lift: 10 });
      const bk = _asset('the-intelligent-investor-cover'), bo = v('book'); if (bk && bk.img && bo > 0) { const L = bfLand(bo); kxCut(c, gx + 250, 580, 180 * L.sc, 267 * L.sc, { lift: L.lift, a: L.a, rot: .05, sk: .6 }, (g) => g.drawImage(bk.img, -90 * L.sc, -133.5 * L.sc, 180 * L.sc, 267 * L.sc)); }
      bfPlate(c, 'BENJAMIN GRAHAM', gx + 24, 736, v('gplate'), { size: 46 });
    }
    const cn = v('certs'), sn = v('stick');
    S2_CERTS.forEach(([cx, name, off, rot], i) => {
      s2Cert(c, cx, 664, clamp(cn - i), name, { rot, col: i === 1 ? BF.green : '#8A929C' });
      const sk = clamp(sn - i); if (sk > 0) { const L = bfLand(sk); c.save(); c.translate(cx + 136, 552); c.scale(L.sc, L.sc); e2Paper(c, 0, 0, 104, 104, { col: BF.red, lift: L.lift * .6, a: L.a, rot: .12, fibre: .4, path: (g, w, h) => g.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2) }, (g) => bfT(g, off, 0, 2, { size: 36, col: '#F6F3EC' })); c.restore(); }
    });
    // ink over them: the year on a marker swash; who Graham was to him; the one picked
    const yr = v('y1962'); if (yr > 0) { bfSwash(c, 300, 128, 400, 120, clamp(yr * 1.4)); bfT(c, '1962', 300, 124, { size: 150, track: 3, a: clamp(yr * 3 - .6) }); }
    const nt = v('note'); if (nt > 0) { handArrow(c, 968, 420, 806, 350, clamp(nt * 2), { col: BF.navy, lw: 5, bend: .22, head: 22 }); hand(c, 'his professor at Columbia', 720, 486, { size: 40, col: '#4A5468', align: 'center', k: clamp(nt * 2 - .7) }); }
    if (v('why') > 0) hand(c, 'priced below what they own', 512, 838, { size: 44, col: '#4A5468', align: 'center', k: v('why') });
    if (v('pick') > 0) markerLoop(c, 512, 662, 188, 128, v('pick'), { col: BF.amber, lw: 9, seed: 4 });
  }
  // ── the navy panel: the mill, large and named; its plants, crossed out one after another ──
  bfNavy(c, nk);
  if (nk > 0) {
    const pose = s2Mix(s2Mix(S2_MID, S2_BIG, bfIO(v('aside'))), S2_SMALL, bfIO(v('small'))), mo2 = bfIO(v('millOut2'));
    if (mo2 < 1) bfMill(c, pose[0] + navIn - 1100 * mo2, pose[1], pose[2], {});
    if (nk < 2) {
      c.save(); c.translate(navX, 0);
      bfLabel(c, ['BERKSHIRE HATHAWAY', 'NEW BEDFORD, MASS.'], pose[0] - 120, 706, v('label'), { size: 62, k2: v('label2') });
      const mn = v('minis'), sh = v('shut');
      S2_MINI.forEach(([mx, my], i) => { const k = clamp(mn - i); if (k <= 0) return; const L = bfLand(k); bfCut(c, 'cut-mill', mx, my, 148, { grey: clamp((sh - i) * 1.5), greyId: 'cut-mill-grey', lift: L.lift * .5, a: L.a, sc: L.sc }); });
      bfT(c, 'ITS PLANTS', 1245, 126, { size: 42, col: BF.chalk, track: 4, a: v('plants') });
      S2_MINI.forEach(([mx, my], i) => { const k = clamp(sh - i); if (k <= 0 || i > 4) return; marker(c, [[mx - 70, my - 54], [mx + 70, my + 54]], { col: BF.red, lw: 12, k: clamp(k * 2), seed: 3 + i }); marker(c, [[mx + 70, my - 54], [mx - 70, my + 54]], { col: BF.red, lw: 12, k: clamp(k * 2 - 1), seed: 11 + i }); });
      c.restore();
    }
  }
  // ── the balance: stand, beam and pans of one brass photograph; the price in the left pan, what is inside in the right ──
  const bal = v('bal'), shr = bfIO(v('shrink')), B = S2_B, gs = B.s * (1 + (B.s2 - 1) * shr), gx = B.x + (B.x2 - B.x) * shr + 1100 * (1 - bfOut(bal)), gy = B.y;
  const th = v('tilt'), hook = (sd) => [sd * 330 * Math.cos(th) - 16 * Math.sin(th), sd * 330 * Math.sin(th) + 16 * Math.cos(th)], hl = hook(-1), hr = hook(1);
  const M0 = [(S2_SMALL[0] - gx) / gs, (S2_SMALL[1] - gy) / gs];                          // the small mill, in the balance's own pixels
  const fly = (k, tx, ty) => { const u = bfIO(k); return [M0[0] + (tx - M0[0]) * u, M0[1] + (ty - M0[1]) * u - Math.sin(u * Math.PI) * 230, .4 + .6 * u]; };
  c.save(); c.translate(gx, gy); c.scale(gs, gs);
  if (bal > 0) {
    bfThing(c, 'bal-stand', 5, 279.5, 883, { lift: 8 });
    bfThing(c, 'bal-pan-l', hl[0] + 10, hl[1] + 270, 540, { lift: 7 }); bfThing(c, 'bal-pan-r', hr[0] + .5, hr[1] + 270, 540, { lift: 7 });
    c.save(); c.rotate(th); bfThing(c, 'bal-beam', -2, -4, 44, { lift: 9 }); c.restore();
    bfTag(c, 'THE PRICE', -330, -122, v('lblL') * (1 - shr), { size: 68, col: BF.card, rot: -.015 }); bfTag(c, 'WHAT IS INSIDE', 330, -122, v('lblR') * (1 - shr), { size: 68, col: BF.card, rot: .015 });
    // what is inside the mill, flown from it into the right pan: the invoices at the back, the cloth, the cash in front
    const fx = hr[0], fy = hr[1] + 440;
    const ow = v('owed'); if (ow > 0) { const q = fly(ow, fx - 70, fy - 150);   // (typed in code: a generated white sheet loses its paper to the cut-out)
      [['#FBFAF6', -.16, -34, 8], ['#F3D9D6', .02, 0, 0], ['#FBFAF6', .13, 40, 14]].forEach(([col, rot, dx, dy], i) => sheet(c, q[0] + dx * q[2], q[1] + dy * q[2], 170 * q[2], 226 * q[2], { lift: 4 + i, rot, a: clamp(ow * 5), kx: { col } }, (g) => { g.scale(q[2], q[2]); bfT(g, 'INVOICE', -68, -88, { size: 24, align: 'left', track: 2 }); g.fillStyle = BF.navy; g.fillRect(-68, -70, 136, 2); g.fillStyle = 'rgba(31,42,60,.4)'; for (let r = 0; r < 6; r++) { g.fillRect(-68, -52 + r * 19, r % 2 ? 70 : 92, 4); g.fillRect(40, -52 + r * 19, 28, 4); } if (i === 2) bfT(g, 'UNPAID', 4, 82, { size: 30, col: BF.red, track: 2, rot: -.1 }); })); }
    const cl = v('cloth'); if (cl > 0) { const q = fly(cl, fx + 84, fy - 96), it = _asset('cloth-bolt');
      if (it && it.img) bfThing(c, 'cloth-bolt', q[0], q[1], 200 * q[2], { lift: 6, a: clamp(cl * 5) });
      else kxCut(c, q[0], q[1], 170 * q[2], 150 * q[2], { lift: 6, a: clamp(cl * 5), sk: .6 }, (g) => { g.scale(q[2] * 1.8, q[2] * 1.8); g.fillStyle = '#E8E1D0'; g.fillRect(-40, -40, 72, 80); g.strokeStyle = 'rgba(140,120,90,.45)'; g.lineWidth = 2; for (let yy = -30; yy < 40; yy += 10) { g.beginPath(); g.moveTo(-40, yy); g.lineTo(32, yy); g.stroke(); } g.beginPath(); g.ellipse(32, 0, 12, 40, 0, 0, Math.PI * 2); g.fillStyle = '#DCD3BE'; g.fill(); g.stroke(); }); }
    const cs = v('cash'); if (cs > 0) for (let i = 0; i < 3; i++) { const k = clamp(cs * 1.6 - i * .3); if (k <= 0) continue; const q = fly(k, fx - 30 + i * 18, fy - 34 - i * 20); bfBill(c, q[0], q[1], 250 * q[2], { rot: (i - 1) * .13, back: i === 1, lift: 5 + i, a: clamp(k * 5) }); }
    s2Figure(c, 436, 704, v('worth'), '$10.25', 'PER SHARE', { w: 430, h: 240, size: 134, subSize: 42, rot: .025 });
  }
  // $7.50: on the navy panel, then flown into the left pan
  const pr = v('price');
  if (pr > 0) { const fl = bfIO(v('tagFly')), x0 = (S2_FIG.x + navIn - gx) / gs, y0 = (S2_FIG.y - gy) / gs, x1 = hl[0] + 4, y1 = hl[1] + 372; s2Figure(c, x0 + (x1 - x0) * fl, y0 + (y1 - y0) * fl - Math.sin(fl * Math.PI) * 120, pr, '$7.50', 'PER SHARE', { sc: (1 - fl) / gs + fl * .6 / B.s }); }
  c.restore();
  // ── cigar butts: the name, large, on a tan sheet; the butt thrown down; one free puff, the difference ──
  const pd = v('pad');
  if (pd > 0) {
    const L = bfLand(pd), cg = v('cigar'), bt = v('butts');
    c.save(); c.translate(490, 480 + 900 * (1 - bfOut(pd)));
    sheet(c, 0, 0, 800, 690, { lift: 9, rot: -.012, kx: { col: '#E6D9BC' } }, (g) => {
      const lg = _asset('ledger-page'); if (lg && lg.img) { const sw = lg.h * 800 / 690; g.save(); g.globalAlpha = .9; g.drawImage(lg.img, (lg.w - sw) / 2, 0, sw, lg.h, -400, -345, 800, 690); g.restore(); }
      bfT(g, 'CIGAR', -338, -212 - 16 * (1 - bfOut(cg)), { size: 186, align: 'left', track: 3, a: clamp(cg * 3) }); bfT(g, 'BUTTS', -338, -30 - 16 * (1 - bfOut(bt)), { size: 186, align: 'left', track: 3, a: clamp(bt * 3) });
    });
    c.restore();
    const st = v('stub');
    if (st > 0) { const u = bfOut(clamp(st * 1.4)), bounce = Math.sin(clamp(st) * Math.PI * 2.2) * 22 * (1 - clamp(st)); bfThing(c, 'cigar-butt', 490 - 260 * (1 - u), 664 - 150 * (1 - u) - Math.abs(bounce), 185, { rot: -.3 + .26 * u, lift: 9 + 34 * (1 - u), a: clamp(st * 5) }); }
    bfTag(c, '+$2.75', 842, 292, v('gain'), { size: 62 });
    const sm = v('smoke'); if (sm > 0) { const pts = []; for (let i = 0; i <= 40; i++) { const u = i / 40; pts.push([806 + Math.sin(u * 7.5) * 30 * u + u * 34, 630 - u * 262]); } marker(c, pts, { col: '#8A929C', lw: 6, k: clamp(sm), seed: 9 }); }
    if (v('sum') > 0) hand(c, '10.25 - 7.50', 690, 212, { size: 56, col: BF.navy, k: v('sum') });
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
