// The test to come (reference 2d): the nickel coin with H / T under it, four dated days of the Dow on slips, each dropping
// its day as a pellet onto the brass ruler of DAILY RETURN.
const _RL = { x0: 1140, unit: 94, top: 436, days: [3, 4, 5, 6] };
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const cn = clamp(ch.coin || 0), lb = clamp(ch.label || 0), ru = clamp(ch.ruler || 0), sl = ch.slips || 0, dp = ch.drop || 0, e = (v) => 1 - Math.pow(1 - clamp(v), 3);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  // the ruler slides in from the right
  if (ru > 0) brassRuler(c, 660 + 1000 * (1 - e(ru)), _RL.top, 1100, 290, { x0: _RL.x0 + 1000 * (1 - e(ru)), unit: _RL.unit, a: 1 });
  // the day slips, their leaders and the pellets
  const spots = _RL.days.map((d, i) => { const r = RET[d - 1], sx = 845 + i * 174, px = _RL.x0 + r * _RL.unit; return { d, r, sx, sy: 222, px, py: _RL.top + 15 + (i % 2) * 20 + (i === 2 ? 8 : 0), rot: [-.035, .03, -.02, .04][i] }; });
  spots.forEach((s, i) => {
    const k = clamp(sl - i), dk = clamp(dp - i); if (k <= 0) return;
    // the leader, dashed, from the slip's foot down to its place on the scale
    if (dk > 0) { c.save(); c.strokeStyle = DESK.inkSoft; c.lineWidth = 1.6; c.setLineDash([7, 6]); c.globalAlpha *= .8; c.beginPath(); const n = 20, m = Math.max(1, Math.round(n * clamp(dk * 1.4))); for (let j = 0; j <= m; j++) { const u = j / n, qx = s.sx + (s.px - s.sx) * u * u * (3 - 2 * u), qy = s.sy + 96 + (s.py - 12 - s.sy - 96) * u; if (j) c.lineTo(qx, qy); else c.moveTo(qx, qy); } c.stroke(); c.restore(); }
    sheet(c, s.sx, s.sy - 50 * (1 - e(k)), 158, 186, { rot: s.rot, col: '#F7F0DF', lift: 9, a: k }, (g) => {
      const [yy, mm, dd] = DOW_DATE(s.d);
      g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = DESK.ink; g.font = SERIF(30, 500); g.fillText('day', 0, -62); g.font = SERIF(52, 800); g.fillText(String(dd), 0, -20); g.restore();
      caps2(g, MONTHS[mm - 1] + ' ' + yy, 0, 24, { size: 19, align: 'center', w: 500 });
      g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = DESK.ink; g.font = SANS(25, 500); g.fillText(sgn(s.r, 1) + '%', 0, 58); g.restore();
    });
  });
  spots.forEach((s, i) => { const dk = clamp(dp - i); if (dk <= 0) return; const u = e(dk), fall = Math.pow(clamp(dk), 2), qx = s.sx + (s.px - s.sx) * u, qy = s.sy + 96 + (s.py - s.sy - 96) * fall, bounce = dk > .8 ? Math.sin((dk - .8) / .2 * Math.PI) * 5 : 0; ball3(c, qx, qy - bounce, 12, 'stone', { lift: (1 - fall) * 30 }); });
  // the coin and its two faces
  if (cn > 0) { const drop = 1 - e(cn); coin3(c, 372, 420, 150, { turn: ch.flip || 0, lift: drop * 120, a: clamp(cn * 2.5) }); }
  if (lb > 0) { c.save(); c.globalAlpha *= lb; c.font = SANS(54, 300); c.fillStyle = DESK.ink; c.textAlign = 'center'; c.textBaseline = 'middle'; try { c.letterSpacing = '4px'; } catch (er) {} c.fillText('H / T', 372, 664); c.restore(); }
  c.restore();
}
