// The Rule of 16 (added 2026-12-01, the creator's teaching core). One day's sigma and the fact sheet's yearly number on
// two slips; a day's variance as a small square, 252 of them filling a block sixteen squares on a side (√252 = 15.87);
// THE RULE OF 16; three cards (bond fund, global stocks, tech · crypto) each divided by sixteen with a bar the size of
// its ordinary day; a newspaper's MARKET PLUNGES 1.2% read as 1.2σ; and the coin the rule stands on.
const _R16 = [['Bond fund', '8%', '0.5%', .5], ['Global stocks', '16%', '1%', 1], ['Tech · crypto', '64%', '4%', 4]];
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const e = (v) => 1 - Math.pow(1 - clamp(v), 3), sl = ch.a || 0, q = clamp(ch.q || 0), o1 = clamp(ch.out1 || 0), sq = clamp(ch.sq || 0), rt = ch.root || 0, rule = clamp(ch.rule || 0), cols = ch.cols || 0, res = ch.res || 0, co = clamp(ch.colsOut || 0), nw = clamp(ch.news || 0), s12 = clamp(ch.sig12 || 0), cn = clamp(ch.coin || 0);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  // ---- one day, one year ----
  if (sl > 0 && o1 < 1) {
    const up = -760 * e(o1), k1 = clamp(sl), k2 = clamp(sl - 1);
    if (k1 > 0) sheet(c, 430, 450 + up + 60 * (1 - e(k1)), 470, 300, { rot: -.03, col: '#F7F0DF', lift: 12, a: k1 }, (g) => { caps2(g, 'One day', 0, -98, { size: 34, align: 'center', w: 500, track: 1 }); hand(g, 'σ 0.92%', 0, 52, { size: 118, col: DESK.cobalt, align: 'center' }); });
    if (k2 > 0) sheet(c, 1130, 450 + up + 60 * (1 - e(k2)), 660, 300, { rot: .02, col: DESK.sheet, lift: 14, a: k2 }, (g) => { caps2(g, 'Fact sheet · one year', -280, -98, { size: 30, w: 400, track: .5 }); g.fillStyle = DESK.ink; g.fillRect(-280, -66, 560, 3.5); caps2(g, 'Volatility (annualized)', -280, -22, { size: 30, w: 400, track: .3 }); g.font = SANS(104, 700); g.fillStyle = DESK.ink; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText('15.8%', 280, 66); });
    if (q > 0) { c.save(); c.translate(0, up); handArrow(c, 690, 470, 782, 470, q, { col: DESK.cobalt, lw: 6, bend: -.2, head: 22 }); hand(c, '× ?', 692, 420, { size: 86, col: DESK.cobalt, k: q }); c.restore(); }
  }
  // ---- variances add: 252 day-squares make a square sixteen days on a side ----
  const ex = clamp(ch.ex || 0), gk = (1 - clamp(cols * 3)) * clamp(sq * 40);
  if (gk > 0) {
    const G0 = [470, 236], CELL = 26, n = Math.round(252 * clamp((sq - .03) / .97));
    c.save(); c.globalAlpha *= gk;
    for (let i = 0; i < 256; i++) { const col = i % 16, row = 15 - Math.floor(i / 16), gx = G0[0] + col * CELL, gy = G0[1] + row * CELL; if (i < Math.max(1, n)) { c.fillStyle = i === 0 ? '#16337C' : 'rgba(36,80,166,' + (.5 + .22 * hash(i, 3)).toFixed(2) + ')'; c.fillRect(gx + 1.5, gy + 1.5, CELL - 3, CELL - 3); } else if (n > 200) { c.strokeStyle = 'rgba(36,80,166,.3)'; c.lineWidth = 1; c.strokeRect(gx + 2, gy + 2, CELL - 4, CELL - 4); } }
    c.restore();
    hand(c, 'one day', 232, G0[1] + 16 * CELL - 4, { size: 62, col: '#16337C', a: gk * clamp(sq * 40) }); handArrow(c, 410, G0[1] + 16 * CELL - 22, G0[0] - 8, G0[1] + 16 * CELL - 14, gk, { col: '#16337C', lw: 3.5, bend: .1, head: 14 });
    const full = clamp((sq - .8) / .2);
    caps2(c, '252 trading days', G0[0] + 8 * CELL, G0[1] + 16 * CELL + 44, { size: 34, align: 'center', w: 500, a: gk * full, track: .6 });
    // its side: sixteen day-sides
    if (full > 0) { c.save(); c.globalAlpha *= gk * full; c.strokeStyle = '#2B2824'; c.lineWidth = 3; c.lineCap = 'round'; const bx = G0[0] + 16 * CELL + 22; c.beginPath(); c.moveTo(bx - 10, G0[1]); c.lineTo(bx, G0[1]); c.lineTo(bx, G0[1] + 16 * CELL * e(full)); c.lineTo(bx - 10, G0[1] + 16 * CELL * e(full)); c.stroke(); c.restore(); }
    const r1 = clamp(rt), r2 = clamp(rt - 1);
    if (r1 > 0) { c.save(); c.globalAlpha *= gk * r1; c.font = SERIF(84, 500); c.fillStyle = '#2B2824'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('√252 = 15.87', 960, 380 + 10 * (1 - e(r1))); c.restore(); }
    if (r2 > 0) hand(c, '≈ 16', 1010, 560, { size: 170, col: DESK.cobalt, k: r2, a: gk });
    // the fact sheet's own number through the rule
    if (ex > 0) { c.save(); c.globalAlpha *= gk * ex; c.textBaseline = 'middle'; c.textAlign = 'left'; c.font = SANS(92, 700); const p1 = '15.8%  ÷  16  ≈  ', w1 = c.measureText(p1).width, w2 = c.measureText('1% a day').width, x0 = 800 - (w1 + w2) / 2; c.fillStyle = DESK.ink; c.fillText(p1, x0, 796 + 10 * (1 - e(ex))); c.fillStyle = DESK.cobalt; c.globalAlpha *= clamp(ex * 2 - 1); c.fillText('1% a day', x0 + w1, 796); c.restore(); }
  }
  // ---- the rule ----
  if (rule > 0) {
    c.save(); c.globalAlpha *= rule; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = SERIF(84, 600); c.fillStyle = '#3A3329'; try { c.letterSpacing = '3px'; } catch (er) {} c.fillText('THE RULE OF 16', 800, 84 + 10 * (1 - e(rule))); try { c.letterSpacing = '0px'; } catch (er) {}
    c.font = 'italic ' + SERIF(52, 500); const parts = [['annual volatility  ÷  ', '#3A3329'], ['16', DESK.cobalt], ['  ≈  a typical day', '#3A3329']], tw = parts.reduce((s, q2) => s + c.measureText(q2[0]).width, 0); let px = 800 - tw / 2; c.textAlign = 'left'; for (const [t, col] of parts) { c.fillStyle = col; c.fillText(t, px, 176); px += c.measureText(t).width; }
    c.restore();
  }
  // ---- three funds, each divided by sixteen ----
  if (cols > 0 && co < 1) {
    const dn = 760 * e(co);
    _R16.forEach(([name, yr, day, pct], i) => {
      const k = clamp(cols - i), r = clamp(res - i), cx = 300 + i * 500, cy = 560 + dn + 70 * (1 - e(k)); if (k <= 0) return;
      sheet(c, cx, cy, 420, 500, { rot: [-.012, .008, -.006][i], col: '#F8F1E0', lift: 14, a: k }, (g) => {
        caps2(g, name, -170, -206, { size: 32, w: 600, track: .8 }); g.fillStyle = DESK.ink; g.fillRect(-170, -178, 250, 3);
        g.font = SANS(104, 700); g.fillStyle = DESK.ink; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(yr, -172, -104); caps2(g, 'a year', -168, -38, { size: 24, w: 500, col: DESK.inkSoft });
        if (r > 0) { g.save(); g.globalAlpha *= clamp(r * 2); g.font = 'italic ' + SERIF(54, 500); g.fillStyle = DESK.cobalt; g.fillText('÷ 16', -168, 28); g.restore(); g.save(); g.globalAlpha *= clamp(r * 2 - .8); g.font = SANS(104, 700); g.fillStyle = DESK.cobalt; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(day, -172, 118 + 8 * (1 - e(r))); g.restore(); caps2(g, 'an ordinary day', -168, 186, { size: 24, w: 500, col: DESK.cobalt, a: clamp(r * 2 - .8) }); }
      });
      // the size of its ordinary day, as a bar standing on the card
      if (r > .4) slabBars(c, cx + 96, cy + 206, 76, [pct * 44 * e((r - .4) / .6)], { col: '#2F5DB8', gap: 0, depth: 12 });
    });
  }
  // ---- the news, read with the rule ----
  if (nw > 0) {
    sheet(c, 712, 602 + 620 * (1 - e(nw)), 1080, 540, { rot: -.018, col: '#DDD5C2', lift: 12, a: nw, edge: 'rgba(120,108,86,.5)' }, (g) => {
      g.fillStyle = 'rgba(40,36,30,.9)'; g.fillRect(-480, -216, 960, 4); g.fillRect(-480, -206, 960, 1.5);
      g.font = '900 76px Georgia, "Times New Roman", serif'; g.fillStyle = '#1E1B17'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MARKET PLUNGES 1.2%', 0, -130);
      g.fillStyle = 'rgba(40,36,30,.9)'; g.fillRect(-480, -56, 960, 1.5); g.save(); g.filter = 'blur(' + (1.2 * _zoom(g)).toFixed(1) + 'px)'; stockTable(g, -513, -50, 1026, 300, 11, { size: 15, cols: 3 }); g.restore();
    });
    if (s12 > 0) { const ny = 602; c.save(); c.font = '900 76px Georgia, "Times New Roman", serif'; const lx = 712 + c.measureText('MARKET PLUNGES 1.2%').width / 2 - c.measureText('1.2%').width / 2 + 2; c.restore(); markerLoop(c, lx + 6, ny - 126, 108, 58, clamp(s12 * 1.6), { col: DESK.cobalt, lw: 8, turns: 1.15, seed: 3 }); handArrow(c, 1400, ny + 30, lx + 92, ny - 84, clamp(s12 * 2 - .7), { col: DESK.cobalt, lw: 5, bend: .2, head: 20 }); hand(c, '≈ 1.2σ', 1266, ny + 146, { size: 112, col: DESK.cobalt, k: clamp(s12 * 2 - 1) }); }
  }
  // ---- what the rule stands on ----
  if (cn > 0) { const ts = clamp(ch.toss || 0), u = clamp(ts / .86), b = clamp((ts - .86) / .14); coin3(c, 184, 226, 94, { turn: (ch.flip || 0) + 1.5 * (u + u * u * (3 - 2 * u)) / 2, lift: (1 - e(cn)) * 220 + 4 * 190 * u * (1 - u) + 4 * 22 * b * (1 - b), a: clamp(cn * 2.5) }); }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
