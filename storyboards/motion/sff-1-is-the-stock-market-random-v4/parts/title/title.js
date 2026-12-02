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
  // the printed grid, clear in the middle where the title stands
  if (gr > 0) { const L = OffscreenCanvas ? new OffscreenCanvas(W, H) : null, g = L.getContext('2d'); g.globalAlpha = .75 * gr; g.strokeStyle = '#A8987A'; g.lineWidth = 1.6; g.beginPath(); for (let gx = 60; gx <= 1549; gx += 96) { g.moveTo(gx + .5, 26); g.lineTo(gx + .5, 834); } for (let gy = 26; gy <= 835; gy += 101) { g.moveTo(60, gy + .5); g.lineTo(1548, gy + .5); } g.stroke(); g.globalAlpha = 1; g.globalCompositeOperation = 'destination-out'; g.translate(560, 300); g.scale(1.5, 1); const m = g.createRadialGradient(0, 0, 120, 0, 0, 440); m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(.6, 'rgba(0,0,0,.92)'); m.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = m; g.fillRect(-900, -600, 1800, 1200); c.drawImage(L, 0, 0, W, H); }
  // the satin ribbon: up from the lower left, gone in the light under the title, and on from its shoulder to the upper right
  if (rb > 0) {
    ribbon3(c, 'a', _bez([60, 800], [270, 806], [440, 740], [668, 596], 72), 72, 74, clamp(rb * 1.8), { crease: [-1.1, 1.1], fade: 'end', fadeLen: .2 });
    ribbon3(c, 'b', _bez([972, 268], [1120, 130], [1280, 52], [1548, 50], 72), 74, 70, clamp(rb * 1.8 - .8), { crease: [1.1, -1.1], fade: 'start', fadeLen: .2 });
  }
  // the question
  const lines = String(p.title || 'Is the|Stock Market|Random?').split('|');
  lines.forEach((l, i) => { const k = clamp(tt * 1.6 - i * .3), big = i > 0; serif(c, l, [838, 844, 856][i], [224, 340, 466][i] + 16 * (1 - k), { size: big ? 122 : 88, w: 600, col: '#2A2824', align: 'center', a: k }); });
  caps2(c, p.kicker || 'Statistics for Finance', 804, 566, { size: 39, w: 400, align: 'center', track: .4, a: sub, col: '#2A2824' });
  // a coin tossed onto the page beside the question
  // (the coin throws its own shadows from its first landing on: the bounce no longer switches them on and off, comment 59)
  { const cn = clamp(ch.coin || 0), ts = clamp(ch.toss || 0), u = clamp(ts / .86), b = clamp((ts - .86) / .14); if (cn > 0) coin3(c, 1180, 620, 74, { turn: 1.5 * (u + u * u * (3 - 2 * u)) / 2, lift: 4 * 330 * u * (1 - u) + 4 * 22 * b * (1 - b), a: cn, cast: 4 * 330 * u * (1 - u) < 3 || u >= 1 }); }
  // the sphere rolls in from off the frame, a turn and a half (comment 57)
  if (sp > 0) { const e = 1 - Math.pow(1 - sp, 2.2), r = 80, sxp = 1447 + (1 - e) * 760; sphere3(c, sxp, 790, r, { turn: -(sxp - 1447) / (2 * Math.PI * r) }); }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
