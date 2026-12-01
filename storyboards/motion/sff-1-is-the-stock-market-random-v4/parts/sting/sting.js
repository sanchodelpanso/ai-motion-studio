// The series' signature sting, over the whole frame.
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  c.save(); c.globalAlpha *= a; c.translate(-W / 2, -H / 2);
  sting(c, { u: clamp(ch.u || 0), title: String(p.title || '').replace(/\s*\|\s*/g, '\n'), kicker: p.kicker || 'STATISTICS FOR FINANCE', k: ch.k || 0 });
  c.restore();
}
