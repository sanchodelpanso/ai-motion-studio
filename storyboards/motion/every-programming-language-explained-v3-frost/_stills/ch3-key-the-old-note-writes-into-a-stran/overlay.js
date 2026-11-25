function draw(c, s, d) {
  const x = 1290, y = 70, w = 240, h = 300;
  c.save(); c.translate(x, y);
  c.fillStyle = P.card; rr(c, 0, 0, w, h, w * .12); c.fill();
  c.strokeStyle = P.ink; c.lineWidth = 2.4; rr(c, 1.2, 1.2, w - 2.4, h - 2.4, w * .11); c.stroke();
  const sx = w * .05; c.save(); c.beginPath(); rr(c, sx, sx, w - 2 * sx, h - 2 * sx, w * .08); c.clip(); c.translate(sx, sx);
  const sw = w - 2 * sx, k = sw / 66; c.scale(k, k); c.translate(0, -44);
  videoPage(c, 66, 66 * 150 / 72, { count: 42, liked: true });
  c.fillStyle = '#0f0f0f'; c.fillRect(0, 86, 66, 60);
  c.fillStyle = '#c47a4a'; c.beginPath(); c.arc(6.6, 96, 2.8, 0, Math.PI * 2); c.fill();
  c.textBaseline = 'alphabetic'; c.textAlign = 'left';
  c.font = '600 2.6px "DM Sans", sans-serif'; c.fillStyle = '#a9a9a9'; c.fillText('@mara_k', 11.4, 93.6);
  c.font = '600 4.2px "DM Sans", sans-serif'; let tx = 11.4;
  for (const [t, col] of [['Gr', '#f1f1f1'], ['f', P.wrong], ['at video!', '#f1f1f1']]) { c.fillStyle = col; c.fillText(t, tx, 99.6); tx += c.measureText(t).width; }
  c.strokeStyle = P.wrong; c.lineWidth = .5; c.beginPath(); c.moveTo(11.4 + c.measureText('Gr').width - .3, 101); c.lineTo(11.4 + c.measureText('Grf').width + .3, 101); c.stroke();
  c.restore(); c.restore();
}