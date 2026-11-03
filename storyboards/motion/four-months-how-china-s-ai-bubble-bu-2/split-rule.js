// split-rule: the contradiction frame's charcoal card rule, standing on the board.
// in: 0 = hidden flat in the board, 1 = standing. It rises from the far end (top) toward the camera (bottom), in 12 fps steps.

function srEdge(seed, i, amt) { return (hash(seed, i) - .5) * 2 * amt; }

// The rule's outline from y0 to y1, half-width hw. A pad grows it outward, so the same shape can be drawn as a lighter cut core.
function srPath(c, y0, y1, hw, pad, tornTop, tornBot) {
  const step = 12, pts = [];
  for (let y = y0; y < y1; y += step) pts.push([-hw - pad + wn(3, y / 37) * 0.9, y]);
  pts.push([-hw - pad + wn(3, y1 / 37) * 0.9, y1]);
  const nb = 5;
  for (let i = 1; i < nb; i++) {
    const t = i / nb;
    pts.push([lerp(-hw, hw, t) + srEdge(17, i, 1), y1 + pad + (tornBot ? srEdge(19, i, 5) + 2 : 0)]);
  }
  pts.push([hw + pad + wn(5, y1 / 37) * 0.9, y1]);
  for (let y = y1 - step; y > y0; y -= step) pts.push([hw + pad + wn(5, y / 37) * 0.9, y]);
  pts.push([hw + pad + wn(5, y0 / 37) * 0.9, y0]);
  for (let i = nb - 1; i >= 1; i--) {
    const t = i / nb;
    pts.push([lerp(-hw, hw, t) + srEdge(23, i, 1), y0 - pad - (tornTop ? srEdge(29, i, 5) + 2 : 0)]);
  }
  c.beginPath();
  pts.forEach(([px, py], i) => i ? c.lineTo(px, py) : c.moveTo(px, py));
  c.closePath();
}

function draw(c, p, ch, x) {
  const raw = clamp(ch.in ?? 1);
  if (raw <= 0) return;
  const k = raw >= 1 ? 1 : Math.max(.1, Math.ceil(raw * 10) / 10);

  // fits inside the smallest box any node gives it (±330 tall)
  const half = 322, hw = 7;
  const y0 = -half, y1 = lerp(-half, half, k);
  if (y1 - y0 < 4) return;
  const done = k >= 1;

  c.save();

  c.save();
  c.translate(SH, SH * .5);
  srPath(c, y0, y1 - (done ? 0 : 10), hw, 0, true, done);
  c.fillStyle = P.shadow; c.fill();
  c.restore();

  srPath(c, y0, y1, hw, 1.6, true, true);
  c.fillStyle = P.card; c.fill();

  srPath(c, y0, y1, hw, 0, true, true);
  c.fillStyle = P.ink; c.fill();

  c.save();
  c.clip();
  c.globalAlpha *= .35;
  c.fillStyle = texture('grain', { col: P.muted, size: 2, density: .18 });
  c.fillRect(-hw - 4, y0 - 8, hw * 2 + 8, y1 - y0 + 16);
  c.globalAlpha = .18;
  c.fillStyle = P.muted;
  for (let i = 0; i < Math.floor((y1 - y0) / 18); i++) {
    const fy = y0 + 6 + i * 18 + hash(41, i) * 10, fx = -hw + 2 + hash(43, i) * (hw * 2 - 4);
    c.fillRect(fx, fy, 1.2, 4 + hash(47, i) * 6);
  }
  c.restore();

  c.save();
  c.strokeStyle = P.dim; c.globalAlpha *= .55; c.lineWidth = 1.2;
  c.beginPath();
  for (let y = y0 + 4; y <= y1 - 3; y += 12) {
    const px = -hw + 1.2 + wn(3, y / 37) * 0.9 + wn(61, y / 23) * 0.5;
    y === y0 + 4 ? c.moveTo(px, y) : c.lineTo(px, y);
  }
  c.stroke();
  c.restore();

  c.restore();
}
