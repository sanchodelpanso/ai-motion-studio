function _n(v, d) { return (typeof v === 'number' && isFinite(v)) ? v : d; }

// Recolours the glowing clue marks on the face screen to cyan (P.clue),
// keeping the screen dark: a 'hue' blend clipped to the screen only.
function _clueTint(c, r, mode, w) {
  if (w <= 0.001) return;
  const col = (typeof P !== 'undefined' && P && P.clue) ? P.clue : '#6fd6ee';
  // screen centre: from the returned head when it is plausible, else the known rest place
  let hx = 0, hy = mode === 'wheels' ? -45 : -35;
  if (r && r.head) {
    const h = r.head;
    const rx = Array.isArray(h) ? h[0] : h.x;
    const ry = Array.isArray(h) ? h[1] : h.y;
    if (typeof rx === 'number' && typeof ry === 'number' &&
        Math.abs(rx) < 40 && ry > -95 && ry < 5) { hx = rx; hy = ry; }
  }
  c.save();
  c.beginPath();
  rr(c, hx - 50, hy - 30, 100, 60, 16);
  c.clip();
  c.globalCompositeOperation = 'hue';
  c.globalAlpha *= clamp(w, 0, 1);
  c.fillStyle = col;
  c.fillRect(hx - 52, hy - 32, 104, 64);
  c.restore();
}

function draw(c, p, ch, x) {
  p = p || {};
  ch = ch || {};
  const vin = _n(ch.in, 1);
  if (vin <= 0) return;

  const mode = p.mode === 'wheels' ? 'wheels' : 'sit';
  const kinds = ['happy', 'wow', 'puzzled', 'think', 'oops'];
  const restFace = kinds.indexOf(p.face) >= 0 ? p.face : 'happy';

  const kWave = clamp(_n(ch.wave, 0), 0, 1);
  const kThumbs = clamp(_n(ch.thumbs, 0), 0, 1);
  const kDizzy = clamp(_n(ch.dizzy, 0), 0, 1);
  const kClues = clamp(_n(ch.clues, 0), 0, 1);
  // 't' is a channel here: it swings the wave, spins the swirls, scrolls the clues.
  const t = _n(ch.t, 0);

  const o = {
    mode: mode,
    face: restFace,
    arms: 'down',
    t: t,
    in: clamp(vin, 0, 1),
    a: 1
  };

  // Face: dizzy shows over clues; clues over the resting face.
  let clueShare = 0;
  if (kDizzy > 0) {
    o.from = kClues >= 0.5 ? 'clues' : restFace;
    o.face = 'dizzy';
    o.k = eio(kDizzy);
    clueShare = kClues >= 0.5 ? 1 - o.k : 0;
  } else if (kClues > 0) {
    o.from = restFace;
    o.face = 'clues';
    o.k = eio(kClues);
    clueShare = o.k;
  } else {
    o.from = restFace;
    o.face = restFace;
    o.k = 1;
  }

  // Arms: the stronger of the two arm channels takes the arms.
  if (kThumbs > 0 && kThumbs >= kWave) {
    o.arms = 'thumbs';
    o.armsFrom = 'down';
    o.ka = eio(kThumbs);
  } else if (kWave > 0) {
    o.arms = 'wave';
    o.armsFrom = 'down';
    o.ka = eio(kWave);
  } else {
    o.arms = 'down';
    o.armsFrom = 'down';
    o.ka = 1;
  }

  c.save();
  c.lineJoin = 'round';
  c.lineCap = 'round';
  const r = granibot(c, 0, 0, 1, o);
  _clueTint(c, r, mode, clueShare);
  c.restore();
  return r;
}
