// The two charts (references 2a, 2b): two slips of paper on the desk, a hundred days each, drawn alike in heavy ink;
// on the answer the left one is named COIN FLIPS and the right one turns pale blue with a cobalt line: REAL DOW.
// The plots are at the references' scale: 544 wide, $48 at y 747 to $60 at y 216.
function _prChart(c, ox, vals, o) {
  const { k = 1, col = '#2B2824', fill = 0, lab = '#2B2824', xl = 'Day', xa = 1 } = o, PW = 524, Y0 = 747, PH = 531, X = (d) => ox + d * PW / 100, Y = (v) => Y0 - (v - 48) / 12 * PH;
  c.save(); c.strokeStyle = 'rgba(70,58,40,.42)'; c.lineWidth = 1.3; c.beginPath();
  for (let v = 48; v <= 60; v += 2) { c.moveTo(ox, Math.round(Y(v)) + .5); c.lineTo(ox + PW, Math.round(Y(v)) + .5); }
  for (let d = 0; d <= 100; d += 20) { c.moveTo(Math.round(X(d)) + .5, Y0 - PH); c.lineTo(Math.round(X(d)) + .5, Y0); }
  c.stroke(); c.strokeStyle = 'rgba(40,34,26,.8)'; c.lineWidth = 2; c.beginPath(); c.moveTo(ox, Y0 - PH); c.lineTo(ox, Y0); c.lineTo(ox + PW, Y0); c.stroke(); c.restore();
  // three levels (comment 68): the line strongest; START $50, where it begins, in ink; the scale small and pale
  const quiet = lab === '#2B2824' ? '#958B7A' : lab;
  c.save(); c.font = SANS(25, 400); c.fillStyle = quiet; c.textBaseline = 'middle'; c.textAlign = 'right';
  for (let v = 48; v <= 60; v += 2) if (v !== 50) c.fillText('$' + v, ox - 12, Y(v) + 1);
  c.textAlign = 'center'; for (let d = 0; d <= 100; d += 20) c.fillText(String(d), X(d), Y0 + 28);
  c.restore();
  c.save(); c.translate(ox - 80, Y0 - PH / 2); c.rotate(-Math.PI / 2); caps2(c, 'Price', 0, 0, { size: 22, align: 'center', col: quiet, w: 600, track: .6 }); c.restore();
  caps2(c, xl, ox + PW / 2, Y0 + 66, { size: 22, align: 'center', col: quiet, w: 600, a: xa, track: .6 });
  c.save(); c.fillStyle = lab; c.textAlign = 'right'; c.textBaseline = 'middle'; c.font = SANS(33, 700); c.fillText('$50', ox - 12, Y(50) + 1); c.font = SANS(19, 700); try { c.letterSpacing = '1px'; } catch (e) {} c.fillText('START', ox - 12, Y(50) - 26); c.restore();
  const pts = vals.map((v, d) => [X(d), Y(v)]);
  if (fill > 0) { c.save(); c.beginPath(); c.rect(ox, Y0 - PH * fill, PW, PH * fill); c.clip(); c.beginPath(); c.moveTo(pts[0][0], Y0); pts.forEach(q => c.lineTo(q[0], q[1])); c.lineTo(pts[100][0], Y0); c.closePath(); const g = c.createLinearGradient(0, Y0 - PH, 0, Y0); g.addColorStop(0, '#2C5BBB'); g.addColorStop(1, '#1B3C8C'); c.fillStyle = g; c.globalAlpha *= .95; c.fill(); c.restore(); }
  inkLine(c, pts, { col, lw: 7.5, k });
  c.fillStyle = col; c.beginPath(); c.arc(pts[0][0], pts[0][1], 6, 0, Math.PI * 2); c.fill();
}
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const l = clamp(ch.left === undefined ? 1 : ch.left), r = clamp(ch.right === undefined ? 1 : ch.right), dr = clamp(ch.draw || 0), rv = clamp(ch.reveal || 0), nw = clamp(ch.news || 0), ng = ch.nudge || 0;
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  // the newsprint the answer lies on
  if (nw > 0) sheet(c, 800, 452, 1760, 1010, { col: '#DDD5C2', lift: 4, a: nw, rot: .004, edge: null, kx: { torn: 'lrtb', newsprint: 1 } }, (g) => { g.filter = 'blur(' + (2.6 * _zoom(g)).toFixed(1) + 'px)'; g.globalAlpha *= .8; stockTable(g, -880, -505, 1760, 1010, 5, { size: 15 }); g.filter = 'none'; });
  const e = (v) => 1 - Math.pow(1 - v, 3), top = 160 - 104 * e(rv), bot = 872, hh = bot - top, cy = (top + bot) / 2;
  // a slip is picked up a little when it is the one being looked at (nudge −1 the left, +1 the right)
  const up = (s) => Math.max(0, ng * s);
  if (l > 0) { const u = up(-1); c.save(); c.translate(452, cy); c.scale(1 + .025 * u, 1 + .025 * u); c.translate(-452, -cy);
    sheet(c, 452, cy + 60 * (1 - e(l)) - 6 * u, 692, hh, { col: mixc('#E9DFC9', '#DFCFB4', rv), lift: 13 + 14 * u, a: l, rot: -.006, kx: { col: '#F7F3E9', pin: [0, -hh / 2 + 12], stack: 1 } }, (g) => {
      g.translate(-452, -cy);
      _prChart(g, 232, _PR.coin, { k: dr, col: mixc('#2B2824', '#4B4033', rv), xl: rv > .5 ? 'Day (one flip a day)' : 'Day', xa: Math.abs(rv - .5) * 2 });
      g.save(); g.font = SANS(66, 700); g.fillStyle = '#6F5F48'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha *= rv; g.fillText('COIN FLIPS', 478, 124 + 10 * (1 - e(rv))); g.restore();
      g.save(); g.font = SANS(150, 700); g.fillStyle = '#B5A78C'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha *= (1 - clamp(rv * 3)) * clamp(dr * 12); g.fillText('?', 330, 330); g.restore();   // which one is it: readable without the voice
    }); c.restore(); }
  if (r > 0) { const u = up(1); c.save(); c.translate(1176, cy); c.scale(1 + .025 * u, 1 + .025 * u); c.translate(-1176, -cy);
    sheet(c, 1176, cy + 60 * (1 - e(r)) - 6 * u, 692, hh, { col: mixc('#E9DFC9', '#D3DEEB', rv), lift: 13 + 14 * u + 4 * rv, a: r, rot: .005, kx: { col: mixc('#F7F3E9', '#DFE8F3', rv), pin: [0, -hh / 2 + 12], stack: 1 } }, (g) => {
      g.translate(-1176, -cy);
      _prChart(g, 956, _PR.dow, { k: dr, col: mixc('#2B2824', '#16357F', rv), fill: e(clamp(rv * 1.3 - .3)), lab: mixc('#2B2824', '#1C3E8F', rv) });
      g.save(); g.font = SANS(66, 700); g.fillStyle = '#1F479E'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha *= rv; g.fillText('REAL DOW', 1206, 124 + 10 * (1 - e(rv))); g.restore();
      g.save(); g.font = SANS(150, 700); g.fillStyle = '#B5A78C'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha *= (1 - clamp(rv * 3)) * clamp(dr * 12); g.fillText('?', 1054, 330); g.restore();
    }); c.restore(); }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
