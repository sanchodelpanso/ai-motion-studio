function draw(c, s, d) {
  const cap = (y, h, t) => { c.fillStyle = '#e8ecf0'; c.font = '600 18px "Archivo Variable", Archivo, sans-serif'; c.fillText(h, 70, y); c.fillStyle = '#9aa3ac'; c.font = '400 14px "JetBrains Mono", monospace'; c.fillText(t, 70, y + 24); };
  cap(110, 'A HUMAN IDEA', '1,000 orbiting stars'); cap(800, 'RAW VOLTAGE SWITCHES', 'high and low, billions of them');
  c.strokeStyle = 'rgba(214,221,227,.4)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(80, 200); c.lineTo(80, 760); c.stroke();
  c.fillStyle = '#d6dde3'; c.font = '500 14px "JetBrains Mono", monospace'; c.save(); c.translate(104, 560); c.rotate(-Math.PI / 2); c.fillText('EVERY LANGUAGE IS A BRIDGE ACROSS THIS GULF', 0, 0); c.restore();
}