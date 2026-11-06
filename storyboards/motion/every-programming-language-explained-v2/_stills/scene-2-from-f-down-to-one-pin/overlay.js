function draw(c, s, d) {
  const x = 1180, y = 70, w = 360, h = 190;
  c.fillStyle = 'rgba(5,7,10,.86)'; c.strokeStyle = 'rgba(214,221,227,.35)'; c.lineWidth = 1.2; c.beginPath(); c.roundRect(x, y, w, h, 8); c.fill(); c.stroke();
  c.strokeStyle = 'rgba(214,221,227,.08)'; c.lineWidth = 1;
  for (let i = 1; i < 10; i++) { c.beginPath(); c.moveTo(x + i * w / 10, y + 28); c.lineTo(x + i * w / 10, y + h - 8); c.stroke(); }
  for (let j = 1; j < 6; j++) { c.beginPath(); c.moveTo(x + 8, y + 28 + j * (h - 36) / 6); c.lineTo(x + w - 8, y + 28 + j * (h - 36) / 6); c.stroke(); }
  const bits = '0100110101100011', step = (w - 16) / bits.length, y0 = y + h - 50, y1 = y + 70;
  c.strokeStyle = '#ffa630'; c.lineWidth = 2.4; c.shadowColor = '#ffa630'; c.shadowBlur = 10; c.beginPath();
  for (let i = 0; i < bits.length; i++) { const yy = bits[i] === '1' ? y1 : y0, xx = x + 8 + i * step; if (!i) c.moveTo(xx, yy); else c.lineTo(xx, yy); c.lineTo(xx + step, yy); }
  c.stroke(); c.shadowBlur = 0;
  c.fillStyle = '#d6dde3'; c.font = '600 13px "JetBrains Mono", monospace'; c.fillText('PIN 7 · CH1–CH4 · IDENTICAL', x + 12, y + 20);
}