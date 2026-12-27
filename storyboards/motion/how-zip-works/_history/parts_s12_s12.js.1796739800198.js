// SC 12 · counting (machine → bench). S11's bars, card and counter go; lights on; the noise square (after both tricks)
// slides off; eight cards fan out at centre, 000 … 111, an amber 8; they step aside to the left as, at the right, a
// column of seven dashed slots comes, as wide as the shorter files: 00 01 10 11, 0 1, and an empty one, named "empty
// file"; an amber 7 beside them; the cards fly one by one, each to the left of its own slot, an arrow from each into its
// slot (000→00 … 101→1); 110 and then 111 both arrive at the last slot, the empty file: their two arrows amber; at
// "unzipping" the two arrows turn back from that slot to both cards; a taped amber cross lands, "which one?" under it;
// everything slides away and one 0 tile drops at centre; it pulses; a second 0 slides in beside it; zeros ripple out
// to a row past the frame's edges (as S13 opens); "zip bomb" over it at "bomb".
const ZP12 = { cx: 440, cy: 150, dx: 22, dy: 80, mid: 320, slotX: 1045, cardX: 800, ry: 160, rp: 86, slots: ['00', '01', '10', '11', '0', '1', ''], crossX: 1310 };
function draw(c, p, ch, x) {
  const Z = ZP12, out = clamp(ch.out || 0), noiseOff = clamp(ch.noiseOff || 0), fan = clamp(ch.fan || 0), off = Z.mid * (1 - eio(clamp(ch.aside || 0))), eight = clamp(ch.eight || 0), slots = clamp(ch.slots || 0);
  const dig2 = clamp(ch.dig2 || 0), dig1 = clamp(ch.dig1 || 0), empty = clamp(ch.empty || 0), seven = clamp(ch.seven || 0), fly = ch.fly || 0;
  const lines = clamp(ch.lines || 0), cross = clamp(ch.cross || 0), away = clamp(ch.away || 0), zero = clamp(ch.zero || 0), pulse = clamp(ch.pulse || 0), zero2 = clamp(ch.zero2 || 0);
  const run = Math.max(0, ch.run || 0), bomb = clamp(ch.bomb || 0);
  c.save(); c.translate(-W / 2, -H / 2);
  // what S11 left: the card (70.1 KB, widened), the counter with its large ↑, the bars; the noise square slides off
  if (out < 1) {
    const a = 1 - clamp(out * 1.6);
    zpCard(c, 190, 300, 260, 130, '70.1 KB', { size: 40, w8: 500, sc: .8, lift: 6, a });
    zpCounter(c, '70.1 KB', { a, up: 1 });
    zpPairBars(c, 980, 1360, 740, 130, [.97, 1, .98, .99], { a });
  }
  if (noiseOff < 1) {
    const nx = 1170 + 900 * ein(noiseOff), na = 1 - clamp(noiseOff * 1.5 - .5);
    zpBitSquare(c, nx, 360, 380, 'noise', { a: na });
    zpText(c, 'after both tricks', nx, 586, { size: 30, w: 600, font: 'sans', col: ZP.paper, a: na * (1 - clamp(out * 1.6)) });
  }
  const gone = ein(away), aw = 1 - clamp(away * 1.4 - .3), sh = 600 * gone;
  // the eight three-bit files, fanned at centre, then stepped aside to the left
  const pos = (i) => [Z.cx + off + i * Z.dx - 520 * gone, Z.cy + i * Z.dy];
  const flyK = (i) => eio(clamp(fly - i)), rowY = (r) => Z.ry + r * Z.rp;
  // the slots, the shorter files; the last one, the empty file, named
  Z.slots.forEach((code, r) => {
    const k = clamp(slots * 2.2 - r * .2), dg = code.length === 2 ? dig2 : code.length === 1 ? dig1 : 0, hot = code === '' ? Math.max(Math.sin(Math.PI * empty), clamp(fly - 6.6) * (1 - lines)) : 0;
    zpSlot(c, Z.slotX + sh, rowY(r), code, { k, digits: dg, a: aw, hot });
  });
  if (empty > 0) zpText(c, 'empty file', Z.slotX + 44 + sh, rowY(6) + 2, { size: 30, w: 600, font: 'sans', col: ZP.ink, align: 'left', a: clamp(empty * 2) * aw });
  if (eight > 0) zpText(c, '8', Z.cx - 150 + off - 520 * gone, 440, { size: 120 * lerp(.55, 1, zpBack(eight, 3.2)), w: 700, col: ZP.amberDeep, a: clamp(eight * 3) * aw * (1 - clamp(fly * .8)) });
  if (seven > 0) zpText(c, '7', Z.slotX + 260 + sh, 418, { size: 120 * lerp(.55, 1, zpBack(seven, 3.2)), w: 700, col: ZP.amberDeep, a: clamp(seven * 3) * aw * (1 - clamp(lines * 2)) });
  for (let i = 0; i < 8; i++) {
    const code = i.toString(2).padStart(3, '0'), kf = clamp(fan * 8 * .55 - i * .55 * .82), f = flyK(i); if (kf <= 0) continue;
    let [px, py] = pos(i); py -= 40 * (1 - eout(kf));
    const tx = Z.cardX + sh, ty = rowY(i), arc = 60 * Math.sin(Math.PI * f);
    const xx = lerp(px, tx, f), yy = lerp(py, ty, f) - arc, lift = 5 + 24 * (1 - eout(kf)) + 30 * Math.sin(Math.PI * f), rot = lerp(-.04 + i * .009, zpN(i, 6) * .02, f);
    zpBitCard(c, xx, yy, code, { a: clamp(kf * 3) * aw, rot, lift });
    // its arrow into its own slot once it has landed: 110 and 111 both into the empty file's, amber
    const ak = clamp((fly - i - .7) / .3); if (ak <= 0) continue;
    const x0 = tx + 112, y0 = ty, x1 = Z.slotX - 10 + sh, y1 = i < 6 ? ty : rowY(6) + (i === 6 ? -6 : 10);
    if (i < 6) zpGlowLine(c, [[x0, y0], [x1, y1]], { k: ak, lw: 2.4, head: 11, col: ZP.soft, glow: 0, a: aw * .85 });
    else zpGlowLine(c, [[x0, y0], [x1, y1]], { k: ak, lw: 3.2, head: 14, a: aw * (1 - clamp(lines * 2)) });
  }
  // unzipping can't tell them apart: the two arrows turn back from the one slot to both cards, then the cross
  if (lines > 0) {
    const sx = Z.slotX - 12 + sh, sy = rowY(6), ex = Z.cardX + 114 + sh, la = aw;
    zpGlowLine(c, [[sx, sy - 6], [ex, sy]], { k: lines, lw: 3.2, head: 14, a: la });
    zpGlowLine(c, [[sx, sy + 10], [ex, rowY(7)]], { k: clamp(lines * 1.3 - .3), lw: 3.2, head: 14, a: la });
  }
  if (cross > 0) {
    zpCross(c, Z.crossX + sh, rowY(6) + 4, .8, { k: cross, a: aw, drop: 160 * (1 - eout(clamp(cross * 2))) });
    zpText(c, 'which one?', Z.crossX + sh, rowY(6) + 96, { size: 36, w: 700, font: 'sans', col: ZP.red, a: aw * clamp(cross * 2 - 1) });
  }
  // a pattern: one 0; it pulses; a second slides in; then zeros ripple out to a row past the frame (S13's row)
  if (zero > 0) {
    const e = eout(zero), s2 = eio(zero2) * ZP_ROW.pitch / 2, P = ZP_ROW.pitch, x0 = 800 - ZP_ROW.pitch / 2;
    zpTile(c, 800 - s2, 450 - 70 * (1 - e), '0', { a: clamp(zero * 3), lift: 4 + 30 * (1 - e), hi: Math.sin(Math.PI * pulse) * .8 + .15 * pulse });
    if (zero2 > 0) zpTile(c, x0 + P + 260 * (1 - eout(zero2)), 450, '0', { a: clamp(zero2 * 3), lift: 4 + 14 * (1 - eout(zero2)) });
    if (run > 0) for (let i = -14; i <= 15; i++) {
      const d = i <= 0 ? -i : i - 1; if (d < 1) continue; const k = clamp(run * 13 - d + 1); if (k <= 0) continue; const ee = eout(k);
      zpTile(c, x0 + i * P, 450 - 26 * (1 - ee), '0', { a: clamp(k * 2.5), lift: 4 + 26 * (1 - ee) });
    }
  }
  // the bomb: named over the row
  if (bomb > 0) zpText(c, 'zip bomb', 800, 336 - 50 * (1 - eout(bomb)), { size: 64 * lerp(.72, 1, zpBack(bomb, 2)), w: 700, font: 'sans', col: ZP.red, a: clamp(bomb * 2) });
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
