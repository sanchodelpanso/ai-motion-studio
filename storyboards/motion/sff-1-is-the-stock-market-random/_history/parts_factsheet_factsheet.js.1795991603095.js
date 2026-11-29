const _fsD0 = (() => { let best = 0, bv = 1e9; for (let s = 0; s + 100 < 2400; s += 5) { let v = 0; for (let d = s; d < s + 100; d++) v += RET[d] * RET[d]; const g = Math.abs(Math.sqrt(v / 100) - SIG); if (g < bv) { bv = g; best = s; } } return best; })();
// An unbranded fund's fact sheet: the volatility line stamped 15.8%, ≈ 1.0% a day, a blank dashed WORST DROP, and the blind-spot stamp. Drawn about its centre (scale the node to shrink it).
function draw(c, p, ch, x) {
  const a = eout(clamp(ch.in || 0)), bs = clamp(ch.box || 0), gn = eio(clamp(ch.gone || 0));
  // the blank WORST DROP box staying behind as the sheet fades: drawn over everything while box is on
  const stay = () => { if (bs > 0) { c.save(); c.globalAlpha *= bs; c.setLineDash([6, 5]); c.strokeStyle = mixc(P.ink, P.ivory, clamp(ch.boxK || 0)); c.lineWidth = 3.2; c.strokeRect(140, 78, 200, 60); c.restore(); } };
  if (a <= 0 || gn >= 1) { stay(); return; }
  const ink = P.ink, mut = P.muted, cr = P.crimson, w = 760, h = 580, L = -w / 2 + 40, R = w / 2 - 40;
  c.save(); c.globalAlpha *= clamp(a * 1.5) * (1 - gn); c.translate((1 - a) * 120, 0);
  slip(c, 0, 0, w, h, {});
  caps(c, 'Global Equity Fund', L, -h / 2 + 56, { size: 30, col: ink, track: 3, w: 800 });
  caps(c, 'Fact sheet', L, -h / 2 + 92, { size: 18, col: mut, track: 2.5, w: 700 });
  rule(c, L, -h / 2 + 120, R, -h / 2 + 120, { col: P.slipEdge, lw: 1.4 });
  // the volatility line
  const v = clamp(ch.vol || 0), yv = -66;
  caps(c, 'Volatility (annualized)', L, yv, { size: 26, col: mixc(P.faint, ink, v), track: 2, w: 700 });
  const st = clamp(ch.stamp || 0);
  const sgm = eout(clamp(ch.sigma || 0)) * (1 - clamp(st * 3));
  if (sgm > 0) num(c, 'σ', R, yv - 4, { size: 96, col: P.cobalt, align: 'right', w: 600, a: sgm });
  if (st > 0) { const sc = lerp(1.5, 1, eout(st)); c.save(); c.translate(R, yv); c.scale(sc, sc); num(c, '15.8%', 0, 0, { size: 80, col: P.cobalt, align: 'right', w: 600, a: clamp(st * 3) }); c.restore(); }
  num(c, '≈ 1.0% a day', R, yv + 62, { size: 28, col: P.cobalt, align: 'right', a: eout(clamp(ch.day || 0)) * (.7 + .3 * clamp(ch.dayInk || 0)) });
  num(c, 'σ, scaled to a year', L, yv + 44, { size: 24, col: P.cobalt, align: 'left', a: eout(clamp(ch.sig || 0)) });
  rule(c, L, 40, R, 40, { col: P.slipEdge, lw: 1 });
  // the worst drop: blank
  const yw = 108, wo = eout(clamp(ch.worst || 0));
  caps(c, 'Worst drop', L, yw, { size: 26, col: mixc(P.faint, ink, wo), track: 2, w: 700 });
  if (!(ch.box > 0)) { c.save(); c.setLineDash([6, 5]); c.strokeStyle = mixc(P.faint, p.worstInk ? ink : cr, wo); c.lineWidth = 1.6 + (p.worstInk ? 1.6 : 1) * wo; c.strokeRect(R - 200, yw - 30, 200, 60); c.restore(); }
  num(c, '—', R - 100, yw, { size: 30, col: P.faint, align: 'center' });
  // how rough an ordinary day is: 100 ordinary days of the Dow inside a cobalt ±1% band
  const ro = eout(clamp(ch.rough || 0));
  if (ro > 0) {
    const zy = 222, sx = 600 / 100, ry = 18;
    c.save(); c.globalAlpha *= ro; c.fillStyle = P.cobaltPale; c.globalAlpha *= .7; c.fillRect(-300, zy - ry, 600, ry * 2); c.globalAlpha /= .7;
    c.strokeStyle = P.stoneDark; c.lineWidth = 2.4; c.beginPath(); for (let d = 0; d < 100 * ro; d++) { const v = RET[_fsD0 + d], xx = -300 + (d + .5) * sx; c.moveTo(xx, zy); c.lineTo(xx, zy - v * ry); } c.stroke();
    rule(c, -300, zy, 300, zy, { col: P.muted, lw: 1 }); c.restore();
    caps(c, 'An ordinary day ≈ ±1%', -300, 172, { size: 16, col: P.cobalt, track: 2.5, w: 700, a: ro });
    caps(c, '100 days', 300, 172, { size: 14, col: mut, align: 'right', track: 2, a: ro });
  }
  // the blind spot
  const bl = clamp(ch.blind || 0);
  if (bl > 0) { const sc = lerp(1.4, 1, eout(bl)); c.save(); c.translate(0, 212); c.rotate(-.03); c.scale(sc, sc); c.globalAlpha *= clamp(bl * 3); c.strokeStyle = cr; c.lineWidth = 2.4; c.strokeRect(-310, -36, 620, 72); caps(c, 'Blind spot: assumes the bell', 0, 0, { size: 28, col: cr, align: 'center', track: 3, w: 800 }); c.restore(); }
  c.restore();
  stay();
}
