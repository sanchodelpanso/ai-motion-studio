// Since 19 Oct 1987: the Dow's nine one-day falls of 7% or more, each a crimson bar to its own % scale, against the bell's 7% = 7.65σ.
// With p.crash the slip is wide and centred: 19 Oct 1987 heads it on the same scale (channel crash); the bell's 7% first shows as a
// dashed bar with 7% = 7.65σ beside it, then gives way to the nine rows and becomes the dashed line they all cross; at the right a
// readout puts what the bell expects (once in 1,500,000,000 years) over what the Dow had (a large crimson 9), as in SC 07.
const _FALLS = [['26 Oct 1987', 8.04], ['27 Oct 1997', 7.18], ['17 Sep 2001', 7.13], ['9 Oct 2008', 7.33], ['15 Oct 2008', 7.87], ['1 Dec 2008', 7.70], ['9 Mar 2020', 7.79], ['12 Mar 2020', 9.99], ['16 Mar 2020', 12.93]];
function draw(c, p, ch, x) {
  const a = eout(clamp(ch.in || 0)); if (a <= 0) return;
  const cr0 = !!p.crash, cx = cr0 ? 800 : 1120, cy = 455, w = cr0 ? 1240 : 820, h = cr0 ? 690 : 650, L = cx - w / 2, T = cy - h / 2, X0 = L + 200, px = 38, bx = v => X0 + v * px;
  const ink = P.ink, mut = P.muted, cr = P.crimson, cob = P.cobalt;
  c.save(); c.globalAlpha *= clamp(a * 1.4); c.translate(cr0 ? 0 : (1 - a) * 40, cr0 ? (1 - a) * 26 : 0);
  slip(c, cx, cy, w, h, {});
  caps(c, cr0 ? 'The Dow · 1987 to today' : 'Since 19 Oct 1987', L + 28, T + 36, { size: 15, col: mut, track: 2.5, w: 700 });
  caps(c, 'One-day falls of 7% or more', L + 28, T + 64, { size: 20, col: ink, track: 2.5, w: 700 });
  const cn = eout(clamp(ch.count || 0));
  if (cn > 0 && !cr0) { num(c, '9', L + w - 112, T + 56, { size: 56, col: cr, align: 'right', w: 600, a: cn }); caps(c, 'times', L + w - 28, T + 60, { size: 18, col: cr, align: 'right', track: 2.5, w: 700, a: cn }); }
  // the scale
  const sy = T + 112, top = cr0 ? 24 : 13.5;
  rule(c, bx(0), sy, bx(top), sy, { col: mut, lw: 1.2 });
  for (const v of cr0 ? [0, 5, 10, 15, 20] : [0, 5, 10]) { rule(c, bx(v), sy - 6, bx(v), sy, { col: mut, lw: 1.2 }); num(c, v === 0 ? '0' : '−' + v + '%', bx(v), sy - 18, { size: 15, col: mut, align: 'center' }); }
  caps(c, 'Fall in one day', L + 28, sy - 4, { size: 13, col: mut, track: 2 });
  // 19 Oct 1987, on the same scale
  const r0 = cr0 ? 1 : 0, cg = cr0 ? clamp(ch.crash || 0) : 0, rowY = i => sy + 34 + (i + r0) * 44 + (cr0 ? 14 : 0);
  if (cg > 0) {
    const y = sy + 34;
    caps(c, '19 Oct 1987', L + 28, y, { size: 18, col: ink, track: 1.5, w: 700, a: clamp(cg * 3) });
    c.save(); c.fillStyle = cr; c.fillRect(bx(0), y - 12, (bx(22.61) - bx(0)) * eio(cg), 24); c.restore();
    num(c, '−22.6%', bx(22.61) + 12, y, { size: 26, col: cr, align: 'left', w: 600, a: clamp(cg * 3 - 2) });
  }
  const sv = eout(clamp(ch.seven || 0)), sg = eout(clamp(ch.sig || 0)), ft = eout(clamp(ch.foot || 0)), rows = ch.rows || 0;
  if (!cr0) {
    // the 7% line, the model's mark
    if (sv > 0) { c.save(); c.setLineDash([6, 5]); rule(c, bx(7), sy + 4, bx(7), sy + 4 + (T + h - 74 - sy - 4) * sv, { col: cob, lw: 2 }); c.restore(); }
    if (sg > 0) num(c, '7% = 7.65σ', bx(7) - 12, T + h - 66, { size: 20, col: cob, align: 'right', w: 600, a: sg });
  } else {
    const mv = eio(clamp(rows * 1.5)), y = rowY(0);
    // the bell's 7%: a dashed bar in the first row with its size in sigma, until the real rows come
    const ph = sv * (1 - mv);
    if (ph > 0) { c.save(); c.globalAlpha *= ph; c.setLineDash([6, 5]); c.strokeStyle = cob; c.lineWidth = 2.2; c.strokeRect(bx(0) + .5, y - 11.5, (bx(7) - bx(0)) * eio(clamp(sv * 1.3)), 23); c.restore(); }
    if (sg > 0) num(c, '7% = 7.65σ', bx(7) + 20, y, { size: 34, col: cob, align: 'left', w: 600, a: sg * (1 - mv) });
    // then the dashed 7% line that every row crosses
    if (mv > 0) { c.save(); c.globalAlpha *= mv; c.setLineDash([6, 5]); rule(c, bx(7), y - 24, bx(7), T + h - 74, { col: cob, lw: 2 }); c.restore(); num(c, '7% = 7.65σ', bx(7) - 12, T + h - 62, { size: 20, col: cob, align: 'right', w: 600, a: mv * sg }); }
    // the readout: what the bell expects over what the Dow had
    const rx = L + w - 215;
    if (ft > 0) {
      caps(c, 'The bell: a 7% fall once in', rx, y + 26, { size: 18, col: cob, align: 'center', track: 2.5, w: 700, a: ft });
      num(c, '1,500,000,000', rx, y + 70, { size: 44, col: cob, align: 'center', w: 600, a: ft });
      caps(c, 'years', rx, y + 112, { size: 18, col: cob, align: 'center', track: 2.5, w: 700, a: ft });
    }
    if (cn > 0) {
      caps(c, 'The Dow since that Monday', rx, y + 186, { size: 18, col: cr, align: 'center', track: 2.5, w: 700, a: cn });
      num(c, '9', rx, y + 276, { size: 150, col: cr, align: 'center', w: 600, a: cn });
      caps(c, 'falls of 7% or more', rx, y + 362, { size: 18, col: cr, align: 'center', track: 2.5, w: 700, a: cn });
    }
  }
  // the rows
  _FALLS.forEach(([d, v], i) => {
    const ra = clamp(rows - i); if (ra <= 0) return; const y = rowY(i);
    caps(c, d, L + 28, y, { size: 18, col: ink, track: 1.5, w: 700, a: ra });
    c.save(); c.globalAlpha *= ra; c.fillStyle = cr; c.fillRect(bx(0), y - 10, (bx(v) - bx(0)) * eout(ra), 20); c.restore();
    num(c, '−' + v.toFixed(1) + '%', bx(v) + 10, y, { size: 21, col: cr, align: 'left', w: 600, a: clamp(ra * 2 - 1) });
  });
  if (!cr0 && ft > 0) { rule(c, bx(7), T + h - 70, bx(7), T + h - 46, { col: cob, lw: 1.4, p: ft }); caps(c, 'The bell: a 7% fall once in 1,500,000,000 years', bx(7), T + h - 28, { size: 16, col: cob, align: 'center', track: 2, w: 700, a: ft }); }
  c.restore();
}
