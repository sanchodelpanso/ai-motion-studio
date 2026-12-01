// Malkiel's chartist (reference 2c): a turned sheet of graph paper with the coin's chart from START $50, a cobalt trend
// line through it, the loop and BREAKOUT, CHARTIST'S VERDICT and the boxed BUY; then IT WAS A COIN. At the reference's
// scale: the chart is large and runs off the sheet's right side.
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const ln = clamp(ch.line || 0), tr = clamp(ch.trend || 0), lp = clamp(ch.loop || 0), wd = clamp(ch.word || 0), buy = clamp(ch.buy || 0), cn = clamp(ch.coin || 0);
  const walk = _PR.coin, X = (d) => -660 + d * 16.5, Y = (v) => 118 - (v - 50) * 56;
  // the chartist's line: the fit through the first seventy days from the start; the breakout is where the chart leaves it for good
  let sxy = 0, sxx = 0; for (let d = 1; d <= 70; d++) { sxy += d * (walk[d] - 50); sxx += d * d; } const slope = Math.max(.02, sxy / sxx);
  let bo = 55, bg = 1e9; for (let d = 46; d <= 60; d++) { const g = Math.abs(walk[d] - (50 + slope * d)) + (walk[d + 3] > 50 + slope * (d + 3) ? 0 : 1); if (g < bg) { bg = g; bo = d; } }
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  sheet(c, 700, 470, 320, 1300, { rot: -.2, col: '#E6DBC2', lift: 6 });
  sheet(c, 880, 455, 1900, 1100, { rot: -.085, col: '#F3EBD8', lift: 14 }, (g) => {
    g.save(); g.strokeStyle = 'rgba(110,96,70,.2)'; g.lineWidth = 1; g.beginPath(); for (let gx = -950; gx <= 950; gx += 30) { g.moveTo(gx + .5, -550); g.lineTo(gx + .5, 550); } for (let gy = -550; gy <= 550; gy += 30) { g.moveTo(-950, gy + .5); g.lineTo(950, gy + .5); } g.stroke();
    g.strokeStyle = 'rgba(40,34,26,.85)'; g.lineWidth = 3; g.beginPath(); g.moveTo(-736, -560); g.lineTo(-736, 560); g.stroke(); g.restore();
    // the verdict
    caps2(g, 'Chartist\'s verdict', -90, -352, { size: 38, w: 600, track: 2.5, align: 'center', a: buy });
    if (buy > 0) { const s = 1 + .25 * Math.pow(1 - buy, 3); g.save(); g.translate(-90, -256); g.scale(s, s); g.globalAlpha *= buy; g.strokeStyle = DESK.ink; g.lineWidth = 4.5; g.strokeRect(-190, -64, 380, 128); g.lineWidth = 1.8; g.strokeRect(-178, -52, 356, 104); g.font = SERIF(100, 800); g.fillStyle = DESK.ink; g.textAlign = 'center'; g.textBaseline = 'middle'; try { g.letterSpacing = '7px'; } catch (e) {} g.fillText('BUY', 4, 5); g.restore(); }
    // the trend line through the chart, the chart over it
    if (tr > 0) { g.save(); g.strokeStyle = '#1E3FA0'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(X(0), Y(50)); g.lineTo(X(0) + (X(112) - X(0)) * tr, Y(50) + (Y(50 + slope * 112) - Y(50)) * tr); g.stroke(); g.restore(); }
    inkLine(g, walk.map((v, d) => [X(d), Y(v)]), { col: '#26231F', lw: 10, k: ln });
    g.fillStyle = DESK.ink; g.beginPath(); g.arc(X(0), Y(50), 11, 0, Math.PI * 2); g.fill();
    g.save(); g.font = 'italic ' + SANS(46, 600); g.fillStyle = DESK.ink; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText('START', X(0) - 20, Y(50) - 34); g.fillText('$50', X(0) - 20, Y(50) + 20); g.restore();
    // the breakout
    const bx = X(bo), by = Y(50 + slope * bo);
    markerLoop(g, bx, by - 8, 92, 74, lp, { col: '#1E3FA0', lw: 7, seed: 4, turns: 1.16 });
    handArrow(g, bx + 190, by + 150, bx + 78, by + 62, wd, { col: '#1E3FA0', lw: 5, bend: -.1, head: 22 });
    caps2(g, 'Breakout', bx + 200, by + 172, { size: 46, w: 600, col: '#1E3FA0', a: wd, track: 1 });
    // what it was
    if (cn > 0) { const s = 1 + .08 * Math.pow(1 - cn, 3); g.save(); g.translate(-70, 316); g.scale(s, s); g.globalAlpha *= cn; g.font = SERIF(146, 800); g.fillStyle = '#211E1A'; g.textAlign = 'center'; g.textBaseline = 'middle'; try { g.letterSpacing = '4px'; } catch (e) {} g.fillText('IT WAS A COIN', 0, 0); g.restore(); }
  });
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
