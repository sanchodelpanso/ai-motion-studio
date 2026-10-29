// memory-row in Neon HUD Glass: a row of memory boxes, each a glass cell with its address under it. A zero rests dim,
// a value lit. p.writes are the values written to it in order; ch.writes steps through them (2.5: the second written,
// the third halfway), each box flashing white-hot as its value changes.
function draw(c, p, ch, x) {
  const n = p.count, pitch = p.pitch, inn = clamp(ch.in);
  if (inn <= 0) return;
  const vals = [...p.values], flash = vals.map(() => 0);
  p.writes.forEach(([cell, v], i) => {
    const f = clamp(ch.writes - i);
    if (f >= .5) vals[cell] = v;
    if (f > 0 && f < 1) flash[cell] = Math.sin(Math.PI * f);
  });
  for (let i = 0; i < n; i++) {
    const cx = (i - (n - 1) / 2) * pitch, k = clamp(inn * 1.6 - (i / n) * .6);
    glassCell(c, cx, 0, 1, { w: 60, h: 72, text: vals[i], state: vals[i] === '0' ? 'dim' : 'live', flash: flash[i], in: k });
    hudText(c, '0x' + i.toString(16).toUpperCase().padStart(2, '0'), cx, 62, { size: 12, col: P.muted, align: 'center', a: clamp(k * 2 - 1), bloom: .4 });
  }
}
