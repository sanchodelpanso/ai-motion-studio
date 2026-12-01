// The title (reference 1d): the question in heavy serif at the centre of the page, the series' name under it, the cobalt
// ribbon sweeping up from the lower left and off at the upper right, and the sphere resting at the lower right.
function _ribbon(c, pts, w0, w1, k, tw) {
  // a band along pts, its width from w0 to w1, drawn on to k. At tw (0…1 along it) the band turns over: it narrows to
  // its edge and shows its darker underside from there on.
  const n = pts.length, e = Math.max(2, Math.round(n * clamp(k))), L = [], R = [], S = [];
  for (let i = 0; i < e; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, u = i / (n - 1);
    let w = (w0 + (w1 - w0) * u) / 2, side = 1;
    if (tw !== undefined && tw !== null) { const d = (u - tw) / .34; w *= Math.abs(d) < 1 ? .42 + .58 * Math.abs(Math.sin(d * Math.PI / 2)) : 1; side = d < 0 ? 1 : -1; }
    L.push([pts[i][0] - dy / l * w, pts[i][1] + dx / l * w]); R.push([pts[i][0] + dy / l * w, pts[i][1] - dx / l * w]); S.push(side);
  }
  const z = _zoom(c);
  c.save(); c.translate(12, 18); c.filter = 'blur(' + (11 * z).toFixed(1) + 'px)'; c.globalAlpha *= .34; c.fillStyle = 'rgb(58,46,30)'; c.beginPath(); L.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); R.slice().reverse().forEach(q => c.lineTo(q[0], q[1])); c.closePath(); c.fill(); c.restore();
  for (let i = 0; i < e - 1; i++) {
    const g = c.createLinearGradient(L[i][0], L[i][1], R[i][0], R[i][1]);
    if (S[i] > 0) { g.addColorStop(0, '#173A8A'); g.addColorStop(.22, '#2452B0'); g.addColorStop(.46, '#4D7EDD'); g.addColorStop(.6, '#3364C6'); g.addColorStop(1, '#16357F'); }
    else { g.addColorStop(0, '#0F2459'); g.addColorStop(.5, '#1B3D8C'); g.addColorStop(1, '#0E2152'); }
    c.fillStyle = g; c.strokeStyle = S[i] > 0 ? '#2452B0' : '#17347A'; c.lineWidth = .7; c.beginPath(); c.moveTo(L[i][0], L[i][1]); c.lineTo(L[i + 1][0], L[i + 1][1]); c.lineTo(R[i + 1][0], R[i + 1][1]); c.lineTo(R[i][0], R[i][1]); c.closePath(); c.fill(); c.stroke();
  }
  // the satin's sheen: a pale line along the lit face
  c.save(); c.strokeStyle = 'rgba(205,222,255,.42)'; c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath(); let pen = false;
  for (let i = 0; i < e; i++) { if (S[i] < 0) { pen = false; continue; } const q = [L[i][0] + (R[i][0] - L[i][0]) * .44, L[i][1] + (R[i][1] - L[i][1]) * .44]; if (pen) c.lineTo(q[0], q[1]); else { c.moveTo(q[0], q[1]); pen = true; } }
  c.stroke(); c.restore();
}
function _ribbon3(c, id, cx, cy, pts, k) {
  // the baked ribbon (Blender, sprites ribbon-a / ribbon-b) centred on cx, cy, shown as far as k along its path pts
  k = clamp(k); if (k <= 0) return;
  c.save();
  if (k < 1) {
    const n = pts.length, e = Math.max(2, Math.round(n * k)), L = [], R = [];
    for (let i = 0; i < e; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; L.push([pts[i][0] - dy / l * 210, pts[i][1] + dx / l * 210]); R.push([pts[i][0] + dy / l * 210, pts[i][1] - dx / l * 210]); }
    c.beginPath(); L.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); R.reverse().forEach(q => c.lineTo(q[0], q[1])); c.closePath(); c.clip();
  }
  // the bake's studio lights the satin pale: brought down to the references' deep cobalt, its sheen kept
  propShadow(c, id, cx, cy, {}); c.filter = 'saturate(1.5) brightness(.82) contrast(1.22)'; prop(c, id, cx, cy, { shadow: false });
  c.restore();
}
function _bez(p0, p1, p2, p3, n) { const out = []; for (let i = 0; i <= n; i++) { const t = i / n, m = 1 - t; out.push([m * m * m * p0[0] + 3 * m * m * t * p1[0] + 3 * m * t * t * p2[0] + t * t * t * p3[0], m * m * m * p0[1] + 3 * m * m * t * p1[1] + 3 * m * t * t * p2[1] + t * t * t * p3[1]]); } return out; }
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const rb = clamp(ch.ribbon || 0), tt = clamp(ch.title || 0), sub = clamp(ch.sub || 0), sp = clamp(ch.sphere || 0), gr = clamp(ch.grid === undefined ? 1 : ch.grid);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  // the printed grid behind the title
  if (gr > 0) { c.save(); c.globalAlpha *= .55 * gr; c.strokeStyle = DESK.gridInk; c.lineWidth = 1; c.beginPath(); for (let gx = 110; gx <= 1500; gx += 94) { c.moveTo(gx + .5, 70); c.lineTo(gx + .5, 830); } for (let gy = 70; gy <= 830; gy += 94) { c.moveTo(110, gy + .5); c.lineTo(1500, gy + .5); } c.stroke(); c.restore(); }
  // the ribbon: up from the lower left to the title's foot, and on from the title's shoulder off the upper right
  const baked = typeof SPR !== 'undefined' && SPR['ribbon-a'] && _asset('sff-ribbon-a') && _asset('sff-ribbon-a').img;
  if (rb > 0 && baked) {
    _ribbon3(c, 'ribbon-a', 423, 743, _bez([104, 832], [350, 846], [570, 790], [742, 640], 56), rb * 1.8);
    _ribbon3(c, 'ribbon-b', 1268, 163, _bez([1010, 240], [1110, 150], [1300, 112], [1526, 86], 56), rb * 1.8 - .8);
  } else if (rb > 0) {
    _ribbon(c, _bez([104, 832], [350, 846], [570, 790], [742, 640], 56), 104, 64, clamp(rb * 1.8), 1.02);
    _ribbon(c, _bez([1010, 240], [1110, 150], [1300, 112], [1526, 86], 56), 96, 118, clamp(rb * 1.8 - .8), -.02);
  }
  // the question
  const lines = String(p.title || 'Is the|Stock Market|Random?').split('|');
  lines.forEach((l, i) => { const k = clamp(tt * 1.6 - i * .3), big = i > 0; serif(c, l, 836, [270, 372, 478][i] + 16 * (1 - k), { size: big ? 114 : 80, w: 700, col: '#2A2620', align: 'center', a: k }); });
  caps2(c, p.kicker || 'Statistics for Finance', 836, 578, { size: 34, w: 500, align: 'center', track: 1, a: sub, col: '#2A2620' });
  // the sphere rolls in from the right and rests at the lower right
  if (sp > 0) { const e = 1 - Math.pow(1 - sp, 2.6), r = 78, sxp = 1408 + (1 - e) * 420; sphere3(c, sxp, 792, r, { turn: -(sxp - 1408) / (2 * Math.PI * r) }); }
  c.restore();
}
