function draw(c, s, d) {
  c.fillStyle = '#e8ecf0'; c.font = '200 140px "Archivo Variable", Archivo, sans-serif'; c.textAlign = 'right'; c.fillText("01001101", 1540, 170); c.textAlign = 'left';
  c.font = '300 52px "Archivo Variable", Archivo, sans-serif'; c.fillText("Inside the processor", 60, 112);
  c.font = '500 15px "JetBrains Mono", monospace'; c.fillStyle = '#9aa3ac'; c.fillText("NO WEBSITES \u00b7 NO NUMBERS \u00b7 NO VARIABLES", 62, 146);
  const caps = [[60, 300, "LID", "lifted off", 296, 382], [60, 560, "SILICON", "billions of switches", 424, 518], [1340, 700, "SUBSTRATE", "pins to the board", 1262, 600]];
  caps.forEach(([x, y, h, t, lx, ly]) => { if (lx !== undefined) { const ax = lx < x ? x - 10 : x + 150; c.strokeStyle = 'rgba(214,221,227,.55)'; c.lineWidth = 1; c.beginPath(); c.moveTo(ax, y - 5); c.lineTo(lx, ly); c.stroke(); c.fillStyle = '#e8ecf0'; c.beginPath(); c.arc(lx, ly, 2.5, 0, 7); c.fill(); } c.fillStyle = '#e8ecf0'; c.font = '600 16px "Archivo Variable", Archivo, sans-serif'; c.fillText(h, x, y); c.fillStyle = '#9aa3ac'; c.font = '400 13px "JetBrains Mono", monospace'; c.fillText(t, x, y + 22); });
}