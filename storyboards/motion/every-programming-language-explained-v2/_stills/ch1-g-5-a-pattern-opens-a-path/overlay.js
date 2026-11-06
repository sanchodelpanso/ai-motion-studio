function draw(c, s, d) {
  c.fillStyle = '#e8ecf0'; c.font = '200 140px "Archivo Variable", Archivo, sans-serif'; c.textAlign = 'right'; c.fillText("00000001", 1540, 170); c.textAlign = 'left';
  c.font = '300 52px "Archivo Variable", Archivo, sans-serif'; c.fillText("A pattern opens a path", 60, 112);
  c.font = '500 15px "JetBrains Mono", monospace'; c.fillStyle = '#9aa3ac'; c.fillText("HIGH AND LOW VOLTAGES ON THE INPUT PINS", 62, 146);
  const caps = [[60, 840, "00000001", "A + B \u2192 ADD"], [1200, 840, "00000010", "A \u00d7 B \u2192 MULTIPLY"]];
  caps.forEach(([x, y, h, t, lx, ly]) => { if (lx !== undefined) { const ax = lx < x ? x - 10 : x + 150; c.strokeStyle = 'rgba(214,221,227,.55)'; c.lineWidth = 1; c.beginPath(); c.moveTo(ax, y - 5); c.lineTo(lx, ly); c.stroke(); c.fillStyle = '#e8ecf0'; c.beginPath(); c.arc(lx, ly, 2.5, 0, 7); c.fill(); } c.fillStyle = '#e8ecf0'; c.font = '600 16px "Archivo Variable", Archivo, sans-serif'; c.fillText(h, x, y); c.fillStyle = '#9aa3ac'; c.font = '400 13px "JetBrains Mono", monospace'; c.fillText(t, x, y + 22); });
}