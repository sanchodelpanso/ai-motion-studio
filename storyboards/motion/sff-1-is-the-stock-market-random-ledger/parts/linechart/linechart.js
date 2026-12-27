// A data line drawn on over faint rules.
function _series(kind, seed, n) {
  const v = [];
  if (kind === 'calm') { for (let i = 0; i < n; i++) v.push(Math.sin(i / (n - 1) * Math.PI * 8) * .5); return v; }
  if (kind === 'storm') { for (let i = 0; i < n; i++) { const env = .35 + Math.sin(i / (n - 1) * Math.PI) * 1.1; v.push((i % 2 ? 1 : -1) * env * (.45 + hash(seed, i) * 1.1)); } return v; }
  const w = walk(seed, n, 1, kind === 'trend' ? .55 : 0);
  if (kind === 'crash') { const k = Math.floor(n * .42); for (let i = k; i < n; i++) w[i] = w[k - 1] - (i - k + 1) * 1.3 + (i % 2 ? 1 : -1) * (1.2 + hash(seed + 3, i) * 2.4); }
  return w;
}
function draw(c, p, ch, x) {
  const a = clamp(chv(ch.in, 1)); if (a <= 0) return;
  const w = p.w || 640, h = p.h || 420, x0 = -w / 2, y0 = -h / 2, n = Math.max(8, Math.round(p.n || 44)), night = p.night === 'yes', kind = p.kind || 'walk';
  const d = clamp(chv(ch.draw, 1)), col = tone(p.tone || 'crimson', night), rules = Math.round(chv(p.rules, 6));
  c.save(); c.globalAlpha *= clamp(a * 2);
  for (let i = 0; i < rules; i++) hrule(c, x0, x0 + w, y0 + h * (i + .5) / rules, { col: tone('faint', night), lw: 1.5, p: eout(seq(a, i, rules, .5)) });
  if (p.axis !== 'no') { vrule(c, x0, y0, y0 + h, { col: tone('ink', night), p: eout(a) }); if (!(p.series && SERIES[p.series])) hrule(c, x0, x0 + w, y0 + h * (kind === 'trend' || !rules ? .98 : (Math.round(.62 * rules - .5) + .5) / rules), { col: tone('ink', night), p: eout(a) }); }
  c.restore();
  if (d <= 0 && !(p.series && SERIES[p.series])) return;
  if (kind === 'calmstorm') {
    const k = Math.round(n * .55), calm = _series('calm', p.seed || 3, k), storm = _series('storm', p.seed || 3, n - k + 1), mid = y0 + h * .5, xs = i => x0 + w * i / (n - 1);
    const top = Math.max(...storm.map(Math.abs)) || 1, A = calm.map((v, i) => [xs(i), mid - v * h * .14]), B = storm.map((v, i) => [xs(k - 1 + i), i === 0 ? A[k - 1][1] : mid - v / top * h * .46]), cut = (k - 1) / (n - 1);
    strokeOn(c, A, clamp(d / cut), { col: tone('cobalt', night), lw: TUNE.line });
    if (d > cut) strokeOn(c, B, (d - cut) / (1 - cut), { col: tone('crimson', night), lw: TUNE.line });
    return;
  }
  const named = p.series && SERIES[p.series], vals = named || _series(kind, p.seed || 3, n), fit = { pad: .06 };
  if (p.lo !== undefined && p.hi !== undefined && p.hi > p.lo) { fit.lo = p.lo; fit.hi = p.hi; }
  const pts = fitPts(vals, x0, y0, w, h, fit), tn = clamp(chv(ch.turn, 0));
  if (named && p.axis !== 'no') hrule(c, x0, x0 + w, pts[0][1], { col: tone('ink', night), lw: 1.5, dash: [8, 7], p: eout(a) });
  if (d <= 0) return;
  const tip = strokeOn(c, pts, d, { col: tn > 0 && p.tone2 ? mixc(col, tone(p.tone2, night), tn) : col, lw: (p.lw || TUNE.line) * (1 + .25 * tn), join: 'miter' });
  if (kind === 'crash') { if (d > .97) { const q = pts[pts.length - 2], z = pts[pts.length - 1]; arrowHead(c, z[0] + 6, z[1] + 10, Math.atan2(z[1] - q[1], z[0] - q[0]), 30, col); } }
  else if (p.dot !== 'no') disc(c, tip[0], tip[1], 7, col);
}

// ink: its drawing is printed on the page of Ledger's world (scripts/ledger/world3d.js)
function build(p, x) { return ldStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { ldPlay(o, p, ch, x); }
