// A label on the ground: tracked caps, a value or serif words under it, an optional leader.
function draw(c, p, ch, x) {
  const a = clamp(ch.in || 0); if (a <= 0) return;
  const k = clamp(ch.k || 0), tone = p.tone || 'ink', col = tone === 'muted' ? role('muted', k) : tone === 'stone' ? role('stoneDark', k) : role(tone, k), al = p.align || 'left', e = eout(a);
  const to = Array.isArray(p.to) && p.to.length === 2 ? p.to : null;
  if (to) { c.save(); c.globalAlpha *= e; c.strokeStyle = col; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, (p.value || p.serif) ? 8 : 12); c.lineTo(to[0] * e, to[1] * e); c.stroke(); c.restore(); }
  c.save(); c.translate(0, (1 - e) * 10);
  if (p.text) caps(c, p.text, 0, 0, { size: p.size || 17, col: tone === 'ink' ? role('soft', k) : col, align: al, track: 2.5, a: e });
  if (p.value) num(c, p.value, 0, (p.size || 17) + (p.vsize || 40) * .6, { size: p.vsize || 40, col, align: al, a: e });
  if (p.serif) serif(c, p.serif, 0, (p.size || 17) + (p.vsize || 40) * .55, { size: p.vsize || 40, col: role('ink', k), align: al, w: 600, a: e });
  c.restore();
}
