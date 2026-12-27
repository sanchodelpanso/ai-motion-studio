// SC 12 · counting (machine → bench). S11's bars and card go; lights on; the noise square slides off; eight cards fan
// out down the left, 000 … 111, an amber 8; at the right a column of seven dashed slots, as wide as the shorter files:
// 00 01 10 11, 0 1, and an empty one; an amber 7 beside them; seven cards fly in, each to the left of its slot; tweezers
// bring the eighth, 111, under 110: no slot is left; two amber lines from 110's slot to both; a taped amber cross; everything
// slides away and one 0 tile drops at centre; it pulses; a second 0 slides in beside it.
const ZP12 = { cx: 300, cy: 150, dx: 22, dy: 80, slotX: 1130, cardX: 880, ry: 160, rp: 86, slots: ['00', '01', '10', '11', '0', '1', ''] };
function draw(c, p, ch, x) {
  const Z = ZP12, out = clamp(ch.out || 0), noiseOff = clamp(ch.noiseOff || 0), fan = clamp(ch.fan || 0), eight = clamp(ch.eight || 0), slots = clamp(ch.slots || 0);
  const dig2 = clamp(ch.dig2 || 0), dig1 = clamp(ch.dig1 || 0), empty = clamp(ch.empty || 0), seven = clamp(ch.seven || 0), fly = ch.fly || 0, tw = ch.tw || 0;
  const lines = clamp(ch.lines || 0), cross = clamp(ch.cross || 0), away = clamp(ch.away || 0), zero = clamp(ch.zero || 0), pulse = clamp(ch.pulse || 0), zero2 = clamp(ch.zero2 || 0);
  c.save(); c.translate(-W / 2, -H / 2);
  // what S11 left: the card, the counter, the bars; the noise square slides off to the right
  if (out < 1) {
    const a = 1 - clamp(out * 1.6);
    zpCard(c, 190, 300, 200, 130, '70.1 KB', { size: 40, w8: 500, sc: .8, lift: 6, a });
    zpCounter(c, '70.1 KB', { up: 1, a });
    zpPairBars(c, 980, 1360, 740, 130, [.97, 1, .98, .99], { a });
  }
  if (noiseOff < 1) zpBitSquare(c, 1170 + 900 * ein(noiseOff), 360, 380, 'noise', { a: 1 - clamp(noiseOff * 1.5 - .5) });
  const gone = ein(away), aw = 1 - clamp(away * 1.4 - .3);
  // the eight three-bit files, fanned down the left
  const pos = (i) => [Z.cx + i * Z.dx - 520 * gone, Z.cy + i * Z.dy];
  const flyK = (i) => i < 7 ? eio(clamp(fly - i)) : 0, rowY = (r) => Z.ry + r * Z.rp;
  // the slots, the shorter files
  Z.slots.forEach((code, r) => {
    const k = clamp(slots * 2.2 - r * .2), dg = code.length === 2 ? dig2 : code.length === 1 ? dig1 : 0, hot = code === '' ? Math.sin(Math.PI * empty) : 0;
    zpSlot(c, Z.slotX + 600 * gone, rowY(r), code, { k, digits: dg, a: aw, hot });
  });
  if (eight > 0) zpText(c, '8', 150 - 520 * gone, 440, { size: 120, w: 700, col: ZP.amberDeep, a: clamp(eight * 3) * aw * (1 - clamp(fly * .8)) });
  if (seven > 0) zpText(c, '7', 1390 + 600 * gone, 418, { size: 120, w: 700, col: ZP.amberDeep, a: clamp(seven * 3) * aw * (1 - clamp(lines * 2)) });
  for (let i = 0; i < 8; i++) {
    const code = i.toString(2).padStart(3, '0'), kf = clamp(fan * 8 * .55 - i * .55 * .82), f = flyK(i); if (kf <= 0) continue;
    let [px, py] = pos(i); py -= 40 * (1 - eout(kf));
    const tx = Z.cardX + 600 * gone, ty = rowY(i), arc = 60 * Math.sin(Math.PI * f);
    let xx = lerp(px, tx, f), yy = lerp(py, ty, f) - arc, lift = 5 + 24 * (1 - eout(kf)) + 30 * Math.sin(Math.PI * f), rot = lerp(-.04 + i * .009, zpN(i, 6) * .02, f);
    if (i === 7) {
      // the eighth, carried by tweezers under 110: no slot left for it
      const e = eio(clamp((tw - 1) / 1)), up = Math.sin(Math.PI * clamp(tw - 1));
      xx = lerp(px, tx, e); yy = lerp(py, rowY(6) + 80, e) - 80 * up; lift = 5 + 40 * up; rot = lerp(-.04 + 7 * .009, .02, e);
    }
    zpBitCard(c, xx, yy, code, { a: clamp(kf * 3) * aw, rot, lift });
    if (i === 7 && tw > 0 && tw < 3) {
      const ta = clamp(tw * 2) * (1 - clamp((tw - 2.2) / .8)), back = 220 * ein(clamp(tw - 2.1)), open = tw > 2 ? 26 : 6;
      zpTweezers(c, xx - 84 - back * .7, yy - 6 - back * .5, -2.55, { open, lift: lift + 4, a: ta });
    }
  }
  // unzipping can't tell them apart: two lines from the one slot back to both cards, then the cross
  if (lines > 0) {
    const sx = Z.slotX - 12, sy = rowY(6), ex = Z.cardX + 114, la = aw;
    zpGlowLine(c, [[sx, sy - 4], [ex, sy - 4]], { k: lines, lw: 3, head: 14, a: la });
    zpGlowLine(c, [[sx, sy + 6], [ex, sy + 74]], { k: clamp(lines * 1.3 - .3), lw: 3, head: 14, a: la });
  }
  if (cross > 0) zpCross(c, Z.slotX + 13 + 600 * gone, rowY(6) + 8, .8, { k: cross, a: aw, drop: 160 * (1 - eout(clamp(cross * 2))) });
  // a pattern: one 0; it pulses; a second slides in
  if (zero > 0) {
    const e = eout(zero), sh = eio(zero2) * ZP_ROW.pitch / 2;
    zpTile(c, 800 - sh, 450 - 70 * (1 - e), '0', { a: clamp(zero * 3), lift: 4 + 30 * (1 - e), hi: Math.sin(Math.PI * pulse) * .8 + .15 * pulse });
    if (zero2 > 0) zpTile(c, 800 + ZP_ROW.pitch / 2 + 260 * (1 - eout(zero2)), 450, '0', { a: clamp(zero2 * 3), lift: 4 + 14 * (1 - eout(zero2)) });
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
