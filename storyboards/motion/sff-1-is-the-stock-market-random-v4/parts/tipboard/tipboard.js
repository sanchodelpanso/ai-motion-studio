// The Galton board whose nails stop tossing their own coins: every nail tips the same way and the ball leaves the board.
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  c.save(); c.translate(-W / 2, -H / 2);
  const k = ch.k || 0, crash = p.crash || -22.61, run = clamp(ch.run || 0);
  const r = tippedBoard(c, { ox: p.ox || 1040, oy: p.oy || 112, time: ch.time || 0, herd: ch.herd || 0, run, crash, k, a });
  // the day's figure and its date, over the bare page where the ball came down
  const fa = clamp((run - .9) * 25) * a;
  if (r && fa > 0) { bigFigure(c, sgn(crash, 1), 80, 420, { size: 104, align: 'left', k, a: fa }); if (p.tag) eventTag(c, p.tag, 80 + 150, 512, { tone: 'crimson', k, a: fa, p: clamp((run - .9) * 25), size: 28 }); }
  c.restore();
}
