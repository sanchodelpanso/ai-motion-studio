// SC 08 · the-tank (round 4, docs/buffett/plans/05-16-staging.md): scene 7's amber gap rises into a glass tank of green
// water (premiums in at a tap, claims out at a drain); CUSTOMERS' MONEY on the glass, Buffett beside it, an arrow to him;
// the plate turns over: FLOAT; the level holds while bills pass through, IN = OUT; his own words at the 2000 meeting, full
// screen, on a slip; a navy panel: a bank pays to hold your money, Berkshire's insurers are paid to hold it ($100 in, $90
// out, +$10); the letter, the highlighter on "get paid for holding it". Page pixels (1600 × 900).
const S8_TK = { x: 870, y: 500, w: 540, h: 460 };
const S8_BAND = { x: 732.5, y: 772, w: 945, h: 34 };
const S8_SHOT = 'ft-2000-float';
// his words as he says them (clip seconds, from the pauses in his voice)
const S8_W = 52;
const S8_WORDS = [['The', S8_W], ['float', S8_W], ['in', S8_W], ['no', S8_W], ['way', S8_W], ['is', S8_W], ['limited', S8_W], ['to', S8_W], ['fixed-income', S8_W], ['securities.', S8_W], ['The', S8_W], ['float', S8_W], ['is', S8_W], ['really', S8_W], ['available', S8_W, 1], ['for', S8_W, 1], ['anything', S8_W, 1], ['that', S8_W], ['we', S8_W], ['feel', S8_W], ['is', S8_W], ['the', S8_W], ['most', S8_W], ['intelligent', S8_W], ['at', S8_W], ['any', S8_W], ['given', S8_W], ['time.', S8_W]];
const s8Mix = (a, b, u) => { const p = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * clamp(u)).toString(16).padStart(2, '0')).join(''); };
/** An arrow drawn in a sheet's own canvas: from a to b, drawn on as k, a head at the end. */
function s8Arrow(g, a, b, k, col, lw = 8) {
  if (k <= 0) return; const x1 = a[0] + (b[0] - a[0]) * k, y1 = a[1] + (b[1] - a[1]) * k, an = Math.atan2(b[1] - a[1], b[0] - a[0]);
  g.save(); g.strokeStyle = col; g.fillStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(x1, y1); g.stroke();
  if (k > .6) { const hs = lw * 3.2; g.beginPath(); g.moveTo(x1 + Math.cos(an) * hs * .4, y1 + Math.sin(an) * hs * .4); g.lineTo(x1 - Math.cos(an - .5) * hs, y1 - Math.sin(an - .5) * hs); g.lineTo(x1 - Math.cos(an + .5) * hs, y1 - Math.sin(an + .5) * hs); g.closePath(); g.fill(); }
  g.restore();
}
/** A bill's picture drawn straight into a sheet's canvas (inside a card). */
function s8Bill(g, x, y, w, rot = 0, back = false, a = 1) { const it = _asset(back ? 'bill-back' : 'bill-front'); if (!it || !it.img || a <= 0) return; const h = w * it.h / it.w; g.save(); g.globalAlpha *= clamp(a); g.translate(x, y); g.rotate(rot); g.fillStyle = 'rgba(20,24,32,.18)'; g.fillRect(-w / 2 + 3, -h / 2 + 4, w, h); g.drawImage(it.img, -w / 2, -h / 2, w, h); g.restore(); }
/** The bank card: a classical front, YOU under it; $100 goes up into it, 4% a year comes back down. */
function s8Bank(c, x, y, k, o) {
  if (k <= 0) return; const L = bfLand(k), { dep = 0, intr = 0, pays = 0, tt = 0 } = o;
  c.save(); c.translate(x, y); c.scale(L.sc, L.sc);
  sheet(c, 0, 0, 600, 680, { lift: L.lift + 4, a: L.a, rot: -.012, kx: { col: BF.card } }, (g) => {
    bfT(g, 'A BANK', 0, -276, { size: 50, track: 2 });
    g.save(); g.translate(0, -118); g.fillStyle = BF.navy;
    g.beginPath(); g.moveTo(-170, -46); g.lineTo(0, -122); g.lineTo(170, -46); g.closePath(); g.fill();
    g.fillRect(-180, -46, 360, 18); for (let i = 0; i < 5; i++) g.fillRect(-150 + i * 72, -20, 30, 132); g.fillRect(-190, 112, 380, 24);
    g.restore();
    g.save(); g.translate(0, 236); g.fillStyle = BF.navy; g.beginPath(); g.arc(0, -64, 28, 0, Math.PI * 2); g.fill(); g.beginPath(); g.roundRect(-36, -30, 72, 74, 20); g.fill(); g.restore();
    bfT(g, 'YOU', 0, 300, { size: 34, track: 2, col: '#4A5468' });
    s8Arrow(g, [-74, 150], [-74, 36], bfOut(dep), BF.green); bfT(g, '$100', -108, 96, { size: 52, align: 'right', col: BF.green, a: clamp(dep * 3 - 1) });
    s8Arrow(g, [74, 36], [74, 150], bfOut(intr), BF.red); bfT(g, 'IT PAYS', 104, 62, { size: 44, align: 'left', col: BF.red, a: clamp(intr * 3 - 1) }); bfT(g, '4%', 104, 126, { size: 76, align: 'left', col: BF.red, a: clamp(intr * 3 - 1.4) });
    if (dep > .9) for (let i = 0; i < 3; i++) { const u = ((tt * .55 + i / 3) % 1); s8Bill(g, -74, 150 - 116 * u, 84, -Math.PI / 2, i % 2 === 0, clamp(u * 6) * clamp((1 - u) * 6)); }
    if (intr > .9) for (let i = 0; i < 2; i++) { const u = ((tt * .4 + i / 2) % 1); g.save(); g.globalAlpha = clamp(u * 6) * clamp((1 - u) * 6); g.fillStyle = BF.gold; g.beginPath(); g.arc(74, 36 + 114 * u, 16, 0, Math.PI * 2); g.fill(); g.strokeStyle = BF.goldDeep; g.lineWidth = 3; g.stroke(); g.restore(); }
  });
  c.restore();
}
/** The insurer card: Berkshire's logo; a small tank, $100 in at the tap, $90 out at the drain, +$10 kept in the water. */
function s8Insurer(c, x, y, k, o) {
  if (k <= 0) return; const L = bfLand(k), { inn = 0, out = 0, plus = 0, tt = 0 } = o, lg = _asset('berkshire-hathaway-logo');
  c.save(); c.translate(x, y); c.scale(L.sc, L.sc);
  sheet(c, 0, 0, 600, 680, { lift: L.lift + 4, a: L.a, rot: .012, kx: { col: BF.card } }, (g) => {
    if (lg && lg.img) { const s = Math.min(420 / lg.w, 74 / lg.h); g.drawImage(lg.img, -lg.w * s / 2, -284 - lg.h * s / 2, lg.w * s, lg.h * s); }
    bfT(g, "ITS INSURERS", 0, -228, { size: 30, track: 2.5, col: '#4A5468' });
    const tx = -10, ty = 96, tw = 330, th = 270, lv = .52 + .14 * bfOut(plus) + .01 * Math.sin(tt * 1.9), wy = ty + th / 2 - 14 - (th - 28) * lv;
    g.fillStyle = BF.navy; g.fillRect(tx - 70, ty - th / 2 - 82, 28, 82); g.fillRect(tx - 150, ty - th / 2 - 96, 108, 26);
    g.fillRect(tx + tw / 2, ty + th / 2 - 60, 120, 26);
    g.fillStyle = '#DCE6E1'; g.fillRect(tx - tw / 2, ty - th / 2, tw, th);
    g.save(); g.beginPath(); g.rect(tx - tw / 2, ty - th / 2, tw, th); g.clip(); g.beginPath(); g.moveTo(tx - tw / 2, ty + th / 2); for (let i = 0; i <= 16; i++) g.lineTo(tx - tw / 2 + tw * i / 16, wy + Math.sin(i * .9 + tt * 1.6) * 3); g.lineTo(tx + tw / 2, ty + th / 2); g.closePath(); g.fillStyle = '#2A9163'; g.fill(); g.restore();
    if (plus > 0) { g.save(); g.globalAlpha = .85 * clamp(plus * 2); g.fillStyle = '#7BD3A6'; const ly = ty + th / 2 - 14 - (th - 28) * .52; g.fillRect(tx - tw / 2 + 8, wy, tw - 16, Math.max(0, ly - wy)); g.restore(); }
    g.strokeStyle = BF.navy; g.lineWidth = 8; g.strokeRect(tx - tw / 2, ty - th / 2, tw, th);
    if (inn > .9) for (let i = 0; i < 3; i++) { const u = ((tt * .6 + i / 3) % 1); s8Bill(g, tx - 56, ty - th / 2 - 40 + 120 * u, 74, .4 + u, i % 2 === 0, clamp(u * 6) * clamp((1 - u) * 5)); }
    if (out > .9) for (let i = 0; i < 3; i++) { const u = ((tt * .6 + i / 3 + .5) % 1); s8Bill(g, tx + tw / 2 + 50 + 110 * u, ty + th / 2 - 47, 70, 0, i % 2 === 1, clamp(u * 6) * clamp((1 - u) * 5)); }
    bfT(g, '$100 IN', tx - 100, ty - th / 2 - 126, { size: 46, col: BF.green, a: clamp(inn * 3 - .6) });
    bfT(g, '$90 OUT', tx + tw / 2 + 40, ty + th / 2 + 26, { size: 46, col: BF.navy, a: clamp(out * 3 - .6) });
    if (plus > 0) bfT(g, '+$10', tx, wy + 52, { size: 76, col: '#F6F3EC', a: clamp(plus * 3 - .4) });
  });
  c.restore();
}
function draw(c, p, ch, x) {
  const v = (k, d = 0) => ch[k] === undefined ? d : ch[k], tt = v('tt');
  c.save(); c.translate(-800, -450);
  const cp = v('clip'), nv = v('navy');
  // ── the gap rises into the tank; the pipes; the streams; the plate turns over ──
  const mo = v('tank'), mu = bfIO(mo), TK = S8_TK, ink = 1 - clamp(cp * 5);
  if (mo > 0 && cp < 1) {
    if (mu < 1) { const B = S8_BAND, bx = B.x + (TK.x - B.x) * mu, by = B.y + (TK.y - B.y) * mu, bw = B.w + (TK.w - B.w) * mu, bh = B.h + (TK.h - B.h) * mu; bfSheet(c, bx, by, bw, bh, s8Mix(BF.amber, '#2A9163', mu * 1.4), { lift: 4 + 8 * mu, a: 1 - clamp((mu - .85) / .15) }); }
    const bz = v('buff'); if (bz > 0) { const L = bfLand(bz); bfCut(c, 'cut-buffett', 330, 520, 520 * L.sc, { lift: L.lift + 2, a: L.a }); }
    bfTank(c, TK.x, TK.y, TK.w, TK.h, { a: clamp((mu - .8) / .2), level: .6 + .018 * Math.sin(tt * 1.7) + .01 * Math.sin(tt * 3.1), tap: v('pipes'), drain: v('pipes'), inF: v('inF'), outF: v('outF'),
      plate: "CUSTOMERS' MONEY", plate2: 'FLOAT', plateK: v('plate'), turn: v('turn'), wave: tt * .3, lift: 12 });
    bfTag(c, 'PREMIUMS', TK.x - TK.w * .18 - 250, TK.y - TK.h / 2 - 126, v('tIn'), { size: 40, col: BF.card, rot: -.02 });
    bfTag(c, 'CLAIMS', TK.x + TK.w / 2 + 150, TK.y + TK.h / 2 + 30, v('tOut'), { size: 40, col: BF.card, rot: .02 });
    bfTag(c, 'IN = OUT', TK.x + TK.w / 2 + 170, TK.y - 70, v('eq'), { size: 52, rot: -.03 });
    if (ink > 0) {
      const ar = v('arrow'); if (ar > 0) { c.save(); c.globalAlpha *= ink; handArrow(c, TK.x - TK.w / 2 - 22, TK.y - 60, 500, 330, ar, { col: BF.navy, lw: 7, bend: .18, head: 28 }); c.restore(); }
      const lvk = v('level'); if (lvk > 0) { const ly = TK.y + TK.h / 2 - 22 - (TK.h - 44) * .6; c.save(); c.globalAlpha *= ink * .9; c.setLineDash([18, 12]); c.strokeStyle = BF.navy; c.lineWidth = 5; c.beginPath(); c.moveTo(TK.x - TK.w / 2 - 60, ly); c.lineTo(TK.x - TK.w / 2 - 60 + (TK.w + 120) * bfOut(lvk), ly); c.stroke(); c.restore(); }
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
    s8Bank(c, 430 + 370 * (1 - bfIO(v('bstep'))), 452, v('bank'), { dep: v('dep'), intr: v('int'), pays: v('pays'), tt });
    s8Insurer(c, 1170, 452, v('ins'), { inn: v('inn'), out: v('out'), plus: v('plus'), tt });
  }
  // ── the evidence: his letter, the highlighter ──
  const lt = v('letter'); if (lt > 0) bfDoc(c, 800, 470, 1260, 560, lt, { head: 'BERKSHIRE HATHAWAY · LETTER TO SHAREHOLDERS', top: 3, bottom: 3, size: 50, hi: v('hi'),
    lines: [{ t: 'we enjoy the use of free money – and, better yet,', size: 50 }, { t: 'get paid for holding it.', size: 50, hi: [0, .97] }] });
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
