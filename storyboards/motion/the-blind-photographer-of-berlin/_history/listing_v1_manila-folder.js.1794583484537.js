// The manila folder: an aged #D6C08F folder seen from straight above, drawn as one of its two leaves so film can sit between them.

function _mfBox(p, x, defH) {
  const b = (p && p.box) || (x && x.box);
  if (Array.isArray(b) && b.length >= 4) return { w: b[2], h: b[3] };
  if (p && p.w && p.h) return { w: p.w, h: p.h };
  return { w: 640, h: defH };
}

function _mfFit(c, a, b, size, maxW, subK) {
  let s = size;
  c.save();
  for (let i = 0; i < 18; i++) {
    c.font = FD(s, 800); _track(c, s * .06);
    let w = c.measureText(a).width;
    if (b) {
      const ss = s * subK;
      c.font = FD(ss, 800); _track(c, ss * .06);
      w = Math.max(w, c.measureText(b).width);
    }
    if (w <= maxW) break;
    s *= .94;
  }
  c.restore();
  return s;
}

// Worn edges: a speckled darkening along the cut, inside the sheet only (no outline).
function _mfWear(c, path) {
  c.save();
  c.clip(path);
  const ga = c.globalAlpha;
  c.globalAlpha = ga * .34;
  c.strokeStyle = texture('grain', { col: P.sepia, size: 2, density: .5 });
  c.lineWidth = 24; c.stroke(path);
  c.globalAlpha = ga * .2;
  c.strokeStyle = P.manilaDk; c.lineWidth = 6; c.stroke(path);
  c.restore();
}

// A scored fold line: a pressed groove with a pale lip beside it.
function _mfScore(c, x0, x1, y) {
  c.save();
  const ga = c.globalAlpha;
  c.lineWidth = 1.2;
  c.globalAlpha = ga * .34; c.strokeStyle = P.sepia;
  c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke();
  c.globalAlpha = ga * .5; c.strokeStyle = P.cream;
  c.beginPath(); c.moveTo(x0, y + 1.4); c.lineTo(x1, y + 1.4); c.stroke();
  c.restore();
}

// A faint coffee ring left by a cup.
function _mfRing(c, x, y, r) {
  c.save();
  const ga = c.globalAlpha;
  c.lineCap = 'round';
  c.globalAlpha = ga * .09; c.strokeStyle = P.sepia; c.lineWidth = 8;
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke();
  c.globalAlpha = ga * .2; c.lineWidth = 2.2;
  c.beginPath(); c.arc(x + 1.5, y + 1, r + 3, .5, 5.6); c.stroke();
  c.globalAlpha = ga * .14; c.lineWidth = 1.4;
  c.beginPath(); c.arc(x - 2, y + 2, r - 3.5, 2.4, 4.6); c.stroke();
  c.globalAlpha = ga * .14;
  c.strokeStyle = texture('grain', { col: P.sepiaDk, size: 2, density: .4 }); c.lineWidth = 10;
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke();
  c.restore();
}

function _mfBack(c, p, lift) {
  const ga = c.globalAlpha;
  const xL = -320, xR = 320, yT = -150, yB = 220, tT = -205, tx0 = 120;

  // The taller sheet, its cut tab rising at top right with a soft S-shaped step.
  const pa = new Path2D();
  pa.moveTo(xL + 5, yT);
  pa.lineTo(tx0 - 14, yT);
  pa.bezierCurveTo(tx0 + 4, yT, tx0 + 6, tT, tx0 + 26, tT);
  pa.lineTo(xR - 6, tT); pa.quadraticCurveTo(xR, tT, xR, tT + 6);
  pa.lineTo(xR, yB - 4); pa.quadraticCurveTo(xR, yB, xR - 4, yB);
  pa.lineTo(xL + 4, yB); pa.quadraticCurveTo(xL, yB, xL, yB - 4);
  pa.lineTo(xL, yT + 5); pa.quadraticCurveTo(xL, yT, xL + 5, yT);
  pa.closePath();

  c.save(); _lift(c, lift); c.fillStyle = P.manila; c.fill(pa); c.restore();
  // inner face of the back leaf sits a touch deeper than the pocket
  c.save(); c.globalAlpha = ga * .22; c.fillStyle = P.manilaDk; c.fill(pa); c.restore();
  _paperFox(c, 640, 440, 4, .85, pa);
  _mfWear(c, pa);
  _mfScore(c, xL + 6, xR - 6, yB - 30);
  _mfScore(c, xL + 6, xR - 6, yB - 16);

  // Two more black film strips standing in the folder, their top ends peeking out behind the main strip's place.
  const fw = 140, u = fw / 36, L = (3 + 2 * 38 + 12) * u;
  filmStrip(c, -214, -208 + L / 2, { frames: [null, null], fw, rot: 88.6, num: 21, lift: 1.6, torn: true });
  filmStrip(c, 52, -198 + L / 2, { frames: [null, null], fw, rot: 91.2, num: 33, lift: 1.6, torn: true });

  // The tab slip
  const tab = String((p && p.tab) || '').trim().toUpperCase();
  if (tab) {
    const scx = (tx0 + 26 + xR) / 2 - 2, scy = (tT + yT) / 2 - 1;
    const s = _mfFit(c, tab, '', 14, 138, .6);
    slip(c, tab, scx, scy, { size: s, rot: -1.2, lift: 1.2, pad: s * .85, seed: 13 });
  }
}

function _mfFront(c, p, lift) {
  const xL = -320, xR = 320, yT = -160, yB = 160;

  // The pocket
  const pa = new Path2D();
  pa.moveTo(xL + 6, yT);
  pa.lineTo(xR - 6, yT); pa.quadraticCurveTo(xR, yT, xR, yT + 6);
  pa.lineTo(xR, yB - 4); pa.quadraticCurveTo(xR, yB, xR - 4, yB);
  pa.lineTo(xL + 4, yB); pa.quadraticCurveTo(xL, yB, xL, yB - 4);
  pa.lineTo(xL, yT + 6); pa.quadraticCurveTo(xL, yT, xL + 6, yT);
  pa.closePath();

  c.save(); _lift(c, lift); c.fillStyle = P.manila; c.fill(pa); c.restore();
  _paperFox(c, 640, 320, 7, .85, pa);
  _mfWear(c, pa);

  // coffee ring, upper right
  _mfRing(c, 205, -54, 44);

  // scored fold along the bottom
  _mfScore(c, xL + 6, xR - 6, yB - 30);
  _mfScore(c, xL + 6, xR - 6, yB - 16);

  // violet ARCHIV stamp, lower right of centre
  rubberStamp(c, 'ARCHIV', 82, 102, { r: 36, col: P.place, rot: -14, a: .8 });

  // cream label slip, Rockwell caps, the second line smaller
  const raw = String((p && p.label) || '');
  if (raw.trim()) {
    const parts = raw.split('/');
    const main = parts[0].trim().toUpperCase();
    const sub = parts.slice(1).join('/').trim().toUpperCase();
    const s = _mfFit(c, main, sub, 21, 380, .6);
    slip(c, main, -58, 2, {
      size: s, sub: sub || undefined, subSize: Math.round(s * .6),
      rot: -.6, lift: 1.4, pad: s * 1.1, seed: 17,
    });
  }

  // black binder clip on the right edge, silver wire handle lying out to the left
  paperClip(c, 318, 42, 1.05, { kind: 'binder', lift: 3.5 });
}

function draw(c, p, ch, x) {
  const inP = clamp(ch && ch.in != null ? ch.in : 1);
  if (inP <= 0) return;
  const leaf = (p && p.leaf) === 'front' ? 'front' : 'back';
  const H0 = leaf === 'front' ? 320 : 440;
  const box = _mfBox(p, x, H0);
  const k0 = Math.min(box.w / 640, box.h / H0);

  // Slid onto the desk from below right, decelerating, a tiny drop settle; both leaves move as one.
  const k = clamp(inP / .8), e = eout(k), ex = expo(k);
  const a = clamp(inP * 2.4);
  const sc = 1 + .035 * (1 - e);
  const lift = 2.2 + 2 * (1 - e);
  const dx = 40 * (1 - ex), dy = 56 * (1 - ex);

  c.save();
  c.scale(k0, k0);
  c.translate(dx, dy);
  c.scale(sc, sc);
  c.globalAlpha *= a;
  if (leaf === 'front') _mfFront(c, p, lift);
  else _mfBack(c, p, lift);
  c.restore();
}
