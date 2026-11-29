// A coin and the market side by side: 100 days each, alike; then each pulled back to ten years of daily returns, where only the market has an October 1987.
const _tcCoin = (() => { const o = []; for (let d = 0; d < 2528; d++) o.push(coinDay(31, d, 20) * .2); return o; })();
const _tcMkt = RET.slice(1).concat([CRASH]);
const _tcWorst = (() => { let m = 0; for (let i = 0; i < _tcCoin.length; i++) if (_tcCoin[i] < _tcCoin[m]) m = i; return m; })();
// 100 ordinary days of the Dow (daily sigma nearest the decade's), and a coin's 100 days of a like range
const _tcD0 = (() => { let best = 0, bv = 1e9; for (let s = 0; s + 100 < 2400; s += 5) { let v = 0; for (let d = s; d < s + 100; d++) v += RET[d] * RET[d]; const g = Math.abs(Math.sqrt(v / 100) - SIG); if (g < bv) { bv = g; best = s; } } return best; })();
const _tcDev = w => Math.max(...w.map(v => Math.abs(v - 100)));
const _tcPx = (() => { const b = [100]; for (let d = 0; d < 100; d++) b.push(DOW[_tcD0 + d + 1] / DOW[_tcD0] * 100); let best = null, bg = 1e9; for (let sd = 101; sd < 160; sd++) { const a = [100]; for (let d = 0; d < 100; d++) a.push(a[d] * (1 + coinDay(sd, d, 20) * .2 / 100)); const g = Math.abs(_tcDev(a) - _tcDev(b)); if (g < bg) { bg = g; best = a; } } return [best, b]; })();
const _tcS = 130 / Math.max(_tcDev(_tcPx[0]), _tcDev(_tcPx[1]), 1);
const _TCP = [[140, 'Coin', '20 flips a day'], [840, 'Market', 'The Dow, 100 ordinary days']];
function draw(c, p, ch, x) {
  const out = 1 - eio(clamp(ch.out || 0)); if (out <= 0) return;
  const ink = P.ink, mut = P.muted, cr = P.crimson, W0 = 620;
  c.save(); c.globalAlpha *= out;
  serif(c, 'Is the stock market random?', 800, 150, { size: 46, col: ink, align: 'center', w: 700, a: eout(clamp(ch.q || 0)) });
  const dr = clamp(ch.draw || 0), pl = eio(clamp(ch.pull || 0)), nm = eout(clamp(ch.names || 0));
  _TCP.forEach(([L, name, sub], k) => {
    const a = eout(clamp(ch.in || 0)); if (a <= 0) return;
    c.save(); c.globalAlpha *= a;
    // the name: the coin's flips are said from the start; the names come on "yes"
    caps(c, name, L, 236, { size: 26, col: ink, track: 5, w: 800, a: nm });
    caps(c, k === 0 ? sub : (pl > .5 ? 'The Dow, ten years to 19 Oct 1987' : sub), L, 266, { size: 15, col: mut, track: 2, w: 700, a: p.blind ? nm : (k === 0 ? 1 : nm) });
    // the guess: a large question mark over each chart until the names come
    const ak = eout(clamp(ch.ask || 0)) * (1 - nm); if (ak > 0) serif(c, '?', L + W0 / 2, 452, { size: 150, col: P.faint, align: 'center', w: 700, a: ak * .9 });
    // 100 days of price
    if (pl < 1) {
      const px = _tcPx[k], Y = v => 450 - (v - 100) * _tcS, X = d => L + d / 100 * W0;
      c.save(); c.globalAlpha *= 1 - pl;
      rule(c, L, 600, L + W0, 600, { col: P.faint, lw: 1 }); caps(c, '100 days', L + W0, 624, { size: 13, col: mut, align: 'right', track: 2 });
      const m = Math.floor(dr * 100);
      c.strokeStyle = P.stoneDark; c.lineWidth = 2.6; c.lineJoin = 'round'; c.beginPath(); c.moveTo(X(0), Y(px[0])); for (let d = 1; d <= m; d++) c.lineTo(X(d), Y(px[d])); c.stroke();
      c.restore();
    }
    // ten years of daily returns
    if (pl > 0) {
      const rs = k === 0 ? _tcCoin : _tcMkt, Y0 = 372, s = 13, n = rs.length, cols = W0;
      c.save(); c.globalAlpha *= pl;
      rule(c, L, Y0, L + W0, Y0, { col: P.faint, lw: 1 });
      c.strokeStyle = P.stoneDark; c.lineWidth = 1; c.beginPath();
      const shown = Math.floor(cols * clamp(pl * 1.2));
      for (let q = 0; q < shown; q++) { let lo = 0, hi = 0; for (let d = Math.floor(q * n / cols); d < Math.floor((q + 1) * n / cols); d++) { if (k === 1 && d === n - 1) continue; lo = Math.min(lo, rs[d]); hi = Math.max(hi, rs[d]); } c.moveTo(L + q + .5, Y0 - hi * s); c.lineTo(L + q + .5, Y0 - lo * s); }
      c.stroke();
      for (const v of [5, -5, -10, -20]) { rule(c, L - 8, Y0 - v * s, L - 2, Y0 - v * s, { col: mut, lw: 1 }); num(c, sgn(v, 0), L - 12, Y0 - v * s, { size: 16, col: mut }); }
      caps(c, 'Ten years of daily returns', L + W0, 720, { size: 13, col: mut, align: 'right', track: 2 });
      c.restore();
      if (k === 0) {
        const wa = eout(clamp(ch.worst || 0)), xw = L + _tcWorst / n * cols, yw = Y0 - _tcCoin[_tcWorst] * s;
        if (wa > 0) { c.save(); c.globalAlpha *= wa; c.strokeStyle = ink; c.lineWidth = 2; c.beginPath(); c.arc(xw, yw, 10, 0, Math.PI * 2); c.stroke(); c.restore(); num(c, 'Worst day ' + sgn(_tcCoin[_tcWorst], 1), xw + 18, yw + 30, { size: 22, col: ink, align: 'left', w: 600, a: wa }); }
      } else {
        const ca = eout(clamp(ch.crash || 0)), xc = L + W0 - .5, yc = Y0 - CRASH * s, pu = 1 + .5 * Math.sin(Math.PI * clamp(ch.pulse || 0));
        if (ca > 0) {
          c.save(); c.globalAlpha *= ca; c.strokeStyle = cr; c.lineWidth = 3; c.beginPath(); c.moveTo(xc, Y0); c.lineTo(xc, lerp(Y0, yc, ca)); c.stroke(); c.lineWidth = 2; c.beginPath(); c.arc(xc, yc, 10 * pu, 0, Math.PI * 2); c.stroke(); c.restore();
          num(c, '19 Oct 1987 · −22.6%', xc - 32, yc, { size: 24, col: cr, align: 'right', w: 600, a: ca });
        }
      }
    }
    c.restore();
  });
  const ps = eout(clamp(ch.pass || 0));
  if (ps > 0) serif(c, '≈', 800, 440, { size: 72, col: ink, align: 'center', w: 500, a: ps * (1 - pl) });
  c.restore();
}
