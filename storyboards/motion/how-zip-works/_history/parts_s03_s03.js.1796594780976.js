// SC 03 · one-line: the goal note lifts off and the lights come on over the bench. Eighteen letter tiles drop into one
// row, to_be_or_not_to_be; a ripple counts them; the ruler slides in, 18 bytes; an amber caret reads the row like a
// computer; the two to_be lift a little ("jumps out") and two amber highlighter strokes sweep under them.
const ZP_LINE = 'to_be_or_not_to_be';
function draw(c, p, ch, x) {
  const tiles = ch.tiles ?? 18, h1 = clamp(ch.hl1 || 0), h2 = clamp(ch.hl2 || 0), ru = clamp(ch.ruler ?? 1), goal = clamp(ch.goal ?? 1);
  const rip = ch.ripple || 0, car = clamp(ch.caret || 0), jump = clamp(ch.jump || 0);
  c.save(); c.translate(-W / 2, -H / 2);
  const n = ZP_LINE.length, X = (i) => zpRowX(i, n), Y = ZP_ROW.y;
  // the goal note and the counter, left over from the promise, lift away as the lights come on
  if (goal < 1) { zpGoal(c, { a: 1 - eio(goal), drop: 90 * ein(goal) }); zpCounter(c, '42 KB', { a: 1 - clamp(goal * 2) }); }
  // the highlighter lies on the paper under the tiles
  if (h1 > 0) zpHighlight(c, X(0) - 26, X(4) + 26, Y, 116, { k: h1, seed: 3, rot: -.05 });
  if (h2 > 0) zpHighlight(c, X(13) - 26, X(17) + 26, Y, 116, { k: h2, seed: 8, rot: -.04 });
  for (let i = 0; i < n; i++) {
    const k = clamp(tiles - i); if (k <= 0) continue; const e = eout(k);
    const bump = Math.max(0, 1 - Math.abs(rip * (n + 2) - 1 - i)), up = (i <= 4 || i >= 13 ? jump : 0);
    zpTile(c, X(i), Y - 26 * (1 - e) - 12 * bump - 14 * up, ZP_LINE[i], { a: clamp(k * 2.5), lift: 4 + 22 * (1 - e) + 10 * bump + 12 * up, rot: zpN(i, 4) * .018 });
  }
  // the reader's caret, under the row
  if (car > 0 && car < 1) { const cx = lerp(X(0) - 20, X(n - 1) + 20, car), cy = Y + 72; zpGlowLine(c, [[cx - 14, cy + 12], [cx, cy - 4], [cx + 14, cy + 12]], { lw: 4, a: clamp(car * 8) * clamp((1 - car) * 8) }); }
  if (ru > 0) zpRuler(c, '18 bytes', { y: 852 + 140 * (1 - eout(ru)) });
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
