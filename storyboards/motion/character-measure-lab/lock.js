// A padlock over the tablet for private things (drawn here): it pops in as `in` comes in and its shackle snaps shut
// as `shut` goes 0 → 1, with a glint.
function draw(c, p, ch, x) {
  const k = clamp(ch.in ?? 1, 0, 1), s = clamp(ch.shut ?? 0, 0, 1);
  if (k <= 0) return;
  c.save(); c.scale(bout(k), bout(k));
  c.strokeStyle = '#7c8794'; c.lineWidth = 14; c.lineCap = 'round';
  const up = (1 - s) * 22;
  c.beginPath(); c.moveTo(-26, -14 - up); c.lineTo(-26, -40 - up); c.arc(0, -40 - up, 26, Math.PI, 0); c.lineTo(26, -14 - up * (1 - s) - (1 - s) * 10); c.stroke();
  c.fillStyle = 'rgba(40,30,30,.25)'; rr(c, -42, -14, 90, 72, 14); c.fill();
  const g = c.createLinearGradient(0, -20, 0, 60); g.addColorStop(0, '#ffd45e'); g.addColorStop(1, '#e9a521');
  c.fillStyle = g; rr(c, -46, -20, 92, 74, 14); c.fill();
  c.strokeStyle = '#b97b12'; c.lineWidth = 3; rr(c, -46, -20, 92, 74, 14); c.stroke();
  c.fillStyle = '#7a4d07'; c.beginPath(); c.arc(0, 10, 9, 0, Math.PI * 2); c.fill(); c.fillRect(-4, 12, 8, 20);
  if (s > .85) { c.globalAlpha *= (1 - s) * 6.6 + .2; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.moveTo(30, -34); c.lineTo(40, -44); c.moveTo(36, -26); c.lineTo(50, -28); c.stroke(); }
  c.restore();
}
