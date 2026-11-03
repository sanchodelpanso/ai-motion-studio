// company-node: a cut white paper tag with torn edges, fibre texture and the hard charcoal
// shadow, tilted 1–3°. The company's real logo (the video's picture) is printed on its upper
// two-thirds through the look's duotone (charcoal ink on paper), its name set beneath in
// condensed charcoal newsprint caps, and a kraft tape strip holds its top edge to the board.
// in: slams on from slightly above, stepped at 12 fps with a one-frame overshoot; the tape
// is pressed on last. Exit lifts it off through the same steps.

const CN_W = 280, CN_H = 200;

function cnSeed(str) {
  let s = 7;
  for (let i = 0; i < str.length; i++) s = (s * 31 + str.charCodeAt(i)) % 9973;
  return s;
}

// faint paper fibre on the tag, clipped by the caller
function cnFibre(c, seed, w, h) {
  c.save();
  c.strokeStyle = P.pencil; c.lineWidth = 1; c.lineCap = 'round';
  c.globalAlpha *= .1;
  c.beginPath();
  for (let i = 0; i < 70; i++) {
    const fx = (hash(seed + 31, i) - .5) * w, fy = (hash(seed + 37, i) - .5) * h;
    const ang = (hash(seed + 41, i) - .5) * 1.4, len = 5 + hash(seed + 43, i) * 14;
    c.moveTo(fx, fy); c.lineTo(fx + Math.cos(ang) * len, fy + Math.sin(ang) * len);
  }
  c.stroke();
  c.globalAlpha = .45;
  c.fillStyle = texture('grain', { col: P.dim, size: 2, density: .1 });
  c.fillRect(-w / 2, -h / 2, w, h);
  c.restore();
}

// the logo printed in charcoal duotone: picture darkened, desaturated, inked to charcoal, papered.
// pic places the picture centred on its x, y, fitted into w × h.
function cnLogo(c, id, x0, y0, w, h, seed) {
  if (!id) return;
  const cx = x0 + w / 2, cy = y0 + h / 2;
  const put = () => pic(c, id, cx, cy, w, h, { fit: 'contain' });
  c.save();
  c.beginPath(); c.rect(x0 - 4, y0 - 4, w + 8, h + 8); c.clip();
  put();
  // press the ink: overprint so the colours read as solid charcoal
  c.globalCompositeOperation = 'multiply';
  put();
  put();
  // duotone: no hue left, blacks lifted to charcoal, whites tinted to the card
  c.globalCompositeOperation = 'saturation';
  c.fillStyle = P.ink; c.fillRect(x0 - 4, y0 - 4, w + 8, h + 8);
  c.globalCompositeOperation = 'screen';
  c.fillStyle = P.ink; c.fillRect(x0 - 4, y0 - 4, w + 8, h + 8);
  c.globalCompositeOperation = 'multiply';
  c.fillStyle = P.card; c.fillRect(x0 - 4, y0 - 4, w + 8, h + 8);
  // where the press missed: tiny paper specks through the ink
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha *= .35;
  c.fillStyle = texture('grain', { col: P.card, size: 2, density: .06 });
  c.fillRect(x0 - 4, y0 - 4, w + 8, h + 8);
  c.restore();
}

// a strip of kraft tape with torn zigzag ends
function cnTapePath(c, w, h, seed) {
  c.beginPath();
  const zz = 6;
  c.moveTo(-w / 2, -h / 2);
  c.lineTo(w / 2, -h / 2);
  for (let i = 1; i <= zz; i++) c.lineTo(w / 2 + (i % 2 ? 3 + hash(seed, i) * 3 : 0), -h / 2 + h * i / zz);
  c.lineTo(-w / 2, h / 2);
  for (let i = zz - 1; i >= 0; i--) c.lineTo(-w / 2 - (i % 2 ? 3 + hash(seed + 5, i) * 3 : 0), -h / 2 + h * i / zz);
  c.closePath();
}

function cnTape(c, x, y, rot, seed) {
  const tw = 82, th = 26;
  const path = () => cnTapePath(c, tw, th, seed);
  c.save();
  c.translate(x + 2.5, y + 2.5); c.rotate(rot);
  path(); c.fillStyle = P.shadow; c.globalAlpha *= .6; c.fill();
  c.restore();
  c.save();
  c.translate(x, y); c.rotate(rot);
  path(); c.fillStyle = P.kraft; c.globalAlpha *= .93; c.fill();
  c.clip();
  c.globalAlpha = .22; c.fillStyle = P.flute;
  c.fillRect(-tw / 2 - 8, -th / 2, tw + 16, 3);
  c.fillRect(-tw / 2 - 8, th / 2 - 3, tw + 16, 3);
  c.globalAlpha = .18; c.strokeStyle = P.flute; c.lineWidth = 1;
  c.beginPath();
  for (let i = 0; i < 9; i++) {
    const fy = -th / 2 + 4 + hash(seed + 11, i) * (th - 8), fx = -tw / 2 + hash(seed + 13, i) * tw;
    c.moveTo(fx, fy); c.lineTo(fx + 10 + hash(seed + 17, i) * 16, fy + (hash(seed + 19, i) - .5) * 2);
  }
  c.stroke();
  c.restore();
}

function draw(c, p, ch, x) {
  const v = clamp(ch.in ?? 1);
  if (v <= 0) return;

  const text = String(p.text || '').toUpperCase();
  const seed = cnSeed(text || 'TAG');

  // stepped slam: 4 stop-motion frames, one-frame overshoot, tape pressed on at rest
  const n = 4;
  let sc = 1, a = 1, dy = 0, tapeOn = true;
  if (v < 1) {
    const f = Math.min(n - 1, Math.floor(v * n));
    if (f === n - 1) { sc = .97; }
    else {
      const k = (f + 1) / n;
      sc = lerp(1.14, 1, k); a = Math.min(1, .35 + k); dy = -(sc - 1) * 130;
      tapeOn = false;
    }
  }

  const tiltDeg = p.tilt != null ? p.tilt : (text === 'MINIMAX' ? -2 : 2.5);
  const rot = tiltDeg * Math.PI / 180;

  const w = CN_W - 8, h = CN_H - 8;
  const outer = () => tornRectPath(c, w, h, seed, 4, 11);
  const core = () => tornRectPath(c, w - 6, h - 6, seed + 1, 2, 14);

  c.save();
  c.globalAlpha *= a;
  c.translate(0, dy);
  c.scale(sc, sc);

  pieceShadow(c, 0, 0, rot, 1, outer);

  c.save();
  c.rotate(rot);

  outer(); c.fillStyle = P.card; c.fill();
  c.save();
  core(); c.clip();
  c.fillStyle = P.card; c.fillRect(-w / 2, -h / 2, w, h);
  cnFibre(c, seed, w, h);
  c.restore();
  c.save();
  outer(); c.strokeStyle = P.dim; c.lineWidth = 1.2; c.globalAlpha *= .7; c.stroke();
  c.restore();

  // the real logo, printed on the upper two-thirds in charcoal duotone
  cnLogo(c, p.logo, -112, -82, 224, 108, seed);

  // a thin newsprint rule between the print and the name
  c.save();
  c.fillStyle = P.ink;
  c.fillRect(-104, 33, 208, 2.2);
  c.globalAlpha *= .6; c.fillRect(-104, 37.5, 208, 1);
  c.restore();

  if (text) {
    c.save();
    const fs = 40;
    c.font = FD(fs, 900);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const tw = c.measureText(text).width, maxW = 226;
    const kx = Math.min(.86, maxW / Math.max(1, tw));
    c.translate(0, 64);
    c.scale(kx, 1);
    c.fillStyle = P.ink;
    c.fillText(text, 0, 1);
    c.fillStyle = P.card;
    for (let i = 0; i < 18; i++) {
      const sx = (hash(seed + 61, i) - .5) * tw, sy = (hash(seed + 67, i) - .5) * fs * .6;
      c.beginPath(); c.arc(sx, sy, .7 + hash(seed + 71, i) * 1.1, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  }

  if (tapeOn) {
    const tRot = (-tiltDeg * 1.6 + (hash(seed, 3) - .5) * 4) * Math.PI / 180;
    cnTape(c, 6 + (hash(seed, 5) - .5) * 20, -h / 2 + 2, tRot, seed + 9);
  }

  c.restore();
  c.restore();
}
