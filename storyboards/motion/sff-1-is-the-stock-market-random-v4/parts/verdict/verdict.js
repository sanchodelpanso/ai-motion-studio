// Malkiel's chartist (reference 2c): a turned sheet of graph paper with the coin's chart from START $50, a cobalt trend
// line through it, the loop and BREAKOUT, CHARTIST'S VERDICT and the boxed BUY; then IT WAS A COIN. At the reference's
// scale: the chart is large and runs off the sheet's right side.
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const ln = clamp(ch.line || 0), tr = clamp(ch.trend || 0), lp = clamp(ch.loop || 0), wd = clamp(ch.word || 0), buy = clamp(ch.buy || 0), cn = clamp(ch.coin || 0);
  const walk = _VD.walk, X = (d) => -640 + d * 15.6, Y = (v) => 60 - (v - 50) * 46, lvl = _VD.lvl;
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  sheet(c, 700, 470, 320, 1300, { rot: -.2, col: '#E6DBC2', lift: 6, kx: { torn: 'lr' } });
  sheet(c, 880, 455, 1900, 1100, { rot: -.085, col: '#F3EBD8', lift: 14 }, (g) => {
    g.save(); g.strokeStyle = 'rgba(110,96,70,.2)'; g.lineWidth = 1; g.beginPath(); for (let gx = -950; gx <= 950; gx += 30) { g.moveTo(gx + .5, -550); g.lineTo(gx + .5, 550); } for (let gy = -550; gy <= 550; gy += 30) { g.moveTo(-950, gy + .5); g.lineTo(950, gy + .5); } g.stroke();
    g.strokeStyle = 'rgba(40,34,26,.85)'; g.lineWidth = 3; g.beginPath(); g.moveTo(-760, -560); g.lineTo(-760, 560); g.stroke(); g.restore();
    // the verdict
    caps2(g, 'Chartist\'s verdict', -330, -372, { size: 38, w: 600, track: 2.5, align: 'center', a: buy });
    if (buy > 0) { const s = 1 + .25 * Math.pow(1 - buy, 3); g.save(); g.translate(-330, -276); g.scale(s, s); g.globalAlpha *= buy; g.strokeStyle = DESK.ink; g.lineWidth = 4.5; g.strokeRect(-190, -64, 380, 128); g.lineWidth = 1.8; g.strokeRect(-178, -52, 356, 104); g.font = SERIF(100, 800); g.fillStyle = DESK.ink; g.textAlign = 'center'; g.textBaseline = 'middle'; try { g.letterSpacing = '7px'; } catch (e) {} g.fillText('BUY', 4, 5); g.restore(); }
    { const sk = clamp(ch.strike || 0); if (sk > 0) marker(g, [[-560, -252], [-100, -300]], { col: DESK.crimson, lw: 15, k: sk, seed: 5 }); }
    // the chartist's ruler line: the ceiling the chart kept touching, and the chart over it
    if (tr > 0) { g.save(); g.strokeStyle = '#1E3FA0'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(X(_VD.a - 3), Y(lvl) - 6); g.lineTo(X(_VD.a - 3) + (X(_VD.bo + 16) - X(_VD.a - 3)) * tr, Y(lvl) - 6); g.stroke(); g.restore(); }
    inkLine(g, walk.map((v, d) => [X(d), Y(v)]), { col: '#26231F', lw: 10, k: ln });
    g.fillStyle = DESK.ink; g.beginPath(); g.arc(X(0), Y(50), 11, 0, Math.PI * 2); g.fill();
    g.save(); g.font = 'italic ' + SANS(44, 600); g.fillStyle = DESK.ink; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('START $50', X(0) - 86, Y(50) - 64); g.restore();
    // the breakout: where it goes through the ceiling and does not come back
    const bx = X(_VD.bo + 1), by = Y(lvl) - 14;
    markerLoop(g, bx, by, 96, 78, lp, { col: '#1E3FA0', lw: 7, seed: 4, turns: 1.16 });
    handArrow(g, bx + 236, by + 128, bx + 84, by + 52, wd, { col: '#1E3FA0', lw: 5, bend: -.14, head: 22 });
    caps2(g, 'Breakout', bx + 250, by + 150, { size: 50, w: 600, col: '#1E3FA0', a: wd, track: 1 });
    // what it was
    if (cn > 0) { const s = 1 + .08 * Math.pow(1 - cn, 3); g.save(); g.translate(-70, 352); g.scale(s, s); g.globalAlpha *= cn; g.font = SERIF(128, 800); g.fillStyle = '#211E1A'; g.textAlign = 'center'; g.textBaseline = 'middle'; try { g.letterSpacing = '4px'; } catch (e) {} g.fillText('IT WAS A COIN', 0, 0); g.restore(); }
  });
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
