// Scene 3 (references 3a–3d): the Dow's ten years as one ink line; two glass lenses that weigh 20 points at 800 and at
// 2,000; then the same line broken into 2,528 day ticks (% daily return), and the ticks stacked by size into the bars.
const _DC = { x0: 200, x1: 1440, yLo: 770, yHi: 170, pLo: 700, pHi: 2800, tx0: 150, tx1: 1450, ty: 420, tu: 60, A: 600, B: 2320 };
function _dcX(i) { return _DC.x0 + i / N_DAYS * (_DC.x1 - _DC.x0); }
function _dcY(v) { return _DC.yLo - (v - _DC.pLo) / (_DC.pHi - _DC.pLo) * (_DC.yLo - _DC.yHi); }
let _DCP = null;
function _dcPts() { if (!_DCP) { _DCP = []; for (let i = 0; i < DOW.length; i += 2) _DCP.push([_dcX(i), _dcY(DOW[i])]); _DCP.push([_dcX(DOW.length - 1), _dcY(DOW[DOW.length - 1])]); } return _DCP; }
function _dcLens(c, day, k, pct, e) {
  // a lens over the line at `day`: under it the line twice as large, and 20 points drawn as a cobalt step, to the same
  // percent scale in both lenses (so the step is 2.5 times taller at 800 than at 2,000)
  if (k <= 0) return;
  const x = _dcX(day), y = _dcY(DOW[day]), r = 175, m = 2.1, drop = 1 - e(k);
  c.save(); c.translate(0, -90 * drop); c.globalAlpha *= clamp(k * 2.5);
  lens(c, x, y, r, (g) => {
    g.save(); g.translate(x, y); g.scale(m, m); g.translate(-x, -y); inkLine(g, _dcPts(), { col: '#2B2824', lw: 3.6 }); g.restore();
    const h = pct * 52, bx = x + 62, by = y + 56;
    g.strokeStyle = DESK.cobalt; g.lineWidth = 5; g.lineCap = 'butt'; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx, by - h); g.moveTo(bx - 13, by); g.lineTo(bx + 13, by); g.moveTo(bx - 13, by - h); g.lineTo(bx + 13, by - h); g.stroke();
    g.font = SANS(24, 700); g.fillStyle = DESK.cobalt; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('+20', bx + 20, by - h / 2);
  }, { lift: 40 * drop });
  c.restore();
}
function _dcNote(c, x, y, lines, n, ax, ay, below) {
  // three lines of plain capitals and a thin arrow to the lens: from under the note (below) or from its right side
  if (n <= 0) return;
  lines.forEach((l, i) => caps2(c, l, x, y + i * 46, { size: 36, w: 500, a: clamp(n - i), track: .4 }));
  if (below) handArrow(c, x + 70, y + 124, ax, ay, clamp(n), { col: '#2B2824', lw: 2.6, bend: -.2, head: 14 }); else handArrow(c, x + 196, y + 50, ax, ay, clamp(n), { col: '#2B2824', lw: 2.6, bend: -.18, head: 14 });
}
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const e = (v) => 1 - Math.pow(1 - clamp(v), 3), eio = (v) => { v = clamp(v); return v < .5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2; };
  const ln = clamp(ch.line || 0), la = clamp(ch.la || 0), lb = clamp(ch.lb || 0), m1 = clamp(ch.ticks || 0), m2 = clamp(ch.stack || 0), fm = clamp(ch.slab || 0), ax = clamp(ch.axis || 0), tl = clamp(ch.title || 0), avg = clamp(ch.avg || 0), tag = clamp(ch.tag || 0), trip = clamp(ch.tripled || 0), gr = clamp(ch.grid === undefined ? 1 : ch.grid);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  // the page the line is printed on: a hairline grid, a stock table showing through at two corners
  const pg = gr * (1 - m1);
  if (pg > 0) {
    if (_asset('sff-newsprint')) { for (const [rx, ry, rw, rh] of [[0, 0, 640, 250], [960, 640, 640, 260]]) { c.save(); c.beginPath(); c.rect(rx, ry, rw, rh); c.clip(); c.globalAlpha *= .2 * pg; pic(c, 'sff-newsprint', W / 2, H / 2, W * 1.12, H * 1.12, { a: 1, depth: 0 }); c.restore(); } }
    c.save(); c.globalAlpha *= .6 * pg; c.strokeStyle = DESK.gridInk; c.lineWidth = 1; c.beginPath(); for (let gx = 200; gx <= 1441; gx += 103.33) { c.moveTo(Math.round(gx) + .5, 150); c.lineTo(Math.round(gx) + .5, 790); } for (let gy = 150; gy <= 791; gy += 106.66) { c.moveTo(200, Math.round(gy) + .5); c.lineTo(1440, Math.round(gy) + .5); } c.stroke(); c.restore();
  }
  // the line, while it is a line
  if (m1 < .7) { c.save(); c.globalAlpha *= 1 - m1 / .7; inkLine(c, _dcPts(), { col: '#2B2824', lw: 5, k: ln }); c.restore(); }
  caps2(c, 'Oct 1977 · 820', 200, 826, { size: 33, w: 400, a: clamp(ch.l0 || 0) * (1 - m1 * 3), track: .3 });
  caps2(c, 'Oct 1987 · 2,247', 1440, 176, { size: 33, w: 400, align: 'right', a: clamp(ch.l1 || 0) * (1 - m1 * 3), track: .3 });
  // the two lenses and what they weigh
  _dcLens(c, _DC.A, la, 2.5, e); _dcLens(c, _DC.B, lb, 1.0, e);
  _dcNote(c, 240, 392, ['+20 pts', 'at 800', '= +2.5%'], (ch.na || 0) * clamp(la * 3), _dcX(_DC.A) - 60, _dcY(DOW[_DC.A]) - 182, 1);
  _dcNote(c, 860, 300, ['+20 pts', 'at 2,000', '= +1.0%'], (ch.nb || 0) * clamp(lb * 3), _dcX(_DC.B) - 184, _dcY(DOW[_DC.B]) - 16, 0);
  // the days: on the line, then ticks on a zero line in date order, then stacked by size into their bins
  if (m1 > 0) {
    const k1 = eio(m1), stone = m2 > 0;
    if (m2 < 1) { c.save(); c.globalAlpha *= clamp(m1 * 2) * (1 - m2); c.strokeStyle = '#2B2824'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(_DC.tx0 - 20, _DC.ty + .5); c.lineTo(_DC.tx1 + 20, _DC.ty + .5); c.stroke(); c.restore(); }
    const still = [], fly = [], done = [];
    for (let j = 0; j < N_DAYS; j++) {
      const r = RET[j], xa = _dcX(j + 1), ya = _dcY(DOW[j + 1]), xb = _DC.tx0 + j / N_DAYS * (_DC.tx1 - _DC.tx0), hb = Math.max(1.2, Math.abs(r) * _DC.tu);
      const tx = lerp(xa, xb, k1), top0 = lerp(ya, _DC.ty - Math.max(r, 0) * _DC.tu, k1), h0 = lerp(1.6, hb, k1);
      if (m2 <= 0) { still.push(tx - .7, top0, 1.4, h0); continue; }
      const u = eio(clamp((m2 - j / N_DAYS * .58) / .42));
      if (u <= 0) { still.push(tx - .7, top0, 1.4, h0); continue; }
      const b = BIN_OF[j], bx = H4.x0 + b * H4.bw + 1.5, by = H4.base - (ROW_OF[j] + 1) * H4.hd, bwid = H4.bw - 3;
      if (u >= 1) continue;
      const arc = Math.sin(Math.PI * u) * (14 + 26 * hash(j, 7)), wu = u * u * u * u;
      fly.push(lerp(tx - .7, bx, wu > .02 ? lerp(u, 1, wu) : u) , lerp(top0, by, u) - arc, lerp(1.6, bwid, wu), lerp(h0, H4.hd + .3, Math.sqrt(u)));
    }
    const put = (arr, col, al) => { if (!arr.length) return; c.save(); c.globalAlpha *= al; c.fillStyle = col; c.beginPath(); for (let i = 0; i < arr.length; i += 4) c.rect(arr[i], arr[i + 1], arr[i + 2], arr[i + 3]); c.fill(); c.restore(); };
    // the landed days, as the flat stacks they make (drawn as whole columns: the count that has landed in each bin)
    if (m2 > 0) { const cnt = new Array(22).fill(0); for (let j = 0; j < N_DAYS; j++) if (clamp((m2 - j / N_DAYS * .58) / .42) >= 1) cnt[BIN_OF[j]]++; c.save(); c.globalAlpha *= 1 - fm; c.fillStyle = DESK.stone; cnt.forEach((n, b) => { if (n) c.fillRect(H4.x0 + b * H4.bw + 1.5, H4.base - n * H4.hd, H4.bw - 3, n * H4.hd); }); c.restore(); }
    put(still, '#2B2824', clamp(m1 * 1.6)); put(fly, '#6A5E4A', .9);
    if (fm > 0) h4Bars(c, { a: fm });
  }
  h4Axis(c, { a: ax, title: 0 });
  // % DAILY RETURN: under the strip of ticks, then under the bars
  if (tl > 0) caps2(c, '% daily return', 800, m2 < .5 ? 760 : H4.base + 92, { size: 31, w: 500, align: 'center', a: tl * Math.abs(Math.cos(Math.PI * clamp(m2 * 1.4))), track: .6 });
  // the average, a hair right of zero: a cobalt line with its light above the bars
  if (avg > 0) {
    const mx = h4X(MU), top = H4.base - 660 * e(avg);
    c.save(); c.globalAlpha *= avg; const g = c.createLinearGradient(0, top, 0, H4.base - 520); g.addColorStop(0, 'rgba(90,130,230,0)'); g.addColorStop(1, 'rgba(90,130,230,.55)'); c.fillStyle = g; c.fillRect(mx - 9, top, 18, Math.max(0, H4.base - 520 - top));
    c.fillStyle = DESK.cobalt; c.fillRect(mx - 2.5, Math.max(top, H4.base - 548), 5, H4.base - Math.max(top, H4.base - 548)); c.fillStyle = '#7FA2EC'; c.fillRect(mx - 2.5, Math.max(top, H4.base - 548), 1.5, H4.base - Math.max(top, H4.base - 548)); c.restore();
  }
  if (tag > 0) { caps2(c, 'Avg +0.04%', 930, 158, { size: 33, w: 500, a: tag, track: .4 }); handArrow(c, 918, 158, h4X(MU) + 18, 162, tag, { col: '#2B2824', lw: 2.4, bend: -.06, head: 13 }); }
  if (trip > 0) { caps2(c, '820 → 2,247', 1160, 250, { size: 44, w: 500, a: trip, track: .4 }); caps2(c, 'in ten years', 1160, 298, { size: 26, w: 400, a: trip, col: DESK.inkSoft }); }
  c.restore();
}
