// The fund's fact sheet, and the rubber stamp that fills it in.
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const w = p.w || 420, u = w / 420, row = Math.max(0, Math.min(FACT_ROWS.length - 1, Math.floor(p.row || 0))), s = clamp(ch.stamp || 0), struck = s >= .3;
  const base = Math.floor(ch.filled === undefined ? p.filled || 0 : ch.filled), filled = struck ? Math.max(base, row + 1) : base;
  // the stamp strikes the right half of its own row: the figure and, under it, the blind spot; nothing of another row is covered for long
  const at = factSheet(c, 0, 0, w, { a, k: ch.k || 0, filled, marked: filled, markP: struck && filled === row + 1 ? clamp((s - .3) / .12) : 1 });
  stampStrike(c, at[row].sx, at[row].sy, s, { sc: u * .95, a });
}
