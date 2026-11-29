// The close on obsidian: THE MODEL: IMPOSSIBLE small at the top; the pin's tip grown into −22.6% at the centre, still the record.
function draw(c, p, ch, x) {
  const wd = eout(clamp(ch.word || 0)), bg = eio(clamp(ch.big || 0)), cr = P.crimsonNight, iv = P.ivory, mut = P.ivoryDim, f = Array.isArray(p.from) ? p.from : [308, 470];
  if (wd > 0) { const dm = wd * (1 - .55 * bg); caps(c, 'The model:', 800, 196, { size: 20, col: mut, align: 'center', track: 4, w: 700, a: dm }); caps(c, 'Impossible', 800, 236, { size: 32, col: iv, align: 'center', track: 6, w: 800, a: dm }); }
  if (bg > 0) {
    const X = lerp(f[0], 800, bg), Y = lerp(f[1], 450, bg), s = lerp(.1, 1, bg);
    c.save(); c.globalAlpha *= clamp(bg * 4); c.translate(X, Y); c.scale(s, s); num(c, '−22.6%', 0, 0, { size: 220, col: cr, align: 'center', w: 600 }); c.restore();
    if (p.caption2) caps(c, p.caption2, 800, 318, { size: 30, col: iv, align: 'center', track: 8, w: 800, a: eout(clamp(ch.cap2 || 0)) });
    caps(c, p.caption || 'The market · 19 Oct 1987 · still the record', 800, 590, { size: 22, col: iv, align: 'center', track: 3, w: 700, a: ch.cap == null ? clamp(bg * 2 - 1) : eout(clamp(ch.cap)) });
  }
}
