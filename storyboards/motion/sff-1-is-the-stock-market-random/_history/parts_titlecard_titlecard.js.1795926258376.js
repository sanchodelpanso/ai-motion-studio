// The signature title card: the question in editorial serif, a hairline, and the series' tracked caps.
function draw(c, p, ch, x) {
  const a = clamp(ch.in || 0), rl = clamp(ch.rule || 0); if (a <= 0 && rl <= 0) return;
  const lines = Array.isArray(p.lines) ? p.lines : [String(p.lines || '')];
  lines.forEach((t, i) => { const q = eout(clamp(a * 1.5 - i * .25)); if (q > 0) serif(c, t, 0, 46 + i * 92 + (1 - q) * 16, { size: 84, col: P.ink, w: 700, a: q }); });
  const y = 46 + lines.length * 92 - 10;
  if (rl > 0) {
    let w = 0; for (const t of lines) w = Math.max(w, textW(c, t, SERIF(84, 700)));
    rule(c, 2, y, 2 + w, y, { col: P.ink, lw: 1.2, p: eout(rl) });
    caps(c, p.kicker || 'Statistics for Finance', 2, y + 34, { size: 17, col: P.inkSoft, track: 6, a: clamp(rl * 2 - .6) });
  }
}
