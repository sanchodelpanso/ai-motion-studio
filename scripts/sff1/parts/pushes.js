// A market day: many small pushes, buyers and sellers, adding up to one small move.
function draw(c, p, ch, x) {
  const out = 1 - eio(clamp(ch.out || 0)); if (out <= 0) return;
  const n = Math.floor(clamp(ch.n || 0) * 48), sp = eio(clamp(ch.split || 0)), fo = eio(clamp(ch.fold || 0));
  c.save(); c.globalAlpha *= out;
  let up = 0, dn = 0;
  for (let i = 0; i < n; i++) {
    const dir = hash(71, i) < .52 ? -1 : 1, j = dir < 0 ? up++ : dn++;
    const x0 = 560 + hash(72, i) * 480, y0 = 150 + hash(73, i) * 110;
    const sx = (dir < 0 ? 560 : 860) + (j % 8) * 24, sy = 150 + Math.floor(j / 8) * 34;
    const X = lerp(lerp(x0, sx, sp), 800, fo), Y = lerp(lerp(y0, sy, sp), 200, fo), len = 26 * (1 - fo * .85);
    c.save(); c.globalAlpha *= 1 - fo * .9; arrow(c, X, Y - dir * len / 2, X, Y + dir * len / 2, 1, { col: P.ink, lw: 2.2, head: true }); c.restore();
    const rg = clamp((ch.ring || 0) * 48 - i * .6); if (rg > 0) { c.save(); c.globalAlpha *= rg * (1 - fo); c.strokeStyle = P.cobalt; c.lineWidth = 1.4; c.beginPath(); c.arc(X, Y, 15, 0, Math.PI * 2); c.stroke(); c.restore(); }
  }
  const la = Math.max(clamp(ch.n || 0) * 2 - .2, 0) * (1 - fo);
  if (la > 0) { caps(c, 'Buyers  ↑', 640, 120, { size: 18, col: P.ink, align: 'center', track: 2.5, w: 700, a: clamp(sp) * la }); caps(c, 'Sellers  ↓', 940, 120, { size: 18, col: P.ink, align: 'center', track: 2.5, w: 700, a: clamp(sp) * la }); }
  if (fo > 0) {
    arrow(c, 800, 214, 800, 214 - 30 * fo, 1, { col: P.ink, lw: 4, head: true });
    const drop = clamp(fo * 2 - 1); if (drop > 0) { c.save(); c.fillStyle = P.stoneDark; c.fillRect(808, lerp(220, 270, drop * drop), 22, 12); c.restore(); }
  }
  caps(c, 'Thousands of small pushes = one day', 800, 70, { size: 20, col: P.ink, align: 'center', track: 2.5, w: 700, a: clamp(ch.label || 0) });
  c.restore();
}
