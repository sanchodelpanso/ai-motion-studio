function draw(c, s, d) {
  const INK = '#26282c', RED = '#d0402c', ON = '#e07a5c', OFF = '#7d8895';
  const bits = '10110010', perm = [3, 6, 0, 5, 1, 7, 2, 4];
  const X = 1080, Y = 64, W = 460, H = 210;
  c.save();
  // the same eight cells arriving, above the drawing
  const cx0 = X + 120, cy0 = Y + 6, cs = 22, gap = 30;
  for (let j = 0; j < 8; j++) { c.fillStyle = bits[j] === '1' ? ON : OFF; rr(c, cx0 + j * gap, cy0, cs, cs, 4); c.fill(); c.strokeStyle = INK; c.lineWidth = 1.5; c.stroke(); }
  // the slab: another family's control unit, flat filled
  const sy = Y + 70;
  c.fillStyle = '#7d8ca3'; rr(c, X, sy, W, H - 70, 14); c.fill(); c.strokeStyle = INK; c.lineWidth = 2.2; c.stroke();
  // its slot: the wires cross in another order, the switches go red
  const slx = cx0, sly = sy + 34;
  c.fillStyle = '#1d2024'; rr(c, slx - 8, sly - 6, 8 * gap + 2, cs + 12, 5); c.fill();
  c.lineWidth = 1.6;
  for (let j = 0; j < 8; j++) { const a = cx0 + j * gap + cs / 2, b = slx + perm[j] * gap + cs / 2; c.strokeStyle = INK; c.beginPath(); c.moveTo(a, cy0 + cs); c.bezierCurveTo(a, cy0 + cs + 24, b, sly - 26, b, sly - 6); c.stroke(); }
  for (let j = 0; j < 8; j++) { const v = bits[perm.indexOf(j)]; c.fillStyle = v === '1' ? ON : OFF; rr(c, slx + j * gap, sly, cs, cs, 4); c.fill(); c.strokeStyle = RED; c.lineWidth = 2.6; c.stroke(); }
  // its decoded word: red noise
  const wx = X + W - 96, wy = sy + 26;
  c.fillStyle = '#efc9c0'; rr(c, wx - 8, wy, 86, 46, 6); c.fill(); c.strokeStyle = RED; c.lineWidth = 2.4; c.stroke();
  let r = 7; const rnd = () => { r = (r * 9301 + 49297) % 233280; return r / 233280; };
  c.fillStyle = RED; for (let i = 0; i < 26; i++) c.fillRect(wx + rnd() * 66, wy + 6 + rnd() * 32, 4 + rnd() * 6, 3 + rnd() * 4);
  txt(c, 'x86', X + 22, sy + H - 92, 30, { font: 'cond', weight: 800, col: INK, base: 'middle', track: .04 });
  // the Intel tag: a thin rounded box on a cream card, its line to a dot on the slab
  const tx = X - 150, ty = sy + 10;
  c.strokeStyle = INK; c.lineWidth = 1.4; c.beginPath(); c.moveTo(tx + 120, ty + 24); c.lineTo(X + 14, sy + 30); c.stroke();
  c.fillStyle = INK; c.beginPath(); c.arc(X + 14, sy + 30, 4, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#f6efdd'; rr(c, tx, ty, 120, 48, 10); c.fill(); c.strokeStyle = INK; c.lineWidth = 1.6; c.stroke();
  logo(c, 'intel-logo', tx + 14, ty + 8, 92, 32);
  // the dashed arrow from row 101 to the arriving cells
  const ax = 630, ay = 256, bx = cx0 - 14, by = cy0 + cs / 2;
  c.setLineDash([12, 9]); c.strokeStyle = INK; c.lineWidth = 2.6; c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo(ax + 120, by - 40, bx, by); c.stroke(); c.setLineDash([]);
  const ang = Math.atan2(by - (by - 40), bx - (ax + 120)); c.fillStyle = INK; c.beginPath(); c.moveTo(bx + 4, by); c.lineTo(bx - 14 * Math.cos(ang - .4), by - 14 * Math.sin(ang - .4)); c.lineTo(bx - 14 * Math.cos(ang + .4), by - 14 * Math.sin(ang + .4)); c.closePath(); c.fill();
  c.restore();
}