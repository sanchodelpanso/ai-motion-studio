// Scene 6's reason (reference 6b): two boxes of pushes. Above, INDEPENDENT: stone arrows pointing every way, each turning
// on its own clock. Below, the same arrows until, one after its neighbour, they turn left and crimson: HERDING.
function _hdArrow(c, x, y, ang, len, col, a) {
  c.save(); c.translate(x, y); c.rotate(ang); c.globalAlpha *= a;
  const pth = () => { c.beginPath(); c.moveTo(-len / 2, -12); c.lineTo(len / 2 - 48, -12); c.lineTo(len / 2 - 48, -32); c.lineTo(len / 2, 0); c.lineTo(len / 2 - 48, 32); c.lineTo(len / 2 - 48, 12); c.lineTo(-len / 2, 12); c.closePath(); };
  c.save(); c.rotate(-ang); c.translate(5, 8); c.rotate(ang); c.globalAlpha *= .22; c.filter = 'blur(' + (3 * _zoom(c)).toFixed(1) + 'px)'; c.fillStyle = 'rgb(58,46,30)'; pth(); c.fill(); c.restore();
  c.fillStyle = col; pth(); c.fill(); c.restore();
}
const STAGE = { live: true };
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const e = (v) => 1 - Math.pow(1 - clamp(v), 3), top = clamp(ch.top || 0), l1 = clamp(ch.lab1 || 0), bot = clamp(ch.bot || 0), turn = clamp(ch.turn || 0), l2 = clamp(ch.lab2 || 0), sg = clamp(ch.surge || 0), t = (x && x.t) || 0;
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  if (_asset('sff-newsprint') && clamp(ch.news || 0) > 0) { c.save(); c.globalAlpha *= .3 * clamp(ch.news); pic(c, 'sff-newsprint', W / 2, H / 2, W * 1.12, H * 1.12, { a: 1, depth: 0 }); c.restore(); }
  const BX = 96, BW = 1408, BH = 292;
  const box = (y0, k) => { c.save(); c.globalAlpha *= k; c.fillStyle = DESK.lit; c.fillRect(BX, y0, BW, BH); c.strokeStyle = 'rgba(60,50,36,.75)'; c.lineWidth = 1.8; c.strokeRect(BX + .5, y0 + .5, BW, BH); c.strokeStyle = 'rgba(96,80,54,.3)'; c.lineWidth = 1; c.beginPath(); for (let gx = BX + BW / 10; gx < BX + BW - 2; gx += BW / 10) { c.moveTo(Math.round(gx) + .5, y0); c.lineTo(Math.round(gx) + .5, y0 + BH); } c.moveTo(BX, y0 + BH / 2 + .5); c.lineTo(BX + BW, y0 + BH / 2 + .5); c.stroke(); c.restore(); };
  const free = (i, row) => { const rate = .16 + .2 * hash(i, 21 + row), s = t * rate + hash(i, 22 + row) * 7, st = Math.floor(s), f = s - st, a0 = hash(i * 7 + row, st - 1) * Math.PI * 2, a1 = hash(i * 7 + row, st) * Math.PI * 2, u = clamp(f / .35); return a0 + (a1 - a0) * u * u * (3 - 2 * u); };
  // above: independent
  if (top > 0) {
    box(64, top);
    c.save(); c.beginPath(); c.rect(BX, 64, BW, BH); c.clip();
    for (let i = 0; i < 18; i++) { const k = e(clamp(top * 2.4 - i / 18 * 1.4)), col = hash(i, 31) < .35 ? '#8A7B60' : '#B3A283'; _hdArrow(c, 190 + (i % 9) * 153 + (hash(i, 41) - .5) * 50, 138 + Math.floor(i / 9) * 142 + (hash(i, 42) - .5) * 44, free(i, 0), (150 + 36 * hash(i, 43)) * k, col, k); }
    c.restore();
    caps2(c, 'Independent', 800, 408, { size: 56, w: 500, align: 'center', a: l1, track: 1.5, col: '#4D4232' });
  }
  // below: the same pushes until each does what its neighbour did
  if (bot > 0) {
    box(470, bot);
    c.save(); c.beginPath(); c.rect(BX, 470, BW, BH); c.clip();
    for (let i = 0; i < 27; i++) {
      const col8 = i % 9, row = Math.floor(i / 9), order = (8 - col8) / 9 * .8 + row * .06, u = e(clamp((turn - order) / .2)), k = e(clamp(bot * 2.4 - i / 27 * 1.4));
      const fa = free(i, 3), ang = fa + (Math.PI - (fa % (Math.PI * 2))) * u;
      _hdArrow(c, 196 + col8 * 158 + (row % 2 ? 52 : 0) + (hash(i, 44) - .5) * 30 * (1 - u) - 60 * e(sg), 530 + row * 88 + (hash(i, 45) - .5) * 26 * (1 - u), ang, (146 + 34 * hash(i, 46)) * k, mixc(hash(i, 33) < .35 ? '#8A7B60' : '#B3A283', hash(i, 34) < .45 ? '#8E1A2C' : DESK.crimson, u), k);
    }
    c.restore();
    caps2(c, 'Herding', 800, 814, { size: 56, w: 600, align: 'center', a: l2, track: 1.5, col: '#8E1A2C' });
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
