// The crowd and the price ball: independent pushes cancel; when the crowd lines up, the ball runs down the ruler.
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  c.save(); c.translate(-W / 2, -H / 2);
  const k = ch.k || 0, r = herdDay(c, { x0: p.x0 || 1040, y: p.y || 450, px: p.px || 28, n: p.n || 12, crash: p.crash || -22.61, time: ch.time || 0, herd: ch.herd || 0, run: ch.run || 0, k, a });
  const run = clamp(ch.run || 0), fa = clamp((run - .86) * 8) * a;
  if (r && fa > 0) { bigFigure(c, sgn(p.crash || -22.61, 1), r.bx, (p.y || 450) - 190, { size: 76, align: 'center', k, a: fa }); if (p.tag) eventTag(c, p.tag, r.bx, (p.y || 450) - 110, { tone: 'crimson', k, p: clamp((run - .9) * 10), size: 17 }); }
  c.restore();
}
