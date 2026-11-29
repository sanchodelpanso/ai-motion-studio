// The signature title card: the question in editorial serif, resolving word by word, a hairline, the series' tracked caps.
function draw(c, p, ch, x) {
  const a = ch.in || 0, rl = clamp(ch.rule || 0); if (a <= 0 && rl <= 0) return;
  const F = SERIF(84, 700), l1 = 'Is the Stock', w2a = 'Market ', w2b = 'Random?';
  const g = [eout(clamp(a)), eout(clamp(a - 1)), eout(clamp(a - 2))];
  if (g[0] > 0) serif(c, l1, 0, 46 + (1 - g[0]) * 16, { size: 84, col: P.ink, w: 700, a: g[0] });
  if (g[1] > 0) serif(c, w2a, 0, 138 + (1 - g[1]) * 16, { size: 84, col: P.ink, w: 700, a: g[1] });
  if (g[2] > 0) serif(c, w2b, textW(c, w2a, F), 138 + (1 - g[2]) * 16, { size: 84, col: P.ink, w: 700, a: g[2] });
  if (rl > 0) {
    const w = Math.max(textW(c, l1, F), textW(c, w2a + w2b, F)), y = 222;
    rule(c, 2, y, 2 + w, y, { col: P.ink, lw: 1.2, p: eout(rl) });
    caps(c, p.kicker || 'Statistics for Finance', 2, y + 34, { size: 17, col: P.inkSoft, track: 6, a: clamp(rl * 2 - .6) });
  }
}
