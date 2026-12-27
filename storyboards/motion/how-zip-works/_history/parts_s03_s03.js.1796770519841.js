// SC 03 · one-line: the goal note lifts off and the lights come on over the bench. Eighteen letter tiles drop into one
// row, to_be_or_not_to_be; a ripple counts them; the ruler slides in, 18 bytes; an amber caret reads the row like a
// computer, each tile lighting as it passes; the byte ruler (a mark under each tile) counts 18; "_ = a space: 1 byte"
// shows once; the two to_be lift a little ("jumps out") and two amber highlighter strokes sweep under them.
const ZP_LINE = 'to_be_or_not_to_be';
function draw(c, p, ch, x) {
  const tiles = ch.tiles ?? 18, h1 = clamp(ch.hl1 || 0), h2 = clamp(ch.hl2 || 0), ru = clamp(ch.ruler ?? 1), goal = clamp(ch.goal ?? 1);
  const rip = ch.ripple || 0, car = clamp(ch.caret || 0), jump = clamp(ch.jump || 0), sp = ch.space || 0;
  c.save(); c.translate(-W / 2, -H / 2);
  // the line in two rows of nine: to_be_or_ / not_to_be (the second to_be ends the second row)
  const n = ZP_LINE.length, T = ZP_TWO, P = (i) => zpTwoP(i), hw = T.w / 2, hh = T.h / 2;
  // the goal note and the counter, left over from the promise, lift away as the lights come on
  if (goal < 1) { zpGoal(c, { x: 800, y: 310, sc: 2.5, a: 1 - eio(goal), drop: 90 * ein(goal), caps: 1 }); zpCounter(c, '42 KB', { a: 1 - clamp(goal * 2) }); }
  // the highlighter lies on the paper under the tiles
  if (h1 > 0) zpHighlight(c, P(0)[0] - hw - 8, P(4)[0] + hw + 6, P(0)[1] - 4, T.h + 26, { k: h1, seed: 3, rot: -.012, fit: true });
  if (h2 > 0) zpHighlight(c, P(13)[0] - hw - 6, P(17)[0] + hw + 8, P(13)[1] - 4, T.h + 26, { k: h2, seed: 8, rot: .01, fit: true });
  for (let i = 0; i < n; i++) {
    const k = clamp(tiles - i); if (k <= 0) continue; const e = eout(k);
    const bump = Math.max(0, 1 - Math.abs(rip * (n + 2) - 1 - i)), up = (i <= 4 || i >= 13 ? jump : 0);
    // the reader looks at each tile as it passes under it
    const look = car > 0 && car < 1 ? clamp(1 - Math.abs(car * (n - 1) - i)) * .7 : 0;
    zpTwoTile(c, i, ZP_LINE[i], 1, 800, T.cy, { dy: -26 * (1 - e) - 12 * bump - 14 * up, a: clamp(k * 2.5), lift: 4 + 22 * (1 - e) + 10 * bump + 12 * up, rot: zpN(i, 4) * .012, hi: Math.max(look, up) });
  }
  // once: "_" is a space, and a space is a byte too
  const spa = clamp(sp * 3) * clamp((2 - sp) * 3);
  if (spa > 0) { const tx = P(2)[0], ty = P(2)[1] - hh - 62; zpTag(c, tx + 130, ty, '_ = a space: 1 byte', { size: 44, a: spa, rot: -.02 }); zpGlowLine(c, [[tx, ty + 34], [tx, P(2)[1] - hh - 6]], { k: clamp(sp * 2), lw: 3, head: 10, a: spa, glow: .6 }); }
  // the reader's caret, under the row it is reading
  if (car > 0 && car < 1) {
    const f = car * (n - 1), i0 = Math.floor(f), fr = eio(f - i0), a0 = P(i0), b0 = P(Math.min(n - 1, i0 + 1));
    const cx = lerp(a0[0], b0[0], fr), cy = lerp(a0[1], b0[1], fr) + hh + 8, ca = clamp(car * 8) * clamp((1 - car) * 8), rx = P(i0 >= 9 ? 9 : 0)[0] - 30;
    zpPointer(c, cx, cy, { up: true, s: 1.1, a: ca, trail: a0[1] === b0[1] ? [[rx, cy + 40], [cx - 24, cy + 40]] : null });
  }
  // the byte ruler: a mark for each tile, counted with the ripple, its reading counting up to 18
  const cnt = clamp(rip * (n + 2) - .5, 0, n), cn = Math.round(cnt);
  if (ru > 0) zpRuler(c, cn > 0 ? cn + (cn === 1 ? ' byte' : ' bytes') : '', { y: ZP_RULER_Y + 160 * (1 - eout(ru)), cells: n, lit: rip > 0 ? cnt : 0 });
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }

