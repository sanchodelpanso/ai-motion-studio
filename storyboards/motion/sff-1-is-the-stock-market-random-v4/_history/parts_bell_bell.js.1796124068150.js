// Scene 4's bell (references 4c, 4d): the cobalt curve over the Dow's bars, μ and σ in the hand, a small drawing of how
// sigma is made (gaps, their squares, the root), then the bell as a cobalt wash with the odds on tags.
function _blPath(c, lo, hi) { const pts = h4BellPts(MU, SIG, N_DAYS, lo, hi); c.moveTo(pts[0][0], H4.base); pts.forEach(q => c.lineTo(q[0], q[1])); c.lineTo(pts[pts.length - 1][0], H4.base); c.closePath(); }
// its ink lies over the Dow's bars (the part `decade` stands them)
const STAGE = { y: 9.2 };
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const e = (v) => 1 - Math.pow(1 - clamp(v), 3), cv = clamp(ch.curve || 0), mu = clamp(ch.mu || 0), wd = clamp(ch.wide || 0), gp = clamp(ch.gaps || 0), sq = clamp(ch.sq || 0), rt = clamp(ch.root || 0), sg = clamp(ch.sig || 0), ws = clamp(ch.wash || 0), bd = clamp(ch.band || 0), t1 = clamp(ch.t1 || 0), t3 = clamp(ch.t3 || 0), sax = clamp(ch.sax || 0), ax = clamp(ch.axis || 0);
  const peak = H4.base - N_DAYS * Q4.w * npdf(0) / SIG * H4.hd, xm = h4X(MU), ys = H4.base - (H4.base - peak) * Math.exp(-.5);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  if (ax > 0) h4Axis(c, { a: ax, title: 0 });
  // the wash: the whole bell, then the middle band (within one sigma) a tone deeper
  if (ws > 0) { wash(c, (g) => _blPath(g, -5.5, 5.5), DESK.cobalt, { a: .5 * ws, seed: 3, box: [h4X(-4), peak - 10, h4X(4) - h4X(-4), H4.base - peak + 10] }); }
  if (bd > 0) { wash(c, (g) => _blPath(g, MU - SIG, MU + SIG), '#1B3F96', { a: .55 * bd, seed: 9, box: [h4X(MU - SIG), peak - 10, 2 * SIG * H4.unit, H4.base - peak + 10] }); c.save(); c.globalAlpha *= bd * .8; c.strokeStyle = '#16337C'; c.lineWidth = 2; c.beginPath(); for (const s of [-1, 1]) { c.moveTo(h4X(MU + s * SIG), ys); c.lineTo(h4X(MU + s * SIG), H4.base); } c.stroke(); c.restore(); }
  inkLine(c, h4BellPts(), { col: DESK.cobalt, lw: 6.5, k: cv });
  // sigma's ticks under the axis
  if (sax > 0) { c.save(); c.globalAlpha *= sax; c.strokeStyle = DESK.cobalt; c.lineWidth = 3; c.beginPath(); for (let s = -3; s <= 3; s++) if (s) { c.moveTo(h4X(MU + s * SIG), H4.base - 12); c.lineTo(h4X(MU + s * SIG), H4.base + 14); } c.stroke(); c.restore(); }
  // the centre, in the hand
  if (mu > 0) { c.save(); c.globalAlpha *= mu; c.strokeStyle = DESK.cobalt; c.lineWidth = 3; c.setLineDash([10, 8]); c.beginPath(); c.moveTo(xm, 70); c.lineTo(xm, 70 + (H4.base - 70) * e(mu)); c.stroke(); c.restore(); hand(c, 'μ +0.04%', xm + 34, 104, { size: 76, col: DESK.cobalt, k: mu }); }
  // the width: an arrow across the shoulders
  if (wd > 0) { const x0 = h4X(MU - SIG), x1 = h4X(MU + SIG), k = e(wd), m = (x0 + x1) / 2; c.save(); c.globalAlpha *= wd; c.strokeStyle = DESK.cobalt; c.lineWidth = 4.5; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); const l = m - (m - x0) * k, r = m + (x1 - m) * k; c.moveTo(l, ys); c.lineTo(r, ys); c.moveTo(l + 14, ys - 10); c.lineTo(l, ys); c.lineTo(l + 14, ys + 10); c.moveTo(r - 14, ys - 10); c.lineTo(r, ys); c.lineTo(r - 14, ys + 10); c.stroke(); c.restore(); }
  if (sg > 0) { hand(c, 'σ 0.92%', 1058, 372, { size: 84, col: DESK.cobalt, k: sg }); handArrow(c, 1048, 356, h4X(MU + SIG) + 12, ys - 8, sg, { col: DESK.cobalt, lw: 3.5, bend: .16, head: 16 }); }
  // how sigma is made, beside the bell: three days' gaps from the centre, their squares, the root of the average
  const dg = Math.max(gp, sq, rt) * (1 - clamp(ch.gone || 0));
  if (dg > 0) {
    const ox = 1320, oy = 390, u = 74, days = [[-1, -1], [.5, 1], [2, -1]];
    c.save(); c.globalAlpha *= dg; c.strokeStyle = '#2B2824'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(ox - 130, oy); c.lineTo(ox + 220, oy); c.moveTo(ox, oy - 14); c.lineTo(ox, oy + 14); c.stroke();
    hand(c, 'μ', ox - 12, oy + 58, { size: 50, col: '#2B2824' });
    days.forEach(([d, side], i) => {
      const k = e(clamp(gp * 3 - i)), px = ox + d * u * k, s2 = e(clamp(sq * 3 - i)) * (1 - rt), sd = Math.abs(d) * u;
      if (s2 > 0) { const x0 = Math.min(ox, ox + d * u), y0 = side < 0 ? oy - sd * s2 : oy; wash(c, (g) => g.rect(x0, y0, sd, sd * s2), DESK.cobalt, { a: .5, seed: 20 + i, box: [x0, y0, sd, sd * s2], streak: false }); }
      c.strokeStyle = DESK.cobalt; c.lineWidth = 4.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(ox, oy); c.lineTo(px, oy); c.stroke();
      c.fillStyle = '#2B2824'; c.beginPath(); c.arc(px, oy, 7 * k, 0, Math.PI * 2); c.fill();
    });
    if (rt > 0) { const rl = Math.sqrt((1 + .25 + 4) / 3) * u * e(rt); c.strokeStyle = DESK.cobalt; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(ox, oy - 46); c.lineTo(ox + rl, oy - 46); c.stroke(); hand(c, 'σ', ox + rl + 16, oy - 30, { size: 60, col: DESK.cobalt, a: rt }); }
    c.restore();
  }
  // the odds
  if (t1 > 0) tag(c, '1σ · 2 IN 3 DAYS', xm, H4.base - 250, { size: 36, a: t1, upper: false, pad: 18, w: 500 });
  if (t3 > 0) for (const s of [-1, 1]) { const tx = xm + s * 570; tag(c, '3σ · 1 IN 370 DAYS', tx, H4.base - 176, { size: 34, a: t3, upper: false, pad: 16, w: 500 }); handArrow(c, tx - s * 60, H4.base - 140, h4X(MU + s * 3 * SIG) + s * 14, H4.base - 22, t3, { col: '#6B6050', lw: 2.4, bend: s * .2, head: 13 }); }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
