const _fsD0 = (() => { let best = 0, bv = 1e9; for (let s = 0; s + 100 < 2400; s += 5) { let v = 0; for (let d = s; d < s + 100; d++) v += RET[d] * RET[d]; const g = Math.abs(Math.sqrt(v / 100) - SIG); if (g < bv) { bv = g; best = s; } } return best; })();
// The series' fund fact sheet in episode 1: seven rows, six of them still blank. This episode's row is the first: sigma
// in its figure's place, then 15.8% stamped in, "sigma, scaled to a year · about 1.0% a day" under its label; a small
// card beside the sheet shows how rough an ordinary day is; the rubber stamp leaves the row's blind spot; the blank of
// WORST DROP firms up, and stays behind when the sheet goes. Drawn about its centre.
const _fsW = 470;
function draw(c, p, ch, x) {
  const a = eout(clamp(ch.in || 0)), bs = clamp(ch.box || 0), gn = eio(clamp(ch.gone || 0)), w = p.w || _fsW;
  const bl = clamp(ch.blind || 0), struck = bl >= .3, wo = eout(clamp(ch.worst || 0));
  // where the rows are (the helper says, without drawing), for the box that stays behind
  const g0 = factSheet(c, 0, 0, w, { a: 0 }), u = g0[0].u, r5 = g0[5], bx = r5.r - 78 * u, by = r5.y1 - 12 * u;
  // the box stays, and its name with it (the sheet's own label hands over to this one as the sheet goes)
  const stay = () => { if (bs > 0) { const kk = clamp(ch.boxK || 0); c.save(); c.globalAlpha *= bs; c.setLineDash([5 * u, 4 * u]); c.strokeStyle = mixc(P.ink, P.ivory, kk); c.lineWidth = 2.8 * Math.max(1, u * .8); c.strokeRect(bx, by, 78 * u, 24 * u); c.restore(); caps(c, FACT_ROWS[5][0], r5.l, r5.y1, { size: 11.5 * u, col: mixc(P.ink, P.ivory, kk), track: 1.5 * u, w: 700, a: bs * (a <= 0 ? 1 : gn) }); } };
  if (a <= 0 || gn >= 1) { stay(); return; }
  c.save(); c.globalAlpha *= clamp(a * 1.5) * (1 - gn); c.translate((1 - a) * 120, 0);
  const at = factSheet(c, 0, 0, w, { filled: 0, own: { 0: true }, marked: struck ? 1 : 0, markP: clamp((bl - .3) / .12), firm: [5, p.worstInk ? wo : wo * .6] }), r0 = at[0];
  // this episode's row: sigma, then the figure stamped in
  const st = clamp(ch.stamp || 0), sgm = eout(clamp(ch.sigma || 0)) * (1 - clamp(st * 3)), v = clamp(ch.vol || 0);
  caps(c, FACT_ROWS[0][0], r0.l, r0.y1, { size: 11.5 * u, col: mixc(P.muted, P.ink, v), track: 1.5 * u, w: 700 });
  if (sgm > 0) sym(c, 'σ', r0.r, r0.y1 + 9 * u, { size: 34 * u, col: P.cobalt, align: 'right', a: sgm });
  if (st > 0) { const sc = lerp(1.5, 1, eout(st)); c.save(); c.translate(r0.r, r0.y1); c.scale(sc, sc); num(c, '15.8%', 0, 0, { size: 24 * u, col: P.cobalt, align: 'right', w: 700, a: clamp(st * 3) }); c.restore(); }
  const sg = eout(clamp(ch.sig || 0)), dy = eout(clamp(ch.day || 0)) * (.7 + .3 * clamp(ch.dayInk || 0)), mk = struck ? 1 - clamp((bl - .3) / .1) : 1;
  num(c, 'σ, scaled to a year', r0.l, r0.y + 15 * u, { size: 10.5 * u, col: P.cobalt, align: 'left', a: sg });
  // "about 1.0% a day" stands under the figure until the stamp leaves the blind spot there
  num(c, '≈ 1.0% a day', r0.r, r0.y + 15 * u, { size: 11.5 * u, col: P.cobalt, align: 'right', a: dy * mk });
  // how rough an ordinary day is: 100 ordinary days of the Dow inside a cobalt ±1% band, on a card beside the sheet
  const ro = eout(clamp(ch.rough || 0));
  if (ro > 0) {
    const cw = 250 * u, chh = 150 * u, cx = -w / 2 - 36 * u - cw / 2, cy = r0.y + 30 * u, sx = (cw - 44 * u) / 100, ry = 20 * u, zy = cy + 6 * u, x0 = cx - cw / 2 + 22 * u;
    c.save(); c.globalAlpha *= ro; c.translate(-(1 - ro) * 30, 0);
    c.strokeStyle = P.cobalt; c.lineWidth = 1.2; c.beginPath(); c.moveTo(cx + cw / 2, r0.y1); c.lineTo(r0.l - 8 * u, r0.y1); c.stroke();
    card(c, cx, cy, cw, chh, { lift: 1 });
    caps(c, 'An ordinary day ≈ ±1%', x0, cy - chh / 2 + 24 * u, { size: 10.5 * u, col: P.cobalt, track: 1.8 * u, w: 700 });
    caps(c, '100 days', cx + cw / 2 - 22 * u, cy + chh / 2 - 15 * u, { size: 9 * u, col: P.muted, align: 'right', track: 1.5 * u });
    c.fillStyle = P.cobaltPale; c.globalAlpha *= .7; c.fillRect(x0, zy - ry, cw - 44 * u, ry * 2); c.globalAlpha /= .7;
    c.strokeStyle = P.stoneDark; c.lineWidth = 2; c.beginPath(); for (let d = 0; d < 100 * ro; d++) { const vv = RET[_fsD0 + d], xx = x0 + (d + .5) * sx; c.moveTo(xx, zy); c.lineTo(xx, zy - vv * ry); } c.stroke();
    rule(c, x0, zy, x0 + cw - 44 * u, zy, { col: P.muted, lw: 1 });
    c.restore();
  }
  // the rubber stamp on this row's right half: it strikes at blind .3 and leaves the blind spot under the figure
  stampStrike(c, r0.sx, r0.sy, bl, { sc: u * .95 });
  c.restore();
  stay();
}
