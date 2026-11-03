// ---- stamp: a rubber-stamp impression pressed onto the board (ink, no shadow) ----

function stampBox(p, x) {
  const b = (x && Array.isArray(x.box) && x.box) || (Array.isArray(p.box) && p.box) || null;
  return { w: b ? b[2] : (p.w ?? 300), h: b ? b[3] : (p.h ?? 110) };
}

function draw(c, p, ch, x) {
  const v = clamp(ch.in ?? 0); if (v <= 0) return;
  const str = String(p.text ?? '').toUpperCase().trim(); if (!str) return;
  const tone = String(p.tone ?? 'ink');
  const col = (tone === 'fail' || tone === 'crimson') ? P.fail : P.ink;

  // a steady seed from the words, so every scene presses the same impression
  let sd = 7;
  for (let i = 0; i < str.length; i++) sd = (sd * 31 + str.charCodeAt(i)) % 100003;
  const seed = Math.floor(p.seed ?? sd);

  // a few degrees anticlockwise unless the node sets its own tilt
  const rotDeg = p.rot ?? p.tilt ?? (-3 - hash(seed, 3) * 3);
  const rot = rotDeg * Math.PI / 180;

  // fit the impression into the node's box
  const { w: BW, h: BH } = stampBox(p, x);
  c.save();
  c.font = FD(100, 700);
  const m = c.measureText(str).width / 100;
  c.restore();
  const size = Math.max(14, Math.min((BH - 10) / 1.45, (BW - 14) / (m + .8)));

  // the hit: 2 stepped frames (press, thud) then a 2-frame shake
  let dx = 0, dy = 0, s = 1, a = 1;
  if (v < 1) {
    const f = Math.min(3, Math.floor(v * 4 + 1e-6));
    if (f === 0) { s = 1.1; a = .55; dy = -6; }
    else if (f === 1) { s = .97; dy = 2; }
    else if (f === 2) { dx = -4; dy = 2; }
    else { dx = 3; dy = -1; }
  }

  c.save();
  c.translate(dx, dy);
  c.scale(s, s);

  // the kit's impression: double-ruled box, condensed caps, specks
  stamp(c, str, 0, 0, { size, rot: rotDeg, col, paper: P.bg, a });

  // patchy ink: missed blotches along the rules, uneven pressure on one side
  c.save();
  c.globalAlpha *= a;
  c.rotate(rot);
  c.font = FD(size, 700);
  const w = c.measureText(str).width + size * .8, h = size * 1.45;
  c.beginPath(); c.rect(-w / 2 - size * .1, -h / 2 - size * .1, w + size * .2, h + size * .2); c.clip();

  // lighter pressure toward one end (a flat wash of paper, not a gradient)
  const side = hash(seed, 5) < .5 ? -1 : 1;
  c.fillStyle = P.bg;
  c.globalAlpha = a * .22;
  c.beginPath();
  const x0 = side * w / 2, x1 = side * (w / 2 - w * (.22 + hash(seed, 6) * .12));
  c.moveTo(x0 + side * 8, -h / 2 - 8);
  c.lineTo(x1, -h / 2 - 8);
  c.lineTo(x1 + side * w * .06, h / 2 + 8);
  c.lineTo(x0 + side * 8, h / 2 + 8);
  c.closePath(); c.fill();

  // blotches where the rubber missed the edges
  c.globalAlpha = a * .85;
  c.beginPath();
  const per = 2 * (w + h), N = Math.round(per / 22);
  for (let i = 0; i < N; i++) {
    if (hash(seed + 11, i) < .45) continue;
    let d = (i + hash(seed + 12, i)) / N * per, px, py;
    if (d < w) { px = -w / 2 + d; py = -h / 2; }
    else if ((d -= w) < h) { px = w / 2; py = -h / 2 + d; }
    else if ((d -= h) < w) { px = w / 2 - d; py = h / 2; }
    else { d -= w; px = -w / 2; py = h / 2 - d; }
    const r = size * (.025 + hash(seed + 13, i) * .05);
    const ox = (hash(seed + 14, i) - .5) * size * .14, oy = (hash(seed + 15, i) - .5) * size * .14;
    c.moveTo(px + ox + r, py + oy); c.arc(px + ox, py + oy, r, 0, Math.PI * 2);
  }
  // a few small specks through the letters
  for (let i = 0; i < 9; i++) {
    const px = (hash(seed + 21, i) - .5) * w * .85, py = (hash(seed + 22, i) - .5) * h * .6;
    const r = 1.2 + hash(seed + 23, i) * 2.2;
    c.moveTo(px + r, py); c.arc(px, py, r, 0, Math.PI * 2);
  }
  c.fill();
  c.restore();

  c.restore();
}
