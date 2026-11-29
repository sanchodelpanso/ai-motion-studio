// The fund's fact sheet, and the rubber stamp that fills it in.
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const w = p.w || 420, filled = Math.floor(ch.filled === undefined ? p.filled || 0 : ch.filled), row = Math.max(0, Math.min(FACT_ROWS.length - 1, Math.floor(p.row || 0)));
  const ys = factSheet(c, 0, 0, w, { a, k: ch.k || 0, filled, lift: 1.6 });
  const s = clamp(ch.stamp || 0); if (s <= 0) return;
  // the stamp comes down over the row (0 – .45), strikes (.45), lifts away to the right (.55 – 1); its mark stays
  const u = w / 420, sy = ys[row] + 46 * u, sx = w * .15, hit = s >= .45, down = clamp(s / .45), up = clamp((s - .55) / .45);
  if (hit) stampMark(c, sx, sy, [FACT_ROWS[row][0].split(' ')[0], '!' + FACT_ROWS[row][1], FACT_ROWS[row][2]].filter(Boolean), { p: clamp((s - .45) / .25), size: 12.5 * u, rot: -.1 });
  const lift = hit ? 240 * up * up : 200 * (1 - down * down), dx = hit ? 260 * up * up * u : 0;
  if (up < 1) stamp3(c, sx + dx, sy + 30 * u, { sc: 1.15 * u, lift, a: a * (1 - clamp((up - .7) / .3)) });
}
