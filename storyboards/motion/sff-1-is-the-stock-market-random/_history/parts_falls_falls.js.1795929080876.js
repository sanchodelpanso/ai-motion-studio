// Since 19 Oct 1987: the Dow's nine one-day falls of 7% or more, each a crimson bar to its own % scale, against the bell's 7% = 7.65σ.
const _FALLS = [['26 Oct 1987', 8.04], ['27 Oct 1997', 7.18], ['17 Sep 2001', 7.13], ['9 Oct 2008', 7.33], ['15 Oct 2008', 7.87], ['1 Dec 2008', 7.70], ['9 Mar 2020', 7.79], ['12 Mar 2020', 9.99], ['16 Mar 2020', 12.93]];
function draw(c, p, ch, x) {
  const a = eout(clamp(ch.in || 0)); if (a <= 0) return;
  const cx = 1120, cy = 455, w = 820, h = 650, L = cx - w / 2, T = cy - h / 2, X0 = L + 200, px = 38, bx = v => X0 + v * px;
  const ink = P.ink, mut = P.muted, cr = P.crimson, cob = P.cobalt;
  c.save(); c.globalAlpha *= clamp(a * 1.4); c.translate((1 - a) * 40, 0);
  slip(c, cx, cy, w, h, {});
  caps(c, 'Since 19 Oct 1987', L + 28, T + 36, { size: 15, col: mut, track: 2.5, w: 700 });
  caps(c, 'One-day falls of 7% or more', L + 28, T + 64, { size: 20, col: ink, track: 2.5, w: 700 });
  const cn = eout(clamp(ch.count || 0)); if (cn > 0) { num(c, '9', L + w - 112, T + 56, { size: 56, col: cr, align: 'right', w: 600, a: cn }); caps(c, 'times', L + w - 28, T + 60, { size: 18, col: cr, align: 'right', track: 2.5, w: 700, a: cn }); }
  // the scale
  const sy = T + 112;
  rule(c, bx(0), sy, bx(13.5), sy, { col: mut, lw: 1.2 });
  for (const v of [0, 5, 10]) { rule(c, bx(v), sy - 6, bx(v), sy, { col: mut, lw: 1.2 }); num(c, v === 0 ? '0' : '−' + v + '%', bx(v), sy - 18, { size: 15, col: mut, align: 'center' }); }
  caps(c, 'Fall in one day', L + 28, sy - 4, { size: 13, col: mut, track: 2 });
  // the 7% line, the model's mark
  const sv = eout(clamp(ch.seven || 0));
  if (sv > 0) { c.save(); c.setLineDash([6, 5]); rule(c, bx(7), sy + 4, bx(7), sy + 4 + (T + h - 74 - sy) * sv, { col: cob, lw: 2 }); c.restore(); }
  const sg = eout(clamp(ch.sig || 0));
  if (sg > 0) num(c, '7% = 7.65σ', bx(7) - 12, T + h - 66, { size: 20, col: cob, align: 'right', w: 600, a: sg });
  // the rows
  const rows = ch.rows || 0;
  _FALLS.forEach(([d, v], i) => {
    const ra = clamp(rows - i); if (ra <= 0) return; const y = sy + 34 + i * 44;
    caps(c, d, L + 28, y, { size: 16, col: ink, track: 1.5, w: 700, a: ra });
    c.save(); c.globalAlpha *= ra; c.fillStyle = cr; c.fillRect(bx(0), y - 10, (bx(v) - bx(0)) * eout(ra), 20); c.restore();
    num(c, '−' + v.toFixed(1) + '%', bx(v) + 10, y, { size: 18, col: cr, align: 'left', w: 600, a: clamp(ra * 2 - 1) });
  });
  const ft = eout(clamp(ch.foot || 0));
  if (ft > 0) { rule(c, bx(7), T + h - 70, bx(7), T + h - 46, { col: cob, lw: 1.4, p: ft }); caps(c, 'The bell: a 7% fall once in 1,500,000,000 years', bx(7), T + h - 28, { size: 16, col: cob, align: 'center', track: 2, w: 700, a: ft }); }
  c.restore();
}
