function draw(c, p, ch, x) {
  const v = clamp(ch.in ?? 1);
  if (v <= 0) return;

  // stepped slam: 4 stop-motion frames, one-frame overshoot before rest
  const n = 4;
  let sc = 1, a = 1, dy = 0;
  if (v < 1) {
    const f = Math.min(n - 1, Math.floor(v * n));
    if (f === n - 1) { sc = .97; a = 1; }
    else { const k = (f + 1) / n; sc = lerp(1.14, 1, k); a = Math.min(1, .35 + k); dy = -(sc - 1) * 90; }
  }

  const T = 128;                       // half tile
  const rot = -3 * Math.PI / 180;
  const tick = stop12(x.t || 0);

  c.save();
  c.globalAlpha *= a;
  c.translate(0, dy);
  c.scale(sc, sc);

  const backing = () => tornRectPath(c, T * 2 + 8, T * 2 + 8, 17, 4, 12);
  const face = () => tornRectPath(c, T * 2, T * 2, 18, 3, 10);

  // hard 6 px charcoal shadow of the whole tile
  pieceShadow(c, 0, 0, rot, 1, backing);

  c.save();
  c.rotate(rot);

  // torn white cut edge, then the charcoal card face
  backing(); c.fillStyle = P.card; c.fill();
  face(); c.fillStyle = P.ink; c.fill();

  // faint fibre texture on the card
  c.save();
  face(); c.clip();
  c.strokeStyle = P.muted; c.lineWidth = 1; c.lineCap = 'round';
  c.globalAlpha *= .22;
  c.beginPath();
  for (let i = 0; i < 90; i++) {
    const fx = (hash(31, i) - .5) * T * 2, fy = (hash(37, i) - .5) * T * 2;
    const ang = (hash(41, i) - .5) * 1.2, len = 6 + hash(43, i) * 16;
    c.moveTo(fx, fy); c.lineTo(fx + Math.cos(ang) * len, fy + Math.sin(ang) * len);
  }
  c.stroke();
  c.globalAlpha = a * .12;
  c.fillStyle = P.dim;
  for (let i = 0; i < 160; i++) {
    c.fillRect((hash(51, i) - .5) * T * 2, (hash(53, i) - .5) * T * 2, 1.6, 1.6);
  }
  c.restore();

  // the word-piece glyph, printed big in heavy white condensed caps
  c.save();
  const gs = 168;
  c.font = FD(gs, 900);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  const gw = c.measureText('ING').width, maxW = T * 1.62;
  const kx = gw > maxW ? maxW / gw : 1;
  c.translate(0, -20);
  c.scale(kx, 1);
  c.fillStyle = P.card;
  c.fillText('ING', 0, gs * .04);
  // specks where the ink missed the print
  c.fillStyle = P.ink;
  for (let i = 0; i < 46; i++) {
    const sx = (hash(61, i) - .5) * gw, sy = (hash(67, i) - .5) * gs * .7, r = .8 + hash(71, i) * 1.6;
    c.beginPath(); c.arc(sx, sy, r, 0, Math.PI * 2); c.fill();
  }
  c.restore();

  // punched hole at the top right corner, with its white cut ring
  const hx = T - 28, hy = -T + 28;
  c.fillStyle = P.card;
  c.beginPath(); c.arc(hx, hy, 12.5, 0, Math.PI * 2); c.fill();
  c.fillStyle = P.bg;
  c.beginPath(); c.arc(hx, hy, 8, 0, Math.PI * 2); c.fill();
  c.fillStyle = P.shadow;
  c.beginPath(); c.arc(hx + 2, hy + 2, 6, 0, Math.PI * 2); c.fill();

  // white paper strip pasted across the foot, tilted about 2°, 'TOKEN' in stencil caps
  const sw = T * 2 + 26, shh = 50, sy0 = T - 30, srot = 5 * Math.PI / 180; // −3° tile + 5° = +2° on screen
  const strip = () => tornRectPath(c, sw, shh, 23, 3, 10);
  pieceShadow(c, 4, sy0, srot, 1, strip);
  c.save();
  c.translate(4, sy0); c.rotate(srot);
  strip(); c.fillStyle = P.card; c.fill();
  const word = 'TOKEN', ts = 30, pitch = 25;
  c.font = FD(ts, 900);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = P.ink;
  for (let i = 0; i < word.length; i++) {
    const lx = (i - (word.length - 1) / 2) * pitch;
    c.fillText(word[i], lx, 2);
  }
  // stencil bridges cut through the letters
  c.fillStyle = P.card;
  for (let i = 0; i < word.length; i++) {
    const lx = (i - (word.length - 1) / 2) * pitch;
    c.fillRect(lx - pitch / 2 + 2, 0.5, pitch - 4, 2.6);
  }
  c.restore();

  // the short charcoal string, threaded through the hole, running off to the price tag
  const sway = wn(3, tick * .8) * 3;
  const pts = [
    [hx + 2, hy - 2],
    [hx + 16, hy - 14],
    [T + 6, hy - 10 + sway * .3],
    [T + 22, hy + 4 + sway * .6],
    [T + 34, hy + 22 + sway],
    [T + 40, hy + 40 + sway],
  ];
  handLine(c, pts.map(q => [q[0] + 3, q[1] + 3]), 1, { col: P.shadow, lw: 3.5, seed: 81, wob: 1 });
  handLine(c, pts, 1, { col: P.ink, lw: 3.5, seed: 81, wob: 1 });
  // the loop round the hole's edge
  c.strokeStyle = P.ink; c.lineWidth = 3.5; c.lineCap = 'round';
  c.beginPath(); c.arc(hx, hy, 8.5, -Math.PI * .9, Math.PI * .15); c.stroke();
  c.fillStyle = P.ink;
  c.beginPath(); c.arc(hx + 16, hy - 14, 4, 0, Math.PI * 2); c.fill(); // knot

  c.restore();
  c.restore();
}
