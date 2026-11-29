// A magnified inset of the Dow's path round one day, drawn in percent of its level, with a 20-point bracket.
function draw(c, p, ch, x) {
  const a = clamp(ch.in || 0), ld = eout(clamp(ch.leader || 0)); if (a <= 0 && ld <= 0) return;
  const S = 320, half = S / 2, day = Math.round(p.day || 18), lv = p.level || 800, to = Array.isArray(p.to) ? p.to : [0, 0];
  // the ring on the main line, and a dashed leader from the card's nearest corner
  if (ld > 0) {
    const cx = Math.max(-half, Math.min(half, to[0])), cy = Math.max(-half, Math.min(half, to[1]));
    c.save(); c.globalAlpha *= ld; c.strokeStyle = P.inkSoft; c.lineWidth = 1.4; c.beginPath(); c.arc(to[0], to[1], 11, 0, Math.PI * 2); c.stroke();
    c.setLineDash([4, 4]); c.beginPath(); c.moveTo(to[0] - (to[0] - cx) * .06, to[1] - (to[1] - cy) * .06); c.lineTo(lerp(to[0], cx, ld), lerp(to[1], cy, ld)); c.stroke(); c.restore();
  }
  if (a <= 0) return;
  const e = eout(a);
  c.save(); c.scale(lerp(.86, 1, e), lerp(.86, 1, e));
  slip(c, 0, 0, S, S, { a: clamp(a * 1.6) });
  caps(c, 'Drawn in percent', -half + 18, -half + 22, { size: 12, col: P.muted, track: 2, a: clamp(a * 1.6) });
  const pxPct = 40, i0 = Math.max(0, day - 9), i1 = Math.min(2528, day + 9);
  let mean = 0; for (let i = i0; i <= i1; i++) mean += DOW[i] / DOW[day]; mean /= (i1 - i0 + 1);
  c.save(); c.beginPath(); c.rect(-half + 1, -half + 40, S - 2, S - 120); c.clip(); c.globalAlpha *= clamp(a * 1.6);
  c.strokeStyle = P.stoneDark; c.lineWidth = 2.4; c.lineJoin = 'round'; c.beginPath();
  for (let i = i0; i <= i1; i++) { const X = (i - day) * 12 - 40, Y = -10 - (DOW[i] / DOW[day] - mean) * 100 * pxPct; i === i0 ? c.moveTo(X, Y) : c.lineTo(X, Y); }
  c.stroke(); c.restore();
  const b = eout(clamp(ch.bracket || 0));
  if (b > 0) {
    const hgt = 20 / lv * 100 * pxPct * b, bx = 118, by = 30 + hgt / 2;
    c.save(); c.strokeStyle = P.ink; c.lineWidth = 2.2; c.beginPath(); c.moveTo(bx - 9, by); c.lineTo(bx, by); c.lineTo(bx, by - hgt); c.lineTo(bx - 9, by - hgt); c.stroke(); c.restore();
    caps(c, '+20 pts', bx - 16, by - hgt / 2, { size: 14, col: P.ink, align: 'right', track: 1.5, w: 700, a: b });
  }
  caps(c, p.label || '', 0, half - 34, { size: 17, col: P.ink, align: 'center', track: 2, w: 700, a: b });
  c.restore();
}
