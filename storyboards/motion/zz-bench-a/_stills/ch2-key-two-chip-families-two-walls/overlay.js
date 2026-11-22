function draw(c, s, d) {
  const x = 70, y = 168, w = 470, h = 205;
  c.save();
  c.fillStyle = '#f6f1e4'; rr(c, x, y, w, h, 10); c.fill();
  c.strokeStyle = '#26282c'; c.lineWidth = 2; rr(c, x, y, w, h, 10); c.stroke();
  const bits = '10110010', order = [5, 2, 7, 0, 3, 6, 1, 4];
  const cx = x + 30, sw = 24, gap = 10, top = y + 34, bot = y + 152;
  for (let k = 0; k < 8; k++) { c.fillStyle = bits[k] === '1' ? '#e07a5c' : '#7d8895'; rr(c, cx + k * (sw + gap), top, sw, 20, 4); c.fill(); c.strokeStyle = '#26282c'; c.lineWidth = 1.5; rr(c, cx + k * (sw + gap), top, sw, 20, 4); c.stroke(); }
  c.lineWidth = 2;
  for (let k = 0; k < 8; k++) { const a = cx + k * (sw + gap) + sw / 2, b = cx + order[k] * (sw + gap) + sw / 2; c.strokeStyle = '#d23b2f'; c.beginPath(); c.moveTo(a, top + 22); c.bezierCurveTo(a, top + 70, b, bot - 50, b, bot - 4); c.stroke(); }
  for (let k = 0; k < 8; k++) { const sx = cx + k * (sw + gap); c.fillStyle = '#f1e9d3'; rr(c, sx, bot, sw, 22, 4); c.fill(); c.strokeStyle = '#d23b2f'; c.lineWidth = 2; rr(c, sx, bot, sw, 22, 4); c.stroke(); c.fillStyle = '#d23b2f'; c.fillRect(sx + 7, bot + 7, sw - 14, 8); }
  const dx = x + w - 104, dy = bot - 44;
  c.fillStyle = '#26282c'; rr(c, dx, dy, 84, 66, 6); c.fill();
  let r = 7; for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) { r = (r * 9301 + 49297) % 233280; if (r / 233280 > .55) { c.fillStyle = '#d23b2f'; c.fillRect(dx + 6 + i * 8, dy + 5 + j * 8, 6, 6); } }
  c.strokeStyle = '#26282c'; c.lineWidth = 2; c.beginPath(); c.moveTo(cx + 8 * (sw + gap) - 6, bot + 11); c.lineTo(dx, bot + 11); c.stroke();
  c.strokeStyle = '#26282c'; c.lineWidth = 2.5; c.setLineDash([9, 7]);
  const ax = 690, ay = 390, bx = cx + 8 * (sw + gap) + 4, by = top + 10;
  c.beginPath(); c.moveTo(ax, ay); c.bezierCurveTo(ax, ay - 200, bx + 160, by, bx + 14, by); c.stroke();
  c.setLineDash([]); c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + 16, by - 8); c.lineTo(bx + 16, by + 8); c.closePath(); c.fillStyle = '#26282c'; c.fill();
  c.restore();
}
