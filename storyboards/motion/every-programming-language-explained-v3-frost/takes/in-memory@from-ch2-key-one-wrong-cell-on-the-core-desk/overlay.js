function draw(c, s, d) {
  const x = 1372, y = 46, w = 180, h = 360;
  c.save();
  c.fillStyle = 'rgba(38,40,44,.12)'; rr(c, x + 4, y + 10, w + 12, h + 12, 30); c.fill();
  c.fillStyle = '#69757b'; rr(c, x - 7, y - 7, w + 14, h + 14, 30); c.fill(); c.strokeStyle = P.ink; c.lineWidth = 2; c.stroke();
  c.translate(x, y); videoPage(c, w, h, { title: 'Why Rust Took Over', title2: '', liked: 1, tone: 'wrong', count: '892' });
  c.restore();
}