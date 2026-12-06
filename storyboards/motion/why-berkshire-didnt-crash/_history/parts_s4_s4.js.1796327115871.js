// SC 04 · the-mill-eats: the navy panel carries the grey mill in; the OWNER · BUFFETT tray on the right; a slot opens in
// the tower, LOOMS; gold coins (EARNINGS) come out of a chute, run a chalk track and drop back into the slot; to the
// owner: $0; twenty years along a strip, 1965 … 1985; the coins stop; CLOSED 1985. Then the mill leaves, the trays come
// to the middle, and a second, dashed tray fills with outlined coins: the same money invested elsewhere, $200 BILLION.
// Page pixels (1600 × 900). Plan: docs/buffett/plans/01-04-pilot.md, scene 4.
const S4_MILL = { x: 470, y: 430, w: 620 };
const S4_SLOT = { x: 410, y: 232 };
// the coins' track: out of the chute, right, up, left along the top, down into the slot
const S4_TRACK = [[785, 620], [920, 620], [920, 150], [410, 150], [410, 232]];
const S4_LAP = 1600, S4_GAPS = [0, 150, 300, 520], S4_R = 24;
const S4_TRAY = { x: 1255, y: 500, w: 580, h: 170, y2: 750, h2: 240, dx: -490, dy: -80 };   // (y, y2 before the move; both rise by dy)
const S4_PILE = [];
for (const [n, y, x0] of [[5, 92, -250], [4, 52, -225], [3, 12, -200]]) for (let i = 0; i < n; i++) S4_PILE.push([x0 + i * 50, y]);   // (from the tray's middle)
/** Where a coin is d px along the track ([x, y, scale]; null while inside the mill). */
function s4Along(d) {
  if (d < 0) return null; let s = d % S4_LAP;
  for (let i = 0; i + 1 < S4_TRACK.length; i++) {
    const [x0, y0] = S4_TRACK[i], [x1, y1] = S4_TRACK[i + 1], l = Math.hypot(x1 - x0, y1 - y0);
    if (s <= l) { const u = s / l, last = i + 2 === S4_TRACK.length; return [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, (i === 0 ? clamp(s / 40) : 1) * (last ? 1 - bfOut(clamp((u - .35) / .65)) : 1)]; }
    s -= l;
  }
  return null;
}
/** The figure: an amber tag, $ and the number large, BILLION under it. */
function s4Figure(c, x, y, k, n) {
  if (k <= 0) return; const L = bfLand(k);
  c.save(); c.translate(x, y); c.scale(L.sc, L.sc);
  e2Paper(c, 0, 0, 300, 236, { col: BF.amber, rot: -.035, lift: L.lift, a: L.a, fibre: .55, sk: .5 }, (g) => { bfT(g, '$' + Math.round(n), 0, -26, { size: 124, track: 1 }); bfT(g, 'BILLION', 0, 72, { size: 54, track: 3 }); });
  c.restore();
}
function draw(c, p, ch, x) {
  const v = (k, d = 0) => ch[k] === undefined ? d : ch[k];
  c.save(); c.translate(-800, -450);
  // the navy panel, the mill on it (grey: dying)
  const nk = v('navy'); bfNavy(c, nk);
  const inX = 1900 * (1 - bfIO(nk)), mdx = inX - 1300 * bfIO(v('millOut'));
  if (nk > 0 && v('millOut') < 1) {
    c.save(); c.translate(mdx, 0);
    bfMill(c, S4_MILL.x, S4_MILL.y, S4_MILL.w, { grey: 1 });
    // the slot in the tower's roof: opens on eats, shuts on the last looms; LOOMS under it
    const so = bfOut(v('slot')) * (1 - bfIO(v('shut')));
    if (so > 0) { c.save(); c.fillStyle = '#0E131C'; c.beginPath(); c.ellipse(S4_SLOT.x, S4_SLOT.y, 66 * so, 13 * so, 0, 0, Math.PI * 2); c.fill(); c.strokeStyle = BF.chalk; c.lineWidth = 3; c.stroke(); c.restore(); }
    bfTag(c, 'LOOMS', S4_SLOT.x, S4_SLOT.y + 54, v('looms'), { size: 30, col: BF.card });
    // the chute at the mill's right; the track
    const tk = v('track');
    if (tk > 0) {
      e2Paper(c, 800, 620, 64, 62, { col: '#C9B48F', lift: 9, a: clamp(tk * 3), fibre: .7 });
      const pts = S4_TRACK.slice(0, -1).concat([[S4_SLOT.x, S4_SLOT.y - 16]]);
      marker(c, pts, { col: BF.chalk, lw: 4, k: tk, seed: 7 });
    }
    // the coins, d px along (the first ahead, the rest behind it)
    const fl = v('flow');
    if (fl > 0) S4_GAPS.forEach((gp, i) => { const q = s4Along(fl - gp); if (q && q[2] > .02) bfCoin(c, q[0], q[1], S4_R * q[2], { lift: 7 }); });
    bfTag(c, 'EARNINGS', 862, 690, v('earnings'), { size: 32, col: BF.card });
    // twenty years: the strip under the mill, an amber marker along it to 1985
    const sk = v('strip');
    if (sk > 0) {
      const X0 = 160, X1 = 900, Y = 752, xm = X0 + (X1 - X0) * bfIO(v('mark'));
      marker(c, [[X0, Y], [X0 + (X1 - X0) * bfOut(sk), Y]], { col: BF.chalk, lw: 3, seed: 3 });
      c.save(); c.fillStyle = BF.chalk;
      for (let i = 0; i <= 20; i++) { const xx = X0 + (X1 - X0) * i / 20, kk = clamp((sk - i / 20 * .9) * 12); if (kk <= 0) continue; c.globalAlpha = kk; c.fillRect(xx - 1.5, Y - (i % 5 ? 7 : 14), 3, i % 5 ? 14 : 28); if (i % 5 === 0) bfT(c, String(1965 + i), xx, Y + 44, { size: 30, col: BF.chalk, track: 1 }); }
      c.restore();
      if (v('mark') > 0) { marker(c, [[X0, Y], [xm, Y]], { col: BF.amber, lw: 8, seed: 5 }); c.save(); c.fillStyle = BF.amber; c.beginPath(); c.arc(xm, Y, 12, 0, Math.PI * 2); c.fill(); c.restore(); }
    }
    // CLOSED 1985, across the mill
    bfStamp(c, 'CLOSED 1985', S4_MILL.x + 10, S4_MILL.y + 20, v('stamp'), { size: 96, rot: -.12 });
    c.restore();
  }
  // the trays: in from the right with the panel; to the middle when the mill leaves
  const cm = bfIO(v('center')), tdx = inX + S4_TRAY.dx * cm, T = S4_TRAY, tx = T.x + tdx, ty = T.y + T.dy * cm, ty2 = T.y2 + T.dy * cm;
  const tr = v('tray');
  if (tr > 0) {
    const L = bfLand(tr);
    sheet(c, tx, ty, T.w, T.h, { lift: L.lift, a: L.a, rot: -.008, kx: { col: BF.card } }, (g) => {
      bfT(g, 'OWNER · BUFFETT', -T.w / 2 + 24, -T.h / 2 + 30, { size: 32, align: 'left', track: 1.5 });
      g.fillStyle = '#E4DDCC'; g.fillRect(-T.w / 2 + 20, -T.h / 2 + 58, T.w - 40, T.h - 78);
      g.fillStyle = 'rgba(31,42,60,.16)'; g.fillRect(-T.w / 2 + 20, -T.h / 2 + 58, T.w - 40, 7); g.fillRect(-T.w / 2 + 20, -T.h / 2 + 58, 6, T.h - 78);
    });
  }
  // nothing reaches the owner
  const nt = v('note');
  if (nt > 0) {
    hand(c, 'to the owner:', tx - 250, ty - 112, { size: 44, col: BF.chalk, k: clamp(nt * 1.5) });
    hand(c, '$0', tx + 30, ty - 108, { size: 66, col: BF.amber, k: clamp(nt * 3 - 1.4) });
    handArrow(c, tx + 128, ty - 132, tx + 178, ty + 10, clamp(nt * 2.5 - 1.5), { col: BF.chalk, lw: 4, bend: -.35, head: 18 });
  }
  // the same money, invested elsewhere: a dashed chalk tray drawn on, outlined coins poured in, the figure
  const t2 = v('tray2');
  if (t2 > 0) {
    const x0 = tx - T.w / 2, y0 = ty2 - T.h2 / 2, per = 2 * (T.w + T.h2), run = per * bfIO(t2);
    c.save(); c.strokeStyle = BF.chalk; c.lineWidth = 4; c.lineCap = 'round'; c.setLineDash([16, 11]); c.beginPath(); c.moveTo(x0, y0);
    const corners = [[x0 + T.w, y0], [x0 + T.w, y0 + T.h2], [x0, y0 + T.h2], [x0, y0]]; let left = run, px = x0, py = y0;
    for (const [qx, qy] of corners) { const l = Math.hypot(qx - px, qy - py); if (left <= 0) break; const u = Math.min(1, left / l); c.lineTo(px + (qx - px) * u, py + (qy - py) * u); left -= l; px = qx; py = qy; }
    c.stroke(); c.restore();
    for (const [t, dy] of [['THE SAME MONEY,', 32], ['INVESTED ELSEWHERE', 68]]) bfT(c, t, x0 + 24, y0 + dy, { size: 30, align: 'left', col: BF.chalk, track: 1, a: clamp(t2 * 2 - 1) });
  }
  const pr = v('pour'); if (pr > 0) S4_PILE.forEach(([px, py], i) => { const k = clamp(pr - i); if (k <= 0) return; bfCoin(c, tx + px, ty2 + py - 170 * (1 - bfOut(k)), 22, { ghost: true, a: clamp(k * 3) }); });
  s4Figure(c, tx + T.w / 2, ty2 + 10, v('figure'), v('count'));
  if (v('source') > 0) hand(c, 'his own count, CNBC 2010', tx + T.w / 2, ty2 + 180, { size: 36, col: BF.chalk, align: 'center', k: v('source') });
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
