// The clock: a white card standing on the paper on a bent foot, leaning back a little, its face two flap tiles (the
// number, the unit) in big black condensed capitals with a split line and hinge pins, the real time small at its
// bottom right. params.times lists its readings ([number, unit, real time]); channel i picks one, and between two whole
// values the tiles flap over from one reading to the next. params.name, when given, heads the card in small capitals
// (a memory's time tag: RAM over 6 MINUTES); the card grows to hold it.
const W = 92, T = 2.4, LEAN = .2, NAME_H = 12;
let H = 50, NAME = '';

function face(x, w, h, a, b, f) {
  const top = NAME ? NAME_H : 0;
  x.clearRect(0, 0, w, h);
  x.fillStyle = P.card; x.beginPath(); x.roundRect(0, 0, w, h, 3.5); x.fill();
  x.strokeStyle = 'rgba(34,37,42,.12)'; x.lineWidth = .3; x.stroke();
  if (NAME) { x.fillStyle = P.ink; font(x, 800, 7.6, 'semi-condensed', 1.1); x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillText(NAME, 5, 10.4); }
  x.save(); x.translate(0, top); tiles(x, w, h - top, a, b, f); x.restore();
}

function tiles(x, w, h, a, b, f) {
  const tiles = [[4, 6, h - 16], [4 + h - 16 + 2.5, 6, w - (h - 16) - 10.5]];
  const show = f < .5 ? a : b, k = f < .5 ? 1 - 2 * f : 2 * f - 1;
  tiles.forEach(([tx, ty, tw], i) => {
    const th = h - 16, text = String((show || [])[i] ?? '');
    const g = x.createLinearGradient(0, ty, 0, ty + th); g.addColorStop(0, '#fdfcf8'); g.addColorStop(.5, '#f1eee6'); g.addColorStop(.5, '#e9e5dc'); g.addColorStop(1, '#f6f3ec');
    x.fillStyle = g; x.beginPath(); x.roundRect(tx, ty, tw, th, 1.6); x.fill();
    x.strokeStyle = 'rgba(34,37,42,.18)'; x.lineWidth = .25; x.stroke();
    x.save(); x.translate(tx + tw / 2, ty + th / 2); x.scale(1, Math.max(.02, k));
    let px = th * .78; x.font = `800 ${px}px ${FONT}`; x.fontStretch = 'condensed';
    while (x.measureText(text).width > tw - 3 && px > 4) { px -= .5; x.font = `800 ${px}px ${FONT}`; }
    x.fillStyle = P.ink; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 0, px * .04);
    x.restore();
    x.fillStyle = 'rgba(34,37,42,.55)'; x.fillRect(tx, ty + th / 2 - .15, tw, .3);
    for (const sx of [tx - .6, tx + tw - .9]) { x.fillStyle = '#b9b4a8'; x.beginPath(); x.roundRect(sx, ty + th / 2 - 1.6, 1.5, 3.2, .5); x.fill(); }
  });
  const small = String((f < .5 ? a : b)?.[2] ?? '');
  if (small) { x.font = `600 5.2px ${FONT}`; x.fontStretch = 'semi-condensed'; x.fillStyle = P.inkSoft; x.textAlign = 'right'; x.textBaseline = 'alphabetic'; x.fillText(small, w - 5, h - 3.6); }
}

function build(p) {
  NAME = String(p.name || ''); H = 50 + (NAME ? NAME_H : 0);
  const o = new THREE.Group(), card = named(new THREE.Group(), 'card');
  card.rotation.x = -LEAN; card.position.z = -2; o.add(card);
  card.add(named(at(rbox(W, H, T, P.card, { r: 1.2, rough: .55 }), 0, 0, -T / 2), 'card-body'));
  const times = Array.isArray(p.times) ? p.times : [['1', 'SECOND', '0.3 ns']];
  const fm = named(printFront(W, H, (x, w, h) => face(x, w, h, times[0], times[0], 0), { ppu: 14, rough: .5 }), 'card-face');
  fm.position.z = .05; card.add(fm);
  // the foot: a thin bent plate the card stands on
  o.add(named(at(rbox(W * .92, 1.2, 26, P.card, { r: .5, rough: .55 }), 0, 0, -10), 'card-foot'));
  o.userData.face = fm; o.userData.times = times; o.userData.drawn = ''; o.userData.name = NAME;
  return o;
}

function update(o, p, ch) {
  const times = o.userData.times, n = times.length, i = Math.max(0, Math.min(n - 1, ch.i || 0));
  const lo = Math.floor(i), f = i - lo, hi = Math.min(n - 1, lo + 1), key = `${lo}|${f.toFixed(3)}`;
  if (o.userData.drawn !== key) { NAME = o.userData.name; o.userData.face.userData.redraw((x, w, h) => face(x, w, h, times[lo], times[hi], hi === lo ? 0 : f)); o.userData.drawn = key; }
}
