// Music notes drifting and bobbing as in the reference video's space and jungle (drawn here): a few quavers and
// crotchets in soft colours; `in` pops them in one after another.
const _NT = [[-60, 10, '#f39ac1', 0], [-10, -30, '#7fd6e3', 1], [40, 0, '#f7c86a', 2], [85, -40, '#b9a3ef', 1], [120, 5, '#f39ac1', 0]];
function _ntOne(c, kind, col, s) {
  c.save(); c.scale(s, s); c.fillStyle = col; c.strokeStyle = col; c.lineWidth = 5; c.lineCap = 'round';
  c.beginPath(); c.ellipse(0, 0, 11, 8, -.4, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.moveTo(9, -3); c.lineTo(9, -42); c.stroke();
  if (kind === 1) { c.beginPath(); c.moveTo(9, -42); c.quadraticCurveTo(26, -34, 22, -18); c.stroke(); }
  if (kind === 2) { c.beginPath(); c.ellipse(36, -6, 11, 8, -.4, 0, Math.PI * 2); c.fill(); c.beginPath(); c.moveTo(45, -9); c.lineTo(45, -48); c.stroke(); c.lineWidth = 8; c.beginPath(); c.moveTo(9, -42); c.lineTo(45, -48); c.stroke(); }
  c.restore();
}
function draw(c, p, ch, x) {
  const k = ch.in ?? 1, t = (x.t ?? 0) * (p.idle ?? 1);
  if (k <= 0) return;
  _NT.forEach(([nx, ny, col, kind], i) => {
    const a = clamp(k * _NT.length - i, 0, 1);
    if (a <= 0) return;
    c.save(); c.translate(nx + Math.sin(t * 1.1 + i) * 6, ny + Math.sin(t * 1.9 + i * 1.7) * 9); c.rotate(Math.sin(t * 1.3 + i) * .15);
    c.globalAlpha *= a; _ntOne(c, kind, col, bout(a)); c.restore();
  });
}
