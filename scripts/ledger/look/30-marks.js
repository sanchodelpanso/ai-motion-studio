// strokeOn(c, pts, p, o = {col, lw, join = 'round', dash}): a polyline drawn on along its length up to share p; returns its tip [x, y].
function strokeOn(c, pts, p, o = {}) {
  const { col = P.ink, lw = TUNE.line, join = 'round', dash = null } = o;
  p = clamp(p); if (p <= 0 || pts.length < 2) return pts[0];
  let total = 0; const seg = [];
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); total += d; }
  let left = total * p, tip = pts[0];
  c.save(); c.strokeStyle = col; c.lineWidth = lw; c.lineJoin = join; c.lineCap = join === 'round' ? 'round' : 'butt'; if (dash) c.setLineDash(dash);
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    if (left >= seg[i - 1]) { c.lineTo(pts[i][0], pts[i][1]); left -= seg[i - 1]; tip = pts[i]; }
    else { const f = seg[i - 1] ? left / seg[i - 1] : 0; tip = [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f]; c.lineTo(tip[0], tip[1]); break; }
  }
  c.stroke(); c.restore(); return tip;
}
// gauss(z): the bell's height at z, 1 at its top.
function gauss(z) { return Math.exp(-z * z / 2); }
// bellPts(cx, base, sx, h, z0 = -3.4, z1 = 3.4, n = 96): the bell as points; sx px per sigma, h its height.
function bellPts(cx, base, sx, h, z0 = -3.4, z1 = 3.4, n = 96) { const out = []; for (let i = 0; i <= n; i++) { const z = z0 + (z1 - z0) * i / n; out.push([cx + z * sx, base - h * gauss(z)]); } return out; }
// walk(seed, n, vol = 1, drift = 0): a steady random walk of n steps, values round 0.
function walk(seed, n, vol = 1, drift = 0) { const out = [0]; for (let i = 1; i < n; i++) { const u = hash(seed, i) + hash(seed + 7, i) + hash(seed + 13, i) - 1.5; out.push(out[i - 1] + u * vol + drift); } return out; }
// fitPts(vals, x, y, w, h, o = {pad = .08}): values spread over a box as points (the highest value at the top).
function fitPts(vals, x, y, w, h, o = {}) {
  const pad = chv(o.pad, .08), lo = chv(o.lo, Math.min(...vals)), hi = chv(o.hi, Math.max(...vals)), sp = hi - lo || 1;
  return vals.map((v, i) => [x + w * i / (vals.length - 1), y + h - (pad + (1 - 2 * pad) * (v - lo) / sp) * h]);
}
// hatch(c, col, o = {gap = 12, lw = 3}): fills the current path with 45° hatching.
function hatch(c, col, o = {}) {
  const { gap = 12, lw = 3 } = o;
  c.save(); c.clip(); c.strokeStyle = col; c.lineWidth = lw; c.beginPath();
  for (let u = -2400; u < 2400; u += gap) { c.moveTo(u - 1400, 1400); c.lineTo(u + 1400, -1400); }
  c.stroke(); c.restore();
}
// arrowHead(c, x, y, ang, size, col): a solid arrowhead with its point at x, y, flying along ang.
function arrowHead(c, x, y, ang, size, col) {
  c.save(); c.translate(x, y); c.rotate(ang); c.fillStyle = col; c.beginPath(); c.moveTo(0, 0); c.lineTo(-size, -size * .58); c.lineTo(-size * .72, 0); c.lineTo(-size, size * .58); c.closePath(); c.fill(); c.restore();
}
// speed(c, x, y, len, col, a = 1, n = 3, gap = 9): speed lines trailing to the left of x, y (len < 0: to the right).
function speed(c, x, y, len, col, a = 1, n = 3, gap = 9) {
  if (a <= 0) return;
  c.save(); c.globalAlpha *= a; c.strokeStyle = col; c.lineWidth = 3.5; c.lineCap = 'butt'; c.beginPath();
  for (let i = 0; i < n; i++) { const k = 1 - .28 * Math.abs(i - (n - 1) / 2), yy = y + (i - (n - 1) / 2) * gap; c.moveTo(x, yy); c.lineTo(x - len * k, yy); }
  c.stroke(); c.restore();
}
// chip(c, x, y, w, h, o = {fill, edge}): a small flat label ground, centred on x, y.
function chip(c, x, y, w, h, o = {}) {
  c.save(); c.fillStyle = o.fill || P.paperHi; c.fillRect(x - w / 2, y - h / 2, w, h);
  if (o.edge !== false) { c.strokeStyle = o.edge || P.gridBold; c.lineWidth = 1.5; c.strokeRect(x - w / 2, y - h / 2, w, h); }
  c.restore();
}
// disc(c, x, y, r, col): a solid dot.   ring(c, x, y, r, col, lw): a circle.
function disc(c, x, y, r, col) { if (r <= 0) return; c.save(); c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); c.restore(); }
function ring(c, x, y, r, col, lw = 3) { if (r <= 0) return; c.save(); c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke(); c.restore(); }
// pctTicks(c, sx, base, w, a, o = {step = 1, night}): percent ticks under a baseline (−4% … +4%), sx px per percent.
function pctTicks(c, sx, base, w, a, o = {}) {
  const step = o.step || 1, col = tone('ink', o.night);
  for (let k = -Math.floor((w / 2 - 24) / sx / step); k * step * sx < w / 2 - 24; k++) { const v = k * step; vrule(c, v * sx, base, base + 8, { col, lw: 2 }); mono(c, (v < 0 ? '−' : v > 0 ? '+' : '') + Math.abs(v) + '%', v * sx, base + 28, { size: o.size || 22, w: 500, align: 'center', col, a }); }
}
// npd(z): the normal density at z.
function npd(z) { return Math.exp(-z * z / 2) / 2.5066283; }

// slabs(c, th, o = {clip: [x0, y0, x1, y1]}): solid rectangles of a chart (bars, tiles, day marks). B = slabs(c, 8), then
// B.rect(x, y, w, h, col) for each. On the flat page they are filled rectangles; in Ledger's world they are blocks of card
// th thick lying on the page, opaque as c.globalAlpha is when slabs is called. above(c): the context for ink that lies over them.
function slabs(c, th = 8, o = {}) {
  if (typeof ldSlabs === 'function' && ldMine(c)) return ldSlabs(c, th, o);
  return { rect(x, y, w, h, col) { if (w <= 0 || h <= 0) return; c.fillStyle = col; c.fillRect(x, y, w, h); } };
}
function above(c) { return typeof ldAbove === 'function' ? ldAbove(c) : c; }
