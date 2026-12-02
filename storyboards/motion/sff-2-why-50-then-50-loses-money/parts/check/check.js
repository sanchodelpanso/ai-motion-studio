// Round the fact sheet (keyframe 4 #51): the sum in the hand that closes the gap, the checklist on a pinned index card with
// its ticks, what the two returns belong to (a block of tiles, one tile), the other fund's sum, and the worst drop's way back.
// Drawn for a sheet that stands with its values' right edge at page x 878 (fund2 shifted 300 left).
const STAGE = { rect: [-800, -450, 2000, 1400] };
const _CK = { R: 878, y0: 466, dy: 79, X: 1010 };
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return; const K = _CK, Y = (i) => K.y0 + i * K.dy;
  const cl = clamp(ch.calc || 0), eq = clamp(ch.eq || 0), br = clamp(ch.brace || 0), co = clamp(ch.calcOut || 0), cd = clamp(ch.card || 0), ln = ch.lines || 0, tk = ch.ticks || 0, ic = ch.icons || 0, icO = clamp(ch.iconsOut || 0), os = ch.osum || 0, dd = clamp(ch.drop || 0), st = clamp(ch.strip || 0), sm = ch.sum || 0, bk = clamp(ch.back || 0), ddO = clamp(ch.dropOut || 0), tick1 = clamp(ch.gapTick || 0);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  // 15.8 squared, halved, over a hundred
  const qa = 1 - co; if (cl > 0 && qa > 0) { hand(c, '15.8² ÷ 2', K.X + 52, 414, { size: 104, col: E2.cobalt, k: clamp(cl * 1.6), a: qa }); hand(c, '÷ 100', K.X + 150, 512, { size: 104, col: E2.cobalt, k: clamp(cl * 1.6 - .6), a: qa }); handArrow(c, K.R + 118, Y(0) - 6, K.X + 44, 408, clamp(cl * 2), { col: E2.cobalt, lw: 5, bend: -.2, head: 18, a: qa }); }
  if (eq > 0 && qa > 0) { hand(c, '≈ 1.2', K.X + 160, 640, { size: 132, col: E2.cobalt, k: eq, a: qa }); }
  if (br > 0 && qa > 0) { e2Brace(c, K.R + 62, Y(1) - 22, Y(2) + 22, { col: E2.cobalt, lw: 5, h: 15, k: br, a: clamp(br * 2) * qa }); handArrow(c, K.X + 148, 606, K.R + 106, Y(1) + 42, clamp(br * 2 - .7), { col: E2.cobalt, lw: 5, bend: .14, head: 18, a: qa }); if (tick1 > 0) e2Check(c, K.X + 470, 596, 62, tick1, { a: qa }); }
  // what each return belongs to: the room, or one player
  if (ic > 0 && icO < 1) {
    const q = 1 - icO, k1 = clamp(ic), k2 = clamp(ic - 1), list = []; if (k1 > 0) for (let i = 0; i < 1024; i++) { const r = Math.floor(i / 32), g = i % 32, k = e2Out(clamp(k1 * 1.6 - hash(i, 9) * .5)); if (k > 0) list.push({ x: K.R + 110 + g * 9.6, y: Y(1) - 300 + r * 9.6 - 40 * (1 - k), s: 8.6, h: 3.4, col: (g * 32 + r) >= 638 ? '#9DB3DA' : '#AC3D4A', lift: 30 * (1 - k), id: i }); }
    if (k2 > 0) list.push({ x: K.R + 130, y: Y(2) + 4 - 60 * (1 - e2Out(k2)), s: 34, h: 8, col: '#AC3D4A', lift: 40 * (1 - e2Out(k2)), id: 2000 });
    if (q > .02) { e2Tiles(c, list, { a: q, pool: 'ck' }); }
    const d = pdAbove(c, .4); if (k1 > 0) { handArrow(d, K.R + 100, Y(1) - 4, K.R + 46, Y(1) + 2, clamp(k1 * 2 - 1), { col: E2.ink, lw: 4, bend: .1, head: 15, a: q }); e2T(d, '1,024 PLAYERS', K.R + 110 + 153, Y(1) - 328, { size: 34, w: 600, a: q * clamp(k1 * 2 - .6) }); } if (k2 > 0) e2T(d, 'ONE PLAYER', K.R + 160, Y(2) + 4, { size: 34, w: 600, align: 'left', a: q * clamp(k2 * 2 - .6) }); if (k2 > 0) handArrow(d, K.R + 104, Y(2) + 4, K.R + 64, Y(2) + 2, clamp(k2 * 2 - 1), { col: E2.ink, lw: 4, bend: 0, head: 14, a: q });
  }
  // the other fund's compound return, worked out (the index fund's sheet stands at its side)
  if (os > 0) { const q = 1 - clamp(ch.osumOut || 0), d = pdAbove(c, .3); e2Run(d, [['10.3 − 17.2² ÷ 2 ÷ 100', { w: 500 }], ['  =  ', { w: 500 }], ['8.8', { w: 700, col: E2.cobalt }]], K.X - 30, Y(3) - 4, { size: 43, align: 'left', k: os, a: q }); }
  // the worst drop, and the way back up
  if (dd > 0 && ddO < 1) {
    const q = 1 - ddO, X0 = K.X + 24, Y0 = 290, u = 6.4, pts = []; for (let i = 0; i <= 40; i++) { const t = i / 40, v = -34.2 * Math.pow(t, 1.3) + (i > 0 && i < 40 ? 3 * (hash(i, 71) - .5) : 0); pts.push([X0 + 210 * t, Y0 - v * u]); } e2Dash(c, [[X0 - 30, Y0], [X0 + 560, Y0]], { k: clamp(dd * 2), lw: 3.4, dash: [13, 10], a: .85 * q }); inkLine(c, pts, { col: '#AC243C', lw: 7, k: dd, a: q });
    e2T(c, '−34.2%', X0 + 196, Y0 + 34.2 * u + 48, { size: 48, w: 700, col: E2.crimson, a: clamp(dd * 2 - 1) * q });
    if (bk > 0) { const P2 = []; for (let i = 0; i <= 44; i++) { const t = i / 44; P2.push([X0 + 210 + 290 * t, Y0 + 34.2 * u * (1 - Math.pow(t, .85)) + (i > 0 && i < 44 ? 12 * (hash(i, 77) - .5) : 0)]); } inkLine(c, P2, { col: E2.cobalt, lw: 7, k: bk, a: q }); if (bk < 1) { const f = bk * 44, i0 = Math.min(43, Math.floor(f)), u = f - i0; ball3(pdAbove(c, .2), lerp(P2[i0][0], P2[i0 + 1][0], u), lerp(P2[i0][1], P2[i0 + 1][1], u), 13, 'cobalt', {}); } e2T(c, '+52%', X0 + 500, Y0 + 34.2 * u * .62, { size: 64, w: 700, col: E2.cobalt, a: e2Seg(bk, .55, .95) * q }); }
    let d = pdAbove(c, .3);
    if (st > 0) { const X1 = K.X, yy = 640, w = 540, k = e2Out(st), wl = w * .66; e2Paper(d, X1 + wl * k / 2, yy, wl * k, 66, { col: '#BBA486', lift: 8, a: q }, (g) => e2T(g, '66 left', 0, 2, { size: 38, w: 600, a: clamp(st * 2 - 1) })); d = pdAbove(d, .2); if (st > .45) { hatch(d, (z) => z.rect(X1 + wl + 5, yy - 33, w - wl, 66), E2.crimson, { gap: 10, lw: 2.5, box: [X1 + wl, yy - 33, w - wl, 66], k: e2Seg(st, .45, 1), a: .9 * q }); e2Dash(d, [[X1 + wl + 5, yy - 33], [X1 + w + 5, yy - 33], [X1 + w + 5, yy + 33], [X1 + wl + 5, yy + 33]], { col: E2.crimson, lw: 3.6, k: e2Seg(st, .45, 1), dash: [11, 8], a: q }); e2Paper(d, X1 + wl + (w - wl) / 2 + 5, yy, 124, 44, { col: '#F7F1E2', lift: 3, a: e2Seg(st, .7, 1) * q, edge: .4 }, (g) => e2T(g, '34 lost', 0, 1, { size: 33, w: 600, col: E2.crimson })); } }
    if (sm > 0) e2Run(pdAbove(d, .2), [['34', { w: 700, col: E2.crimson }], ['  ÷  ', { w: 500 }], ['66', { w: 700 }], ['  =  ', { w: 500 }], ['52%', { w: 700, col: E2.cobalt, size: 70 }]], K.X + 270, 740, { size: 60, k: sm, a: q });
  }
  // the checklist
  if (cd > 0) { const k = e2Out(cd), d = pdAbove(c, .3); const cx = K.X + 320, cy = 933 + 300 * (1 - k); sheet(d, cx, cy, 660, 262, { rot: .014, lift: 13, a: clamp(cd * 3), kx: { col: KX.paper, rules: 58, pin: [0, -113] } }, (g) => { ['1   SQUARE IT, HALVE IT', '2   WHICH AVERAGE?', '3   THE WAY BACK'].forEach((t, i) => e2T(g, t, -286, -32 + i * 58, { size: 42, w: 600, align: 'left', a: clamp(ln - i) })); }); const f = pdAbove(d, .3); for (let i = 0; i < 3; i++) { const q = clamp(tk - i); if (q > 0) e2Check(f, cx + 262, cy - 32 + i * 58 + 4, 46, q); } }   // (a shorter card, its rules closer: its third line clear of the frame's foot)
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
