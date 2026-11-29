// A magnified inset of the Dow's path round one day, scaled in percent, with a 20-point bracket.
function draw(c, p, ch, x) {
  const a = clamp(ch.in || 0); if (a <= 0) return;
  const e = eout(a), S = 340, half = S / 2, day = Math.round(p.day || 18), lv = p.level || 800, to = Array.isArray(p.to) ? p.to : [0, 0];
  // the leader to the spot it magnifies
  c.save(); c.globalAlpha *= e; c.strokeStyle = P.faint; c.lineWidth = 1; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(0, half); c.lineTo(to[0], to[1]); c.stroke(); c.setLineDash([]);
  c.beginPath(); c.arc(to[0], to[1], 9, 0, Math.PI * 2); c.strokeStyle = P.inkSoft; c.lineWidth = 1.2; c.stroke(); c.restore();
  c.save(); c.scale(lerp(.85, 1, e), lerp(.85, 1, e));
  slip(c, 0, 0, S, S, { a: clamp(a * 1.6) });
  // the path round the day: 40 px per percent of the level
  const pxPct = 40, i0 = Math.max(0, day - 14), i1 = Math.min(2528, day + 14), ref = DOW[day];
  c.save(); c.beginPath(); c.rect(-half + 1, -half + 1, S - 2, S - 2); c.clip(); c.globalAlpha *= clamp(a * 1.6);
  c.strokeStyle = P.stoneDark; c.lineWidth = 2.4; c.lineJoin = 'round'; c.beginPath();
  for (let i = i0; i <= i1; i++) { const X = (i - day) * 10 - 30, Y = 10 - (DOW[i] / ref - 1) * 100 * pxPct; i === i0 ? c.moveTo(X, Y) : c.lineTo(X, Y); }
  c.stroke(); c.restore();
  // the 20-point bracket, drawn at this level
  const b = eout(clamp(ch.bracket || 0));
  if (b > 0) {
    const hgt = 20 / lv * 100 * pxPct * b, bx = 120, by = 40;
    c.save(); c.strokeStyle = P.ink; c.lineWidth = 2;
    c.beginPath(); c.moveTo(bx - 8, by); c.lineTo(bx, by); c.lineTo(bx, by - hgt); c.lineTo(bx - 8, by - hgt); c.stroke(); c.restore();
    caps(c, '+20 pts', bx - 14, by - hgt / 2, { size: 14, col: P.inkSoft, align: 'right', track: 1.5, a: b });
  }
  caps(c, p.label || '', 0, half - 30, { size: 16, col: P.ink, align: 'center', track: 2, a: b });
  c.restore();
}
