// The two charts (references 2a, 2b): two slips of paper on the desk, a hundred days each, drawn alike in heavy ink;
// on the answer the left one is named COIN FLIPS and the right one turns pale blue with a cobalt line: REAL DOW.
const _PR = (() => {
  // a hundred real days of the Dow with a steady rise and an ordinary sigma, set to start at $50
  let s0 = 0, bv = 1e9;
  for (let s = 0; s + 105 < DOW.length; s += 3) {
    const g = DOW[s + 100] / DOW[s]; let v = 0, mn = 1e9, mx = 0; for (let d = 0; d <= 100; d++) { const r = DOW[s + d] / DOW[s]; mn = Math.min(mn, r); mx = Math.max(mx, r); if (d < 100) v += RET[s + d] * RET[s + d]; }
    const sc = Math.abs(g - 1.14) * 8 + Math.abs(Math.sqrt(v / 100) - SIG) + (mn < .972 ? 2 : 0) + (mx > 1.185 ? 2 : 0);
    if (sc < bv) { bv = sc; s0 = s; }
  }
  const dow = []; for (let d = 0; d <= 100; d++) dow.push(50 * DOW[s0 + d] / DOW[s0]);
  // a coin's hundred flips from $50, half a dollar a flip, that ends near the same place
  let coin = null, cg = 1e9, seed = 0;
  for (let sd = 101; sd < 700; sd++) { const a = coinWalk(sd, 100, 50, .5), mn = Math.min(...a), mx = Math.max(...a), g = Math.abs(a[100] - dow[100]) + (mn < 48.6 ? 6 : 0) + (mx > 59.4 ? 6 : 0); if (g < cg) { cg = g; coin = a; seed = sd; } }
  return { dow, coin, seed, s0 };
})();
function _prChart(c, ox, vals, o) {
  // a chart whose plot runs from ox to ox + 515, $48 at y 735 to $60 at y 265
  const { k = 1, col = DESK.ink, fill = 0, fillCol = DESK.cobalt, lab = DESK.ink, xl = 'Day', xa = 1 } = o, X = (d) => ox + d * 5.15, Y = (v) => 735 - (v - 48) / 12 * 470;
  c.save(); c.strokeStyle = 'rgba(96,80,54,.3)'; c.lineWidth = 1; c.beginPath();
  for (let v = 48; v <= 60; v += 2) { c.moveTo(ox, Math.round(Y(v)) + .5); c.lineTo(ox + 515, Math.round(Y(v)) + .5); }
  for (let d = 0; d <= 100; d += 20) { c.moveTo(Math.round(X(d)) + .5, 265); c.lineTo(Math.round(X(d)) + .5, 735); }
  c.stroke(); c.restore();
  c.save(); c.font = SANS(25, 400); c.fillStyle = lab; c.textBaseline = 'middle'; c.textAlign = 'right';
  for (let v = 48; v <= 60; v += 2) c.fillText('$' + v, ox - 14, Y(v) + 1);
  c.textAlign = 'center'; for (let d = 0; d <= 100; d += 20) c.fillText(String(d), X(d), 762);
  c.restore();
  c.save(); c.translate(ox - 92, 500); c.rotate(-Math.PI / 2); caps2(c, 'Price', 0, 0, { size: 23, align: 'center', col: lab, w: 400 }); c.restore();
  caps2(c, xl, ox + 257, 806, { size: 23, align: 'center', col: lab, w: 400, a: xa });
  c.save(); c.font = SANS(21, 400); c.fillStyle = lab; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillText('START', ox - 14, Y(50) - 26); c.restore();
  const pts = vals.map((v, d) => [X(d), Y(v)]);
  if (fill > 0) { c.save(); c.beginPath(); c.rect(ox, 735 - 470 * fill, 515, 470 * fill); c.clip(); c.beginPath(); c.moveTo(pts[0][0], 735); pts.forEach(q => c.lineTo(q[0], q[1])); c.lineTo(pts[100][0], 735); c.closePath(); c.fillStyle = fillCol; c.globalAlpha *= .93; c.fill(); c.restore(); }
  inkLine(c, pts, { col, lw: 5.5, k });
}
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const l = clamp(ch.left === undefined ? 1 : ch.left), r = clamp(ch.right === undefined ? 1 : ch.right), dr = clamp(ch.draw || 0), rv = clamp(ch.reveal || 0), nw = clamp(ch.news || 0);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  // the newsprint the answer lies on
  if (nw > 0 && _asset('sff-newsprint')) { c.save(); c.globalAlpha *= nw * .8; pic(c, 'sff-newsprint', W / 2, H / 2, W * 1.3, H * 1.3, { a: 1, depth: 0 }); c.restore(); }
  const e = (v) => 1 - Math.pow(1 - v, 3);
  if (l > 0) sheet(c, 436, 495 + 60 * (1 - e(l)), 640, 715, { col: mixc('#EFE6D2', '#E3D4BA', rv), lift: 11, a: l, rot: -.006 }, (g) => {
    g.translate(-436, -495);
    _prChart(g, 215, _PR.coin, { k: dr, col: mixc(DESK.ink, '#4B4033', rv), lab: DESK.ink, xl: rv > .5 ? 'Day (one flip a day)' : 'Day', xa: Math.abs(rv - .5) * 2 });
    g.save(); g.font = SANS(60, 700); g.fillStyle = '#7A6950'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha *= rv; g.fillText('COIN FLIPS', 470, 205 + 10 * (1 - e(rv))); g.restore();
  });
  if (r > 0) sheet(c, 1178, 495 + 60 * (1 - e(r)), 664, 715, { col: mixc('#EFE6D2', DESK.blue, rv), lift: 11 + 5 * rv, a: r, rot: .005 }, (g) => {
    g.translate(-1178, -495);
    _prChart(g, 955, _PR.dow, { k: dr, col: mixc(DESK.ink, '#173C8E', rv), fill: e(clamp(rv * 1.3 - .3)), lab: DESK.ink });
    g.save(); g.font = SANS(60, 700); g.fillStyle = DESK.cobalt; g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha *= rv; g.fillText('REAL DOW', 1212, 205 + 10 * (1 - e(rv))); g.restore();
  });
  c.restore();
}
