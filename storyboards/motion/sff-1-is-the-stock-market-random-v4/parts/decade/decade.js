// Scene 3 (references 3a–3d): the Dow's ten years as one ink line; two glass lenses that weigh 20 points at 800 and at
// 2,000; then the same line broken into 2,528 day ticks (% daily return), and the ticks stacked by size into the bars.
const _DC = { x0: 200, x1: 1440, yLo: 716, yHi: 150, pLo: 700, pHi: 2800, tx0: 150, tx1: 1450, ty: 420, tu: 60, A: 600, B: 2320 };
function _dcX(i) { return _DC.x0 + i / N_DAYS * (_DC.x1 - _DC.x0); }
function _dcY(v) { return _DC.yLo - (v - _DC.pLo) / (_DC.pHi - _DC.pLo) * (_DC.yLo - _DC.yHi); }
let _DCP = null;
function _dcPts() { if (!_DCP) { _DCP = []; for (let i = 0; i < DOW.length; i += 2) _DCP.push([_dcX(i), _dcY(DOW[i])]); _DCP.push([_dcX(DOW.length - 1), _dcY(DOW[DOW.length - 1])]); } return _DCP; }
function _dcLens(c, day, k, pct, e) {
  // a glass lens over the line at `day`: it shows what is under it larger. Under it, on the page, 20 points drawn as a
  // cobalt step, small enough that the glass shows it at reading size, to the same percent scale under both lenses (so
  // the step is 2.5 times taller at 800 than at 2,000).
  if (k <= 0) return;
  const x = _dcX(day), y = _dcY(DOW[day]), r = 200, m = 1.75, drop = 1 - e(k), on = clamp(k * 3 - 2);
  if (on > 0) {
    c.save(); c.globalAlpha *= on; c.translate(x, y); c.scale(1 / m, 1 / m); c.translate(-x, -y);
    const h = pct * 46, bx = x - 84, by = y - 40;
    c.strokeStyle = DESK.cobalt; c.lineWidth = 5; c.lineCap = 'butt'; c.beginPath(); c.moveTo(bx, by); c.lineTo(bx, by - h); c.moveTo(bx - 13, by); c.lineTo(bx + 13, by); c.moveTo(bx - 13, by - h); c.lineTo(bx + 13, by - h); c.stroke();
    c.font = SANS(28, 700); c.fillStyle = DESK.cobalt; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillText('+20', bx - 20, by - h / 2);
    c.restore();
  }
  c.save(); c.translate(0, -90 * drop); lens(c, x, y, r, null, { lift: 40 * drop, a: clamp(k * 2.5), m }); c.restore();
}
function _dcNote(c, x, y, lines, n, ax, ay, below) {
  // three lines of plain capitals and a thin arrow to the lens: from under the note (below) or from its right side
  if (n <= 0) return;
  lines.forEach((l, i) => caps2(c, l, x, y + i * 52, { size: 42, w: 500, a: clamp(n - i), track: .4 }));
  if (below) handArrow(c, x + 80, y + 140, ax, ay, clamp(n), { col: '#2B2824', lw: 2.6, bend: -.2, head: 14 }); else handArrow(c, x + 236, y + 54, ax, ay, clamp(n), { col: '#2B2824', lw: 2.6, bend: -.18, head: 14 });
}
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const e = (v) => 1 - Math.pow(1 - clamp(v), 3), eio = (v) => { v = clamp(v); return v < .5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2; };
  const ln = clamp(ch.line || 0), la = clamp(ch.la || 0), lb = clamp(ch.lb || 0), m1 = clamp(ch.ticks || 0), m2 = clamp(ch.stack || 0), fm = clamp(ch.slab || 0), ax = clamp(ch.axis || 0), tl = clamp(ch.title || 0), avg = clamp(ch.avg || 0), tag = clamp(ch.tag || 0), trip = clamp(ch.tripled || 0), gr = clamp(ch.grid === undefined ? 1 : ch.grid);
  const mid0 = clamp(ch.mid || 0);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  // the page the line is printed on: a hairline grid, a stock table showing through at two corners
  const pg = gr * (1 - m1);
  if (pg > 0) {
    // two clippings of the day's stock tables, and over them the page the line is printed on (each lays its own shadow)
    sheet(c, 262, 168, 640, 420, { rot: -.028, col: '#DBD3BF', lift: 5, a: pg, edge: 'rgba(120,108,86,.5)' }, (g) => stockTable(g, -320, -210, 640, 420, 3));
    sheet(c, 1352, 742, 620, 400, { rot: .022, col: '#DBD3BF', lift: 5, a: pg, edge: 'rgba(120,108,86,.5)' }, (g) => stockTable(g, -310, -200, 620, 400, 8));
    sheet(c, 820, 436, 1350, 720, { col: '#F6EDD8', lift: 10, a: pg, r: 2 }, (g) => { g.translate(-820, -436); g.globalAlpha *= .5; g.strokeStyle = '#5E513B'; g.lineWidth = 1.5; g.beginPath(); for (let gx = 200; gx <= 1441; gx += 103.33) { g.moveTo(Math.round(gx) + .5, 130); g.lineTo(Math.round(gx) + .5, 736); } for (let gy = 130; gy <= 737; gy += 101) { g.moveTo(200, Math.round(gy) + .5); g.lineTo(1440, Math.round(gy) + .5); } g.stroke(); });
  }
  // the line, while it is a line
  if (m1 < .7) { c.save(); c.globalAlpha *= 1 - m1 / .7; inkLine(c, _dcPts(), { col: '#2B2824', lw: 5.5, k: ln }); c.restore(); }
  caps2(c, 'Oct 1977 · Dow at 820', 200, 770, { size: 42, w: 400, a: clamp(ch.l0 || 0) * (1 - m1 * 3) * (1 - la), track: .3 });
  caps2(c, 'Oct 1987 · Dow at 2,247', 1440, 104, { size: 42, w: 400, align: 'right', a: clamp(ch.l1 || 0) * (1 - m1 * 3), track: .3 });
  // the two lenses and what they weigh
  _dcLens(c, _DC.A, la, 2.5, e); _dcLens(c, _DC.B, lb, 1.0, e);
  _dcNote(c, 236, 300, ['+20 pts', 'at 800', '= +2.5%'], (ch.na || 0) * clamp(la * 3), _dcX(_DC.A) - 70, _dcY(DOW[_DC.A]) - 204, 1);
  _dcNote(c, 800, 250, ['+20 pts', 'at 2,000', '= +1.0%'], (ch.nb || 0) * clamp(lb * 3), _dcX(_DC.B) - 210, _dcY(DOW[_DC.B]) - 20, 0);
  // the days: on the line, then ticks on a zero line in date order, then stacked by size into their bins
  if (m1 > 0) {
    const k1 = eio(m1), stone = m2 > 0;
    if (m2 < 1) { c.save(); c.globalAlpha *= clamp(m1 * 2) * (1 - m2); c.strokeStyle = '#1F1C18'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(_DC.tx0 - 24, _DC.ty); c.lineTo(_DC.tx1 + 24, _DC.ty); c.stroke(); c.restore(); }
    const still = [], fly = [], done = [];
    for (let j = 0; j < N_DAYS; j++) {
      const r = RET[j], xa = _dcX(j + 1), ya = _dcY(DOW[j + 1]), xb = _DC.tx0 + j / N_DAYS * (_DC.tx1 - _DC.tx0), hb = Math.max(1.2, Math.abs(r) * _DC.tu);
      const tx = lerp(xa, xb, k1), top0 = lerp(ya, _DC.ty - Math.max(r, 0) * _DC.tu, k1), h0 = lerp(1.6, hb, k1);
      if (m2 <= 0) { still.push(tx - .9, top0, 1.8, h0); continue; }
      const u = eio(clamp((m2 - j / N_DAYS * .7) / .3));
      if (u <= 0) { still.push(tx - .9, top0, 1.8, h0); continue; }
      const b = Q4.of[j], bx = H4.x0 + b * H4.bw + 1.5, by = H4.base - (Q4.row[j] + 1) * H4.hd, bwid = H4.bw - 3;
      if (u >= 1) continue;
      const arc = Math.sin(Math.PI * u) * (14 + 26 * hash(j, 7)), wu = Math.pow(u, 7);
      fly.push(lerp(tx - .7, bx, wu > .02 ? lerp(u, 1, wu) : u) , lerp(top0, by, u) - arc, lerp(1.6, bwid, wu), lerp(h0, H4.hd + .3, Math.sqrt(u)));
    }
    const put = (arr, col, al) => { if (!arr.length) return; c.save(); c.globalAlpha *= al; c.fillStyle = col; c.beginPath(); for (let i = 0; i < arr.length; i += 4) c.rect(arr[i], arr[i + 1], arr[i + 2], arr[i + 3]); c.fill(); c.restore(); };
    // the landed days, as the flat stacks they make (drawn as whole columns: the count that has landed in each bin)
    if (m2 > 0) { const cnt = new Array(Q4.n).fill(0); for (let j = 0; j < N_DAYS; j++) if (clamp((m2 - j / N_DAYS * .7) / .3) >= 1) cnt[Q4.of[j]]++; c.save(); c.globalAlpha *= 1 - fm; c.fillStyle = '#B3A283'; cnt.forEach((n, b) => { if (n) c.fillRect(H4.x0 + b * H4.bw + 1.5, H4.base - n * H4.hd, H4.bw - 3, n * H4.hd); }); c.restore(); }
    put(still, '#4A4338', clamp(m1 * 1.6) * .78); put(fly, '#6A5E4A', .9);
    // the bars: those round zero take colour while they are spoken of; the one that holds the average turns cobalt
    if (fm > 0) { h4Bars(c, { a: fm, tint: mid0 > 0 ? [[20, 23, '#C79A2E', .8 * mid0]] : null, hot: avg > 0 ? 22 : undefined, hotK: avg }); c = pdAbove(c); }
  }
  h4Axis(c, { a: ax, title: 0 });
  // the middle, then the edges, pointed out as they are named
  const mid = clamp(ch.mid || 0), tls = clamp(ch.tails || 0);
  if (mid > 0) brace(c, h4X(-1), h4X(1), H4.base + 58, { col: '#2B2824', lw: 3, h: 13, a: mid, k: mid });
  if (tls > 0) { handArrow(c, h4X(-1.9), H4.base - 64, h4X(-4.4), H4.base - 30, tls, { col: '#2B2824', lw: 3, bend: -.1, head: 16 }); handArrow(c, h4X(1.9), H4.base - 64, h4X(4.4), H4.base - 30, tls, { col: '#2B2824', lw: 3, bend: .1, head: 16 }); }
  // % DAILY RETURN: under the strip of ticks, then under the bars
  if (tl > 0) caps2(c, '% daily return', 800, m2 < .5 ? 760 : H4.base + 112, { size: 38, w: 500, align: 'center', a: tl * Math.abs(Math.cos(Math.PI * clamp(m2 * 1.4))), track: .6 });
  // the average, a hair right of zero: a cobalt line with its light above the bars
  if (avg > 0) {
    // its light, standing over the cobalt bar
    const mx = H4.x0 + 22.5 * H4.bw, bt = H4.base - Q4.cnt[22] * H4.hd, top = bt - 150 * e(avg);
    c.save(); c.globalAlpha *= avg; const g = c.createLinearGradient(0, top, 0, bt); g.addColorStop(0, 'rgba(150,180,255,0)'); g.addColorStop(1, 'rgba(150,182,255,.95)'); c.shadowColor = 'rgba(80,120,235,.9)'; c.shadowBlur = 14 * _zoom(c); c.fillStyle = g; c.fillRect(mx - 2, top, 4, bt - top); c.restore();
  }
  if (tag > 0) { caps2(c, 'Avg +0.04%', 936, 84, { size: 40, w: 500, a: tag, track: .4 }); handArrow(c, 924, 84, H4.x0 + 22.5 * H4.bw + 16, 88, tag, { col: '#2B2824', lw: 2.4, bend: -.06, head: 13 }); }
  if (trip > 0) { caps2(c, '820 → 2,247', 936, 146, { size: 40, w: 500, a: trip, track: .4 }); caps2(c, 'in ten years', 936, 192, { size: 26, w: 400, a: trip, col: DESK.inkSoft }); }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
