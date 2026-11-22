function draw(c, s, d) {
  const x = 1270, y = 60, w = 250, h = 440, r = 34;
  c.save();
  c.fillStyle = 'rgba(38,40,44,.10)'; rr(c, x + 8, y + 12, w, h, r); c.fill();
  c.fillStyle = '#26282c'; rr(c, x, y, w, h, r); c.fill();
  c.fillStyle = '#f4efe3'; rr(c, x + 11, y + 13, w - 22, h - 26, r - 10); c.fill();
  // another video's thumbnail
  c.fillStyle = '#69757b'; rr(c, x + 24, y + 54, w - 48, 120, 8); c.fill();
  c.fillStyle = '#9aa6ab'; c.beginPath(); c.moveTo(x + 24, y + 174); c.lineTo(x + 90, y + 112); c.lineTo(x + 130, y + 150); c.lineTo(x + 160, y + 126); c.lineTo(x + w - 24, y + 174); c.closePath(); c.fill();
  c.fillStyle = '#f4efe3'; c.beginPath(); c.arc(x + w - 62, y + 86, 13, 0, 7); c.fill();
  // title lines
  c.fillStyle = '#26282c'; rr(c, x + 24, y + 192, 160, 12, 4); c.fill();
  c.fillStyle = '#b9b3a5'; rr(c, x + 24, y + 214, 110, 9, 4); c.fill();
  // thumb, filled red on the wrong video
  const tx = x + 40, ty = y + 262;
  c.fillStyle = '#d23b2f'; c.beginPath();
  c.moveTo(tx, ty + 14); c.lineTo(tx + 9, ty + 14); c.lineTo(tx + 9, ty + 40); c.lineTo(tx, ty + 40); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(tx + 12, ty + 14); c.lineTo(tx + 20, ty); c.quadraticCurveTo(tx + 28, ty - 2, tx + 26, ty + 10); c.lineTo(tx + 24, ty + 16); c.lineTo(tx + 40, ty + 16); c.quadraticCurveTo(tx + 46, ty + 18, tx + 44, ty + 26); c.lineTo(tx + 39, ty + 38); c.quadraticCurveTo(tx + 37, ty + 41, tx + 32, ty + 41); c.lineTo(tx + 12, ty + 41); c.closePath(); c.fill();
  txt(c, '1', tx + 62, ty + 32, 26, { font: 'mono', weight: 600, col: '#d23b2f' });
  c.fillStyle = '#b9b3a5'; for (let i = 0; i < 3; i++) { rr(c, x + 24, y + 330 + i * 22, w - 48 - i * 30, 9, 4); c.fill(); }
  c.restore();
}
