// SC 03 · one-line: lights on over the bench. Eighteen letter tiles drop into one row, to_be_or_not_to_be, the ruler
// slides in under them reading 18; two amber highlighter strokes sweep under the two "to_be" (left, then right).
const ZP_LINE = 'to_be_or_not_to_be';
function draw(c, p, ch, x) {
  const tiles = ch.tiles || 0, h1 = clamp(ch.hl1 || 0), h2 = clamp(ch.hl2 || 0), ru = clamp(ch.ruler || 0), goal = clamp(ch.goal || 0);
  c.save(); c.translate(-W / 2, -H / 2);
  const n = ZP_LINE.length, X = (i) => zpRowX(i, n), Y = ZP_ROW.y;
  // the highlighter lies on the paper under the tiles
  if (h1 > 0) zpHighlight(c, X(0) - 26, X(4) + 26, Y, 116, { k: h1, seed: 3, rot: -.05 });
  if (h2 > 0) zpHighlight(c, X(13) - 26, X(17) + 26, Y, 116, { k: h2, seed: 8, rot: -.04 });
  for (let i = 0; i < n; i++) {
    const k = clamp(tiles - i); if (k <= 0) continue; const e = eout(k);
    zpTile(c, X(i), Y - 26 * (1 - e), ZP_LINE[i], { a: clamp(k * 2.5), lift: 4 + 22 * (1 - e), rot: zpN(i, 4) * .018 });
  }
  if (ru > 0) zpRuler(c, '18', { y: 852 + 140 * (1 - eout(ru)) });
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
