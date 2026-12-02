// Scene 3 (references 3a–3d): the Dow's ten years as one ink line; two glass lenses that weigh 20 points at 800 and at
// 2,000; then the same line broken into 2,528 day ticks (% daily return), and the ticks stacked by size into the bars.
const _DC = { x0: 200, x1: 1440, yLo: 716, yHi: 150, pLo: 700, pHi: 2800, tx0: 150, tx1: 1450, ty: 420, tu: 60, A: 600, B: 2285 };
function _dcX(i) { return _DC.x0 + i / N_DAYS * (_DC.x1 - _DC.x0); }
function _dcY(v) { return _DC.yLo - (v - _DC.pLo) / (_DC.pHi - _DC.pLo) * (_DC.yLo - _DC.yHi); }
let _DCP = null;
function _dcPts() { if (!_DCP) { _DCP = []; for (let i = 0; i < DOW.length; i += 6) _DCP.push([_dcX(i), _dcY(DOW[i])]); _DCP.push([_dcX(DOW.length - 1), _dcY(DOW[DOW.length - 1])]); } return _DCP; }
function _dcLens(c, day, k, e) {
  // a thick glass disc over the line at `day`: it shows what is under it larger
  if (k <= 0) return;
  const drop = 1 - e(k); c.save(); c.translate(0, -90 * drop); lens(c, _dcX(day), _dcY(DOW[day]), 200, null, { lift: 40 * drop, a: clamp(k * 2.5), m: 1.4 }); c.restore();
}
function _dcNote(c, x, y, lines, n, ax, ay) {
  // three lines of light capitals at a lens's lower right, and a fine leader with an elbow up to its rim
  if (n <= 0) return;
  lines.forEach((l, i) => { const last = i === lines.length - 1; caps2(c, l, x, y + i * 52 + (last ? 18 : 0), { size: last ? 66 : 44, w: last ? 700 : 600, a: clamp(n - i), track: last ? .2 : .6, col: last ? DESK.cobalt : '#4A443B' }); });   // (hierarchy: the sum smaller, its result big; the sum in deep ink, not pale: polish note #19–23)
  const k = clamp(n), ex = x - 64, ey = y + 2; c.save(); c.globalAlpha *= k; c.strokeStyle = '#3A342B'; c.lineWidth = 2.4; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(x - 20, ey); c.lineTo(ex, ey); c.lineTo(ex + (ax - ex) * k, ey + (ay - ey) * k); c.stroke();
  const an = Math.atan2(ay - ey, ax - ex); c.translate(ex + (ax - ex) * k, ey + (ay - ey) * k); c.rotate(an); c.beginPath(); c.moveTo(-14, -7); c.lineTo(0, 0); c.lineTo(-14, 7); c.stroke(); c.restore();
}
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const e = (v) => 1 - Math.pow(1 - clamp(v), 3), eio = (v) => { v = clamp(v); return v < .5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2; };
  const ln = clamp(ch.line || 0), la = clamp(ch.la || 0), lb = clamp(ch.lb || 0), m1 = clamp(ch.ticks || 0), m2 = clamp(ch.stack || 0), ax = clamp(ch.axis || 0), tl = clamp(ch.title || 0), avg = clamp(ch.avg || 0), tag = clamp(ch.tag || 0), trip = clamp(ch.tripled || 0), gr = clamp(ch.grid === undefined ? 1 : ch.grid);
  const mid0 = clamp(ch.mid || 0);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  // the page the line is printed on: a hairline grid, a stock table showing through at two corners
  const pg = gr * (1 - m1);
  if (pg > 0) {
    // two clippings of the day's stock tables, and over them the page the line is printed on (each lays its own shadow)
    sheet(c, 262, 168, 640, 420, { rot: -.028, col: '#DBD3BF', lift: 5, a: pg, edge: 'rgba(120,108,86,.5)', kx: { torn: 'lrtb', newsprint: 1 } }, (g) => stockTable(g, -320, -210, 640, 420, 3, kxOn() ? { pad: 44 } : {}));
    sheet(c, 1352, 742, 620, 400, { rot: .022, col: '#DBD3BF', lift: 5, a: pg, edge: 'rgba(120,108,86,.5)', kx: { torn: 'lrtb', newsprint: 1 } }, (g) => stockTable(g, -310, -200, 620, 400, 8, kxOn() ? { pad: 44 } : {}));
    sheet(c, 776, 442, 1452, 804, { col: '#F6EDD8', lift: 10, a: pg, r: 2, kx: { stack: 2, clip: [610, -392, .1, 1.2] } }, (g) => { g.translate(-776, -442); g.globalAlpha *= .5; g.strokeStyle = '#5E513B'; g.lineWidth = 1.5; g.beginPath(); for (let gx = 200; gx <= 1441; gx += 103.33) { g.moveTo(Math.round(gx) + .5, 130); g.lineTo(Math.round(gx) + .5, 736); } for (let gy = 130; gy <= 737; gy += 101) { g.moveTo(200, Math.round(gy) + .5); g.lineTo(1440, Math.round(gy) + .5); } g.stroke(); });
  }
  // the line, while it is a line
  if (m1 < .7) { c.save(); c.globalAlpha *= 1 - m1 / .7; inkLine(c, _dcPts(), { col: '#2B2824', lw: 5.5 + 3 * la, k: ln }); c.restore(); }
  // DOW at the top left; its two values on the axis at the left, a dashed line out to each; the dates along the foot
  { const g0 = (1 - m1 * 3) * gr, l0 = clamp(ch.l0 || 0) * g0, l1 = clamp(ch.l1 || 0) * g0, yA = _dcY(DOW[0]), yB = _dcY(DOW[DOW.length - 1]);
    caps2(c, 'Dow', 200, 92, { size: 50, w: 600, a: clamp(ch.l0 || 0) * g0, track: 1 });
    for (const [k, y, v, xe] of [[l0, yA, '820', _DC.x0], [l1, yB, '2,247', _DC.x1]]) { if (k <= 0) continue; c.save(); c.globalAlpha *= k; c.font = SANS(40, 600); c.fillStyle = DESK.ink; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillText(v, 182, y + 1); c.strokeStyle = '#2B2824'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(190, y); c.lineTo(206, y); c.stroke(); if (xe > 400) { c.setLineDash([10, 9]); c.lineWidth = 2; c.beginPath(); c.moveTo(206, y); c.lineTo(206 + (xe - 206) * e(k), y); c.stroke(); } c.restore(); }
    caps2(c, 'Oct 1977', 200, 776, { size: 36, w: 500, a: l0, track: .4 }); caps2(c, 'Oct 1987', 1440, 776, { size: 36, w: 500, align: 'right', a: l1, track: .4 }); }
  { const cq = clamp(ch.coin || 0); if (cq > 0) { const M = coinPath(clamp(ch.coinT || 0), { h: 220 }); coin3(c, 620, 330, 96, { turn: .5 + M.fly, lift: M.lift, tilt: M.tilt, a: cq }); } }
  // the two lenses and what they weigh
  _dcLens(c, _DC.A, la, e); _dcLens(c, _DC.B, lb, e);
  _dcNote(c, 800, 760, ['+20 pts', 'at 800', '= +2.5%'], (ch.na || 0) * clamp(la * 3), _dcX(_DC.A) + 178, _dcY(DOW[_DC.A]) + 118);
  _dcNote(c, 1236, 690, ['+20 pts', 'at 2,000', '= +1.0%'], (ch.nb || 0) * clamp(lb * 3), _dcX(_DC.B) - 92, _dcY(DOW[_DC.B]) + 198);
  // the long stretch between them, and how much of a jump the same 20 points is
  { const sp = clamp(ch.span || 0) * (1 - clamp(ch.ticks || 0) * 3); if (sp > 0) { const xa = _dcX(_DC.A), xb = _dcX(_DC.B), yy = 178; c.save(); c.globalAlpha *= clamp(sp * 3); c.strokeStyle = '#2B2824'; c.lineWidth = 3.4; c.lineCap = 'round'; c.beginPath(); const m = (xa + xb) / 2, w = (xb - xa) / 2 * e(sp); c.moveTo(m - w, yy); c.lineTo(m + w, yy); c.moveTo(m - w, yy - 14); c.lineTo(m - w, yy + 14); c.moveTo(m + w, yy - 14); c.lineTo(m + w, yy + 14); c.stroke(); c.restore(); } }
  for (const [k, x1, y1, h] of [[clamp(ch.ar1 || 0) * clamp(la * 3), 1112, 892, 128], [clamp(ch.ar2 || 0) * clamp(lb * 3), 1512, 822, 51]]) if (k > 0) { c.save(); c.globalAlpha *= clamp(k * 3); c.strokeStyle = DESK.cobalt; c.lineWidth = 11; c.lineCap = 'round'; c.lineJoin = 'round'; const yt = y1 - h * e(k); c.beginPath(); c.moveTo(x1, y1); c.lineTo(x1, yt); c.moveTo(x1 - 16, yt + 18); c.lineTo(x1, yt); c.lineTo(x1 + 16, yt + 18); c.stroke(); c.restore(); }
  // the days: on the line, then ticks on a zero line in date order, then stacked by size into their bins
  if (m1 > 0) {
    const k1 = eio(m1), stone = m2 > 0;
    if (m2 < 1) { c.save(); c.globalAlpha *= clamp(m1 * 2) * (1 - m2); c.strokeStyle = '#1F1C18'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(_DC.tx0 - 24, _DC.ty); c.lineTo(_DC.tx1 + 24, _DC.ty); c.stroke(); c.restore(); }
    const still = [], fly = [], done = [];
    for (let j = 0; j < N_DAYS; j++) {
      const r = RET[j], xa = _dcX(j + 1), ya = _dcY(DOW[j + 1]), xb = _DC.tx0 + j / N_DAYS * (_DC.tx1 - _DC.tx0), hb = Math.max(1.2, Math.abs(r) * _DC.tu);
      const tx = lerp(xa, xb, k1), top0 = lerp(ya, _DC.ty - Math.max(r, 0) * _DC.tu, k1), h0 = lerp(1.6, hb, k1);
      if (m2 <= 0) { still.push(tx - .9, top0, 1.8, h0); continue; }
      const u = Math.pow(clamp((m2 - j / N_DAYS * .7) / .3), 1.7);
      if (u <= 0) { still.push(tx - .9, top0, 1.8, h0); continue; }
      const b = Q4.of[j], bx = H4.x0 + b * H4.bw + 1.5, by = H4.base - (Q4.row[j] + 1) * H4.hd, bwid = H4.bw - 3;
      if (u >= 1) continue;
      const arc = Math.sin(Math.PI * u) * (14 + 26 * hash(j, 7)), wu = Math.pow(u, 7);
      fly.push(lerp(tx - .7, bx, wu > .02 ? lerp(u, 1, wu) : u) , lerp(top0, by, u) - arc, lerp(1.6, bwid, wu), lerp(h0, H4.hd + .3, Math.sqrt(u)));
    }
    const put = (arr, col, al) => { if (!arr.length) return; c.save(); c.globalAlpha *= al; c.fillStyle = col; c.beginPath(); for (let i = 0; i < arr.length; i += 4) c.rect(arr[i], arr[i + 1], arr[i + 2], arr[i + 3]); c.fill(); c.restore(); };
    // the landed days stand as bars of card from the first one on (the count that has landed in each bin); the days still in the air fly over them
    put(still, '#4A4338', clamp(m1 * 1.6) * .78);
    // the middle is picked out by letting the bars outside ±1% sink into the paper; the bar that holds the average turns cobalt
    if (m2 > 0) { const cnt = new Array(Q4.n).fill(0); for (let j = 0; j < N_DAYS; j++) if (m2 >= 1 || clamp((m2 - j / N_DAYS * .7) / .3) >= 1) cnt[Q4.of[j]]++; h4Bars(c, { counts: cnt, keep: [18, 25], dim: mid0, hot: avg > 0 ? 22 : undefined, hotK: avg }); c = pdAbove(c); put(fly, '#7C6F58', .92); }
  }
  h4Axis(c, { a: ax, title: 0 }); if (kxOn() && ax > 0) c = pdAbove(c);
  // the middle, then the edges, pointed out as they are named
  const mid = clamp(ch.mid || 0), tls = clamp(ch.tails || 0);
  if (mid > 0) brace(c, h4X(-1), h4X(1), H4.base + (kxOn() ? 16 : 58), { col: '#2B2824', lw: 3, h: 13, a: mid, k: mid });
  if (tls > 0) { handArrow(c, h4X(-1.9), H4.base - 64, h4X(-4.4), H4.base - 30, tls, { col: '#2B2824', lw: 3, bend: -.1, head: 16 }); handArrow(c, h4X(1.9), H4.base - 64, h4X(4.4), H4.base - 30, tls, { col: '#2B2824', lw: 3, bend: .1, head: 16 }); }
  // % DAILY RETURN: under the strip of ticks, then under the bars
  if (tl > 0 && !(kxOn() && m2 >= .3)) caps2(c, '% daily return', 800, m2 < .3 ? 760 : H4.base + 112, { size: 38, w: 500, align: 'center', a: tl * (m2 < .3 ? 1 - clamp(m2 * 8) : clamp((m2 - .5) * 4)), track: .6 });
  // one bin, measured; the outline the bars make; how many days stand round zero; what 0.04% a day makes in ten years
  { const bn = clamp(ch.bin || 0); if (bn > 0) { const bx = H4.x0 + 27 * H4.bw, yy = H4.base - Q4.cnt[27] * H4.hd - 36; c.save(); c.globalAlpha *= clamp(bn * 3); c.strokeStyle = '#2B2824'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(bx, yy - 12); c.lineTo(bx, yy + 12); c.moveTo(bx + H4.bw, yy - 12); c.lineTo(bx + H4.bw, yy + 12); c.moveTo(bx, yy); c.lineTo(bx + H4.bw, yy); c.stroke(); c.restore(); caps2(c, '0.25%', bx + H4.bw + 22, yy, { size: 42, w: 600, a: clamp(bn * 2 - .6) }); } }
  { const tr = clamp(ch.trace || 0), to = 1 - clamp(ch.traceOut || 0); if (tr > 0 && to > 0) { const pts = []; for (let b = 8; b < 37; b++) { const y = H4.base - Q4.cnt[b] * H4.hd - 5; pts.push([H4.x0 + b * H4.bw, y], [H4.x0 + (b + 1) * H4.bw, y]); } inkLine(c, pts, { col: '#2B2824', lw: 7, k: tr, a: to }); } }
  { const sh = clamp(ch.share || 0); if (sh > 0) { let n = 0; for (let b = 18; b <= 25; b++) n += Q4.cnt[b]; c.save(); c.globalAlpha *= sh; c.font = SANS(64, 700); c.fillStyle = DESK.ink; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(thou(Math.round(n * e(sh))), 1040, 330); c.restore(); caps2(c, 'of 2,528 days', 1042, 386, { size: 32, w: 500, a: sh }); handArrow(c, 1030, 350, 962, 420, sh, { col: '#2B2824', lw: 3, bend: .2, head: 14 }); } }
  { const gw = clamp(ch.grow || 0); if (gw > 0) { const pts = []; for (let i = 0; i <= 60; i++) { const u = i / 60; pts.push([1090 + 400 * u, 560 - 300 * (Math.exp(1.008 * u) - 1) / (Math.exp(1.008) - 1)]); } inkLine(c, pts, { col: DESK.cobalt, lw: 7, k: gw }); const q = pts[Math.round(60 * gw)]; c.save(); c.fillStyle = DESK.cobalt; for (const r of [pts[0], q]) { c.beginPath(); c.arc(r[0], r[1], 10, 0, Math.PI * 2); c.fill(); } c.restore();
    // its two ends and its ten years
    const ga = clamp(gw * 5); c.save(); c.globalAlpha *= ga; c.strokeStyle = '#2B2824'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(1090, 606); c.lineTo(1090 + 400 * e(gw * 2), 606); for (let y = 0; y <= 10; y++) { if (y / 10 > e(gw * 2)) break; c.moveTo(1090 + 40 * y, 606); c.lineTo(1090 + 40 * y, y % 10 ? 614 : 620); } c.stroke(); c.restore(); caps2(c, '10 years', 1290, 648, { size: 36, w: 500, align: 'center', a: ga, track: .4 });
    c.save(); c.globalAlpha *= ga; c.font = SANS(46, 700); c.fillStyle = DESK.cobalt; c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillText('820', 1090, 518); c.globalAlpha *= clamp((gw - .86) / .14); c.fillText('2,247', 1484, 208); c.restore(); } }
  // the average, a hair right of zero: a cobalt line with its light above the bars
  if (avg > 0) {
    // its light, standing over the cobalt bar
    const mx = H4.x0 + 22.5 * H4.bw, bt = H4.base - Q4.cnt[22] * H4.hd, top = bt - 150 * e(avg);
    // (in the collage, a line ruled in the bar's blue up from its top, not a light: the paper world, polish note #30–32)
    if (kxOn()) { c.save(); c.globalAlpha *= avg; c.strokeStyle = DESK.cobalt; c.lineWidth = 3.2; c.lineCap = 'round'; c.setLineDash([10, 7]); c.beginPath(); c.moveTo(mx, bt - 8); c.lineTo(mx, top + 6); c.stroke(); c.restore(); }
    else { c.save(); c.globalAlpha *= avg; const g = c.createLinearGradient(0, top, 0, bt); g.addColorStop(0, 'rgba(150,180,255,0)'); g.addColorStop(1, 'rgba(150,182,255,.95)'); c.shadowColor = 'rgba(80,120,235,.9)'; c.shadowBlur = 14 * _zoom(c); c.fillStyle = g; c.fillRect(mx - 2, top, 4, bt - top); c.restore(); }
  }
  if (tag > 0) { caps2(c, 'Avg +0.04%', 936, 84, { size: 40, w: 500, a: tag, track: .4 }); handArrow(c, 924, 84, H4.x0 + 22.5 * H4.bw + 16, 88, tag, { col: '#2B2824', lw: 2.4, bend: -.06, head: 13 }); }
  // (820 and 2,247 stand at the curve's two ends: the creator's comment 52)
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
