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
  if (ws > 0) { const sp = .25 + 5.25 * e(ws); wash(c, (g) => _blPath(g, MU - sp, MU + sp), DESK.cobalt, { a: .5 * clamp(ws * 3), seed: 3, box: [h4X(-4), peak - 10, h4X(4) - h4X(-4), H4.base - peak + 10] }); }
  if (bd > 0) { wash(c, (g) => _blPath(g, MU - SIG, MU + SIG), '#1B3F96', { a: .55 * bd, seed: 9, box: [h4X(MU - SIG), peak - 10, 2 * SIG * H4.unit, H4.base - peak + 10] }); c.save(); c.globalAlpha *= bd * .8; c.strokeStyle = '#16337C'; c.lineWidth = 2; c.beginPath(); for (const s of [-1, 1]) { c.moveTo(h4X(MU + s * SIG), ys); c.lineTo(h4X(MU + s * SIG), H4.base); } c.stroke(); c.restore(); }
  const b2 = clamp(ch.band2 || 0), t2 = clamp(ch.t2 || 0);
  if (b2 > 0) { c.save(); c.globalAlpha *= b2 * .75; c.strokeStyle = '#16337C'; c.lineWidth = 2; c.setLineDash([8, 7]); c.beginPath(); for (const s of [-2, 2]) { c.moveTo(h4X(MU + s * SIG), H4.base - (H4.base - peak) * Math.exp(-2) - 46); c.lineTo(h4X(MU + s * SIG), H4.base); } c.stroke(); c.restore(); }
  inkLine(c, h4BellPts(), { col: DESK.cobalt, lw: 8, k: cv });
  // sigma's ticks under the axis
  if (sax > 0) for (let s = 1; s <= 3; s++) { const k = clamp(sax * 3 - (s - 1)); if (k <= 0) continue; for (const sd of [-1, 1]) { const tx = h4X(MU + sd * s * SIG); c.save(); c.globalAlpha *= k; c.strokeStyle = DESK.cobalt; c.lineWidth = 3.5; c.beginPath(); c.moveTo(tx, H4.base - 16 * e(k)); c.lineTo(tx, H4.base + 18 * e(k)); c.stroke(); c.restore(); hand(c, s + 'σ', tx, H4.base + 104, { size: 48, col: DESK.cobalt, align: 'center', a: k * (1 - ax * .0) }); } }
  // the centre, in the hand
  if (mu > 0) { c.save(); c.globalAlpha *= mu; c.strokeStyle = DESK.cobalt; c.lineWidth = 3; c.setLineDash([10, 8]); c.beginPath(); c.moveTo(xm, 70); c.lineTo(xm, 70 + (H4.base - 70) * e(mu)); c.stroke(); c.restore(); hand(c, 'μ +0.04%', xm + 34, 104, { size: 76, col: DESK.cobalt, k: mu }); }
  // the width: an arrow across the shoulders
  if (wd > 0) { const x0 = h4X(MU - SIG), x1 = h4X(MU + SIG), k = e(wd), m = (x0 + x1) / 2; c.save(); c.globalAlpha *= wd; c.strokeStyle = DESK.cobalt; c.lineWidth = 4.5; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); const l = m - (m - x0) * k, r = m + (x1 - m) * k; c.moveTo(l, ys); c.lineTo(r, ys); c.moveTo(l + 14, ys - 10); c.lineTo(l, ys); c.lineTo(l + 14, ys + 10); c.moveTo(r - 14, ys - 10); c.lineTo(r, ys); c.lineTo(r - 14, ys + 10); c.stroke(); c.restore(); }
  if (sg > 0) { hand(c, 'σ 0.92%', 1058, 372, { size: 84, col: DESK.cobalt, k: sg }); handArrow(c, 1048, 356, h4X(MU + SIG) + 12, ys - 8, sg, { col: DESK.cobalt, lw: 3.5, bend: .16, head: 16 }); }
  // how sigma is made, on a slip beside the bell: four days as dots on a line; each one's gap from the centre; a square
  // on every gap (the far day's square dwarfs the rest); the squares poured into one of average size; its side is sigma
  const dg = Math.max(gp, sq, rt) * (1 - clamp(ch.gone || 0));
  if (dg > 0) sheet(c, 1300, 404, 600, 500, { col: '#F8F1E0', lift: 14, a: clamp(dg * 3), rot: .012 }, (g) => {
    const u = 80, ay = 142, m0 = -34, days = [-1.45, -.5, .7, 2.25], S2 = Math.sqrt(days.reduce((s, d) => s + d * d, 0) / days.length), fade = 1 - .78 * e(rt);
    g.strokeStyle = '#2B2824'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(-262, ay); g.lineTo(262, ay); g.stroke();
    // the squares first, so the gaps and dots lie over them
    days.forEach((d, i) => { const k = e(clamp(sq * 4 - i)); if (k <= 0) return; const sd = Math.abs(d) * u, x0 = d < 0 ? m0 - sd : m0; g.save(); g.globalAlpha *= fade; wash(g, (q) => q.rect(x0, ay - sd * k, sd, sd * k), i === 3 ? '#16337C' : DESK.cobalt, { a: i === 3 ? .62 : .4, seed: 20 + i, box: [x0, ay - sd, sd, sd], streak: false }); g.strokeStyle = DESK.cobalt; g.lineWidth = 2.5; g.strokeRect(x0, ay - sd * k, sd, sd * k); g.restore(); });
    // the centre, and each day's gap from it
    g.strokeStyle = '#2B2824'; g.lineWidth = 3; g.beginPath(); g.moveTo(m0, ay - 18); g.lineTo(m0, ay + 18); g.stroke(); hand(g, 'μ', m0 - 14, ay + 70, { size: 58, col: '#2B2824' });
    days.forEach((d, i) => { const k = e(clamp(gp * 4 - i)); if (k <= 0) return; const px = m0 + d * u; g.save(); g.globalAlpha *= k; g.strokeStyle = DESK.cobalt; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(m0, ay); g.lineTo(m0 + d * u * k, ay); g.stroke(); g.fillStyle = '#211E1A'; g.beginPath(); g.arc(px, ay, 10, 0, Math.PI * 2); g.fill(); g.restore(); });
    // the one square of average size, and its side
    if (rt > 0) { const sd = S2 * u, k = e(rt); g.save(); g.globalAlpha *= k; wash(g, (q) => q.rect(m0, ay - sd, sd, sd), '#16337C', { a: .6, seed: 31, box: [m0, ay - sd, sd, sd], streak: false }); g.strokeStyle = '#16337C'; g.lineWidth = 4; g.strokeRect(m0, ay - sd, sd, sd); g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); g.moveTo(m0, ay); g.lineTo(m0 + sd * e(clamp(rt * 2 - 1)), ay); g.stroke(); g.restore(); hand(g, 'σ', m0 + sd / 2 - 16, ay + 74, { size: 76, col: '#16337C', a: clamp(rt * 2 - 1) }); }
  });
  // the odds
  if (t1 > 0) tag(c, '1σ · 2 in 3 days', xm, H4.base - 250, { size: 38, a: t1, upper: false, pad: 20, w: 500, bg: '#F8F1E0' });
  if (t2 > 0) { const tx = h4X(MU + 2 * SIG); caps2(c, 'beyond 2σ · about once a month', tx + 64, H4.base - 330, { size: 36, a: t2, upper: false, w: 500, track: .4, col: '#16337C' }); handArrow(c, tx + 56, H4.base - 318, tx + 10, H4.base - 150, t2, { col: '#16337C', lw: 2.8, bend: -.2, head: 14 }); }
  if (t3 > 0) for (const s of [-1, 1]) { const tx = xm + s * 560; caps2(c, '3σ · 1 in 370 days', tx, H4.base - 196, { size: 36, a: t3, upper: false, align: 'center', w: 500, track: .4, col: '#3A3329' }); handArrow(c, tx - s * 70, H4.base - 164, h4X(MU + s * 3 * SIG) + s * 10, H4.base - 26, t3, { col: '#6B6050', lw: 2.6, bend: s * .22, head: 14 }); }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
