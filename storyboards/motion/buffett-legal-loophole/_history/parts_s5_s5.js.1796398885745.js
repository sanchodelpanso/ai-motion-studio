// SC 05 · munger (round 4, docs/buffett/plans/05-16-staging.md): a fresh navy panel slides over scene 4's figure; the
// cigar butt lands and is struck out; Charlie Munger at the 2017 meeting, full screen, named; the footage shrinks to a
// print, Graham's cut-out beside it and his rule card flipping from CHEAP FIRST to QUALITY FIRST; then the two cards one at
// a time: CHEAP & DYING (the grey mill, $7.50) and WONDERFUL & FAIRLY PRICED (the Coca-Cola bottle, See's).
// Page pixels (1600 × 900).
const S5_SHOT = 'ft-2017-munger';
/** One of the two cards: a sheet w × h (navy or cream), its two lines of heavy caps at the top, things drawn by draw(). */
function s5Card(c, x, y, w, h, k, o, draw) {
  if (k <= 0) return; const { col = BF.navy, ink = '#F6F3EC', lines = [], dim = 0, rot = 0 } = o, L = bfLand(k);
  c.save(); c.translate(x, y); c.scale(L.sc, L.sc);
  sheet(c, 0, 0, w, h, { lift: L.lift + 2, a: L.a, rot, kx: { col } }, (g) => { lines.forEach((t, i) => bfT(g, t, 0, -h / 2 + 70 + i * 74, { size: 66, col: ink, track: 1 })); });
  if (draw) draw(c, L);
  if (dim > 0) sheet(c, 0, 0, w + 4, h + 4, { lift: 1, a: dim * .55, rot, kx: { col: '#1A2130', bend: 0 } });
  c.restore();
}
/** Smoke as a dot screen (style-1's cigar): a plume rising from (x, y), curling as it goes, a 45° screen whose dots
 *  grow where the smoke is thick. k fades it in; s scales it. */
function s5Smoke(c, x, y, tt, k, s = 1) {
  if (k <= 0) return; const H = 420 * s, cell = 10, path = (u) => [x - 70 * s * u + 34 * s * Math.sin(u * 4.2 - tt * .9) * u, y - H * u], wid = (u) => (18 + 120 * u) * s;
  c.save(); c.fillStyle = '#3A352C'; c.globalAlpha = .8 * k;
  for (let yy = y + 10, row = 0; yy > y - H; yy -= cell * .7071, row++) for (let xx = x - 240 * s + (row % 2) * cell * .7071; xx < x + 160 * s; xx += cell * 1.4142) {
    const u = clamp((y - yy) / H), q = path(u), d = Math.abs(xx - q[0]) / wid(u);
    const dens = Math.exp(-d * d * 2.2) * (1 - u) * clamp(u * 8) * (.65 + .35 * Math.sin(u * 9 - tt * 1.4 + xx * .01)); if (dens < .04) continue;
    c.beginPath(); c.arc(xx, yy, cell * .52 * Math.sqrt(dens), 0, Math.PI * 2); c.fill(); }
  c.restore();
}
/** A die-cut edge in one colour round a sticker's own shape (the group's green and yellow edges in style-3). */
const __s5Edge = new Map();
function s5Edge(c, id, x, y, h, rot, col, e, a) {
  const it = _asset(id); if (!it || !it.img || a <= 0) return; const hh = Math.round(h / 4) * 4, key = id + hh + col + e; let cv = __s5Edge.get(key);
  if (!cv) { const w = Math.round(hh * it.w / it.h), W = w + e * 2 + 8, H = hh + e * 2 + 8, sil = _cv(W, H), sg = sil.getContext('2d'); sg.drawImage(it.img, e + 4, e + 4, w, hh); sg.globalCompositeOperation = 'source-in'; sg.fillStyle = col; sg.fillRect(0, 0, W, H);
    cv = _cv(W, H); const g = cv.getContext('2d'); for (let i = 0; i < 28; i++) { const an = i / 28 * Math.PI * 2; g.drawImage(sil, Math.cos(an) * e, Math.sin(an) * e); } g.drawImage(sil, 0, 0); __s5Edge.set(key, cv); }
  c.save(); c.globalAlpha = a; c.translate(x, y); c.rotate(rot); c.scale(h / hh, h / hh); c.drawImage(cv, -cv.width / 2, -cv.height / 2); c.restore();
}
/** The mill's price on a kraft tag on a string (style-3's 12.5¢), ringed in yellow marker. */
function s5Price(c, x, y, k) {
  if (k <= 0) return; const L = bfLand(k), w = 220, h = 112;
  c.save(); c.strokeStyle = '#3A342A'; c.lineWidth = 2.5; c.globalAlpha = L.a; c.beginPath(); c.moveTo(x - w / 2 + 26, y - 6); c.bezierCurveTo(x - w / 2 - 30, y - 40, x - 150, y - 80, x - 190, y - 70); c.stroke(); c.restore();
  sheet(c, x, y - L.lift * .4, w * L.sc, h * L.sc, { lift: L.lift + 6, a: L.a, rot: .06, kx: { col: '#CDAE7E', bend: .2 } }, (g) => {
    g.fillStyle = 'rgba(90,64,30,.18)'; for (let i = 0; i < 90; i++) g.fillRect(-w / 2 + w * hash(i, 81), -h / 2 + h * hash(i, 82), 1 + 2 * hash(i, 83), 1);
    g.fillStyle = '#F4EEDF'; g.beginPath(); g.arc(-w / 2 + 26, -6, 9, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#8A6A3A'; g.lineWidth = 3; g.stroke();
    bfT(g, '$7.50', 16, 2, { size: 64, col: CG.ink, track: .5 }); });
  cgRing(c, x + 10, y, 150, 84, clamp((k - .35) / .65), { lw: 9, seed: 17 });
}
function draw(c, p, ch, x) {
  const v = (k, d = 0) => ch[k] === undefined ? d : ch[k];
  c.save(); c.translate(-800, -450);
  // a fresh navy panel under the footage; on the cut, the cigar butt on cream paper (style-1's CIGAR BUTT panel): a
  // halftone sticker, its smoke a dot screen, the last puff's coins spilling from its burning end; struck out
  const nv = v('navy'); if (nv > 0) bfNavy(c, nv);
  const tt = v('tt'), cg = v('cigar'), cgo = bfIO(v('cigarOut')), lf = v('left');
  if (cg > 0 || lf > 0) sheet(c, 800, 450, 1800, 1100, { lift: 2, kx: { col: CG.paper, bend: 0 } }, (g) => { g.save(); g.translate(-800, -450); g.drawImage(cgPaperCanvas(), 0, 0, 1800, 1100, -100, -100, 1800, 1100); g.restore(); });
  if (cg > 0 && cgo < 1) {
    c.save(); c.translate(-1900 * cgo, 0);
    const CX = 740, CY = 610, an = -.34, half = 330, tip = [CX + half * Math.cos(an), CY + half * Math.sin(an)];
    s5Smoke(c, tip[0] - 6, tip[1] - 30, tt, clamp(cg * 2 - .4));
    bfT(c, 'THE', 300, 196, { size: 64, col: CG.ink, align: 'left', track: 1, a: clamp(cg * 3 - .6) });
    const hw = cgW(c, '“CIGAR BUTT”', 132, .5);
    cgUnder(c, [[290, 338], [290 + hw * .55, 332], [300 + hw, 330]], clamp(cg * 2 - .8), { lw: 34, seed: 14, above: false });
    bfT(c, '“CIGAR BUTT”', 296, 300, { size: 132, col: CG.ink, align: 'left', track: .5, a: clamp(cg * 3 - .5) });
    cgLand(c, 'cut-cigar', CX, CY, 210, cg, { rot: an });
    // the last puff: coins tumbling up out of the burning end along an arc, each turning at its own rate
    const co = v('coins');
    for (let i = 0; i < 7; i++) { const k = clamp(co * 8 - i); if (k <= 0) continue; const u = (.16 + .84 * (i / 6)) * bfOut(k), ex = tip[0] + 40 + 330 * u + 40 * u * u, ey = tip[1] - 30 - 380 * u + 120 * u * u - 6 * Math.sin(tt * 1.3 + i);
      cgCoin(c, ex, ey, 34 - 4 * u, { rot: (hash(i, 61) - .5) * 1.2 + .15 * Math.sin(tt * .9 + i), sq: .3 + .6 * Math.abs(Math.cos(hash(i, 62) * 6 + tt * (.5 + .4 * hash(i, 63)))), lift: 14, a: clamp(k * 3) }); }
    const st = v('strike'); if (st > 0) marker(c, [[330, 760], [1250, 360]], { col: BF.red, lw: 24, k: st, seed: 9 });
    c.restore();
  }
  // Munger, full screen; then a print on the desk at the right
  const ft = v('ft'), go = v('go'), u = bfIO(go), gOut = bfIO(v('gOut')), gdx = -1800 * gOut;
  if (ft > 0 && gOut < 1) {
    c.save(); c.translate(gdx, 0);
    bfFootage(c, S5_SHOT, v('play'), { k: ft, go, to: [1150, 372, 590, .015], z: 1.16 + .05 * v('push') - .16 * u, fx: .74, fy: .34, low: v('low') * (1 - u) });
    bfTag(c, 'OMAHA', 150 + 1500 * u, 118, v('omaha') * (1 - clamp(go * 3)), { size: 44 });
    bfPlate(c, 'CHARLIE MUNGER', 800 + (1150 - 800) * u, 772 + (618 - 772) * u, v('plate'), { size: 56 - 12 * u });
    // Graham's cut-out at the left; between them his rule on a card that turns over
    const gr = v('graham'); if (gr > 0) { const L = bfLand(gr); bfCut(c, 'cut-graham', 330, 440, 560 * L.sc, { lift: L.lift + 2, a: L.a }); bfPlate(c, 'BENJAMIN GRAHAM', 330, 760, gr, { size: 44 }); }
    const fc = v('card'), fl = clamp(v('flip'));
    if (fc > 0) { const L = bfLand(fc), sy = Math.max(.04, Math.abs(Math.cos(fl * Math.PI))), after = fl >= .5;
      c.save(); c.translate(752, 700); c.scale(L.sc, L.sc * sy);
      sheet(c, 0, 0, 460, 150, { lift: L.lift + 6 + 30 * Math.sin(fl * Math.PI), a: L.a, rot: -.02, kx: { col: after ? BF.amber : BF.card } }, (g) => { bfT(g, after ? 'QUALITY FIRST' : 'CHEAP FIRST', 0, 3, { size: 58, track: 1 }); });
      c.restore();
      const ar = v('arrow'); if (ar > 0) handArrow(c, 520, 598, 860, 598, ar, { col: BF.navy, lw: 8, bend: -.35, head: 26 }); }
    c.restore();
  }
  // style-3's split panel on the same paper: CHEAP & DYING, the grey mill smoking, its kraft price tag ringed; a rule down
  // the middle; WONDERFUL & FAIRLY PRICED, the bottle and the See's box die-cut together inside a green edge
  if (lf > 0) {
    const hk = clamp(lf * 2.5 - .2);
    bfT(c, 'CHEAP', 420, 196, { size: 112, col: CG.ink, track: 1, a: hk }); bfT(c, '& DYING', 420, 302, { size: 92, col: CG.ink, track: 1, a: clamp(lf * 2.5 - .5) });
    s5Smoke(c, 300, 450, tt, clamp(lf * 1.6 - .3), .8);
    for (let i = 0; i < 26; i++) { const r = 2 + 9 * Math.pow(hash(i, 71), 3), sx = 420 + (hash(i, 72) - .5) * 560, sy = 600 + (hash(i, 73) - .5) * 360; c.save(); c.globalAlpha = .55 * clamp(lf * 2 - .4); c.fillStyle = CG.ink; c.beginPath(); c.arc(sx, sy, r, 0, Math.PI * 2); c.fill(); c.restore(); }
    cgLand(c, 'cut-mill-grey', 420, 612, 380, clamp(lf * 1.4 - .15), { rot: -.015 });
    s5Price(c, 610, 690, v('price'));
  }
  const sp = v('step'); if (sp > 0) marker(c, [[800, 150], [801, 470], [799, 790]], { col: CG.ink, lw: 4, k: sp, seed: 12 });
  const rt = v('right');
  if (rt > 0) {
    bfT(c, 'WONDERFUL', 1185, 196, { size: 112, col: CG.ink, track: 1, a: clamp(rt * 2.5 - .2) }); bfT(c, '& FAIRLY PRICED', 1185, 302, { size: 80, col: CG.ink, track: 1, a: clamp(rt * 2.5 - .5) });
    const bk = clamp(rt * 1.4 - .3), sk = v('sees'), Lb = bfLand(bk), Ls = bfLand(sk);
    const items = [['cut-bottle', 1060, 590 - Lb.lift * .4, 440 * Lb.sc, -.05, bk], ['cut-seesbox', 1310, 660 - Ls.lift * .4, 230 * Ls.sc, .04, sk]];
    for (const [col, e] of [[CG.yellow, 30], [CG.green, 18]]) for (const [id, x, y, h, rot, k] of items) if (k > 0) s5Edge(c, id, x, y, h, rot, col, e, clamp(k * 3));
    for (const [id, x, y, h, rot, k] of items) if (k > 0) cgSticker(c, id, x, y, h, { rot, lift: 8, a: clamp(k * 3) });
  }
  const dm = v('dimL'); if (dm > 0) { c.save(); c.globalAlpha = .42 * dm; c.fillStyle = CG.paper; c.fillRect(-200, 120, 990, 720); c.restore(); }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
