// SC 03 · one-line: the goal note lifts off and the lights come on over the bench. Eighteen letter tiles drop into one
// row, to_be_or_not_to_be; a ripple counts them; the ruler slides in, 18 bytes; an amber caret reads the row like a
// computer, each tile lighting as it passes; the byte ruler (a mark under each tile) counts 18; "_ = a space: 1 byte"
// shows once; the two to_be lift a little ("jumps out") and two amber highlighter strokes sweep under them.
const ZP_LINE = 'to_be_or_not_to_be';
function draw(c, p, ch, x) {
  const tiles = ch.tiles ?? 18, h1 = clamp(ch.hl1 || 0), h2 = clamp(ch.hl2 || 0), ru = clamp(ch.ruler ?? 1), goal = clamp(ch.goal ?? 1);
  const rip = ch.ripple || 0, car = clamp(ch.caret || 0), jump = clamp(ch.jump || 0), sp = ch.space || 0;
  c.save(); c.translate(-W / 2, -H / 2);
  const n = ZP_LINE.length, X = (i) => zpRowX(i, n), Y = ZP_ROW.y;
  // the goal note and the counter, left over from the promise, lift away as the lights come on
  if (goal < 1) { zpGoal(c, { x: 800, y: 310, sc: 2.5, a: 1 - eio(goal), drop: 90 * ein(goal), caps: 1 }); zpCounter(c, '42 KB', { a: 1 - clamp(goal * 2) }); zpMag(c, 1020, 725, 62, .5 * (1 - eio(goal))); zpTag(c, 845, 725, 'antivirus', { size: 26, a: .5 * (1 - eio(goal)), rot: .02 }); }
  // the highlighter lies on the paper under the tiles
  if (h1 > 0) zpHighlight(c, X(0) - 36, X(4) + 34, Y - 4, 132, { k: h1, seed: 3, rot: -.03, fit: true });
  if (h2 > 0) zpHighlight(c, X(13) - 34, X(17) + 36, Y - 4, 132, { k: h2, seed: 8, rot: .025, fit: true });
  for (let i = 0; i < n; i++) {
    const k = clamp(tiles - i); if (k <= 0) continue; const e = eout(k);
    const bump = Math.max(0, 1 - Math.abs(rip * (n + 2) - 1 - i)), up = (i <= 4 || i >= 13 ? jump : 0);
    // the reader looks at each tile as it passes under it
    const look = car > 0 && car < 1 ? clamp(1 - Math.abs(car * (n - 1) - i)) * .7 : 0;
    zpTile(c, X(i), Y - 26 * (1 - e) - 12 * bump - 14 * up, ZP_LINE[i], { a: clamp(k * 2.5), lift: 4 + 22 * (1 - e) + 10 * bump + 12 * up, rot: zpN(i, 4) * .018, hi: Math.max(look, up) });
  }
  // once: "_" is a space, and a space is a byte too
  const spa = clamp(sp * 3) * clamp((2 - sp) * 3);
  if (spa > 0) { const tx = X(2), ty = Y - 128; zpTag(c, tx + 90, ty, '_ = a space: 1 byte', { size: 34, a: spa, rot: -.02 }); zpGlowLine(c, [[tx, ty + 26], [tx, Y - 54]], { k: clamp(sp * 2), lw: 3, head: 10, a: spa, glow: .6 }); }
  // the reader's caret, under the row
  if (car > 0 && car < 1) { const cx = lerp(X(0), X(n - 1), car), cy = Y + 62, ca = clamp(car * 8) * clamp((1 - car) * 8); zpPointer(c, cx, cy, { up: true, s: 1.1, a: ca, trail: [[X(0) - 30, cy + 40], [cx - 24, cy + 40]] }); }
  // the byte ruler: a mark under each tile, counted with the ripple, its reading counting up to 18
  const cnt = clamp(rip * (n + 2) - .5, 0, n), cn = Math.round(cnt);
  if (ru > 0) zpRuler(c, cn > 0 ? cn + (cn === 1 ? ' byte' : ' bytes') : '', { y: ZP_RULER_Y + 160 * (1 - eout(ru)), cells: n, lit: rip > 0 ? cnt : 0 });
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }

