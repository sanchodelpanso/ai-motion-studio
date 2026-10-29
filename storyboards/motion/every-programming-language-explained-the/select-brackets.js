// select-brackets: amber corner brackets that snap in round one memory cell, then mid-edge ticks blink on
function draw(c, p, ch, x) {
  const v = clamp(ch.in ?? 0);
  if (v <= 0) return;
  const W0 = 66, H0 = 80;
  c.save();

  // corners snap in from 30 px outside to hug the cell
  const k = expo(v);
  const g = (1 - k) * 30;
  const a = clamp(v * 4);
  brackets(c, 0, 0, 1, {
    w: W0 + g * 2, h: H0 + g * 2, p: 1,
    col: P.select, a, len: 16, lw: 1.5, split: true,
  });

  // mid-edge ticks blink on at the end
  const tb = clamp((v - 0.8) / 0.2);
  let ta = 0;
  if (tb > 0) {
    const flick = tb < 0.35 ? clamp(tb / 0.12) * clamp((0.35 - tb) / 0.08) : 0;
    const settle = clamp((tb - 0.55) / 0.35);
    ta = Math.max(flick, eout(settle));
  }
  if (ta > 0) {
    const hw = W0 / 2, hh = H0 / 2, L = 6;
    const ticks = [
      [[0, -hh], [0, -hh + L]],
      [[0, hh], [0, hh - L]],
      [[-hw, 0], [-hw + L, 0]],
      [[hw, 0], [hw - L, 0]],
    ];
    for (const t of ticks) hudPath(c, t, 1, { col: P.select, lw: 1.5, a: ta, head: false });
  }

  c.restore();
}
