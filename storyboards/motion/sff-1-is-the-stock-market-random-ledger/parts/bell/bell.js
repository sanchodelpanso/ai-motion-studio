// The model: the bell with its sigma drops and its two bands.
function _band(c, y, half, hgt, col, text, p, labelCol) {
  if (p <= 0) return; const e = eout(p), x1 = half * e;
  c.save(); c.fillStyle = col; c.fillRect(-x1, y - hgt / 2, 2 * x1, hgt);
  c.strokeStyle = col; c.lineWidth = 3.5; c.beginPath(); c.moveTo(-x1, y - hgt * .95); c.lineTo(-x1, y + hgt * .95); c.moveTo(x1, y - hgt * .95); c.lineTo(x1, y + hgt * .95); c.stroke(); c.restore();
  if (p > .55) { const a = clamp((p - .55) / .3), fs = 46, tw = textW(c, text, SERIF(fs, 900)) + 26; chip(c, 0, y + hgt / 2 + fs * .62, tw, fs * 1.12, { fill: alpha(P.paperHi, .92 * a), edge: false }); serif(c, text, 0, y + hgt / 2 + fs * .64, { size: fs, align: 'center', col: labelCol, a }); }
}
function draw(c, p, ch, x) {
  const a = clamp(chv(ch.in, 1)); if (a <= 0) return;
  const wd = Math.max(.3, chv(ch.wide, 1)), w = p.w || 640, h = p.h || 360, span = p.span || 3.3, sx = w / 2 / span * wd, base = h / 2 - 44, top = -h / 2 + 12, H0 = base - top, night = p.night === 'yes';
  const col = tone(p.tone || 'cobalt', night), d = clamp(chv(ch.draw, 1)), f = clamp(chv(ch.fill, 1)), sg = clamp(chv(ch.sig, 1)), pts = bellPts(0, base, sx, H0 * Math.min(1.05, 1 / wd), (-span + .12) / wd, (span - .12) / wd);
  hrule(c, -w / 2 + 16, w / 2 - 16, base, { col: tone('ink', night), lw: 2.5, p: eout(a) });
  c.save(); c.translate(chv(ch.shift, 0) * sx / wd, 0);
  if (f > 0 && d > 0) {
    c.save(); c.beginPath(); c.rect(-w / 2, top - 10, w * d, H0 + 10); c.clip();
    c.beginPath(); c.moveTo(pts[0][0], base); for (const q of pts) c.lineTo(q[0], q[1]); c.lineTo(pts[pts.length - 1][0], base); c.closePath();
    c.fillStyle = alpha(col, TUNE.fill * f * a); c.fill(); c.restore();
  }
  const ns = Math.round(chv(p.sigmas, 2));
  for (let k = -ns; k <= ns; k++) {
    const q = seq(sg * a, Math.abs(k), ns + 1, .6);
    if (q > 0) vrule(c, k * sx, top - 6, base, { col: tone('ink', night), lw: 2, dash: [9, 7], p: eout(q) });
    if (p.ticks !== 'none') mono(c, k === 0 ? 'μ' : (k < 0 ? '−' : '+') + Math.abs(k) + 'σ', k * sx, base + 28, { size: 26, w: 500, align: 'center', col: tone('ink', night), a: q });
  }
  _band(c, base - H0 * .56, sx, 22, P.cobalt, '68%', clamp(chv(ch.b68, 0)), tone('ink', night));
  _band(c, base - H0 * .15, 2 * sx, 22, P.crimson, '95%', clamp(chv(ch.b95, 0)), tone('ink', night));
  strokeOn(c, pts, d, { col, lw: TUNE.curve });
  c.restore();
}

// ink: its drawing is printed on the page of Ledger's world (scripts/ledger/world3d.js)
function build(p, x) { return ldStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { ldPlay(o, p, ch, x); }
