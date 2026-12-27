// SC 04 · the-note, on the mat (take the-note@mat). The row from scene 3. The byte slip goes to the bottom left as a
// card. The second to_be lifts out and is gone, five dashed places left; a small orange note lands in the first two of
// them (←13, 5). Under it, large, what the note says: ← 13 | copy 5, in orange corner marks. On "back thirteen" a ribbon
// of orange paper arches from the note back to the first t, a 13 on it; on "copy five" a brace under the first to_be, 5.
// The note costs 2 bytes; the card: 18 → 15 bytes, the saved three hatched.
const ZM_LINE = 'to_be_or_not_to_be', ZM_ROW = { pitch: 78, w: 72, h: 100, size: 66, y: 390 };
const zmRowX = (i) => 800 + (i - 8.5) * ZM_ROW.pitch;
function draw(c, p, ch, x) {
  const R = ZM_ROW, cv = (k) => clamp(ch[k] || 0), tidy = cv('tidy'), out = cv('out'), note = cv('note'), call = cv('call'), back = cv('back'), copy = cv('copy'), cost = cv('cost'), sum = cv('sum');
  c.save(); c.translate(-W / 2, -H / 2);
  const top = R.y - R.h / 2, bot = R.y + R.h / 2, nx = (zmRowX(13) + zmRowX(14)) / 2, nw = R.pitch + R.w;
  // the ribbon lies under the tiles' edge: drawn first
  if (back > 0) {
    zmRibbon(c, nx, zmRowX(0), top - 8, 190, { k: back, wid: 30 });
    const la = clamp(back * 3 - 1.2); if (la > 0) zmSlip(c, (nx + zmRowX(0)) / 2, top - 8 - 190, '13', { size: 50, a: la, col: ZM.orange, ink: '#FFF6E8', w8: 700, w: 110, lift: 8 });
  }
  for (let i = 0; i < 18; i++) {
    const gone = i >= 13 ? eio(clamp(out * 1.5 - (i - 13) * .1)) : 0;
    if (i >= 13) { if (gone > 0) zmTile(c, zmRowX(i), R.y, '', { w: R.w, h: R.h, ghost: 1, a: clamp(gone * 2) * (i <= 14 ? 1 - clamp(note * 3) : 1) }); }
    if (gone >= 1) continue;
    zmTile(c, zmRowX(i), R.y - 210 * gone, ZM_LINE[i], { w: R.w, h: R.h, size: R.size, lift: 4 + 40 * Math.sin(Math.PI * Math.min(gone, .5)), rot: zpN(i, 4) * .012 + .08 * gone * (i - 15), hi: i <= 4 || i >= 13 ? 1 : 0, a: 1 - clamp((gone - .6) / .4) });
  }
  // the three places saved
  if (note > 0) zmText(c, '−3', zmRowX(16), R.y + 2, { size: 58, w: 700, col: ZM.orange, a: clamp(note * 3 - 1.5) });
  // the note, in the place of two letters
  if (note > 0) { const e = eout(note); zpPaper(c, nx, R.y - 60 * (1 - e), nw, R.h, { lift: 5 + 30 * (1 - e), a: clamp(note * 3), col: ZM.orangeSoft, r: 2, edge: null, rot: .02 * (1 - e) }, (g) => zpText(g, '←13,5', 0, 2, { size: 40, w: 700, col: ZM.ink })); }
  // what the note says, large
  if (call > 0) {
    const cy = bot + 150;
    zmBrace(c, nx - nw / 2, nx + nw / 2, bot + 18, { k: call * 1.5, h: 30 });
    zmSlip(c, nx, cy + 30 * (1 - eout(call)), '← 13 | copy 5', { size: 58, a: clamp(call * 3 - .6), corners: clamp(call * 2 - 1), rot: -.012, w8: 700 });
    if (cost > 0) zmSlip(c, nx, cy + 118, '= 2 bytes', { size: 44, a: clamp(cost * 3), col: ZM.orange, ink: '#FFF6E8', w8: 700, rot: .015, lift: 5 + 14 * (1 - eout(cost)) });
  }
  // copy five: the first to_be, counted
  if (copy > 0) { zmBrace(c, zmRowX(0) - R.w / 2, zmRowX(4) + R.w / 2, bot + 18, { k: copy * 1.5, h: 30 }); zmSlip(c, zmRowX(2), bot + 104, '5', { size: 50, a: clamp(copy * 3 - 1), col: ZM.orange, ink: '#FFF6E8', w8: 700, w: 96 }); }
  // the byte count: under the row at first (scene 3), then a card at the bottom left; 18 → 15, the saved three hatched
  {
    const e = eio(tidy), bx = lerp(800, 310, e), by = lerp(bot + 118, 748, e), n = Math.round(lerp(18, 15, eio(sum)));
    if (tidy < 1) zmBrace(c, zmRowX(0) - R.w / 2, zmRowX(17) + R.w / 2, bot + 22, { k: 1, h: 34, a: 1 - clamp(tidy * 3) });
    zmCard(c, bx, by, [[n + ' bytes', 54, 600]], { w: lerp(330, 400, e), h: lerp(94, 150, e), rot: -.012, dy: -22 * e, draw: (g, w, h) => {
      if (e < .9) return; const bw = w - 60, x0 = -bw / 2, yy = h / 2 - 38, cell = bw / 18; g.save(); g.globalAlpha *= clamp((e - .9) * 10);
      for (let i = 0; i < 18; i++) { const saved = i >= 15 ? eio(sum) : 0; g.fillStyle = saved > 0 ? mixc('#3A3F44', ZM.orange, saved) : '#3A3F44'; g.globalAlpha = saved > 0 ? lerp(1, .55, saved) : 1; g.fillRect(x0 + i * cell + 1.5, yy - 11, cell - 3, 22); }
      g.restore();
    } });
    if (sum > 0) zmStamp(c, bx + 250, by - 70, '−3 BYTES', { k: clamp(sum * 2 - .6), size: 36, col: ZM.orange, rot: -.08 });
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
