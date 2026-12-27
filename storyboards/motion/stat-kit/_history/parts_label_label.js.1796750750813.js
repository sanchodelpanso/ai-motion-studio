// One line of mono capitals.
function draw(c, p, ch, x) {
  const a = clamp(chv(ch.in, 1)); if (a <= 0) return;
  const fs = p.size || 34, night = p.night === 'yes', al = p.align || 'left', bar = p.bar && p.bar !== 'none' && al === 'left';
  if (bar) { c.save(); c.fillStyle = tone(p.bar, night); c.fillRect(0, -fs * .52, 10, fs * 1.05 * eout(a)); c.restore(); }
  riseText(c, String(p.text || '').toUpperCase(), bar ? 26 : 0, 2, MONO(fs, p.weight || 700), a, { col: tone(p.tone || 'ink', night), align: al, track: fs * .03 });
}
