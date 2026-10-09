{
  version: 1,
  // A place at scale: a city skyline, a map region, a globe or a hall of racks, with its name.
  measure(i) { return bodyMeasure(900, 480, 36); },
  draw(c, i) {
    const w = 900, h = 480, k = i.params.kind || 'city', night = stateOf(i) === 'night';
    reveal(c, i, [-w / 2, -h / 2, w, h + 36]);
    c.strokeStyle = P.ink; c.lineWidth = T.stroke; c.fillStyle = night ? P.deep : P.bg2;
    if (k === 'globe') { c.beginPath(); c.arc(0, 0, h / 2 - 10, 0, Math.PI * 2); c.fill(); c.stroke(); c.lineWidth = 1; for (let m = -2; m <= 2; m++) { c.beginPath(); c.ellipse(0, 0, Math.abs(m) * 45 + 10, h / 2 - 10, 0, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.moveTo(-(h / 2 - 10), m * 45); c.lineTo(h / 2 - 10, m * 45); c.stroke(); } }
    else if (k === 'hall') { for (let r = 0; r < 4; r++) for (let q = 0; q < 8; q++) surface(c, cc => shape(cc, -w / 2 + 40 + q * 104, -h / 2 + 40 + r * 104, 80, 80), {}); }
    else if (k === 'map') { c.beginPath(); c.moveTo(-w / 2 + 60, -60); c.bezierCurveTo(-200, -h / 2, 150, -h / 2 + 40, w / 2 - 60, -40); c.bezierCurveTo(w / 2, 120, 100, h / 2, -100, h / 2 - 30); c.bezierCurveTo(-w / 2, h / 2 - 20, -w / 2, 60, -w / 2 + 60, -60); c.closePath(); c.fill(); c.stroke(); }
    else { c.beginPath(); c.moveTo(-w / 2, h / 2 - 40); c.lineTo(w / 2, h / 2 - 40); c.stroke(); for (let q = 0; q < 12; q++) { const bw = 56, bh = 80 + ((q * 53) % 7) * 34; surface(c, cc => shape(cc, -w / 2 + 20 + q * 72, h / 2 - 40 - bh, bw, bh, Math.min(T.radius, 4)), { fill: night ? P.deep : P.bg2 }); } }
    if (stateOf(i) === 'day') { c.fillStyle = P.accent; c.beginPath(); c.arc(w / 2 - 70, -h / 2 + 70, 34, 0, Math.PI * 2); c.fill(); c.strokeStyle = P.accent; c.lineWidth = 3; for (let r = 0; r < 8; r++) { const a = r * Math.PI / 4; c.beginPath(); c.moveTo(w / 2 - 70 + Math.cos(a) * 44, -h / 2 + 70 + Math.sin(a) * 44); c.lineTo(w / 2 - 70 + Math.cos(a) * 58, -h / 2 + 70 + Math.sin(a) * 58); c.stroke(); } }
    if (night) { c.fillStyle = P.accent; for (let q = 0; q < 24; q++) { const wx = -w / 2 + 34 + (q % 12) * 72, wy = h / 2 - 70 - Math.floor(q / 12) * 40; c.fillRect(wx, wy, 10, 12); } c.fillStyle = P.ink; c.beginPath(); c.arc(-w / 2 + 70, -h / 2 + 70, 30, 0, Math.PI * 2); c.fill(); }
    caption(c, i.params.label, 0, h / 2 + 18, { size: 22 });
  }
}
