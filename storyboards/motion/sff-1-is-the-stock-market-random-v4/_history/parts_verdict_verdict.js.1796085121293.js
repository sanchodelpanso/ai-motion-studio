// Malkiel's chartist (reference 2c): a turned sheet of graph paper with the coin's chart from START $50, a cobalt trend
// line, the loop and BREAKOUT, CHARTIST'S VERDICT and the boxed BUY; then IT WAS A COIN.
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const ln = clamp(ch.line || 0), tr = clamp(ch.trend || 0), lp = clamp(ch.loop || 0), wd = clamp(ch.word || 0), buy = clamp(ch.buy || 0), cn = clamp(ch.coin || 0);
  const walk = _PR.coin, X = (d) => -700 + d * 15.2, Y = (v) => 210 - (v - 50) * 54;
  // the chartist's line: from the start through the lows, so the last third runs clear above it
  let slope = 1e9; for (let d = 30; d <= 100; d++) slope = Math.min(slope, (walk[d] - 50) / d); slope = Math.max(slope, .02);
  let bo = 60; for (let d = 99; d > 20; d--) { if (walk[d] - (50 + slope * d) < .6) { bo = Math.min(96, d + 3); break; } }
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  sheet(c, 720, 470, 300, 1300, { rot: -.2, col: '#EDE3CC', lift: 6 });
  sheet(c, 880, 455, 1900, 1100, { rot: -.085, col: '#F3EBD8', lift: 14 }, (g) => {
    g.save(); g.strokeStyle = 'rgba(110,96,70,.2)'; g.lineWidth = 1; g.beginPath(); for (let gx = -950; gx <= 950; gx += 30) { g.moveTo(gx + .5, -550); g.lineTo(gx + .5, 550); } for (let gy = -550; gy <= 550; gy += 30) { g.moveTo(-950, gy + .5); g.lineTo(950, gy + .5); } g.stroke();
    g.strokeStyle = 'rgba(60,50,36,.75)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-760, -560); g.lineTo(-760, 560); g.stroke(); g.restore();
    // the verdict
    caps2(g, 'Chartist\'s verdict', -40, -345, { size: 33, w: 500, track: 2.5, align: 'center', a: buy });
    if (buy > 0) { const s = 1 + .25 * Math.pow(1 - buy, 3); g.save(); g.translate(-40, -262); g.scale(s, s); g.globalAlpha *= buy; g.strokeStyle = DESK.ink; g.lineWidth = 3; g.strokeRect(-160, -54, 320, 108); g.lineWidth = 1.2; g.strokeRect(-151, -45, 302, 90); g.font = SERIF(84, 800); g.fillStyle = DESK.ink; g.textAlign = 'center'; g.textBaseline = 'middle'; try { g.letterSpacing = '6px'; } catch (e) {} g.fillText('BUY', 3, 4); g.restore(); }
    // the trend line, under the ink
    if (tr > 0) { g.save(); g.strokeStyle = DESK.cobalt; g.lineWidth = 6.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(X(0), Y(50)); g.lineTo(X(0) + (X(108) - X(0)) * tr, Y(50) + (Y(50 + slope * 108) - Y(50)) * tr); g.stroke(); g.restore(); }
    inkLine(g, walk.map((v, d) => [X(d), Y(v)]), { col: DESK.ink, lw: 7, k: ln });
    g.fillStyle = DESK.ink; g.beginPath(); g.arc(X(0), Y(50), 9, 0, Math.PI * 2); g.fill();
    g.save(); g.font = 'italic ' + SANS(40, 500); g.fillStyle = DESK.ink; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText('START', X(0) - 18, Y(50) - 30); g.fillText('$50', X(0) - 18, Y(50) + 18); g.restore();
    // the breakout
    const bx = X(bo), by = Y(walk[bo]);
    markerLoop(g, bx, by + 6, 74, 62, lp, { col: DESK.cobalt, lw: 5.5, seed: 4 });
    handArrow(g, bx + 150, by + 150, bx + 62, by + 62, wd, { col: DESK.cobalt, lw: 4.5, bend: -.12, head: 20 });
    caps2(g, 'Breakout', bx + 158, by + 176, { size: 40, w: 500, col: DESK.cobalt, a: wd, track: 1 });
    // what it was
    if (cn > 0) { const s = 1 + .08 * Math.pow(1 - cn, 3); g.save(); g.translate(-30, 438); g.scale(s, s); g.globalAlpha *= cn; g.font = SERIF(156, 800); g.fillStyle = DESK.ink; g.textAlign = 'center'; g.textBaseline = 'middle'; try { g.letterSpacing = '5px'; } catch (e) {} g.fillText('IT WAS A COIN', 0, 0); g.restore(); }
  });
  c.restore();
}
