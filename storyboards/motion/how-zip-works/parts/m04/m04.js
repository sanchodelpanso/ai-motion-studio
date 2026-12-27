// SC 04 · the-note, on the mat (take the-note@mat). The row from scene 3. The byte slip goes to the bottom left as a
// card. The second to_be lifts out and is gone, five dashed places left; a small orange note lands in the first two of
// them (←13, 5). Under it, large, what the note says: ← 13 | copy 5, in orange corner marks. On "back thirteen" a ribbon
// of orange paper arches from the note back to the first t, a 13 on it; on "copy five" a brace under the first to_be, 5.
// The note costs 2 bytes; the card: 18 → 15 bytes, the saved three hatched.
// As the references set it: words on cards, each _ its own tile (kit ZMW); the ribbon curls, pale back first, and lands on to.
const ZM_LINE = ZMW.line, zmRowX = (i) => ZMW.x[i];
function draw(c, p, ch, x) {
  const R = { y: ZMW.y, h: ZMW.h }, cv = (k) => clamp(ch[k] || 0), tidy = cv('tidy'), out = cv('out'), note = cv('note'), call = cv('call'), back = cv('back'), copy = cv('copy'), cost = cv('cost'), sum = cv('sum');
  c.save(); c.translate(-W / 2, -H / 2);
  const top = R.y - R.h / 2, bot = R.y + R.h / 2, N8 = ZMW.units[8], nx = N8.cx, nw = N8.w + 18, U0 = ZMW.units[0];
  ZMW.units.forEach((U, n) => {
    const gone = n >= 8 ? eio(clamp(out * 1.5 - (U.i0 - 13) * .1)) : 0;
    if (n >= 8 && gone > 0) zmUnit(c, n, { ghost: 1, a: clamp(gone * 2) * (n === 8 ? 1 - clamp(note * 3) : 1) });
    if (gone >= 1) return;
    zmUnit(c, n, { dx: (U.i0 - 15) * 60 * gone, dy: -760 * ein(gone), lift: 4 + 40 * Math.min(1, gone * 3), rot: zpN(n, 4) * .014 + .1 * gone * (U.i0 - 15), hi: n <= 2 || n >= 8 ? 1 : 0 });
  });
  // the three places saved
  // the note, in the place of two letters
  if (note > 0) { const e = eout(note), TA = -.62, TD = 700 * (1 - e), qx = nx + Math.cos(TA) * TD, qy = R.y + Math.sin(TA) * TD; zmTweez(c, qx + nw / 2 - 26, qy - 6, TA, 1, clamp(call * 2 - .6), { d: 0, carry: 1, lift: 14 }); zpPaper(c, qx, qy, nw, R.h, { lift: 5 + 30 * (1 - e), a: 1, col: ZM.orangeSoft, r: 3, edge: null, rot: .02 * (1 - e) }, (g) => zpText(g, '←13,5', 0, 3, { size: 44, w: 700, col: ZM.ink })); }
  // back thirteen: a curled ribbon from the note over to the first to, its head on the card
  if (back > 0) zmArrowStrip(c, nx, U0.cx + 70, top + 2, top - 88, 150, { k: back, W: 44 });
  // what the note says, large
  if (call > 0) {
    const cy = bot + 150;
    zmBrace(c, nx - nw / 2, nx + nw / 2, bot + 18, { k: call * 1.5, h: 30 });
    zmSlip(c, nx, cy + 30 * (1 - eout(call)), '← 13 | copy 5', { size: 58, a: clamp(call * 3 - .6), corners: clamp(call * 2 - 1), rot: -.012, w8: 700 });
    if (cost > 0) zmSlip(c, nx, cy + 118, '= 2 bytes', { size: 44, a: clamp(cost * 3), col: ZM.orange, ink: '#FFF6E8', w8: 700, rot: .015, lift: 5 + 14 * (1 - eout(cost)) });
  }
  // copy five: the first to_be, counted
  if (copy > 0) { zmBrace(c, U0.x0, ZMW.units[2].x1, bot + 18, { k: copy * 1.5, h: 30 }); zmSlip(c, zmRowX(2), bot + 104, '5', { size: 50, a: copy > .34 ? 1 : 0, col: ZM.orange, ink: '#FFF6E8', w8: 700, w: 96, lift: 6 + 30 * (1 - eout(clamp(copy * 3 - 1))) }); }
  // the byte count: under the row at first (scene 3), then a card at the bottom left; 18 → 15, the saved three hatched
  {
    const e = eio(tidy), bx = lerp(800, 310, e), by = lerp(bot + 118, 748, e), n = Math.round(lerp(18, 15, eio(sum)));
    if (tidy < 1) zmBrace(c, U0.x0, ZMW.units[10].x1, bot + 22, { k: 1, h: 34, a: 1 - clamp(tidy * 3) });
    zmCard(c, bx, by, [[n + ' bytes', 54, 600]], { w: lerp(330, 400, e), h: lerp(94, 150, e), rot: -.012, dy: -22 * e, draw: (g, w, h) => {
      if (e < .9) return; const bw = w - 60, x0 = -bw / 2, yy = h / 2 - 38, cell = bw / 18; g.save(); g.globalAlpha *= clamp((e - .9) * 10);
      for (let i = 0; i < 18; i++) { const saved = i >= 15 ? eio(sum) : 0; g.fillStyle = saved > 0 ? mixc('#3A3F44', ZM.orange, saved) : '#3A3F44'; g.globalAlpha = saved > 0 ? lerp(1, .55, saved) : 1; g.fillRect(x0 + i * cell + 1.5, yy - 11, cell - 3, 22); }
      g.restore();
    } });
    if (sum > 0) zmStamp(c, bx + 370, by - 6, '−3 BYTES', { k: clamp(sum * 2 - .6), size: 50, col: ZM.orange, rot: -.08 });
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
