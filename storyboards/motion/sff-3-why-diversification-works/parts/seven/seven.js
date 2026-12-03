// Seven kinds of stocks in one year, on the black torn sheet: a paper square for each on a chalk scale. 2000: they end
// 45 points apart; 2008: all seven fall together, −29% to −43%. A small chalk square of the mix beside them, whole again
// as its correlation runs to one; and bonds, the one square above the line. (The hook plays 2008 alone: spread 0, fall 1.)
const _S7 = { x: 800, y: 470, w: 1480, h: 800, y0: 330, u: 7.2, x0: 304, dx: 124, bx: 1326, qx: 1226, qy: 468, qs: 200 };
const _s7Y = (v) => _S7.y0 - v * _S7.u;
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return; const K = _S7;
  const hd = clamp(ch.head === undefined ? 1 : ch.head), yr = clamp(ch.year || 0), til = ch.tiles || 0, nm = clamp(ch.names || 0), sp = ch.spread || 0, fa = ch.fall || 0, fg = clamp(ch.figs || 0), br = clamp(ch.bracket || 0), nt = clamp(ch.note || 0), sq = clamp(ch.sq || 0), rho = ch.rho === undefined ? .2 : ch.rho, bd = clamp(ch.bonds || 0), pk = clamp(ch.pick || 0), ok = clamp(ch.ok || 0), pn = ch.panic || 0, lb = clamp(ch.loopB || 0), wh = clamp(ch.whole || 0), tie = clamp(ch.tie || 0);
  const pf = pn - Math.floor(pn), sh = pf > 0 ? [9, 18, 14][Math.min(2, Math.floor(pn))] * Math.sin(pf * Math.PI * 6) * (1 - pf) : 0;   // all seven shudder as one
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  sheet(c, K.x, K.y, K.w, K.h, { lift: 17, rot: -.004, kx: { torn: 'lrtb', dark: 1 } }, (g) => {
    g.translate(-K.x, -K.y);
    g.strokeStyle = 'rgba(170,180,190,.15)'; g.lineWidth = 2; g.beginPath(); for (let v = 20; v >= -40; v -= 10) { if (v === 0) continue; g.moveTo(240, _s7Y(v)); g.lineTo(1136, _s7Y(v)); } g.stroke();
    for (let v = 20; v >= -40; v -= 20) e2T(g, (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + '%', 224, _s7Y(v), { size: 30, w: 500, col: E3.chalkSoft, align: 'right' });
  });
  chalkLine(c, [[240, K.y0], [1136 + 290 * clamp(bd * 4), K.y0]], { col: E3.chalk, lw: 4.5, dust: .5, seed: 3 });
  if (hd > 0) { e2T(c, '2000', 150, 136, { size: 96, w: 700, font: 'serif', col: E3.chalk, align: 'left', a: hd * (1 - yr), rise: -14 }); e2T(c, '2008', 150, 136, { size: 96, w: 700, font: 'serif', col: E3.chalk, align: 'left', a: hd * yr, rise: 14 }); e2T(c, 'SEVEN KINDS OF STOCKS', 430, 142, { size: 30, w: 600, col: E3.chalkSoft, align: 'left', track: 1, a: hd }); }
  // the seven squares, each where its year left it (one near the sheet's top carries its figure beside it)
  const vals = E3.seven.map((r, i) => { const s = e2IO(clamp(sp * 1.5 - i * .07)), f = e2IO(clamp(fa * 1.25 - i * .035)); return lerp(r[2] * s, r[3], f); });
  const list = [], col = (v) => mixc('#CDB99E', v > 0 ? E3.up : E3.down, clamp(Math.abs(v) / 2.5));
  E3.seven.forEach((r, i) => { const k = e2Back(clamp(til - i)); if (k <= 0) return; list.push({ x: K.x0 + i * K.dx, y: _s7Y(vals[i]) + sh, s: 58 * k, h: 9, col: col(vals[i]), id: i, lift: 26 * (1 - clamp(til - i)) }); });
  const bv = E3.bonds[1] * e2IO(clamp(bd * 1.6 - .5)); if (bd > 0) { const k = e2Back(clamp(bd * 3)); list.push({ x: K.bx, y: _s7Y(bv), s: 58 * k, h: 9, col: col(bv), id: 9, lift: 26 * (1 - clamp(bd * 3)) }); }
  if (list.length) e2Tiles(c, list, { pool: 's7' });
  const d = pdAbove(c, .4);
  E3.seven.forEach((r, i) => { const X = K.x0 + i * K.dx; if (nm > 0) { const k = clamp(nm * 2.2 - i * .16); e3C(d, r[0], X, r[1] ? 716 : 733, { size: 24, col: E3.chalkSoft, a: k, track: .4 }); if (r[1]) e3C(d, r[1], X, 748, { size: 24, col: E3.chalkSoft, a: k, track: .4 }); }
    const v = vals[i]; if (fg > 0 && Math.abs(v) >= .5) { const mx = Math.max(...vals), mn = Math.min(...vals), top = v === mx || v === mn, big = pk > 0 && top; const hi = clamp((v - 14) / 4); e2T(d, sgn(v, 0), X - 46 * hi, _s7Y(v) + sh + (v >= 0 ? -50 * (1 - hi) : 52), { size: big ? lerp(30, 42, pk) : 30, w: big ? 700 : 500, col: v > 0 ? E3.paleLit : E3.lit, a: fg * (pk > 0 && !top ? 1 - .35 * pk : 1), align: hi > .5 ? 'right' : 'center' }); } });
  if (tie > 0) chalkLine(d, [[K.x0 - 56, 770], [K.x0 - 56, 786], [K.x0 + 6 * K.dx + 56, 786], [K.x0 + 6 * K.dx + 56, 770]], { col: E3.chalk, lw: 4, dust: .4, k: tie, seed: 21 });   // one bracket under all seven names
  if (bd > 0) { e3C(d, 'BONDS', K.bx, 196, { size: 30, a: clamp(bd * 4), track: 1 }); if (bv > .5) e2T(d, sgn(bv, 0), K.bx, _s7Y(bv) - 50, { size: 42, w: 700, col: E3.paleLit }); }
  // how far apart they ended
  if (br > 0) { const mx = Math.max(...vals), mn = Math.min(...vals), y0 = _s7Y(mx) - 26, y1 = _s7Y(mn) + 26, X = 1136; chalkLine(d, [[X - 16, y0], [X, y0], [X, y1], [X - 16, y1]], { col: E3.chalk, lw: 4, dust: .5, k: br, seed: 5 }); e3C(d, Math.round(mx - mn) + ' POINTS', X + 20, (y0 + y1) / 2, { size: 34, align: 'left', a: clamp(br * 2 - 1), track: .6 }); }
  if (ok > 0) chalkLine(d, [[1166, 392], [1188, 416], [1236, 362]], { col: E3.chalk, lw: 6, dust: .5, k: ok, seed: 13 });
  if (lb > 0) markerLoop(d, K.bx, 252, 96, 104, lb, { col: E3.chalk, lw: 4.5, turns: 1.08, seed: 4 });
  if (nt > 0) e3C(d, '0 UP · 7 DOWN', 676, 232, { size: 46, a: nt, track: 1.5, rise: 12 });
  // the square of the mix, small: the pieces two stocks share fill as the correlation runs to one
  if (sq > 0) {
    const q = K.qs, X = K.qx, Y = K.qy, h = q / 2, r = clamp(rho); e3Box(d, X, Y, q, q, { k: clamp(sq * 2), seed: 7 }); if (wh < 1) { chalkLine(d, [[X + h, Y], [X + h, Y + q]], { col: E3.chalk, lw: 3, dust: .3, k: clamp(sq * 2 - .6), a: 1 - wh, seed: 8 }); chalkLine(d, [[X, Y + h], [X + q, Y + h]], { col: E3.chalk, lw: 3, dust: .3, k: clamp(sq * 2 - .8), a: 1 - wh, seed: 9 }); }
    const f0 = clamp(sq * 2 - 1), f = f0 * (1 - wh); e3Fill(d, X + 5, Y + h + 5, h - 10, h - 10, { a: f }); e3Fill(d, X + h + 5, Y + 5, h - 10, h - 10, { a: f }); if (wh > 0) e3Fill(d, X + 5, Y + 5, q - 10, q - 10, { a: f0 * wh });
    e3Hatch(d, X + 5, Y + 5, h - 10, h - 10, { a: .5 * f }); e3Hatch(d, X + h + 5, Y + h + 5, h - 10, h - 10, { a: .5 * f });
    e3Fill(d, X + h - 5 - (h - 10) * r, Y + 5, (h - 10) * r, h - 10, { a: f }); e3Fill(d, X + h + 5, Y + h + 5, (h - 10) * r, h - 10, { a: f });
    e3C(d, 'CORRELATION', X + h, Y + q + 40, { size: 28, col: E3.chalkSoft, a: f0, track: 1 }); e3C(d, ((r1) => r1 >= 1 ? '1' : r1.toFixed(1))(Math.round(rho * 10) / 10), X + h, Y + q + 86, { size: 56, w: 700, a: f0 });
    if (wh > 0) chalkLine(d, [[X - 9, Y - 9], [X + q + 9, Y - 9], [X + q + 9, Y + q + 9], [X - 9, Y + q + 9], [X - 9, Y - 9]], { col: E3.chalk, lw: 6.5, dust: .5, k: wh, seed: 15 });
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
