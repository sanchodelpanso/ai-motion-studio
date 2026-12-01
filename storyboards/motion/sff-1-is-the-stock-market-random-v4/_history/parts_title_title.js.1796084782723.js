// The title (reference 1d): the question in heavy serif at the centre of the page, the series' name under it, the cobalt
// ribbon sweeping up from the lower left and off at the upper right, and the sphere resting at the lower right.
function _ribbon(c, pts, w0, w1, k, flip) {
  // a band along pts, its width from w0 to w1, drawn on to k; shaded across its width like a strip of card turning
  const n = pts.length, e = Math.max(2, Math.round(n * clamp(k))), L = [], R = [];
  for (let i = 0; i < e; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, u = i / (n - 1), w = (w0 + (w1 - w0) * u) / 2 * (1 - .55 * Math.pow(Math.abs(Math.sin(Math.PI * (u * 1.0 + (flip ? .5 : 0)))), 6)); L.push([pts[i][0] - dy / l * w, pts[i][1] + dx / l * w]); R.push([pts[i][0] + dy / l * w, pts[i][1] - dx / l * w]); }
  const z = _zoom(c);
  c.save(); c.translate(10, 14); c.filter = 'blur(' + (9 * z).toFixed(1) + 'px)'; c.globalAlpha *= .3; c.fillStyle = 'rgb(58,46,30)'; c.beginPath(); L.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); R.slice().reverse().forEach(q => c.lineTo(q[0], q[1])); c.closePath(); c.fill(); c.restore();
  for (let i = 0; i < e - 1; i++) {
    const g = c.createLinearGradient(L[i][0], L[i][1], R[i][0], R[i][1]);
    g.addColorStop(0, '#1B3F8E'); g.addColorStop(.3, '#2A58B8'); g.addColorStop(.62, '#3E6FD0'); g.addColorStop(1, '#1C3F92');
    c.fillStyle = g; c.beginPath(); c.moveTo(L[i][0], L[i][1]); c.lineTo(L[i + 1][0], L[i + 1][1]); c.lineTo(R[i + 1][0], R[i + 1][1]); c.lineTo(R[i][0], R[i][1]); c.closePath(); c.fill(); c.strokeStyle = '#2A58B8'; c.lineWidth = .6; c.stroke();
  }
}
function _bez(p0, p1, p2, p3, n) { const out = []; for (let i = 0; i <= n; i++) { const t = i / n, m = 1 - t; out.push([m * m * m * p0[0] + 3 * m * m * t * p1[0] + 3 * m * t * t * p2[0] + t * t * t * p3[0], m * m * m * p0[1] + 3 * m * m * t * p1[1] + 3 * m * t * t * p2[1] + t * t * t * p3[1]]); } return out; }
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const rb = clamp(ch.ribbon || 0), tt = clamp(ch.title || 0), sub = clamp(ch.sub || 0), sp = clamp(ch.sphere || 0), gr = clamp(ch.grid === undefined ? 1 : ch.grid);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  // the printed grid behind the title
  if (gr > 0) { c.save(); c.globalAlpha *= .55 * gr; c.strokeStyle = DESK.gridInk; c.lineWidth = 1; c.beginPath(); for (let gx = 110; gx <= 1500; gx += 94) { c.moveTo(gx + .5, 70); c.lineTo(gx + .5, 830); } for (let gy = 70; gy <= 830; gy += 94) { c.moveTo(110, gy + .5); c.lineTo(1500, gy + .5); } c.stroke(); c.restore(); }
  // the ribbon: up from the lower left to the title's foot, and on from the title's shoulder off the upper right
  if (rb > 0) {
    _ribbon(c, _bez([70, 842], [330, 842], [540, 780], [716, 628], 48), 62, 20, clamp(rb * 1.8), false);
    _ribbon(c, _bez([1016, 232], [1120, 140], [1320, 92], [1580, 58], 48), 12, 58, clamp(rb * 1.8 - .8), true);
  }
  // the question
  const lines = String(p.title || 'Is the|Stock Market|Random?').split('|');
  lines.forEach((l, i) => { const k = clamp(tt * 1.6 - i * .3), big = i > 0; serif(c, l, 836, [262, 372, 486][i] + 16 * (1 - k), { size: big ? 122 : 86, w: 800, col: DESK.ink, align: 'center', a: k }); });
  caps2(c, p.kicker || 'Statistics for Finance', 800, 586, { size: 34, w: 400, align: 'center', track: 1, a: sub });
  // the sphere rolls in from the right and rests at the lower right
  if (sp > 0) { const e = 1 - Math.pow(1 - sp, 2.6), r = 78, sxp = 1408 + (1 - e) * 420; sphere3(c, sxp, 792, r, { turn: -(sxp - 1408) / (2 * Math.PI * r) }); }
  c.restore();
}
