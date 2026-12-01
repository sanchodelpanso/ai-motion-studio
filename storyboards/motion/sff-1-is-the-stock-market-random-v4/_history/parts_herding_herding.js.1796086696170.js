// Scene 6's reason (reference 6b): two boxes of pushes. Above, INDEPENDENT: stone arrows pointing every way, each turning
// on its own clock. Below, the same arrows until, one after its neighbour, they turn left and crimson: HERDING.
function _hdArrow(c, x, y, ang, len, col, a) {
  c.save(); c.translate(x, y); c.rotate(ang); c.globalAlpha *= a;
  const pth = () => { c.beginPath(); c.moveTo(-len / 2, -8); c.lineTo(len / 2 - 34, -8); c.lineTo(len / 2 - 34, -22); c.lineTo(len / 2, 0); c.lineTo(len / 2 - 34, 22); c.lineTo(len / 2 - 34, 8); c.lineTo(-len / 2, 8); c.closePath(); };
  c.save(); c.rotate(-ang); c.translate(4, 6); c.rotate(ang); c.globalAlpha *= .3; c.fillStyle = 'rgb(58,46,30)'; pth(); c.fill(); c.restore();
  c.fillStyle = col; pth(); c.fill(); c.restore();
}
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const e = (v) => 1 - Math.pow(1 - clamp(v), 3), top = clamp(ch.top || 0), l1 = clamp(ch.lab1 || 0), bot = clamp(ch.bot || 0), turn = clamp(ch.turn || 0), l2 = clamp(ch.lab2 || 0), sg = clamp(ch.surge || 0), t = (x && x.t) || 0;
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  if (_asset('sff-newsprint') && clamp(ch.news || 0) > 0) { c.save(); c.globalAlpha *= .5 * clamp(ch.news); pic(c, 'sff-newsprint', W / 2, H / 2, W * 1.12, H * 1.12, { a: 1, depth: 0 }); c.restore(); }
  const box = (y0, k) => { c.save(); c.globalAlpha *= k; c.fillStyle = DESK.lit; c.fillRect(232, y0, 1136, 262); c.strokeStyle = 'rgba(60,50,36,.75)'; c.lineWidth = 1.6; c.strokeRect(232.5, y0 + .5, 1136, 262); c.strokeStyle = 'rgba(96,80,54,.3)'; c.lineWidth = 1; c.beginPath(); for (let gx = 232 + 113.6; gx < 1366; gx += 113.6) { c.moveTo(Math.round(gx) + .5, y0); c.lineTo(Math.round(gx) + .5, y0 + 262); } c.moveTo(232, y0 + 131.5); c.lineTo(1368, y0 + 131.5); c.stroke(); c.restore(); };
  const free = (i, row) => { const rate = .16 + .2 * hash(i, 21 + row), s = t * rate + hash(i, 22 + row) * 7, st = Math.floor(s), f = s - st, a0 = hash(i * 7 + row, st - 1) * Math.PI * 2, a1 = hash(i * 7 + row, st) * Math.PI * 2, u = clamp(f / .35); return a0 + (a1 - a0) * u * u * (3 - 2 * u); };
  // above: independent
  if (top > 0) {
    box(118, top);
    for (let i = 0; i < 16; i++) { const k = e(clamp(top * 2.4 - i / 16 * 1.4)), col = hash(i, 31) < .35 ? '#8A7B60' : '#B3A283'; _hdArrow(c, 300 + (i % 8) * 142, 184 + Math.floor(i / 8) * 130, free(i, 0), 104 * k, col, k); }
    caps2(c, 'Independent', 800, 420, { size: 40, w: 500, align: 'center', a: l1, track: 1.2, col: '#5B4E3A' });
  }
  // below: the same pushes until each does what its neighbour did
  if (bot > 0) {
    box(488, bot);
    for (let i = 0; i < 27; i++) {
      const col8 = i % 9, row = Math.floor(i / 9), order = (8 - col8) / 9 * .8 + row * .06, u = e(clamp((turn - order) / .2)), k = e(clamp(bot * 2.4 - i / 27 * 1.4));
      const fa = free(i, 3), ang = fa + (Math.PI - ((fa % (Math.PI * 2)) )) * u;
      _hdArrow(c, 296 + col8 * 126 - 46 * e(sg), 532 + row * 86, ang, 106 * k, mixc(hash(i, 33) < .35 ? '#8A7B60' : '#B3A283', hash(i, 34) < .4 ? '#9E1F33' : DESK.crimson, u), k);
    }
    caps2(c, 'Herding', 800, 792, { size: 40, w: 600, align: 'center', a: l2, track: 1.2, col: DESK.crimson });
  }
  c.restore();
}
