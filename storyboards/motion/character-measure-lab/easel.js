// The wooden easel of reference shots 5 and 6, drawn here (its trace was lost among what was round it): three legs, a
// ledge, a canvas; `paint` 0 → 1 brushes the painting onto the canvas from the left, the cow with wings and the fish
// with bird wings traced from the video (vector cow-bubble).
const _EZ = { wood: '#c98b52', woodDark: '#8e5a2c', woodLit: '#e4ad73', canvas: '#f6efe1', canvasEdge: '#d9c9ad' };
function draw(c, p, ch, x) {
  const k = clamp(ch.paint ?? 0, 0, 1), t = x.t ?? 0;
  c.save(); c.lineCap = 'round';
  // the back leg, then the two front legs and the ledge
  c.strokeStyle = _EZ.woodDark; c.lineWidth = 14; c.beginPath(); c.moveTo(0, -250); c.lineTo(12, 270); c.stroke();
  for (const [x0, x1] of [[-30, -120], [30, 120]]) { c.strokeStyle = _EZ.woodDark; c.lineWidth = 18; c.beginPath(); c.moveTo(x0, -255); c.lineTo(x1, 275); c.stroke(); c.strokeStyle = _EZ.wood; c.lineWidth = 12; c.beginPath(); c.moveTo(x0, -255); c.lineTo(x1, 275); c.stroke(); }
  c.fillStyle = _EZ.woodDark; rr(c, -150, 92, 300, 22, 6); c.fill(); c.fillStyle = _EZ.wood; rr(c, -150, 88, 300, 18, 6); c.fill();
  // the canvas
  c.fillStyle = 'rgba(70,40,20,.25)'; rr(c, -128, -212, 262, 306, 6); c.fill();
  c.fillStyle = _EZ.canvasEdge; rr(c, -136, -220, 262, 306, 6); c.fill();
  c.fillStyle = _EZ.canvas; rr(c, -128, -212, 246, 290, 4); c.fill();
  c.strokeStyle = _EZ.woodLit; c.lineWidth = 6; c.beginPath(); c.moveTo(-20, -236); c.lineTo(20, -236); c.stroke();
  if (k > 0) {
    // painted on in a wavy stroke from the left
    c.save(); rr(c, -128, -212, 246, 290, 4); c.clip();
    c.beginPath(); c.moveTo(-140, -230);
    const edge = -140 + 300 * k;
    for (let y = -230; y <= 100; y += 20) c.lineTo(edge + Math.sin(y * .05 + t * 2) * 14, y);
    c.lineTo(-140, 100); c.closePath(); c.clip();
    const sky = c.createLinearGradient(0, -212, 0, 78); sky.addColorStop(0, '#2b2f6b'); sky.addColorStop(1, '#5a4c9c');
    c.fillStyle = sky; c.fillRect(-128, -212, 246, 290);
    c.fillStyle = '#fbf3c8'; c.beginPath(); c.arc(70, -160, 26, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(255,255,255,.8)'; for (const [sx, sy] of [[-90, -180], [-40, -150], [20, -190], [95, -100], [-100, -60]]) { c.beginPath(); c.arc(sx, sy, 2.5, 0, Math.PI * 2); c.fill(); }
    vec(c, 'cow-bubble', -6, -40, 230);
    c.restore();
  }
  c.restore();
}
