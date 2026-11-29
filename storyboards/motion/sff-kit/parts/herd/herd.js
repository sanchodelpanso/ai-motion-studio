// The crowd and the price ball: independent pushes cancel; when the crowd lines up, the ball runs down the ruler.
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  c.save(); c.translate(-W / 2, -H / 2);
  const k = ch.k || 0, y = p.y || 430, crash = p.crash || -22.61, run = clamp(ch.run || 0);
  const r = herdDay(c, { x0: p.x0 || 800, y, px: p.px || 26.8, n: p.n || 12, crash, time: ch.time || 0, herd: ch.herd || 0, run, k, a });
  // the day's figure and its date, beside the crowd where it stops
  const fa = clamp((run - .86) * 8) * a;
  if (r && fa > 0) { bigFigure(c, sgn(crash, 1), r.bx + 470, y - 128, { size: 96, align: 'left', k, a: fa }); if (p.tag) eventTag(c, p.tag, r.bx + 470 + 118, y - 48, { tone: 'crimson', k, p: clamp((run - .9) * 10), size: 22 }); }
  c.restore();
}
