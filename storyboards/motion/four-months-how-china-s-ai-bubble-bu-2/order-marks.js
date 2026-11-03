// order-marks: retail subscription orders as small charcoal paper squares with white cut edges,
// gathering round one white card cell with a kraft border (the shares on offer) at the origin.
// They pack in widening oval rings, deeper and smaller up the board behind, doubling in stepped jumps
// with count until the field is a dense charcoal mass no one could count.

const OM_NMAX = 8192;

// one mark's place on the board, from its index alone (so earlier marks never move as more arrive)
function omMark(i) {
  const t = Math.sqrt((i + .5) / OM_NMAX);
  const u = clamp(t + (hash(i, 11) - .5) * .045, 0, 1.02);
  const ang = i * 2.39996 + hash(i, 12) * .6;
  const rx = 50 + u * 405, ryUp = 40 + u * 208, ryDn = 37 + u * 74;
  const cs = Math.cos(ang), sn = Math.sin(ang);
  const px = cs * rx, py = sn < 0 ? sn * ryUp : sn * ryDn;
  const s = 1 - .22 * clamp(-py / 250, 0, 1);
  return { px, py, m: (7 + hash(i, 13) * 3) * s, rot: hash(i, 14) * Math.PI, s };
}

function omQuad(c, cx, cy, h, co, si) {
  const ax = co * h, ay = si * h, bx = -si * h, by = co * h;
  c.moveTo(cx + ax + bx, cy + ay + by);
  c.lineTo(cx - ax + bx, cy - ay + by);
  c.lineTo(cx - ax - bx, cy - ay - by);
  c.lineTo(cx + ax - bx, cy + ay - by);
  c.closePath();
}

function draw(c, p, ch, x) {
  const inn = clamp(ch.in ?? 1), cnt = clamp(ch.count ?? 0);
  if (inn <= 0) return;

  // the slam: four stepped frames with a one-frame overshoot
  const fIn = Math.floor(inn * 4 + 1e-6);
  const sc = fIn >= 4 ? 1 : fIn === 3 ? .97 : lerp(1.14, 1, (fIn + 1) / 4);
  const a = fIn >= 4 ? 1 : Math.min(1, .35 + (fIn + 1) / 4);
  const drop = fIn >= 4 ? 0 : -(1 - (fIn + 1) / 4) * 14;

  // count doubles in whole steps: 8, 16, 32 … 8192
  const k = Math.floor(cnt * 10 + 1e-6);
  const N = Math.min(OM_NMAX, 8 * Math.pow(2, k));
  const shown = fIn >= 4 ? N : Math.ceil(N * (fIn + 1) / 5);
  const frame = Math.floor((x && x.t ? x.t : 0) * 12 + 1e-6);

  c.save();
  c.globalAlpha *= a;
  c.translate(0, drop);
  c.scale(sc, sc);

  // the marks, layered in chunks so newer orders lie over older ones like confetti
  const CH = 256;
  for (let s0 = 0; s0 < shown; s0 += CH) {
    const list = [];
    for (let i = s0; i < Math.min(shown, s0 + CH); i++) {
      const q = omMark(i);
      if (Math.abs(q.px) < 46 && Math.abs(q.py) < 36) continue;
      if (q.py < -255 || q.py > 116 || Math.abs(q.px) > 464) continue;
      // the newest ring trembles in small stop-motion steps
      if (i >= N / 2 && hash(i, frame) > .96) { q.px += (hash(i, frame + 1) - .5) * 2.4; q.py += (hash(i, frame + 2) - .5) * 2.4; }
      q.co = Math.cos(q.rot); q.si = Math.sin(q.rot);
      list.push(q);
    }
    if (!list.length) continue;
    const so = 3;
    c.beginPath();
    list.forEach(q => omQuad(c, q.px + so * q.s, q.py + so * q.s, q.m / 2 + 1.2, q.co, q.si));
    c.fillStyle = P.shadow; c.fill();
    c.beginPath();
    list.forEach(q => omQuad(c, q.px, q.py, q.m / 2 + 1.2, q.co, q.si));
    c.fillStyle = P.card; c.fill();
    c.beginPath();
    list.forEach(q => omQuad(c, q.px + .4, q.py + .4, q.m / 2 - .3, q.co, q.si));
    c.fillStyle = P.ink; c.fill();
  }

  // the one offer cell: white card in a kraft border, laid over the marks
  const rot = -.03, seed = 17;
  const outer = () => tornRectPath(c, 80, 60, seed, 1.5, 10);
  pieceShadow(c, 0, 0, rot, 1, outer);
  c.save();
  c.rotate(rot);
  outer(); c.fillStyle = P.kraft; c.fill();
  c.strokeStyle = P.flute; c.lineWidth = 1.2;
  c.strokeRect(-36, -26, 72, 52);
  c.fillStyle = P.card;
  c.fillRect(-33, -23, 66, 46);
  c.fillStyle = P.dim;
  c.fillRect(-33, 20, 66, 3);
  c.save();
  c.beginPath(); c.rect(-40, -30, 80, 60); c.clip();
  c.globalAlpha *= .22;
  c.fillStyle = texture('grain', { col: P.ink, size: 2, density: .08 });
  c.fillRect(-40, -30, 80, 60);
  c.restore();
  c.restore();

  c.restore();
}
