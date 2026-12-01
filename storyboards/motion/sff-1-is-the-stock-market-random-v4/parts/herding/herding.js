// Scene 6's reason (reference 6b, comment 42): at the left two boxes of pushes, INDEPENDENT (stone arrows pointing every
// way, each turning on its own clock) and below it the same arrows until, one after its neighbour, they turn down and
// crimson: HERDING. At the right the day they are watching: a candlestick chart whose price falls 5% before lunch, and
// as the arrows line up, goes on falling.
function _hdArrow(c, x, y, ang, len, col, a, sc = 1) {
  c.save(); c.translate(x, y); c.rotate(ang); c.scale(sc, sc); c.globalAlpha *= a;
  const pth = () => { c.beginPath(); c.moveTo(-len / 2, -12); c.lineTo(len / 2 - 48, -12); c.lineTo(len / 2 - 48, -32); c.lineTo(len / 2, 0); c.lineTo(len / 2 - 48, 32); c.lineTo(len / 2 - 48, 12); c.lineTo(-len / 2, 12); c.closePath(); };
  c.save(); c.rotate(-ang); c.translate(-5, 8); c.rotate(ang); c.globalAlpha *= .22; c.filter = 'blur(' + (3 * _zoom(c)).toFixed(1) + 'px)'; c.fillStyle = 'rgb(58,46,30)'; pth(); c.fill(); c.restore();
  c.fillStyle = col; pth(); c.fill(); c.restore();
}
// the day, a candle every fifteen minutes from 9:30 to 4:00 (26): −5% by noon (the tenth), then the rush, −12.4% at the close
const _HD_DAY = (() => {
  const close = [0, .5, -.2, -.9, -.6, -1.7, -2.4, -2.1, -3.4, -4.3, -5, -5.3, -6.1, -5.8, -6.9, -7.8, -7.5, -8.6, -9.4, -9.9, -9.6, -10.6, -11.2, -11.6, -11.9, -12.2, -12.4], v = [];
  for (let i = 0; i < 26; i++) { const o = close[i], cl = close[i + 1]; v.push({ o, c: cl, hi: Math.max(o, cl) + .18 + .42 * hash(i, 61), lo: Math.min(o, cl) - .18 - .42 * hash(i, 62) }); }
  return v;
})();
const STAGE = { live: true };
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const e = (v) => 1 - Math.pow(1 - clamp(v), 3), top = clamp(ch.top || 0), l1 = clamp(ch.lab1 || 0), bot = clamp(ch.bot || 0), turn = clamp(ch.turn || 0), l2 = clamp(ch.lab2 || 0), sg = clamp(ch.surge || 0), cht = clamp(ch.chart || 0), dy = ch.day || 0, n5 = clamp(ch.five || 0), t = (x && x.t) || 0;
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  const BX = 60, BW = 800, BH = 292, NC = 6;
  // each box is a card lying on the desk
  const box = (y0, k) => { sheet(c, BX + BW / 2, y0 + BH / 2, BW, BH, { col: '#F6EEDB', lift: 8, a: k, r: 2, edge: 'rgba(60,50,36,.6)', kx: { stack: 1 } }); c.save(); c.globalAlpha *= k; c.strokeStyle = 'rgba(96,80,54,.3)'; c.lineWidth = 1; c.beginPath(); for (let gx = BX + BW / NC; gx < BX + BW - 2; gx += BW / NC) { c.moveTo(Math.round(gx) + .5, y0); c.lineTo(Math.round(gx) + .5, y0 + BH); } c.moveTo(BX, y0 + BH / 2 + .5); c.lineTo(BX + BW, y0 + BH / 2 + .5); c.stroke(); c.restore(); };
  const free = (i, row) => { const rate = .16 + .2 * hash(i, 21 + row), s = t * rate + hash(i, 22 + row) * 7, st = Math.floor(s), f = s - st, a0 = hash(i * 7 + row, st - 1) * Math.PI * 2, a1 = hash(i * 7 + row, st) * Math.PI * 2, u = clamp(f / .35); return a0 + (a1 - a0) * u * u * (3 - 2 * u); };
  const CW = BW / NC, cxOf = (i) => BX + CW * (i % NC + .5);
  // above: independent
  if (top > 0) {
    box(64, top);
    for (let i = 0; i < NC * 2; i++) { const k = e(clamp(top * 2.4 - i / 12 * 1.4)), col = hash(i, 31) < .35 ? '#8A7B60' : '#B3A283'; _hdArrow(c, cxOf(i) + (hash(i, 41) - .5) * 14, 137 + Math.floor(i / NC) * 146 + (hash(i, 42) - .5) * 10, free(i, 0), (112 + 10 * hash(i, 43)) * k, col, k); }
    caps2(c, 'Independent', BX + BW / 2, 406, { size: 52, w: 500, align: 'center', a: l1, track: 1.5, col: '#4D4232' });
  }
  // below: the same pushes until each does what its neighbour did, the ones nearest the chart first
  if (bot > 0) {
    box(470, bot);
    for (let i = 0; i < NC * 2; i++) {
      const col6 = i % NC, row = Math.floor(i / NC), order = (NC - 1 - col6) / NC * .72 + row * .08, u = e(clamp((turn - order) / .2)), k = e(clamp(bot * 2.4 - i / 12 * 1.4));
      const fa = free(i, 3), base = fa % (Math.PI * 2), d = ((Math.PI / 2 - base + Math.PI * 3) % (Math.PI * 2)) - Math.PI, ang = fa + d * u;
      _hdArrow(c, cxOf(i) + (hash(i, 44) - .5) * 14 * (1 - u), 543 + row * 146 + (hash(i, 45) - .5) * 10 * (1 - u) + 12 * Math.sin(Math.PI * clamp(sg * 2 - 1 + (hash(i, 47) - .5) * .4)) * u, ang, (112 + 10 * hash(i, 46)) * k, mixc(hash(i, 33) < .35 ? '#8A7B60' : '#B3A283', hash(i, 34) < .45 ? '#8E1A2C' : DESK.crimson, u), k);
    }
    caps2(c, 'Herding', BX + BW / 2, 812, { size: 52, w: 600, align: 'center', a: l2, track: 1.5, col: '#8E1A2C' });
  }
  // at the right: the day they are watching
  if (cht > 0) {
    const SX = 920, SW = 628, SY = 64, SH = 698, X0 = SX + 104, X1 = SX + SW - 34, YT = SY + 132, U = 36, X = (i) => X0 + (X1 - X0) * (i + .5) / 26, Y = (v) => YT - v * U, off = 60 * (1 - e(cht));
    sheet(c, SX + SW / 2, SY + SH / 2 + off, SW, SH, { col: '#F6EEDB', lift: 10, a: cht, r: 2, edge: 'rgba(60,50,36,.6)', kx: { stack: 2, clip: [246, -338, .1, 1.1] } }, (g) => {
      g.translate(-(SX + SW / 2), -(SY + SH / 2));
      caps2(g, 'The market, one day', X0, SY + 46, { size: 30, w: 600, track: .6 });
      g.strokeStyle = 'rgba(96,80,54,.32)'; g.lineWidth = 1.2; g.beginPath(); for (const v of [0, -2.5, -5, -7.5, -10, -12.5]) { g.moveTo(X0, Y(v)); g.lineTo(X1, Y(v)); } for (let h = 0; h <= 26; h += 5.2) { g.moveTo(X0 + (X1 - X0) * h / 26, Y(1)); g.lineTo(X0 + (X1 - X0) * h / 26, Y(-13.2)); } g.stroke();
      g.font = SANS(28, 500); g.fillStyle = DESK.ink; g.textBaseline = 'middle'; g.textAlign = 'right'; for (const v of [0, -5, -10]) g.fillText(v ? '−' + -v + '%' : '0%', X0 - 14, Y(v));
      g.textAlign = 'left'; g.fillText('9:30', X0, Y(-13.2) + 34); g.textAlign = 'center'; g.fillText('noon', X0 + (X1 - X0) * 10 / 26, Y(-13.2) + 34); g.textAlign = 'right'; g.fillText('4:00', X1, Y(-13.2) + 34);
    });
    // the candles: down crimson, up cobalt; the one forming moves as it forms
    const cnt = Math.min(26, Math.ceil(dy)), BWc = 13;
    c.save(); c.translate(0, off);
    for (let i = 0; i < cnt; i++) {
      const q = _HD_DAY[i], f = clamp(dy - i), w = Math.sin(Math.PI * Math.min(1, f * 1.2)) * .25 * (1 - f), cl = lerp(q.o, q.c, f) + w, hi = Math.max(q.o, lerp(q.o, q.hi, f)), lo = Math.min(q.o, cl, lerp(q.o, q.lo, f)), col = cl <= q.o ? '#A8223A' : '#2450A6';
      c.save(); c.strokeStyle = col; c.lineWidth = 2.6; c.beginPath(); c.moveTo(X(i), Y(hi)); c.lineTo(X(i), Y(lo)); c.stroke(); c.restore();
    }
    for (let i = 0; i < cnt; i++) { const q = _HD_DAY[i], f = clamp(dy - i), cl = lerp(q.o, q.c, f), yb = Math.max(Y(q.o), Y(cl)), yt = Math.min(Y(q.o), Y(cl)); c.save(); c.globalAlpha *= .24; c.fillStyle = 'rgb(58,46,30)'; c.fillRect(X(i) - BWc / 2 - 3, yt + 4, BWc, Math.max(3, yb - yt)); c.restore(); c.fillStyle = cl <= q.o ? '#A8223A' : '#2450A6'; c.fillRect(X(i) - BWc / 2, yt, BWc, Math.max(3, yb - yt)); }
    // −5% before lunch, pointed out
    if (n5 > 0) { c.save(); c.globalAlpha *= n5; c.strokeStyle = DESK.crimson; c.lineWidth = 2.6; c.setLineDash([10, 8]); c.beginPath(); c.moveTo(X0, Y(-5)); c.lineTo(X0 + (X1 - X0) * n5, Y(-5)); c.stroke(); c.restore(); caps2(c, '−5% before lunch', X1 - 2, Y(-5) - 28, { size: 27, w: 600, align: 'right', a: n5, col: DESK.crimson, track: .4 }); }
    c.restore();
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
