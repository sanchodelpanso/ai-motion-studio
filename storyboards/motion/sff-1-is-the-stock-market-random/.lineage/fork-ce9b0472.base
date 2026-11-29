// A coin and the market side by side: 100 days each, alike; then each pulled back to ten years of daily returns, where only the market has an October 1987.
const _tcCoin = (() => { const o = []; for (let d = 0; d < 2528; d++) o.push(coinDay(31, d, 20) * .2); return o; })();
const _tcMkt = RET.slice(1).concat([CRASH]);
const _tcWorst = (() => { let m = 0; for (let i = 0; i < _tcCoin.length; i++) if (_tcCoin[i] < _tcCoin[m]) m = i; return m; })();
// 100 ordinary days of the Dow (daily sigma nearest the decade's), and a coin's 100 days of a like range
const _tcD0 = (() => { let best = 0, bv = 1e9; for (let s = 0; s + 100 < 2400; s += 5) { let v = 0; for (let d = s; d < s + 100; d++) v += RET[d] * RET[d]; const g = Math.abs(Math.sqrt(v / 100) - SIG); if (g < bv) { bv = g; best = s; } } return best; })();
const _tcDev = w => Math.max(...w.map(v => Math.abs(v - 100)));
const _tcPx = (() => { const b = [100]; for (let d = 0; d < 100; d++) b.push(DOW[_tcD0 + d + 1] / DOW[_tcD0] * 100); let best = null, bg = 1e9; for (let sd = 101; sd < 160; sd++) { const a = [100]; for (let d = 0; d < 100; d++) a.push(a[d] * (1 + coinDay(sd, d, 20) * .2 / 100)); const g = Math.abs(_tcDev(a) - _tcDev(b)); if (g < bg) { bg = g; best = a; } } return [best, b]; })();
const _tcDevMax = Math.max(_tcDev(_tcPx[0]), _tcDev(_tcPx[1]), 1);
const _TCP = [[140, 'Coin', '20 flips a day'], [840, 'Market', 'The Dow, 100 ordinary days']];
const _tcLine = (c, px, X, Y, m, col, lw) => { c.strokeStyle = col; c.lineWidth = lw; c.lineJoin = 'round'; c.beginPath(); c.moveTo(X(0), Y(px[0])); for (let d = 1; d <= m; d++) c.lineTo(X(d), Y(px[d])); c.stroke(); };
function draw(c, p, ch, x) {
  const out = 1 - eio(clamp(ch.out || 0)); if (out <= 0) return;
  const ink = P.ink, mut = P.muted, cr = P.crimson, W0 = 620;
  c.save(); c.globalAlpha *= out;
  serif(c, 'Is the stock market random?', 800, 150, { size: 46, col: ink, align: 'center', w: 700, a: eout(clamp(ch.q || 0)) });
  const dr = clamp(ch.draw || 0), pl = eio(clamp(ch.pull || 0)), nm = eout(clamp(ch.names || 0)), tn = eio(clamp(ch.tint || 0));
  const base = p.base || 600, amp = p.amp || 130, S = amp / _tcDevMax, mid = base - amp - 20;
  _TCP.forEach(([L, name, sub], k) => {
    const a = eout(clamp(ch.in || 0)); if (a <= 0) return;
    c.save(); c.globalAlpha *= a * (1 - .8 * clamp(k === 0 ? ch.dimL || 0 : ch.dimR || 0));
    // the name: the coin's flips are said from the start; the names come on "yes"
    const nameCol = k === 0 ? mixc(ink, P.cobalt, tn) : ink, sb = k === 0 ? (p.subLate ? clamp(ch.sub || 0) : (p.blind ? nm : 1)) : nm;
    caps(c, name, L, 236, { size: 26, col: nameCol, track: 5, w: 800, a: nm });
    caps(c, k === 0 ? sub : (pl > .5 ? 'The Dow, ten years to 19 Oct 1987' : (p.subR || sub)), L, 268, { size: 19, col: mut, track: 2, w: 700, a: sb });
    // the guess: a large question mark over each chart until the names come
    const ak = eout(clamp(ch.ask || 0)) * (1 - nm); if (ak > 0) serif(c, '?', L + W0 / 2, mid + 30, { size: 170, col: P.muted, align: 'center', w: 700, a: ak * .35 });
    // 100 days of price
    if (pl < 1) {
      const px = _tcPx[k], Y = v => mid - (v - 100) * S, X = d => L + d / 100 * W0;
      c.save(); c.globalAlpha *= 1 - pl;
      rule(c, L, base, L + W0, base, { col: P.faint, lw: 1 }); caps(c, '100 days', L + W0, base + 26, { size: 16, col: mut, align: 'right', track: 2 });
      const lag = k === 1 ? (p.lag || 0) : 0, m = Math.floor(clamp((dr - lag) / (1 - lag)) * 100);
      _tcLine(c, px, X, Y, m, k === 0 ? mixc(P.stoneDark, P.cobalt, tn) : P.stoneDark, 2.8);
      // the coin's line ghosted over the market's: maybe the market is just a coin
      const gh = eout(clamp(ch.ghost || 0)); if (k === 1 && gh > 0) { c.save(); c.globalAlpha *= .4 * gh; _tcLine(c, _tcPx[0], X, Y, 100, P.cobalt, 2.4); c.restore(); }
      c.restore();
    }
    // ten years of daily returns
    if (pl > 0) {
      const rs = k === 0 ? _tcCoin : _tcMkt, Y0 = 372, s = 13, n = rs.length, cols = W0;
      c.save(); c.globalAlpha *= pl;
      rule(c, L, Y0, L + W0, Y0, { col: P.faint, lw: 1 });
      c.strokeStyle = k === 0 ? mixc(P.stoneDark, P.cobalt, tn) : P.stoneDark; c.lineWidth = 1; c.beginPath();
      const shown = Math.floor(cols * clamp(pl * 1.2));
      for (let q = 0; q < shown; q++) { let lo = 0, hi = 0; for (let d = Math.floor(q * n / cols); d < Math.floor((q + 1) * n / cols); d++) { if (k === 1 && d === n - 1) continue; lo = Math.min(lo, rs[d]); hi = Math.max(hi, rs[d]); } c.moveTo(L + q + .5, Y0 - hi * s); c.lineTo(L + q + .5, Y0 - lo * s); }
      c.stroke();
      for (const v of [5, -5, -10, -20]) { if (p.oneAxis && k === 1) break; rule(c, L - 8, Y0 - v * s, L - 2, Y0 - v * s, { col: mut, lw: 1 }); num(c, sgn(v, 0), L - 12, Y0 - v * s, { size: 16, col: mut }); }
      caps(c, 'Ten years of daily returns', L + W0, 720, { size: 13, col: mut, align: 'right', track: 2 });
      c.restore();
      if (k === 0) {
        const wa = eout(clamp(ch.worst || 0)), xw = L + _tcWorst / n * cols, yw = Y0 - _tcCoin[_tcWorst] * s;
        const wcol = mixc(ink, P.cobalt, tn), wf = ch.wfig == null ? wa : eout(clamp(ch.wfig));
        if (wa > 0) { c.save(); c.globalAlpha *= wa; c.strokeStyle = wcol; c.lineWidth = 2.6; c.beginPath(); c.arc(xw, yw, 18, 0, Math.PI * 2); c.stroke(); c.restore(); }
        const fl = eio(clamp(ch.floor || 0));
        if (fl > 0) { c.save(); c.setLineDash([7, 6]); rule(c, xw + 20, yw, lerp(xw + 20, _TCP[1][0] + W0, fl), yw, { col: P.cobalt, lw: 1.6 }); c.restore(); }
        if (wf > 0) { caps(c, 'Worst day', xw + 30, yw + 38, { size: 18, col: wcol, track: 2.5, w: 700, a: wf }); num(c, sgn(_tcCoin[_tcWorst], 1), xw + 30, yw + 78, { size: 44, col: wcol, align: 'left', w: 600, a: wf }); }
      } else {
        const ca = eout(clamp(ch.crash || 0)), xc = L + W0 - .5, yc = Y0 - CRASH * s, pu = 1 + .5 * Math.sin(Math.PI * clamp(ch.pulse || 0));
        if (ca > 0) {
          c.save(); c.globalAlpha *= ca; c.strokeStyle = cr; c.lineWidth = 3; c.beginPath(); c.moveTo(xc, Y0); c.lineTo(xc, lerp(Y0, yc, ca)); c.stroke(); c.lineWidth = 2; c.beginPath(); c.arc(xc, yc, 10 * pu, 0, Math.PI * 2); c.stroke(); c.restore();
          caps(c, '19 Oct 1987', xc - 32, yc - 60, { size: 18, col: cr, align: 'right', track: 2.5, w: 700, a: ca }); num(c, '−22.6%', xc - 32, yc - 18, { size: 44, col: cr, align: 'right', w: 600, a: ca });
        }
      }
    }
    c.restore();
  });
  const rd = eout(clamp(ch.random || 0)), kd = eout(clamp(ch.kind || 0));
  if (rd > 0) serif(c, 'Random.', 800, 136, { size: 46, col: ink, align: 'center', w: 700, a: rd });
  if (kd > 0) serif(c, "Just not the coin's kind.", 800, 190, { size: 34, col: P.inkSoft, align: 'center', w: 600, a: kd });
  const ps = eout(clamp(ch.pass || 0));
  if (ps > 0) serif(c, '≈', 800, 440, { size: 72, col: ink, align: 'center', w: 500, a: ps * (1 - pl) });
  c.restore();
}
