// Thirty stocks (SC 06). The square of the mix as paper squares, cut finer and finer: 2 × 2, 3 × 3, 5 × 5, 10 × 10,
// 30 × 30. Thirty dark pieces on the diagonal are a stock with itself; the other 870, warm stone, are shared. Three
// clippings of private luck hang from the diagonal; its thirty pieces fly out into one small block, and go. Then the
// swing that is left, as warm stone strips standing on the wooden rule: 1, 2, 30, 100, 1,000 stocks, down to a dashed
// cobalt floor; a paper key with a root sign and the slips it gives; a 31st strip no shorter than the 30th.
const _TH = { sx: 520, sy: 150, S: 600, base: 724, u: 4.4, bw: 100, bx: [280, 440, 600, 740, 900, 1060], n: [1, 2, 30, 31, 100, 1000], kx: 1400 };
const _TH_NEWS = [['PLANT FIRE', 'HALTS OUTPUT', 254, 664, 4], ['LAWSUIT', 'FILED', 244, 462, 12], ['A RECORD', 'QUARTER', 258, 262, 21]];
const _thKeep = (n) => Math.sqrt((1 + (n - 1) * .2) / n);
// a smooth line through points that never rises where they fall (one-sided tangents, harmonic means between)
function _thMono(P, n) {
  const m = P.length, dl = [], tg = [], out = [];
  for (let i = 0; i < m - 1; i++) dl.push((P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0]));
  tg[0] = dl[0]; tg[m - 1] = dl[m - 2];
  for (let i = 1; i < m - 1; i++) tg[i] = dl[i - 1] * dl[i] <= 0 ? 0 : 2 * dl[i - 1] * dl[i] / (dl[i - 1] + dl[i]);
  for (let i = 0; i < m - 1; i++) for (let j = 0; j < n; j++) { const h = P[i + 1][0] - P[i][0], s = j / n, s2 = s * s, s3 = s2 * s; out.push([P[i][0] + h * s, (2 * s3 - 3 * s2 + 1) * P[i][1] + (s3 - 2 * s2 + s) * h * tg[i] + (3 * s2 - 2 * s3) * P[i + 1][1] + (s3 - s2) * h * tg[i + 1]]); }
  out.push(P[m - 1]); return out;
}
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return; const K = _TH;
  const sq = clamp(ch.sq === undefined ? 1 : ch.sq), cut = Math.max(0, Math.min(4, ch.cut || 0)), up = clamp(ch.ownUp || 0), sum = clamp(ch.sum || 0), leg = ch.legend || 0, news = ch.news || 0, fly = clamp(ch.fly || 0), gone = clamp(ch.gone || 0), lpS = clamp(ch.loopS || 0), wave = clamp(ch.wave || 0), st = clamp(ch.stage || 0);
  const tag = clamp(ch.tag || 0), bars = ch.bars || 0, curve = clamp(ch.curve || 0), floor = clamp(ch.floor || 0), more = clamp(ch.more || 0), key = clamp(ch.key || 0), press = ch.press || 0, slips = ch.slips || 0, piles = ch.piles || 0, b31 = clamp(ch.b31 || 0), link = clamp(ch.link || 0), linkOut = clamp(ch.linkOut || 0), stays = clamp(ch.stays || 0);
  const es = e2IO(st);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  // ── the square, cut finer ──
  if (st < 1) {
    c.save(); c.translate(-1800 * es, 0);
    const lv = [2, 3, 5, 10, 30], ci = Math.min(4, Math.floor(cut)), f = cut - ci, n = lv[f < .5 || ci >= 4 ? ci : ci + 1], pulse = ci >= 4 ? 1 : 1 - .3 * Math.sin(Math.PI * f), pitch = K.S / n, s = (pitch - Math.max(1.6, pitch * .05)) * pulse * e2Back(sq);
    const field = [], own = [], eg = e2IO(gone);
    for (let r = 0; r < n; r++) for (let q = 0; q < n; q++) {
      const X = K.sx + (q + .5) * pitch, Y = K.sy + (r + .5) * pitch;
      if (q !== n - 1 - r) { field.push({ x: X, y: Y, s, h: 5, col: E2.stone[Math.floor(hash(r * 31 + q, 5) * 3) % 3], id: r * 31 + q, lift: wave > 0 ? 12 * Math.sin(Math.PI * clamp(wave * 2 - (q + r) / n * .5)) : 0 }); continue; }
      const e = n === 30 ? e2IO(clamp(fly * 1.6 - q / 30 * .6)) : 0, tx = 1238 + (q % 6) * 23, ty = 590 + Math.floor(q / 6) * 23;
      own.push({ x: lerp(X, tx, e), y: lerp(Y, ty, e), s: s * (1 - eg), h: 6, col: E2.soft, id: 900 + q, lift: 20 * up * (1 - e) + 46 * Math.sin(Math.PI * e) });
    }
    e2Tiles(c, field, { pool: 'th-f' }); if (gone < 1) e2Tiles(c, own, { pool: 'th-o' });
    // the legend's two squares
    if (leg > 0) { const l = []; if (leg > 0) l.push({ x: 1198, y: 378, s: 40 * e2Back(clamp(leg)), h: 6, col: E2.soft, id: 990 }); if (leg > 1) l.push({ x: 1198, y: 470, s: 40 * e2Back(clamp(leg - 1)), h: 6, col: E2.stone[1], id: 991 }); e2Tiles(c, l, { pool: 'th-l' }); }
    // private luck: three clippings hanging from the diagonal
    const d0 = pdAbove(c, .3);
    _TH_NEWS.forEach(([l1, l2, nx, ny, qi], i) => {
      const k = clamp(news - i) * (1 - gone); if (k <= 0) return; const e = e2Out(clamp(news - i)), yy = ny + 80 * (1 - e), tx = K.sx + (qi + .5) * 20, ty = K.sy + K.S - (qi + .5) * 20;
      if (fly < .3) inkLine(d0, [[tx, ty], [lerp(tx, nx + 96, .55), lerp(ty, yy, .2)], [nx + 96, yy]], { col: E2.ink, lw: 2.6, k: clamp(k * 2 - .8), a: .85 * (1 - fly / .3) });
      kxNews(c, nx, yy, 186, { rot: [-.04, .03, -.025][i], a: clamp(k * 3), lift: 14 + 30 * (1 - e) }, (g, w, h) => { e2T(g, l1, 0, -h * .27, { size: 23, w: 700, font: 'serif' }); e2T(g, l2, 0, -h * .27 + 27, { size: 23, w: 700, font: 'serif' }); g.fillStyle = 'rgba(40,36,30,.7)'; g.fillRect(-w * .38, -h * .27 + 46, w * .76, 2); kxPrint(g, -w * .38, -h * .27 + 58, w * .76, h * .4, 2, 9 + i, 9); });
    });
    const d = pdAbove(c, .4);
    if (sum > 0) hand(d, '30 × 30 = 900', 1176, 268, { size: 58, k: sum });
    if (leg > 0) { hand(d, '30', 1238, 400, { size: 66, k: clamp(leg * 2) }); e2T(d, 'OWN', 1334, 380, { size: 26, w: 600, col: E2.soft, align: 'left', track: 2.5, a: clamp(leg * 2 - 1) }); }
    if (leg > 1) { hand(d, '870', 1238, 492, { size: 66, k: clamp(leg * 2 - 2) }); e2T(d, 'SHARED', 1372, 472, { size: 26, w: 600, col: E2.soft, align: 'left', track: 2.5, a: clamp(leg * 2 - 3) }); }
    if (lpS > 0) markerLoop(d, 1340, 470, 188, 50, lpS, { col: E2.cobalt, lw: 6, turns: 1.12, seed: 5 });
    c.restore();
  }
  // ── the swing that is left, by the number of stocks ──
  if (st > 0) {
    c.save(); c.translate(1800 * (1 - es), 0);
    const B = K.base, H = (n) => 100 * K.u * _thKeep(n), list = [];
    e2Rule(c, 200, B, 1060, 92, { key: 'thirty' + (b31 > .4 ? 1 : 0), paint: (q, w, h) => { K.bx.forEach((X, i) => { if (i === 3 && b31 <= .4) return; e2Tick(q, X - 200, 20, 2.4); e2Fig(q, K.n[i] === 1000 ? '1,000' : '' + K.n[i], X - 200, h * .62, 36); }); e2Fig(q, 'STOCKS', 980, h * .62, 22, { w: 600, a: .8 }); } });
    K.bx.forEach((X, i) => { const k = i === 3 ? b31 : clamp(bars - (i > 3 ? i - 1 : i)); if (k <= 0) return; list.push({ x: X - K.bw / 2, w: K.bw, y0: B - H(K.n[i]) * e2Out(k), y1: B, col: E2.stone[i % 3] }); });
    if (list.length) e2Strips(c, list, { thick: 10 });
    if (tag > 0) { const ls = clamp(ch.loose || 0), th = ls > 0 ? .17 * (1 - Math.exp(-5 * ls) * Math.cos(ls * 15)) : 0, px = 210, py = 150, pe = e2Out(clamp(ls * 7));   // held by two pins; the right one lets go
      e3Tag(c, 'CORRELATION 0.2', px + 162 * Math.cos(th - .012), py + 162 * Math.sin(th - .012), { w: 360, h: 54, size: 30, rot: th - .012, a: tag }); kxPin(c, px, py, tag); kxPin(c, 534 + 80 * pe, 146 + 84 * pe * pe, tag); }   // and lies on the desk
    ['TECH STOCKS', 'RENTAL FLATS', 'SMALL LOANS'].forEach((t, i) => { const k = clamp(piles - i); if (k > 0) e3Tag(c, t, 690 + i * 236, 150 - 50 * (1 - e2Out(k)), { w: 214, h: 50, size: 26, rot: [.02, -.015, .012][i], a: clamp(k * 3) }); });
    // the key with the root on it, and what it gives
    if (key > 0) {
      const e = e2Out(key), pf = press - Math.floor(press), dip = pf > 0 ? Math.sin(Math.PI * pf) : 0;
      e2Paper(c, K.kx, 262 - 120 * (1 - e), 124, 124, { col: E2.stone[1], lift: 16 - 12 * dip + 30 * (1 - e), a: clamp(key * 3), r: 14 }, (g) => { e2T(g, '√', -4, 4, { size: 86, w: 700 }); });
      [['0.2', '0.45'], ['0.25', '0.50'], ['0.5', '0.71']].forEach(([r0, r1], i) => { const k = clamp(slips - i); if (k <= 0) return; const ek = e2Out(k); e2Slip(c, K.kx, 392 + i * 84 - 70 * (1 - ek), 250, 68, { a: clamp(k * 3), rot: [-.015, .012, -.01][i], lift: 9 + 20 * (1 - ek) }, (g) => { e2T(g, r0, -30, 2, { size: 36, w: 600, align: 'right' }); e2T(g, '→', 0, 1, { size: 30, w: 500, a: clamp(k * 3 - 1.6) }); e2T(g, r1, 30, 2, { size: 38, w: 700, align: 'left', a: clamp(k * 3 - 1.6) }); }); });
    }
    const d = pdAbove(c, .4), fy = B - 100 * K.u * Math.sqrt(.2);
    if (link > 0 && linkOut < 1) handArrow(d, 574, 152, K.kx - 88, 232, link, { col: E2.cobalt, lw: 5, bend: -.12, head: 18, a: 1 - linkOut });
    if (stays > 0) hatch(d, (g) => { K.bx.forEach((X, i) => { const k = i === 3 ? b31 : clamp(bars - (i > 3 ? i - 1 : i)); if (k > .5) g.rect(X - K.bw / 2, fy + 4, K.bw, B - fy - 5); }); }, E2.cobalt, { a: .42, gap: 13, lw: 2.2, box: [224, fy, 930, B - fy], k: stays });
    // how it falls, and where it stops
    if (curve > 0 && bars < 1.7) e2Dash(d, _thMono([0, 1, 2, 4, 5].map((i) => [K.bx[i], B - H(K.n[i]) - 14]), 14), { col: E2.soft, lw: 3, dash: [9, 9], k: curve, a: .8 * (1 - clamp((bars - 1) * 1.5)) });
    if (floor > 0) { e2Dash(d, [[224, fy], [1150 + 90 * more, fy]], { col: E2.cobalt, lw: 4.5, dash: [16, 12], k: floor }); if (more > 0) handArrow(d, 1150 + 90 * more - 30, fy, 1150 + 90 * more + 8, fy, clamp(more * 2), { col: E2.cobalt, lw: 4.5, bend: 0, head: 18 }); }
    K.bx.forEach((X, i) => { const k = i === 3 ? b31 : clamp(bars - (i > 3 ? i - 1 : i)); if (k <= .5) return; const v = 100 * _thKeep(K.n[i]), fine = b31 > .5 && (i === 2 || i === 3); e2T(d, fine ? v.toFixed(1) + '%' : Math.round(v) + '%', X, B - H(K.n[i]) - 36, { size: fine ? 34 : 44, w: 700, a: clamp(k * 2 - 1) }); });
    c.restore();
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
