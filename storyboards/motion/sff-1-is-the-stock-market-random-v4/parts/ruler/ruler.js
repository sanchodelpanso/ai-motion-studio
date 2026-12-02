// The test to come (reference 2d): the nickel coin with H / T under it, four dated days of the Dow on slips, each dropping
// its day as a pellet onto the brass ruler of DAILY RETURN. The days are four real ones in a row whose returns rise
// (1–4 Nov 1977), so their leaders do not cross.
const _RL = { x0: 1140, unit: 94, top: 452, days: [11, 12, 13, 14] };
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const cn = clamp(ch.coin || 0), lb = clamp(ch.label || 0), ru = clamp(ch.ruler || 0), sl = ch.slips || 0, dp = ch.drop || 0, e = (v) => 1 - Math.pow(1 - clamp(v), 3);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  if (ru > 0) brassRuler(c, 650 + 1000 * (1 - e(ru)), _RL.top, 1100, 300, { x0: _RL.x0 + 1000 * (1 - e(ru)), unit: _RL.unit, a: 1, big: true, hi: 5 });
  const spots = _RL.days.map((d, i) => { const r = RET[d - 1], sx = 838 + i * 192, px = _RL.x0 + r * _RL.unit; return { d, r, sx, sy: 222, px, py: _RL.top + 20 + (i % 2) * 6, rot: [-.035, .03, -.02, .04][i] }; });
  spots.forEach((s, i) => {
    const k = clamp(sl - i), dk = clamp(dp - i); if (k <= 0) return;
    if (dk > 0) { c.save(); c.strokeStyle = '#3A342A'; c.lineWidth = 2.2; c.setLineDash([9, 7]); c.globalAlpha *= .85; c.beginPath(); const n = 24, m = Math.max(1, Math.round(n * clamp(dk * 1.4))); for (let j = 0; j <= m; j++) { const u = j / n, qx = s.sx + (s.px - s.sx) * u * u * (3 - 2 * u), qy = s.sy + 108 + (s.py - 16 - s.sy - 108) * u; if (j) c.lineTo(qx, qy); else c.moveTo(qx, qy); } c.stroke(); c.restore(); }
    // (warm cardstock that stands off the cream desk, and the day's figure larger and deeper: polish note #16–17)
    sheet(c, s.sx, s.sy - 50 * (1 - e(k)), 180, 212, { rot: s.rot, col: '#F7F0DF', lift: 12, a: k, kx: { pin: [0, -101], col: KX.card } }, (g) => {
      const [yy, mm, dd] = DOW_DATE(s.d);
      // (hierarchy: the day's return, which drops onto the ruler, is the big figure; the day and its date are small labels)
      g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = DESK.ink; g.font = SERIF(36, 700); g.fillText('day ' + dd, 0, -60); g.restore();
      caps2(g, MONTHS[mm - 1] + ' ' + yy, 0, -22, { size: 21, align: 'center', w: 600, track: .8, col: '#7A7060' });
      g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = s.r >= 0 ? HTD.h : HTD.t; g.font = SANS(52, 800); try { g.letterSpacing = '-.5px'; } catch (er) {} g.fillText(sgn(s.r, 1), 0, 46); g.restore();
    });
  });
  spots.forEach((s, i) => { const dk = clamp(dp - i); if (dk <= 0) return; const u = e(dk), fall = Math.pow(clamp(dk), 2), qx = s.sx + (s.px - s.sx) * u, qy = s.sy + 108 + (s.py - s.sy - 108) * fall, bounce = dk > .8 ? Math.sin((dk - .8) / .2 * Math.PI) * 6 : 0; ball3(c, qx, qy - bounce, 16, 'ivory', { lift: (1 - fall) * 30 }); });
  // the two charts of the puzzle over each other behind the coin: hard to tell apart
  { const wk = clamp(ch.walk || 0); if (wk > 0) { const pl = (v, i) => [-60 + i * 8.6, 250 - (v - 54) * 21]; inkLine(c, _PR.coin.map(pl), { col: '#6F5F48', lw: 5, k: wk, a: 1 - clamp(ch.walkOut || 0) }); inkLine(c, _PR.dow.map(pl), { col: DESK.cobalt, lw: 5, k: wk, a: 1 - clamp(ch.walkOut || 0) }); } }
  if (cn > 0) { // dropped onto the page, bouncing as a coin does; later tossed, turning as it flies, landing and bouncing (coinPath)
    const D = coinPath(cn, { h: 260, s0: 260 }), M = coinPath(clamp(ch.toss || 0), { h: 440 }), u = M.fly, tu = (u + u * u * (3 - 2 * u)) / 2;
    coin3(c, 372, 430, 165, { turn: (ch.flip || 0) + 2.5 * tu, lift: D.lift + M.lift, tilt: D.tilt + M.tilt, a: clamp(cn * 10) }); }
  if (lb > 0) { c.save(); c.globalAlpha *= lb; c.font = SANS(62, 300); c.fillStyle = DESK.ink; c.textAlign = 'center'; c.textBaseline = 'middle'; try { c.letterSpacing = '5px'; } catch (er) {} c.fillText('H / T', 372, 700); c.restore(); }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
