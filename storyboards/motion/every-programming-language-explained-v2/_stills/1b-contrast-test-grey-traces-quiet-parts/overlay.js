function draw(c, s, d) {
  // Socket 1 (processor and its display): one flat amber line, no glow
  c.save(); c.strokeStyle = '#ffa630'; c.lineWidth = 4; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(96, 512); c.lineTo(226, 501); c.lineTo(244, 650); c.lineTo(100, 664); c.closePath(); c.stroke();
  c.restore();
}