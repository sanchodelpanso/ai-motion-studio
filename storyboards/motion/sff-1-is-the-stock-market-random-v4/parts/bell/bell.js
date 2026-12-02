// Scene 4's bell (references 4c, 4d): the cobalt curve over the Dow's bars, μ and σ in the hand, a small drawing of how
// sigma is made (gaps, their squares, the root), then the bell as a cobalt wash with the odds on tags.
function _blPath(c, lo, hi) { const pts = h4BellPts(MU, SIG, N_DAYS, lo, hi); c.moveTo(pts[0][0], H4.base); pts.forEach(q => c.lineTo(q[0], q[1])); c.lineTo(pts[pts.length - 1][0], H4.base); c.closePath(); }
// its ink lies over the Dow's bars (the part `decade` stands them)
const STAGE = { y: 13, rect: [-960, -450, 1920, 900] };   // (its ink as long as the wooden rule: the curve ran off the ink's edge at +5.3% when the camera looks right)
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const e = (v) => 1 - Math.pow(1 - clamp(v), 3), cv = clamp(ch.curve || 0), mu = clamp(ch.mu || 0), wd = clamp(ch.wide || 0), gp = clamp(ch.gaps || 0), sq = clamp(ch.sq || 0), rt = clamp(ch.root || 0), sg = clamp(ch.sig || 0), ws = clamp(ch.wash || 0), bd = clamp(ch.band || 0), t1 = clamp(ch.t1 || 0), t3 = clamp(ch.t3 || 0), sax = clamp(ch.sax || 0), ax = clamp(ch.axis || 0);
  const peak = H4.base - N_DAYS * Q4.w * npdf(0) / SIG * H4.hd, xm = h4X(MU), ys = H4.base - (H4.base - peak) * Math.exp(-.5);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  if (ax > 0) { h4Axis(c, { a: ax, title: 0, labels: kxOn() ? 1 - clamp(sax * 3) : 1, woodTitle: 1 }); if (kxOn()) c = pdAbove(c); }   // (the figures fade while one sigma is written, gone before two sigma lands where ±2% stood)
  // the wash: the whole bell, then the middle band (within one sigma) a tone deeper
  if (ws > 0) { const sp = .25 + 5.25 * e(ws); hatch(c, (g) => _blPath(g, MU - sp, MU + sp), DESK.cobalt, { a: .6 * clamp(ws * 3), gap: 17, lw: 2.2, box: [h4X(-5.5), peak - 10, h4X(5.5) - h4X(-5.5), H4.base - peak + 10] }); }
  if (bd > 0) { { c.save(); c.globalAlpha *= .16 * bd; c.fillStyle = DESK.cobalt; c.beginPath(); _blPath(c, MU - SIG, MU + SIG); c.fill(); c.restore(); } hatch(c, (g) => _blPath(g, MU - SIG, MU + SIG), '#16337C', { a: .85 * bd, gap: 17, lw: 3.2, ang: Math.PI / 4, box: [h4X(MU - SIG), peak - 10, 2 * SIG * H4.unit, H4.base - peak + 10] }); c.save(); c.globalAlpha *= bd * .8; c.strokeStyle = '#16337C'; c.lineWidth = 2; c.beginPath(); for (const s of [-1, 1]) { c.moveTo(h4X(MU + s * SIG), ys); c.lineTo(h4X(MU + s * SIG), H4.base); } c.stroke(); c.restore(); }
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
  // its two handles: the top and the shoulders
  { const hd = ch.handles || 0; if (hd > 0 && hd < 3) { const al = hd > 2 ? 3 - hd : 1; for (const [k, pts] of [[clamp(hd), [[xm, peak]]], [clamp(hd - 1), [[h4X(MU - SIG), ys], [h4X(MU + SIG), ys]]]]) if (k > 0) for (const q of pts) { c.save(); c.globalAlpha *= al * clamp(k * 3); c.fillStyle = DESK.cobalt; c.beginPath(); c.arc(q[0], q[1], 17 + 16 * Math.sin(Math.PI * clamp(k)), 0, Math.PI * 2); c.fill(); c.fillStyle = '#F6EEDB'; c.beginPath(); c.arc(q[0], q[1], 7, 0, Math.PI * 2); c.fill(); c.restore(); } } }
  // the spread: dashed lines at the shoulders, named
  { const sw = clamp(ch.sw || 0) * (1 - clamp(ch.swOut || 0)); if (sw > 0) { hatch(c, (g) => _blPath(g, MU - SIG * e(sw), MU + SIG * e(sw)), DESK.cobalt, { a: .8 * sw, gap: 15, lw: 2.6, ang: Math.PI / 4, box: [h4X(MU - SIG) - 6, peak - 10, 2 * SIG * H4.unit + 12, H4.base - peak + 10] });   // (ruled hatching, not a wash: the creator's rule)
    c.save(); c.globalAlpha *= sw; c.strokeStyle = DESK.cobalt; c.lineWidth = 3; c.setLineDash([9, 8]); c.beginPath(); for (const sd of [-1, 1]) { c.moveTo(h4X(MU + sd * SIG), ys); c.lineTo(h4X(MU + sd * SIG), ys + (H4.base - ys) * e(sw)); } c.stroke(); c.restore(); } const sn = clamp(ch.sname || 0) * (1 - clamp(ch.swOut || 0)); if (sn > 0) hand(c, 'σ', xm + 34, ys - 22, { size: 110, col: DESK.cobalt, k: sn }); }
  // a typical day: a ball out along the arrow, up and down
  { const ty = ch.typ || 0; if (ty > 0 && ty < 3) { const u = ty < 1 ? e(ty) : ty < 2 ? 1 - 2 * (1 - Math.pow(1 - (ty - 1), 3)) : -1, al = ty > 2 ? 1 - (ty - 2) : 1; ball3(c, h4X(MU + u * SIG), ys + 6, 15, u >= 0 ? 'cobalt' : 'crimson', { a: al }); } }
  // how sigma is made, on a slip beside the bell: four days as dots on a line; each one's gap from the centre; a square
  // on every gap (the far day's square dwarfs the rest); the squares poured into one of average size; its side is sigma
  const dg = Math.max(gp, sq, rt) * (1 - clamp(ch.gone || 0));
  if (dg > 0) sheet(c, 1300, 424, 600, 560, { col: '#F8F1E0', lift: 14, a: clamp(dg * 3), rot: .012, kx: { stack: 2, clip: [236, -268, .12, 1.1] } }, (g) => {
    const u = 112, ay = 128, m0 = -34, days = [-1.45, -.5, .7, 2.25], S2 = Math.sqrt(days.reduce((s, d) => s + d * d, 0) / days.length), fade = 1 - .72 * e(rt);
    caps2(g, 'Four days', -262, -236, { size: 30, w: 600, track: .6 });
    // the axis: percent a day, ticked and named
    g.strokeStyle = '#2B2824'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(-272, ay); g.lineTo(272, ay); g.stroke();
    g.lineWidth = 2.4; g.beginPath(); for (const v of [-2, -1, 1, 2]) { g.moveTo(m0 + v * u, ay); g.lineTo(m0 + v * u, ay + 11); } g.stroke();
    g.save(); g.font = SANS(25, 500); g.fillStyle = DESK.ink; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const v of [-2, 2]) g.fillText((v > 0 ? '+' : '−') + '2%', m0 + v * u, ay + 34); g.restore();
    caps2(g, '% daily return', 0, ay + 112, { size: 28, w: 500, align: 'center', track: .6 });
    // the squares first, so the gaps and dots lie over them: ruled, the two sides in opposite directions
    days.forEach((d, i) => { const k = e(clamp(sq * 4 - i)); if (k <= 0) return; const sd = Math.abs(d) * u, x0 = d < 0 ? m0 - sd : m0; hatch(g, (q) => q.rect(x0, ay - sd * k, sd, sd * k), i === 3 ? '#16337C' : DESK.cobalt, { a: fade, gap: i === 3 ? 13 : 11, lw: i === 3 ? 2.6 : 2, ang: i % 2 ? -Math.PI / 4 : Math.PI / 4, box: [x0, ay - sd, sd, sd], edge: 3.2 }); });
    { const hv = clamp(ch.heavy || 0) * (1 - clamp(rt * 3)); if (hv > 0) hand(g, '10 ×', m0 + 2.25 * u - 150, ay - 2.25 * u - 18, { size: 58, col: '#16337C', k: hv }); }
    // the centre, and each day's gap from it
    g.strokeStyle = '#2B2824'; g.lineWidth = 3; g.beginPath(); g.moveTo(m0, ay - 18); g.lineTo(m0, ay + 18); g.stroke(); hand(g, 'μ', m0 - 14, ay + 66, { size: 54, col: '#2B2824' });
    days.forEach((d, i) => { const k = e(clamp(gp * 4 - i)); if (k <= 0) return; const px = m0 + d * u; g.save(); g.globalAlpha *= k; g.strokeStyle = DESK.cobalt; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(m0, ay); g.lineTo(m0 + d * u * k, ay); g.stroke(); g.fillStyle = '#211E1A'; g.beginPath(); g.arc(px, ay, 10, 0, Math.PI * 2); g.fill(); g.restore(); });
    // the one square of average size, and its side
    if (rt > 0) { const sd = S2 * u, k = e(rt); g.save(); g.globalAlpha *= k; g.fillStyle = 'rgba(248,241,224,.82)'; g.fillRect(m0, ay - sd, sd, sd); g.restore(); hatch(g, (q) => q.rect(m0, ay - sd, sd, sd), '#16337C', { a: k, gap: 10, lw: 3.4, box: [m0, ay - sd, sd, sd], edge: 5 }); g.save(); g.globalAlpha *= k; g.strokeStyle = '#16337C'; g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); g.moveTo(m0, ay); g.lineTo(m0 + sd * e(clamp(rt * 2 - 1)), ay); g.stroke(); g.restore(); hand(g, 'σ', m0 + sd / 2 - 16, ay + 68, { size: 70, col: '#16337C', a: clamp(rt * 2 - 1) }); { const vl = clamp(ch.val || 0); if (vl > 0) { g.save(); g.globalAlpha *= vl; g.fillStyle = '#F8F1E0'; g.fillRect(m0 + sd / 2 - 62, ay - sd / 2 - 30, 124, 60); g.font = SANS(44, 700); g.fillStyle = '#16337C'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('1.4%', m0 + sd / 2, ay - sd / 2 + 1); g.restore(); } } }
  });
  // the odds, counted in days: two of three; one of twenty; one of three hundred and seventy
  { const od = ch.odd || 0, sq = (x, y, s, col) => { c.fillStyle = col; c.fillRect(x, y, s, s); };
    if (od > 0) { c.save(); c.globalAlpha *= clamp(od * 2); for (let i = 0; i < 3; i++) { if (od * 3.2 < i) break; sq(90 + i * 62, 120, 52, i < 2 ? '#3A66C2' : '#C9BEA6'); } c.restore(); }
    if (od > 1) { c.save(); for (let i = 0; i < 20; i++) { if ((od - 1) * 22 < i) break; sq(90 + (i % 10) * 34, 206 + Math.floor(i / 10) * 34, 28, i === 13 && od > 1.8 ? DESK.crimson : '#C9BEA6'); } c.restore(); }
    if (od > 2) { c.save(); for (let i = 0; i < 370; i++) { if ((od - 2) * 400 < i) break; sq(90 + (i % 37) * 12, 308 + Math.floor(i / 37) * 12, 9.6, i === 231 && od > 2.8 ? DESK.crimson : '#C9BEA6'); } c.restore(); } }
  // the odds
  if (t1 > 0) tag(c, '1σ · 2 in 3 days', xm, H4.base - 250, { size: 38, a: t1, upper: false, pad: 20, w: 500, bg: '#F8F1E0' });
  if (t2 > 0) { const tx = h4X(MU + 2 * SIG); caps2(c, '2σ · about once a month', tx - 90, H4.base - 336, { size: 38, a: t2, upper: false, w: 500, track: .4, col: '#16337C' }); handArrow(c, tx + 8, H4.base - 310, tx + 4, H4.base - 150, t2, { col: '#16337C', lw: 2.8, bend: -.2, head: 14 }); }
  if (t3 > 0) for (const s of [-1, 1]) { const tx = xm + s * 520; caps2(c, '3σ · 1 in 370 days', tx, H4.base - 200, { size: 43, a: t3, upper: false, align: 'center', w: 500, track: .4, col: '#3A3329' }); handArrow(c, tx - s * 70, H4.base - 164, h4X(MU + s * 3 * SIG) + s * 10, H4.base - 26, t3, { col: '#6B6050', lw: 2.6, bend: s * .22, head: 14 }); }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
