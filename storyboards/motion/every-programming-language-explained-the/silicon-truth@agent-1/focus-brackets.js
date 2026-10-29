function _fbBackOut(k) {
  const c1 = 1.2, c3 = c1 + 1, u = k - 1;
  return 1 + c3 * u * u * u + c1 * u * u;
}

function draw(c, p, ch, x) {
  const inn = clamp(ch.in ?? 0);
  if (inn <= 0) return;
  const h = Math.max(16, p.h ?? 74);
  const span = ch.span ?? 62;
  // keep the bracket set readable even for degenerate span values
  const w = Math.max(30, span);

  c.save();
  // snap in from 1.6x outside, landing with a small overshoot
  const k = clamp(inn * 0.85 + 0.15 * inn * inn);
  const bo = _fbBackOut(k);
  const s = lerp(1.6, 1, bo);
  const a = clamp(inn * 3);
  const len = Math.min(16, Math.min(w, h) * 0.3);

  brackets(c, 0, 0, s, { w, h, p: 1, col: P.select, a, len: len / s, lw: 1.5, split: true });

  // small mid-edge ticks, pointing outward
  const hw = w * s / 2, hh = h * s / 2, g0 = 3, g1 = 8;
  const ticks = [
    [[0, -hh - g0], [0, -hh - g1]],
    [[0, hh + g0], [0, hh + g1]],
    [[-hw - g0, 0], [-hw - g1, 0]],
    [[hw + g0, 0], [hw + g1, 0]],
  ];
  for (const t of ticks) hudPath(c, t, 1, { col: P.select, lw: 1.2, a: a * 0.9, head: false });

  // a brief white-hot flash at the corners as the brackets land
  const flash = inn < 1 ? clamp((inn - 0.5) * 4) * (1 - inn) * 2 : 0;
  if (flash > 0) {
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      dot(c, sx * hw, sy * hh, 2.2, { fill: P.hot, shadow: false, a: flash });
    }
  }
  c.restore();
}
