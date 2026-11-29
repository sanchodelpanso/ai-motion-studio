// ── Charts (Statistics for Finance toolkit): flat, razor-sharp 2D, every episode draws them with these ──
// A chart sits straight on the page. `k` in the options is the ground (0 alabaster … 1 obsidian); colours come from
// role(name, k). `p` is how much of a mark is drawn on (0–1). Numbers go through num() (tabular mono); a sigma or a mu
// through sym() (caps() would turn them into capitals).

// plotBox(c, x, y, w, h, o = {title, nx = 5, ny = 4, k = 0, a = 1, frame = true}): a small chart's hairline frame from
// its top-left corner, a faint grid inside, its name in tiny tracked caps at the top-left (COIN, MARKET).
function plotBox(c, x, y, w, h, o = {}) {
  const { title = '', nx = 5, ny = 4, k = 0, a = 1, frame = true } = o;
  if (a <= 0) return;
  c.save(); c.globalAlpha *= a;
  c.strokeStyle = role('rule', k); c.lineWidth = 1; c.globalAlpha *= .55; c.beginPath();
  for (let i = 1; i < nx; i++) { const gx = Math.round(x + w * i / nx) + .5; c.moveTo(gx, y); c.lineTo(gx, y + h); }
  for (let i = 1; i < ny; i++) { const gy = Math.round(y + h * i / ny) + .5; c.moveTo(x, gy); c.lineTo(x + w, gy); }
  c.stroke(); c.globalAlpha /= .55;
  if (frame) { c.strokeStyle = k > .5 ? P.ivoryDim : P.stone; c.lineWidth = 1; c.strokeRect(Math.round(x) + .5, Math.round(y) + .5, Math.round(w), Math.round(h)); }
  if (title) caps(c, title, x + 10, y + 16, { size: 11, col: role('muted', k), track: 2.4 });
  c.restore();
}
// linePath(c, pts, o = {col, lw = 3, p = 1, a = 1, shadow = 0, dash}): a line through [[x, y], …], drawn on to p. shadow:
// the line as a stroke of paint lying on the page, its soft shade just under it to the lower right (0–1; for a hero line).
function linePath(c, pts, o = {}) {
  const { col = P.ink, lw = 3, p = 1, a = 1, shadow = 0, dash = null } = o;
  if (a <= 0 || p <= 0 || pts.length < 2) return null;
  const f = clamp(p) * (pts.length - 1), n = Math.floor(f), t = f - n;
  c.save(); c.globalAlpha *= a; c.lineJoin = 'round'; c.lineCap = 'round'; if (dash) c.setLineDash(dash);
  const trace = () => { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i <= n; i++) c.lineTo(pts[i][0], pts[i][1]); if (n < pts.length - 1) c.lineTo(lerp(pts[n][0], pts[n + 1][0], t), lerp(pts[n][1], pts[n + 1][1], t)); };
  if (shadow > 0) { c.save(); c.globalAlpha *= .3 * shadow; c.translate(lw * .32, lw * .42); c.strokeStyle = 'rgb(52,44,34)'; c.lineWidth = lw; c.filter = 'blur(' + Math.max(1, lw * .28).toFixed(1) + 'px)'; trace(); c.stroke(); c.restore(); }
  c.strokeStyle = col; c.lineWidth = lw; trace(); c.stroke(); c.restore();
  return n < pts.length - 1 ? [lerp(pts[n][0], pts[n + 1][0], t), lerp(pts[n][1], pts[n + 1][1], t)] : pts[pts.length - 1];
}
// seriesPts(vals, x, y, w, h, lo, hi): values laid across a box from its top-left corner (lo at the bottom, hi at the top).
function seriesPts(vals, x, y, w, h, lo, hi) { return vals.map((v, i) => [x + w * i / (vals.length - 1), y + h - h * (v - lo) / (hi - lo)]); }
// axisX(c, x0, x1, y, ticks, o = {k, a, size = 15, col, tick = 6, line = true}): a baseline with ticks [{x, label, sym}]
// (x in px; sym true sets the label as maths, sigma and mu in italics).
function axisX(c, x0, x1, y, ticks = [], o = {}) {
  const { k = 0, a = 1, size = 15, tick = 6, line = true } = o, col = o.col || role('soft', k);
  if (a <= 0) return;
  c.save(); c.globalAlpha *= a; c.strokeStyle = col; c.lineWidth = 1.5; c.beginPath();
  if (line) { c.moveTo(x0, Math.round(y) + .5); c.lineTo(x1, Math.round(y) + .5); }
  for (const t of ticks) { c.moveTo(Math.round(t.x) + .5, y); c.lineTo(Math.round(t.x) + .5, y + tick); }
  c.stroke();
  for (const t of ticks) if (t.label !== undefined) { if (t.sym) sym(c, t.label, t.x, y + tick + size * 1.05, { size: size * 1.25, col: t.col || col, align: 'center' }); else num(c, t.label, t.x, y + tick + size * .95, { size, col: t.col || col, align: 'center' }); }
  c.restore();
}
// axisY(c, x, y0, y1, ticks, o): the same up the left side; ticks [{y, label}], labels right-aligned beside them.
function axisY(c, x, y0, y1, ticks = [], o = {}) {
  const { k = 0, a = 1, size = 14, tick = 6, line = true } = o, col = o.col || role('soft', k);
  if (a <= 0) return;
  c.save(); c.globalAlpha *= a; c.strokeStyle = col; c.lineWidth = 1.5; c.beginPath();
  if (line) { c.moveTo(Math.round(x) + .5, y0); c.lineTo(Math.round(x) + .5, y1); }
  for (const t of ticks) { c.moveTo(x - tick, Math.round(t.y) + .5); c.lineTo(x, Math.round(t.y) + .5); }
  c.stroke();
  for (const t of ticks) if (t.label !== undefined) num(c, t.label, x - tick - 6, t.y, { size, col: t.col || col, align: 'right' });
  c.restore();
}
// bellPts(cx, base, unit, peak, o = {from = -4, to = 4, n = 96}): the bell's points: centre cx, one sigma = `unit` px,
// its top `peak` px above `base`.
function bellPts(cx, base, unit, peak, o = {}) {
  const { from = -4, to = 4, n = 96 } = o, out = [];
  for (let i = 0; i <= n; i++) { const z = from + (to - from) * i / n; out.push([cx + z * unit, base - peak * Math.exp(-z * z / 2)]); }
  return out;
}
// bell(c, cx, base, unit, peak, o = {k, p = 1, lw = 3, a = 1, band, bandA = .16, from, to}): the model's curve in cobalt,
// drawn on from the left; band [z0, z1] tints the area between two sigmas (the one-sigma band).
function bell(c, cx, base, unit, peak, o = {}) {
  const { k = 0, p = 1, lw = 3, a = 1, band = null, bandA = .16 } = o, col = o.col || role('cobalt', k);
  if (a <= 0) return;
  if (band) {
    const b = bellPts(cx, base, unit, peak, { from: band[0], to: band[1], n: 48 });
    c.save(); c.globalAlpha *= a * bandA * clamp(p * 1.5 - .5); c.fillStyle = col; c.beginPath(); c.moveTo(b[0][0], base); for (const q of b) c.lineTo(q[0], q[1]); c.lineTo(b[b.length - 1][0], base); c.closePath(); c.fill(); c.restore();
  }
  linePath(c, bellPts(cx, base, unit, peak, o), { col, lw, p, a });
}
// sigmaRuler(c, cx, y, unit, o = {from = -3, to = 3, k, a, size = 17, mu = true}): the row of sigma ticks under a chart:
// −3σ … μ … +3σ in cobalt maths, one sigma = `unit` px.
function sigmaRuler(c, cx, y, unit, o = {}) {
  const { from = -3, to = 3, k = 0, a = 1, size = 17, mu = true, p = 1 } = o, col = role('cobalt', k), ticks = [];
  for (let z = from; z <= to; z++) { if ((z - from) / Math.max(1, to - from) > p) break; ticks.push({ x: cx + z * unit, label: z === 0 ? (mu ? 'μ' : '0') : (z < 0 ? '−' : '+') + Math.abs(z) + 'σ', sym: true, col }); }
  axisX(c, cx + from * unit, cx + lerp(from, to, clamp(p)) * unit, y, ticks, { k, a, size, col });
}
// bars(c, x0, base, bw, hs, o = {col, gap = 1, a = 1, p = 1, tone}): flat histogram blocks, bar i from x0 + i bw,
// hs its heights in px; tone(i) may give a bar its own colour (a crimson tail bin).
function bars(c, x0, base, bw, hs, o = {}) {
  const { col = P.stone, gap = 1, a = 1, p = 1, tone = null } = o;
  if (a <= 0) return;
  c.save(); c.globalAlpha *= a;
  hs.forEach((h, i) => { if (h <= 0) return; c.fillStyle = (tone && tone(i)) || col; const hh = h * clamp(p); c.fillRect(x0 + i * bw + gap / 2, base - hh, bw - gap, hh); });
  c.restore();
}
// tailZone(c, x0, x1, y0, y1, o = {k, a, tint = .1, gap = 9}): the tail: clean 45 degree crimson hatching (3 px lines
// fixed to the ground) over a faint crimson tint.
function tailZone(c, x0, x1, y0, y1, o = {}) {
  const { k = 0, a = 1, tint = .1, gap = 9 } = o, col = role('crimson', k);
  if (a <= 0) return;
  c.save(); c.globalAlpha *= a;
  c.fillStyle = col; c.globalAlpha *= tint; c.fillRect(x0, y0, x1 - x0, y1 - y0); c.globalAlpha /= tint;
  c.beginPath(); c.rect(x0, y0, x1 - x0, y1 - y0); hatchFill(c, col, { gap, lw: 3, a: .55 });
  c.restore();
}
// areaSquare(c, x, y, s, o = {tone = 'cobalt', label, k, a, p = 1, down}): a squared distance as a real square of side s
// standing on the number line at x … x + s (growing up from the line as p goes 0 → 1): a pale wash, a printed
// halftone that thickens to the lower left, a hairline edge, and its area in the serif. down: it hangs under the line.
function areaSquare(c, x, y, s, o = {}) {
  const { tone = 'cobalt', label = '', k = 0, a = 1, p = 1, down = false } = o, col = tone === 'teal' ? '#2E7D6B' : role(tone, k);
  if (a <= 0 || p <= 0) return;
  const h = s * clamp(p);
  if (down) y += h;
  c.save(); c.globalAlpha *= a;
  c.save(); c.shadowColor = 'rgba(70,58,40,.22)'; c.shadowBlur = 16; c.shadowOffsetX = 9; c.shadowOffsetY = 10; c.fillStyle = mixc(col, k > .5 ? P.obsidian : P.paper, .8); c.fillRect(x, y - h, s, h); c.restore();
  c.save(); c.beginPath(); c.rect(x, y - h, s, h); c.clip(); c.fillStyle = col;
  const g = Math.max(7, s / 16);
  for (let j = 0; j * g < s + g; j++) for (let i = 0; i * g < s + g; i++) {
    const u = i * g / s, v = j * g / s, r = g * .46 * clamp(.18 + .95 * (1 - u) * (v) + .25 * (1 - u));
    c.globalAlpha = a * .8; c.beginPath(); c.arc(x + i * g + (j % 2) * g / 2, y - s + j * g, r, 0, Math.PI * 2); c.fill();
  }
  c.restore();
  c.strokeStyle = col; c.lineWidth = 1.5; c.strokeRect(x + .75, y - h + .75, s - 1.5, h - 1.5);
  if (label && p > .7) serif(c, label, x + s / 2, y - h / 2, { size: Math.max(22, s * .34), align: 'center', col: role('ink', k), a: clamp((p - .7) / .3) });
  c.restore();
}
// dimLine(c, x0, x1, y, label, o = {k, a, size = 13}): a drafting dimension |←  label  →| under a thing.
function dimLine(c, x0, x1, y, label, o = {}) {
  const { k = 0, a = 1, size = 13 } = o, col = role('soft', k);
  if (a <= 0) return;
  c.save(); c.globalAlpha *= a; c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 1;
  const tw = label ? textW(c, String(label), MONO(size)) + 14 : 0, m = (x0 + x1) / 2;
  c.beginPath(); c.moveTo(x0 + .5, y - 5); c.lineTo(x0 + .5, y + 5); c.moveTo(x1 - .5, y - 5); c.lineTo(x1 - .5, y + 5);
  c.moveTo(x0, y + .5); c.lineTo(m - tw / 2, y + .5); c.moveTo(m + tw / 2, y + .5); c.lineTo(x1, y + .5); c.stroke();
  for (const [x, d] of [[x0, 1], [x1, -1]]) { c.beginPath(); c.moveTo(x, y + .5); c.lineTo(x + 7 * d, y - 3); c.lineTo(x + 7 * d, y + 4); c.closePath(); c.fill(); }
  if (label) num(c, label, m, y + 1, { size, col, align: 'center' });
  c.restore();
}
// callout(c, x, y, tx, ty, o = {k, a, p = 1, col}): a hairline leader from a point (a small ring) to where its label sits.
function callout(c, x, y, tx, ty, o = {}) {
  const { k = 0, a = 1, p = 1 } = o, col = o.col || role('soft', k);
  if (a <= 0 || p <= 0) return;
  c.save(); c.globalAlpha *= a; c.strokeStyle = col; c.lineWidth = 1.2;
  c.beginPath(); c.arc(x, y, 3.5, 0, Math.PI * 2); c.stroke();
  const ex = lerp(x, tx, clamp(p)), ey = lerp(y, ty, clamp(p));
  c.beginPath(); c.moveTo(x, y); c.lineTo(ex, ey); c.stroke(); c.restore();
}
// eventTag(c, text, x, y, o = {tone = 'ink', k, a, p = 1, size = 20}): a typeset date slug, tracked caps in a hairline
// frame with square corners, centred, typed in letter by letter (19 OCT 1987).
function eventTag(c, text, x, y, o = {}) {
  const { tone = 'ink', k = 0, a = 1, p = 1, size = 20 } = o, col = role(tone, k);
  if (a <= 0) return;
  const t = String(text).toUpperCase(), n = Math.ceil(t.length * clamp(p));
  c.save(); c.font = SANS(size, 700); try { c.letterSpacing = (size * .16) + 'px'; } catch (e) {}
  const w = c.measureText(t).width + size * 1.5, h = size * 2.1; c.restore();
  c.save(); c.globalAlpha *= a; c.strokeStyle = col; c.lineWidth = 1.2; c.strokeRect(Math.round(x - w / 2) + .5, Math.round(y - h / 2) + .5, Math.round(w), Math.round(h));
  caps(c, t.slice(0, n), x - w / 2 + size * .75, y + 1, { size, col, w: 700, track: size * .16 });
  c.restore();
}
// bigFigure(c, text, x, y, o = {tone = 'crimson', k, size = 64, align, a, label, sub}): the one number of a beat in the
// heavy serif (−22.6%), with a tracked caps line over it (label) and under it (sub).
function bigFigure(c, text, x, y, o = {}) {
  const { tone = 'crimson', k = 0, size = 64, align = 'left', a = 1, label = '', sub = '' } = o;
  if (a <= 0) return;
  if (label) caps(c, label, x, y - size * .72, { size: Math.max(11, size * .2), col: role('soft', k), align, a, track: 2.5 });
  serif(c, text, x, y, { size, col: role(tone, k), align, a, w: 700 });
  if (sub) caps(c, sub, x, y + size * .68, { size: Math.max(10, size * .17), col: role(tone, k), align, a, track: 2.5 });
}
// sCurve(c, x0, y0, x1, y1, o = {p = 1, lw = 5, k, a, steep = 5.2}): the series' mark, one rising S from the lower left
// to its plateau at the upper right, in cobalt. Returns its points.
function sCurvePts(x0, y0, x1, y1, steep = 5.2, n = 80) { const out = []; for (let i = 0; i <= n; i++) { const u = i / n; out.push([lerp(x0, x1, u), lerp(y0, y1, 1 / (1 + Math.exp(-steep * (2 * u - 1))))]); } return out; }
function sCurve(c, x0, y0, x1, y1, o = {}) {
  const { p = 1, lw = 5, k = 0, a = 1, steep = 5.2 } = o, pts = sCurvePts(x0, y0, x1, y1, steep);
  linePath(c, pts, { col: role('cobalt', k), lw, p, a });
  return pts;
}
