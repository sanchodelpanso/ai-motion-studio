// The slip: a small cream label slip with torn short ends, one or two words in Rockwell caps, struck out by a red pencil cross.

function _slBox(p, x) {
  const b = (p && p.box) || (x && x.box);
  if (Array.isArray(b) && b.length >= 4) return { w: b[2], h: b[3] };
  if (p && p.w && p.h) return { w: p.w, h: p.h };
  return { w: 180, h: 52 };
}

function _slSeed(s) {
  let h = 7;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 9973;
  return h + 1;
}

// The slip's outline: straight long edges, torn fibrous short ends.
function _slPath(w, h, seed) {
  const td = Math.min(7, h * .14), xL = -w / 2, xR = w / 2, yT = -h / 2, yB = h / 2;
  const n = Math.max(6, Math.round(h / 6));
  const pa = new Path2D();
  pa.moveTo(xL + td * .5, yT);
  pa.lineTo(xR - td * .5, yT);
  for (let i = 1; i < n; i++) {
    const k = i / n;
    const dep = (i % 2 ? .15 : .55) + hash(seed, i + 10) * .45;
    pa.lineTo(xR - td * dep, yT + h * k + (hash(i, seed + 3) - .5) * h / n * .5);
  }
  pa.lineTo(xR - td * .4, yB);
  pa.lineTo(xL + td * .4, yB);
  for (let i = n - 1; i > 0; i--) {
    const k = i / n;
    const dep = (i % 2 ? .55 : .15) + hash(seed + 7, i) * .45;
    pa.lineTo(xL + td * dep, yT + h * k + (hash(seed + 9, i) - .5) * h / n * .5);
  }
  pa.closePath();
  return { pa, td };
}

function draw(c, p, ch, x) {
  const inP = clamp(ch && ch.in != null ? ch.in : 1);
  if (inP <= 0) return;
  const struck = clamp(ch && ch.struck != null ? ch.struck : 0);
  const text = String((p && p.text) || '').trim().toUpperCase();
  const { w, h } = _slBox(p, x);
  const seed = _slSeed(text || 'SLIP');

  // A slight tilt of its own, steady per word.
  const sgn = hash(seed, 1) < .5 ? -1 : 1;
  const rot = sgn * (1.1 + hash(seed, 2) * 1.6) * Math.PI / 180;

  // Dropped onto the desk: a short fall from a hair above, fast fade-on, tiny settle.
  const k = clamp(inP / .8), e = eout(k), ex = expo(k);
  const a = clamp(inP * 2.4);
  const sc = 1 + .045 * (1 - e);
  const dy = -10 * (1 - ex);
  const lift = 2.5 + 2.5 * (1 - e);

  const { pa, td } = _slPath(w, h, seed);

  c.save();
  c.translate(0, dy);
  c.rotate(rot);
  c.scale(sc, sc);
  c.globalAlpha *= a;
  const ga = c.globalAlpha;

  // The paper, lifted by the one soft warm shadow.
  c.save(); _lift(c, lift); c.fillStyle = P.slip; c.fill(pa); c.restore();
  _paperFox(c, w, h, seed, .7, pa);

  // Faint speckled darkening along the cut, a little stronger at the torn ends.
  c.save();
  c.clip(pa);
  c.globalAlpha = ga * .28;
  c.strokeStyle = texture('grain', { col: P.sepia, size: 2, density: .45 });
  c.lineWidth = 8; c.stroke(pa);
  c.globalAlpha = ga * .18; c.fillStyle = P.manila;
  c.fillRect(-w / 2, -h / 2, td * 1.6, h);
  c.fillRect(w / 2 - td * 1.6, -h / 2, td * 1.6, h);
  c.restore();

  // The word, typed in Rockwell Extra Bold caps, fitted to the slip.
  let size = h * .44, tw = 0;
  const maxW = w - 2 * td - h * .5;
  c.save();
  c.fillStyle = P.type; c.textAlign = 'center'; c.textBaseline = 'middle';
  if (text) {
    for (let i = 0; i < 16; i++) {
      c.font = FD(size, 800); _track(c, size * .06);
      tw = c.measureText(text).width;
      if (tw <= maxW) break;
      size *= .93;
    }
    c.font = FD(size, 800); _track(c, size * .06);
    tw = c.measureText(text).width;
    c.globalAlpha = ga * .94;
    c.fillText(text, size * .03, size * .05);
  }
  c.restore();

  // Ruled out: a loose red pencil cross over the word, two quick strokes.
  if (struck > 0) {
    const cw = (text ? tw : maxW * .6) + size * .8;
    const chh = Math.min(h * .78, size * 1.15);
    pencilMark(c, 'cross', 0, size * .03, cw, chh, struck, { lw: Math.max(3, Math.min(4, size * .17)), seed: seed % 50 + 3 });
  }

  c.restore();
}
