function draw(c, s, d) {
  c.fillStyle = '#e8ecf0'; c.font = '200 92px "Archivo Variable", Archivo, sans-serif'; c.fillText('F = G · m₁m₂ / r²', 70, 150);
  c.font = '500 15px "JetBrains Mono", monospace'; c.fillStyle = '#9aa3ac'; c.fillText('ONE FORMULA · FOUR LANGUAGES · ONE PIECE OF SILICON', 74, 192);
  c.textAlign = 'center'; c.font = '600 16px "JetBrains Mono", monospace'; c.fillStyle = '#d6dde3';
  [[289, '01  ASSEMBLY'], [630, '02  C'], [970, '03  JAVA'], [1311, '04  PYTHON']].forEach(([x, t]) => c.fillText(t, x, 770));
  c.textAlign = 'left';
}