// The missing square (keyframe 2 #1): a dollar is a square of ruled paper, one by one, with a pane of glass laid on it and
// its outline traced on the glass. Under the glass the paper grows half again as wide and loses half its height; what sticks
// out at the side slides into the strip that is missing on top, and leaves a clean square, 0.5 by 0.5.
const _SQ = { u: 400, x0: 512, yb: 748, cx: 800, cy: 456, cw: 930, chh: 776 };
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return; const K = _SQ, u = K.u, X0 = K.x0, YB = K.yb, YT = YB - u;
  const ask = clamp(ch.ask || 0), land = clamp(ch.land || 0), gl = clamp(ch.glass || 0), tr = clamp(ch.trace || 0), wd = clamp(ch.wide || 0), ct = clamp(ch.cut || 0), cnt = ch.count || 0, cmp = clamp(ch.compare || 0), ov = clamp(ch.over || 0), sp = clamp(ch.strip || 0), sl = clamp(ch.slide || 0), ho = clamp(ch.hole || 0), dm = ch.dims || 0, sum = clamp(ch.sum || 0), d1 = clamp(ch.one || 0), cn = clamp(ch.coin === undefined ? 1 : ch.coin);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  sheet(c, K.cx, K.cy, K.cw, K.chh, { lift: 15, kx: { col: '#F8F3E6', stack: 1 } });
  // the area, as it changes
  { const t = ct > .6 ? ['AREA 0.75', '75¢'] : wd > .6 ? ['AREA 1.50', '$1.50'] : ['AREA 1.00', '$1'], near = ct > .6 ? e2Seg(ct, .6, 1) : wd > .6 ? e2Seg(wd, .6, 1) * (1 - e2Seg(ct, .45, .6)) : land > 0 ? clamp(land * 2) * (1 - e2Seg(wd, .45, .6)) : 0; e2Run(c, [[t[0] + ' = ', { w: 400 }], [t[1], { w: 700 }]], K.cx + 14, 148, { size: 58, a: near }); }
  // which quarter? four of them, dashed, and a question
  if (ask > 0 && land < 1) { c.save(); c.globalAlpha *= 1 - land; e2Dash(c, [[X0, YB], [X0, YT], [X0 + u, YT], [X0 + u, YB], [X0, YB]], { k: clamp(ask * 2), lw: 4, dash: [14, 11], a: .8 }); e2Dash(c, [[X0 + u / 2, YT], [X0 + u / 2, YB]], { k: clamp(ask * 2 - .5), lw: 3, a: .6 }); e2Dash(c, [[X0, YB - u / 2], [X0 + u, YB - u / 2]], { k: clamp(ask * 2 - .5), lw: 3, a: .6 }); const q = Math.floor(clamp(ask * 1.25 - .25) * 3.999), [qx, qy] = [[0, 0], [1, 0], [0, 1], [1, 1]][[2, 0, 3, 1][q]]; if (ask > .25) { hatch(c, (g) => g.rect(X0 + qx * u / 2, YT + qy * u / 2, u / 2, u / 2), E2.crimson, { gap: 14, lw: 3, box: [X0 + qx * u / 2, YT + qy * u / 2, u / 2, u / 2], a: .8 }); hand(c, '?', X0 + (qx + .5) * u / 2, YT + (qy + .5) * u / 2 + 34, { size: 120, col: E2.crimson, align: 'center' }); } c.restore(); }
  // the paper
  if (land > 0) {
    const e = e2Out(land), w = u * (1 + .5 * e2IO(wd)), lift = 9 + 60 * (1 - e), dy = -90 * (1 - e);
    if (ct <= 0) { e2Money(c, X0, YB + dy, w, u, u, { lift, a: clamp(land * 3) }); }
    else {
      // the upper half comes off along a ruled cut and slides away
      const k = e2IO(e2Seg(ct, .3, 1)), hw = u * 1.5; if (k < 1) e2Money(c, X0 + 40 * k, YB - u / 2 - 250 * k, hw, u / 2, u, { lift: 9 + 46 * k, a: 1 - e2Seg(k, .35, 1) });
      const main = ov > 0 || sl > 0 ? u : hw; e2Money(c, X0, YB, main, u / 2, u);
      if (main < hw) { const s = e2IO(sl), arcY = Math.sin(Math.PI * s) * 34; e2Money(c, lerp(X0 + u, X0, s), lerp(YB, YB - u / 2, s) - arcY, u / 2, u / 2, u, { col: mixc('#D6C4A1', '#B3C9EA', e2Out(ov)), lift: 9 + 40 * Math.sin(Math.PI * s) }); }
      if (k < 1) e2Dash(c, [[X0 - 26, YB - u / 2], [X0 + hw + 26, YB - u / 2]], { k: clamp(ct * 3.2), lw: 3, col: E2.crimson, dash: [12, 9], a: 1 - k });
    }
  }
  // three quarters, counted
  if (cnt > 0) for (let i = 0; i < 3; i++) { const k = clamp(cnt - i) * (1 - clamp(ov * 2)) ; if (k <= 0) continue; const qx = X0 + (i + .5) * u / 2, qy = YB - u / 4; c.save(); c.globalAlpha *= k; c.strokeStyle = E2.ink; c.lineWidth = 5; c.strokeRect(qx - u / 4 + 5, qy - u / 4 + 5, u / 2 - 10, u / 2 - 10); c.restore(); e2T(c, '25¢', qx, qy, { size: 52, w: 700, a: k, rise: 14 }); }
  // the strip that is missing on top, in pencil; the hole that stays
  if (sp > 0) { hatch(c, (g) => g.rect(X0, YT, u, u / 2), '#8C8474', { gap: 16, lw: 2, box: [X0, YT, u, u / 2], k: sp, a: .75 * (1 - clamp(ho * 1.6)) }); }
  if (ho > 0) { hatch(c, (g) => g.rect(X0 + u / 2, YT, u / 2, u / 2), E2.crimson, { gap: 13, lw: 3.4, box: [X0 + u / 2, YT, u / 2, u / 2], k: ho, edge: 5 * clamp(ho * 2) }); }
  // the glass, and the dollar's outline on it
  let g2 = c; if (gl > 0) { const e = e2Out(gl); g2 = pane(c, X0 + u / 2, YB - u / 2, u + 44, u + 44, { a: clamp(gl * 2.5), lift: 90 * (1 - e), milk: .1, thick: 12 }); }
  if (tr > 0) { const R = [[X0, YB], [X0, YT], [X0 + u, YT], [X0 + u, YB], [X0, YB]]; marker(g2, R, { col: '#1E1C1A', lw: 7, k: tr, seed: 2 }); if (cmp > 0 && cmp < 1) marker(g2, R, { col: '#1E1C1A', lw: 7 + 9 * Math.sin(Math.PI * cmp), k: clamp(cmp * 1.4), seed: 2 }); }
  const d = pdAbove(g2, .4);
  // the measures
  if (d1 > 0 && wd < .5) { e2Dim(d, X0, YB + 50, X0 + u, YB + 50, '1', { k: d1 * (1 - e2Seg(wd, 0, .4)), size: 44 }); }
  if (wd > .4) e2Dim(d, X0, YB + 50, X0 + u * 1.5, YB + 50, '1.5', { k: e2Seg(wd, .45, 1) * (1 - clamp(sl * 2)), size: 44 });
  if (d1 > 0 && ct < .5) e2Dim(d, X0 - 52, YB, X0 - 52, YT, '1', { k: d1 * (1 - e2Seg(ct, 0, .4)), size: 44 });
  if (ct > .5) e2Dim(d, X0 - 52, YB, X0 - 52, YB - u / 2, '0.5', { k: e2Seg(ct, .55, 1) * (1 - clamp(sl * 2)), size: 42 });
  if (dm > 0) { e2Dim(d, X0 + u / 2, YT - 42, X0 + u, YT - 42, '0.5', { k: clamp(dm), col: E2.crimson, size: 46, w: 600 }); e2Dim(d, X0 + u + 52, YT + u / 2, X0 + u + 52, YT, '0.5', { k: clamp(dm - 1), col: E2.crimson, size: 46, w: 600 }); }
  if (sum > 0) { e2Run(d, [['0.5 × 0.5', { w: 500 }], [' = 0.25', { w: 700 }]], X0 + u + 112, YT + u * .68, { size: 46, w: 500, align: 'left', col: E2.crimson, k: 1 + clamp(sum * 2 - 1), a: 0 }); e2T(d, '0.5 × 0.5 = 0.25', X0 + u + 106, YT + u * .7, { size: 46, w: 600, col: E2.crimson, align: 'left', a: clamp(sum * 2), it: true }); handArrow(d, X0 + u + 150, YT + u * .63, X0 + u - 34, YT + u * .42, clamp(sum * 2 - .6), { col: E2.crimson, lw: 4.5, bend: .12, head: 22 }); }
  if (cn > 0) coin3(c, 1172, 236, 56, { turn: 0, a: cn });
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
