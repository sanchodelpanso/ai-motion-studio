// SC 04 · the-mill-eats: the navy panel carries the grey mill in; the OWNER · BUFFETT tray on the right; a slot opens in
// the tower, LOOMS; gold coins (EARNINGS) come out of a chute, run a chalk track and drop back into the slot; $0 lands in
// the owner's tray; twenty years along a strip, 1965 … 1985; the coins stop; CLOSED 1985. Then the mill parks small at the
// left, the trays come to the middle, and outlined coins pour from the mill's chute into a second, dashed tray: the same
// money invested elsewhere, $200 BILLION. Page pixels (1600 × 900). Plan: docs/buffett/plans/01-04-pilot.md, scene 4.
const S4_MILL = { x: 470, y: 430, w: 620, px: 330, py: 650, ps: .55 };   // (px, py, ps: where it parks, and how small)
const S4_CHUTE = [800, 620];
const S4_SLOT = { x: 410, y: 232 };
// the coins' track: out of the chute, right, up, left along the top, down into the slot
const S4_TRACK = [[785, 620], [920, 620], [920, 150], [410, 150], [410, 232]];
const S4_LAP = 1600, S4_GAPS = [0, 150, 300, 520], S4_R = 30;
const S4_TRAY = { x: 1255, y: 500, w: 580, h: 170, y2: 750, h2: 250, dx: -375, dy: -80 };   // (y, y2 before the move; both rise by dy)
const S4_PILE = [[-231, 86], [-177, 86], [-123, 86], [-69, 86], [-204, 38], [-150, 38], [-96, 38], [-177, -10], [-123, -10]];   // (from the dashed tray's middle)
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
/** A figure on an amber tag: the figure large, a line of caps under it (the two trays' figures, drawn alike). */
function s4Figure(c, x, y, k, top, sub, subSize = 50) {
  if (k <= 0) return; const L = bfLand(k);
  c.save(); c.translate(x, y); c.scale(L.sc, L.sc);
  e2Paper(c, 0, 0, 280, 220, { col: BF.amber, rot: -.035, lift: L.lift, a: L.a, fibre: .55, sk: .5 }, (g) => { bfT(g, top, 0, -24, { size: 118, track: 1 }); bfT(g, sub, 0, 66, { size: subSize, track: 2.5 }); });
  c.restore();
}
function draw(c, p, ch, x) {
  const v = (k, d = 0) => ch[k] === undefined ? d : ch[k];
  c.save(); c.translate(-800, -450);
  // the navy panel; everything on it comes in with it
  const nk = v('navy'); bfNavy(c, nk);
  const inX = 1900 * (1 - bfIO(nk));
  // the coins, the track, the years and the tags leave to the left (clear); the mill parks small (park)
  const cl = bfIO(v('clear'));
  if (nk > 0 && cl < 1) {
    c.save(); c.translate(inX - 1300 * cl, 0);
    const tk = v('track');
    if (tk > 0) marker(c, S4_TRACK.slice(0, -1).concat([[S4_SLOT.x, S4_SLOT.y - 16]]), { col: BF.chalk, lw: 6, k: tk, seed: 7 });
    const fl = v('flow');
    if (fl > 0) S4_GAPS.forEach((gp, i) => { const q = s4Along(fl - gp); if (q && q[2] > .02) bfCoin(c, q[0], q[1], S4_R * q[2], { lift: 7 }); });
    bfTag(c, 'EARNINGS', 862, 700, v('earnings'), { size: 34, col: BF.card });
    bfTag(c, 'LOOMS', S4_SLOT.x, S4_SLOT.y + 54, v('looms'), { size: 30, col: BF.card });
    // twenty years: the strip under the mill, an amber marker along it to 1985
    const sk = v('strip');
    if (sk > 0) {
      const X0 = 160, X1 = 900, Y = 752, xm = X0 + (X1 - X0) * bfIO(v('mark'));
      marker(c, [[X0, Y], [X0 + (X1 - X0) * bfOut(sk), Y]], { col: BF.chalk, lw: 3, seed: 3 });
      c.save(); c.fillStyle = BF.chalk;
      for (let i = 0; i <= 20; i++) { const xx = X0 + (X1 - X0) * i / 20, kk = clamp((sk - i / 20 * .9) * 12); if (kk <= 0) continue; c.globalAlpha = kk; c.fillRect(xx - 1.5, Y - (i % 5 ? 7 : 14), 3, i % 5 ? 14 : 28); if (i % 5 === 0) bfT(c, String(1965 + i), xx, Y + 46, { size: 34, col: BF.chalk, track: 1 }); }
      c.restore();
      if (v('mark') > 0) { marker(c, [[X0, Y], [xm, Y]], { col: BF.amber, lw: 8, seed: 5 }); c.save(); c.fillStyle = BF.amber; c.beginPath(); c.arc(xm, Y, 12, 0, Math.PI * 2); c.fill(); c.restore(); }
    }
    c.restore();
  }
  const pk = bfIO(v('park')), M = S4_MILL, ms = 1 + (M.ps - 1) * pk, mcx = M.x + (M.px - M.x) * pk + inX, mcy = M.y + (M.py - M.y) * pk;
  if (nk > 0) {
    c.save(); c.translate(mcx, mcy); c.scale(ms, ms); c.translate(-M.x, -M.y);
    bfMill(c, M.x, M.y, M.w, { grey: 1 });
    e2Paper(c, S4_CHUTE[0], S4_CHUTE[1], 64, 62, { col: '#C9B48F', lift: 9, a: clamp(v('track') * 3), fibre: .7 });   // the chute
    // the slot in the tower's roof: opens on eats, shuts on the last looms
    const so = bfOut(v('slot')) * (1 - bfIO(v('shut')));
    if (so > 0) { c.save(); c.fillStyle = '#0E131C'; c.beginPath(); c.ellipse(S4_SLOT.x, S4_SLOT.y, 66 * so, 13 * so, 0, 0, Math.PI * 2); c.fill(); c.strokeStyle = BF.chalk; c.lineWidth = 3; c.stroke(); c.restore(); }
    // CLOSED 1985, across the mill's body
    bfStamp(c, 'CLOSED 1985', M.x + 40, M.y + 110, v('stamp'), { size: 92, rot: -.1 });
    c.restore();
  }
  // the trays: in from the right with the panel; to the middle when the mill parks
  const cm = bfIO(v('center')), T = S4_TRAY, tx = T.x + inX + T.dx * cm, ty = T.y + T.dy * cm, ty2 = T.y2 + T.dy * cm;
  const tr = v('tray');
  if (tr > 0) {
    const L = bfLand(tr);
    sheet(c, tx, ty, T.w, T.h, { lift: L.lift, a: L.a, rot: -.008, kx: { col: BF.card } }, (g) => {
      bfT(g, 'OWNER · BUFFETT', -T.w / 2 + 24, -T.h / 2 + 30, { size: 32, align: 'left', track: 1.5 });
      g.fillStyle = '#E4DDCC'; g.fillRect(-T.w / 2 + 20, -T.h / 2 + 58, T.w - 40, T.h - 78);
      g.fillStyle = 'rgba(31,42,60,.16)'; g.fillRect(-T.w / 2 + 20, -T.h / 2 + 58, T.w - 40, 7); g.fillRect(-T.w / 2 + 20, -T.h / 2 + 58, 6, T.h - 78);
    });
  }
  // nothing reaches the owner: $0 lands in his tray
  s4Figure(c, tx + 140, ty + 4, v('note'), '$0', 'TO THE OWNER', 32);
  // the same money, invested elsewhere: a dashed chalk tray drawn on, outlined coins from the mill's chute, the figure
  const t2 = v('tray2');
  if (t2 > 0) {
    const x0 = tx - T.w / 2, y0 = ty2 - T.h2 / 2, per = 2 * (T.w + T.h2), run = per * bfIO(t2);
    c.save(); c.strokeStyle = BF.chalk; c.lineWidth = 4; c.lineCap = 'round'; c.setLineDash([16, 11]); c.beginPath(); c.moveTo(x0, y0);
    const corners = [[x0 + T.w, y0], [x0 + T.w, y0 + T.h2], [x0, y0 + T.h2], [x0, y0]]; let left = run, px = x0, py = y0;
    for (const [qx, qy] of corners) { const l = Math.hypot(qx - px, qy - py); if (left <= 0) break; const u = Math.min(1, left / l); c.lineTo(px + (qx - px) * u, py + (qy - py) * u); left -= l; px = qx; py = qy; }
    c.stroke(); c.restore();
    for (const [t, dy] of [['THE SAME MONEY,', 32], ['INVESTED ELSEWHERE', 68]]) bfT(c, t, x0 + 24, y0 + dy, { size: 30, align: 'left', col: BF.chalk, track: 1, a: clamp(t2 * 2 - 1) });
  }
  const pr = v('pour');
  if (pr > 0) {
    const sx = mcx + (S4_CHUTE[0] - M.x) * ms, sy = mcy + (S4_CHUTE[1] - M.y) * ms;   // (the parked mill's chute)
    S4_PILE.forEach(([px, py], i) => { const k = clamp(pr - i); if (k <= 0) return; const u = bfIO(k), ex = tx + px, ey = ty2 + py; bfCoin(c, sx + (ex - sx) * u, sy + (ey - sy) * u - Math.sin(u * Math.PI) * 20, 26, { ghost: true, a: clamp(k * 5) }); });
  }
  s4Figure(c, tx + 140, ty2 + 8, v('figure'), '$' + Math.round(v('count')), 'BILLION');
  if (v('source') > 0) hand(c, 'his own count, CNBC 2010', tx + 140, ty2 + T.h2 / 2 + 54, { size: 40, col: BF.chalk, align: 'center', k: v('source') });
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
