// SC 01's opening on the series' sunlit page (moved onto the kit 2026-11-29; it was a monochrome hook on chalk): two 100-day
// price lines, alike, in the same ink; on the answer the market's chart is lifted onto a heavy card, both are named, and the
// coin's line turns cobalt (the coin is the model).
const _tcD0 = (() => { let best = 0, bv = 1e9; for (let s = 0; s + 100 < 2400; s += 5) { let v = 0; for (let d = s; d < s + 100; d++) v += RET[d] * RET[d]; const g = Math.abs(Math.sqrt(v / 100) - SIG); if (g < bv) { bv = g; best = s; } } return best; })();
const _tcDev = w => Math.max(...w.map(v => Math.abs(v - 100)));
const _tcPx = (() => { const b = [100]; for (let d = 0; d < 100; d++) b.push(DOW[_tcD0 + d + 1] / DOW[_tcD0] * 100); let best = null, bg = 1e9; for (let sd = 101; sd < 160; sd++) { const a = [100]; for (let d = 0; d < 100; d++) a.push(a[d] * (1 + coinDay(sd, d, 20) * .2 / 100)); const g = Math.abs(_tcDev(a) - _tcDev(b)); if (g < bg) { bg = g; best = a; } } return [best, b]; })();
const _tcAll = _tcPx[0].concat(_tcPx[1]), _tcLo = Math.min(..._tcAll), _tcHi = Math.max(..._tcAll);
// the two charts: [name x, plot left, plot right]; the panel behind the market's
const _TC = [[100, 160, 740], [870, 930, 1470]], _TCT = 310, _TCH = 280, _TCPAN = [820, 190, 700, 478];
const _tcPct = v => (v < 0 ? '−' : v > 0 ? '+' : '') + Math.abs(v) + '%';
function _tcText(c, t, x, y, size, w, col, align, a) { if (a <= 0) return; c.save(); c.globalAlpha *= a; c.font = SANS(size, w); c.fillStyle = col; c.textAlign = align || 'left'; c.textBaseline = 'middle'; c.fillText(t, x, y); c.restore(); }
function _tcPanel(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function draw(c, p, ch, x) {
  const out = 1 - eio(clamp(ch.out || 0)); if (out <= 0) return;
  c.save(); c.globalAlpha *= out;
  const a = eout(clamp(ch.in || 0)), dr = clamp(ch.draw || 0), nm = eout(clamp(ch.names || 0)), pn = eio(clamp(ch.tint || 0)), ak = eout(clamp(ch.ask || 0));
  // the question, and the line under it that sets the game
  serif(c, 'Which one is the market?', 100, 112, { size: 56, col: P.ink, w: 700, a: ak });
  _tcText(c, 'Two charts, a hundred days each. One of them is a coin.', 100, 160, 19, 400, P.inkSoft, 'left', a);
  // the answer: the market's chart lifted onto a card
  if (pn > 0) card(c, _TCPAN[0] + _TCPAN[2] / 2, _TCPAN[1] + _TCPAN[3] / 2, _TCPAN[2], _TCPAN[3], { a: pn, lift: 1.7 });
  const Y = v => _TCT + _TCH - (v - _tcLo) / (_tcHi - _tcLo) * _TCH;
  _TC.forEach(([NX, L, R], k) => {
    if (a <= 0) return;
    const dk = k === 1 ? pn : 0, ink = P.ink, soft = P.muted, line = mixc(P.grid, P.slipEdge, dk), stroke = k === 0 ? mixc(P.ink, P.cobalt, nm) : P.ink;
    c.save(); c.globalAlpha *= a * (1 - .35 * clamp(k === 0 ? ch.dimL || 0 : ch.dimR || 0));
    // names: on the answer
    const sb = k === 0 ? (p.subLate ? eout(clamp(ch.sub || 0)) : nm) : nm;
    _tcText(c, k ? 'Market' : 'Coin', NX, 232, 28, 600, ink, 'left', nm);
    _tcText(c, k ? (p.subR || 'The Dow · 100 ordinary days') : '20 flips a day · heads up, tails down', NX, 266, 19, 400, P.inkSoft, 'left', sb);
    if (k === 1 && nm > 0) { c.save(); c.globalAlpha *= nm; c.fillStyle = P.ink; c.beginPath(); c.arc(1352, 232, 5, 0, Math.PI * 2); c.fill(); c.restore(); caps(c, 'The answer', 1368, 232, { size: 15, col: P.ink, track: 3, w: 700, a: nm }); }
    // the guess: a large pale question mark over each chart until the names come
    const q = ak * (1 - nm); if (q > 0) serif(c, '?', (L + R) / 2, _TCT + _TCH / 2 + 10, { size: 170, col: P.muted, align: 'center', w: 700, a: q * .2 });
    // percent-from-day-1 gridlines
    for (let v = Math.ceil((_tcLo - 100) / 5) * 5; v <= _tcHi - 100; v += 5) {
      const y = Y(100 + v); rule(c, L, y, R, y, { col: line, lw: 1 });
      num(c, v ? _tcPct(v) : '0%', L - 12, y, { size: 19, col: P.inkSoft, align: 'right' });
    }
    caps(c, 'Day 1', L, _TCT + _TCH + 40, { size: 18, col: P.inkSoft, track: 2, w: 600 });
    caps(c, 'Day 100', R, _TCT + _TCH + 40, { size: 18, col: P.inkSoft, align: 'right', track: 2, w: 600 });
    // the price line, drawing day by day, with a dot on its last close
    const lag = k === 1 ? (p.lag || 0) : 0, m = Math.floor(clamp((dr - lag) / (1 - lag)) * 100), px = _tcPx[k], X = d => L + d / 100 * (R - L);
    // (a stroke of paint lying on the page: the same weight and the same ink for both until the answer)
    if (m > 0) { const pts = []; for (let d = 0; d <= m; d++) pts.push([X(d), Y(px[d])]); linePath(c, pts, { col: stroke, lw: 3.6, shadow: .7 }); c.fillStyle = stroke; c.beginPath(); c.arc(X(m), Y(px[m]), 6, 0, Math.PI * 2); c.fill(); }
    // maybe the market is just a coin: the coin's line laid faintly over the market's
    const gh = eout(clamp(ch.ghost || 0)); if (k === 1 && gh > 0) { c.save(); c.globalAlpha *= .9 * gh; c.setLineDash([7, 6]); c.strokeStyle = P.cobalt; c.lineWidth = 2.6; c.beginPath(); _tcPx[0].forEach((v, d) => d ? c.lineTo(X(d), Y(v)) : c.moveTo(X(d), Y(v))); c.stroke(); c.restore(); }
    c.restore();
  });
  c.restore();
}
