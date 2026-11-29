// A market day: many small pushes, buyers and sellers, adding up to one small move.
function draw(c, p, ch, x) {
  const out = 1 - eio(clamp(ch.out || 0)); if (out <= 0) return;
  const n = Math.floor(clamp(ch.n || 0) * 60), sp = eio(clamp(ch.split || 0)), fo = eio(clamp(ch.fold || 0));
  c.save(); c.globalAlpha *= out;
  for (let i = 0; i < n; i++) {
    const dir = hash(71, i) < .52 ? 1 : -1, row = i % 12, col = Math.floor(i / 12);
    const x0 = 640 + hash(72, i) * 320, y0 = 330 + row * 18;
    const sx = dir > 0 ? 880 + col * 26 : 720 - col * 26, X = lerp(lerp(x0, sx, sp), 800, fo), Y = lerp(y0, 420, fo), len = 26 * (1 - fo * .85);
    c.save(); c.globalAlpha *= 1 - fo * .9; arrow(c, X - dir * len / 2, Y, X + dir * len / 2, Y, 1, { col: P.inkSoft, lw: 2, head: true }); c.restore();
  }
  if (sp > 0) { caps(c, 'Buyers  →', 960, 300, { size: 17, col: P.ink, align: 'center', track: 2.5, w: 700, a: sp * (1 - fo) }); caps(c, '←  Sellers', 640, 300, { size: 17, col: P.ink, align: 'center', track: 2.5, w: 700, a: sp * (1 - fo) }); }
  if (fo > 0) {
    arrow(c, 800, 420, 800 + 34 * fo, 420, 1, { col: P.ink, lw: 4, head: true });
    const drop = clamp(fo * 2 - 1); if (drop > 0) { c.save(); c.fillStyle = P.stoneDark; c.fillRect(826, lerp(436, 520, drop * drop), 16, 10); c.restore(); }
  }
  caps(c, 'Thousands of small pushes = one day', 800, 250, { size: 20, col: P.ink, align: 'center', track: 2.5, w: 700, a: clamp(ch.label || 0) });
  c.restore();
}
