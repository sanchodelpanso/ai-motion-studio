// Headings 3, 4 and 5 over the locked view of Core 1 (the camera holds from "pattern" to "Nobody"): print in the
// detail view's margin, drawn with the look's pageHead recipe, each tied to its part by a thin leader ending in its
// disc. No box under them. Each lands on its word and the next takes its place; all gone when the camera rises.
function draw(c, s, d, x) {
  const w = (sc, t, n, fb) => { const v = x && x.word ? x.word(sc, t, n) : undefined; return typeof v === 'number' && isFinite(v) ? v : fb; };
  const tComes = w('what-it-reads', 'comes', 0, 23.5), tFlip = w('what-it-reads', 'Flip', 0, 30.7);
  const tUnlike = w('what-it-reads', 'unlike.', 0, 34.3), tBillion = w('the-question', 'billion', 0, 38.4), tNobody = w('the-question', 'Nobody', 0, 41.67);
  const heads = [
    { t0: tComes, t1: tFlip, num: 3, head: 'All a chip reads', lines: ['eight switches, each on or off: one pattern opens one path'], to: [1135, 648] },
    { t0: tUnlike, t1: tBillion, num: 4, head: 'An unlike', lines: ['flip two switches and the same wires subtract'], fig: '−1', tone: P.signal, to: [1012, 300] },
    { t0: tBillion, t1: tNobody, num: 5, head: 'Billions', lines: ['of patterns every second: that is all a processor understands'], to: [1135, 648] },
  ];
  const X = 1070, Y = 54, W = 480, SIZE = 46;
  for (const h of heads) {
    const k = Math.min(ease(Math.max(0, Math.min(1, (s - h.t0) / .45))), 1 - ease(Math.max(0, Math.min(1, (s - h.t1 + .3) / .3))));
    if (k <= 0) continue;
    c.save(); c.globalAlpha = Math.min(1, k * 1.6);
    pageHead(c, X, Y, { num: h.num, head: h.head, lines: h.lines, w: W, size: SIZE, fig: h.fig, tone: h.tone });
    // the leader: from the block's edge nearest the part to the part, the same disc on it
    const R = SIZE * .7, f = Math.max(0, Math.min(1, (k - .45) / .5));
    if (f > 0) {
      const bx = X + W / 2, by = Y + 60, dx = h.to[0] - bx, dy = h.to[1] - by;
      const t = Math.min(Math.abs(dx) > 1 ? (W / 2) / Math.abs(dx) : 1e9, Math.abs(dy) > 1 ? 60 / Math.abs(dy) : 1e9);
      const sx = bx + dx * t, sy = by + dy * t;
      c.strokeStyle = P.ink; c.lineWidth = 1.6; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + (h.to[0] - sx) * f, sy + (h.to[1] - sy) * f); c.stroke();
      if (k > .96) pageDisc(c, h.to[0], h.to[1], R * .8, h.num);
    }
    c.restore();
  }
}
