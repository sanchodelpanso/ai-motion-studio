// 19 October 1987 on the Dow's own ruler: the axis carried far left at the same scale, and the pin.
function draw(c, p, ch, x) {
  const out = 1 - eio(clamp(ch.out || 0)); if (out <= 0) return;
  const z = p.zero || 1210, px = p.px || 39.9, by = p.base || 700, X = v => z + v * px, k = clamp(ch.k == null ? 1 : ch.k);
  const ink = role('ink', k), mut = role('muted', k), cob = role('cobalt', k), cr = role('crimson', k), dm = 1 - .65 * eio(clamp(ch.dim || 0));
  c.save(); c.globalAlpha *= out;
  const ax = eio(clamp(ch.axis || 0));
  if (ax > 0) {
    c.save(); c.globalAlpha *= dm;
    const xl = lerp(X(-5.5), X(-25), ax), xr = p.under ? X(5.5) : X(-5.5);
    rule(c, xr, by, xl, by, { col: mut, lw: 1.4 });
    for (const v of p.under ? [0, -5, -10, -15, -20, -25] : [-10, -15, -20, -25]) if (X(v) >= xl - 1) { rule(c, X(v), by, X(v), by + 7, { col: mut, lw: 1.2 }); num(c, v === 0 ? '0%' : sgn(v, 0), X(v), by + 24, { size: 17, col: mut, align: 'center' }); }
    c.restore();
  }
  const st = clamp(ch.sticks || 0);
  if (st > 0) { c.save(); c.globalAlpha *= dm; for (let i = 1; i <= 5; i++) { const a = clamp(st * 5 - (i - 1)); if (a <= 0) break; const v = MU - i * 5 * SIG; rule(c, X(v), by + 34, X(v), by + 44, { col: cob, lw: 2, p: a }); num(c, '−' + i * 5 + 'σ', X(v), by + 60, { size: 17, col: cob, align: 'center', a }); } c.restore(); }
  const fv = eout(clamp(ch.five || 0));
  if (fv > 0) { const xf = X(MU - 5 * SIG), top = by - 270; c.save(); c.globalAlpha *= fv * dm; c.setLineDash([6, 5]); rule(c, xf, by, xf, top, { col: cob, lw: 2 }); c.restore(); num(c, '5σ', xf, top - 24, { size: 32, col: cob, align: 'center', w: 600, a: fv * dm }); }
  const dt = clamp(ch.dot || 0), pn = eout(clamp(ch.pin || 0)), xp = X(CRASH);
  if (dt > 0 || pn > 0) {
    c.save(); c.globalAlpha *= lerp(1, .75, eio(clamp(ch.dim || 0)));
    if (pn > 0) { c.strokeStyle = cr; c.lineWidth = 4; c.beginPath(); c.moveTo(xp, by); c.lineTo(xp, by - 230 * pn); c.stroke(); }
    dot(c, xp, by - 230 * pn, 8 + 3 * pn, { fill: cr, shadow: false, a: Math.max(dt, pn) });
    c.restore();
    const lx = xp + 26, ly = by - 230;
    if (pn > 0) { c.save(); c.globalAlpha *= pn; c.strokeStyle = cr; c.lineWidth = 1.4; c.strokeRect(lx - .5, ly - 22.5, 196, 40); c.restore(); caps(c, '19 Oct 1987', lx + 16, ly - 2, { size: 20, col: cr, track: 3.5, w: 700, a: pn }); }
    num(c, '1 day · −22.6%', lx, ly + 54, { size: 40, col: cr, align: 'left', w: 500, a: clamp(ch.fig || 0) * dm });
    num(c, p.sigText || 'more than 20σ  (24.6σ)', lx, ly + 102, { size: 30, col: ink, align: 'left', a: clamp(ch.sig || 0) * dm });
  }
  const vd = eio(clamp(ch.verdict || 0));
  if (vd > 0) {
    const y = 800, x0 = X(MU), x1 = lerp(x0, xp, vd);
    rule(c, x0, y - 9, x0, y + 9, { col: ink, lw: 1.4 }); rule(c, x0, y, x1, y, { col: ink, lw: 1.4 });
    if (vd > .98) rule(c, xp, y - 9, xp, y + 9, { col: ink, lw: 1.4 });
    num(c, '24.6σ from the average', (x0 + xp) / 2, y + 26, { size: 20, col: ink, align: 'center', a: clamp(vd * 3 - 2) });
  }
  const wd = clamp(ch.word || 0);
  if (wd > 0) { caps(c, 'The model:', 800, 236, { size: 22, col: mut, align: 'center', track: 4, w: 700, a: wd }); serif(c, 'impossible', 800, 300, { size: 72, col: ink, align: 'center', w: 700, a: wd }); }
  c.restore();
}
