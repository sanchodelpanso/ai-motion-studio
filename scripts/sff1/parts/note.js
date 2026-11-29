// A label on the ground: tracked caps, a value or serif words under it, an optional leader.
function draw(c, p, ch, x) {
  const a = clamp(ch.in || 0); if (a <= 0) return;
  const k = clamp(ch.k || 0), tone = p.tone || 'ink', col = tone === 'muted' ? role('muted', k) : tone === 'stone' ? role('stoneDark', k) : role(tone, k), al = p.align || 'left', e = eout(a);
  const to = Array.isArray(p.to) && p.to.length === 2 ? p.to : null;
  if (to) { c.save(); c.globalAlpha *= e; c.strokeStyle = col; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, (p.value || p.serif) ? 8 : 12); c.lineTo(to[0] * e, to[1] * e); c.stroke(); c.restore(); }
  c.save(); c.translate(0, (1 - e) * 10);
  if (p.text) caps(c, p.text, 0, 0, { size: p.size || 17, col: tone === 'ink' ? role('soft', k) : col, align: al, track: 2.5, a: e });
  const val = Array.isArray(p.tick) && p.tick.length >= 2 ? (p.tickPre || '') + thou(lerp(p.tick[0], p.tick[1], eio(clamp(ch.tick == null ? 1 : ch.tick)))) : p.value;
  if (val) num(c, val, 0, (p.size || 17) + (p.vsize || 40) * .6, { size: p.vsize || 40, col, align: al, a: e });
  if (p.serif) serif(c, p.serif, 0, (p.size || 17) + (p.vsize || 40) * .55, { size: p.vsize || 40, col: role('ink', k), align: al, w: 600, a: e });
  const st = clamp(ch.strike || 0);
  if (p.serif && st > 0) {
    const sw = textW(c, p.serif, SERIF(p.vsize || 40, 600)) + 24, x0 = al === 'center' ? -sw / 2 : al === 'right' ? -sw : -12, sy = (p.size || 17) + (p.vsize || 40) * .55;
    rule(c, x0, sy + 2, x0 + sw * eio(st), sy - 4, { col: P.crimson, lw: Math.max(3, (p.vsize || 40) * .07) });
  }
  c.restore();
}
