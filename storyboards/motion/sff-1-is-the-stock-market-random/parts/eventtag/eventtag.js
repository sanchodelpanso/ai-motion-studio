// An event tag: tracked caps in a hairline frame, typed in letter by letter.
function draw(c, p, ch, x) {
  const a = clamp(ch.in || 0); if (a <= 0 || !p.text) return;
  const k = clamp(ch.k || 0), col = p.tone === 'crimson' ? role('crimson', k) : p.tone === 'cobalt' ? role('cobalt', k) : role('ink', k);
  const t = String(p.text).toUpperCase(), n = Math.ceil(t.length * clamp(a * 1.4));
  c.save(); c.font = SANS(22, 700); try { c.letterSpacing = '3.5px'; } catch (e) {}
  const w = c.measureText(t).width + 34, h = 48; c.restore();
  c.save(); c.globalAlpha *= clamp(a * 3);
  c.strokeStyle = col; c.lineWidth = 1.2; c.strokeRect(-w / 2 + .5, -h / 2 + .5, w - 1, h - 1);
  caps(c, t.slice(0, n), -w / 2 + 17, 1, { size: 22, col, w: 700, track: 3.5 });
  c.restore();
}
