// title-card: a cut white paper card with one torn edge (its right side), faint fibre texture and
// the hard 6 px charcoal shadow, tilted about 1.5°. The title is set in heavy condensed newsprint
// caps in charcoal over two lines, an optional smaller line of condensed caps sits beneath, and
// one word of the title can carry a yellow highlighter sweep laid in multiply, left to right.

const TC_W = 1000, TC_H = 320;

// the card outline: three straight cut edges, the right edge torn by hand
function tcCardPath(c, seed) {
  const L = -TC_W / 2 + 4, R = TC_W / 2 - 4, T = -TC_H / 2 + 4, B = TC_H / 2 - 4;
  c.beginPath();
  // top: a scissor cut, almost straight
  const nt = 8;
  for (let i = 0; i <= nt; i++) {
    const px = lerp(L, R - 6, i / nt), py = T + (hash(seed, i) - .5) * 1.2;
    i ? c.lineTo(px, py) : c.moveTo(px, py);
  }
  // right: torn
  const nr = Math.round((B - T) / 8);
  for (let i = 0; i <= nr; i++) {
    const py = lerp(T, B, i / nr);
    let px = R - hash(seed + 5, i) * 8;
    if (i % 4 === 1) px -= hash(seed + 9, i) * 5;
    if (i % 7 === 3) px += 3;
    c.lineTo(px, py);
  }
  // bottom: cut
  for (let i = nt; i >= 0; i--) {
    const px = lerp(L + 1, R - 6, i / nt), py = B + (hash(seed + 2, i) - .5) * 1.2;
    c.lineTo(px, py);
  }
  c.lineTo(L + (hash(seed, 77) - .5) * 1.5, T + 1);
  c.closePath();
}

function tcClean(w) { return String(w).toUpperCase().replace(/[^A-Z0-9\-']/g, ''); }

function draw(c, p, ch, x) {
  const v = clamp(ch.in ?? 1);
  if (v <= 0) return;
  const sw = clamp(ch.sweep ?? 0);

  // stepped slam at 12 fps from slightly above, one-frame overshoot before rest
  const n = 4;
  let sc = 1, a = 1, dy = 0;
  if (v < 1) {
    const f = Math.min(n - 1, Math.floor(v * n));
    if (f === n - 1) { sc = .97; a = 1; }
    else { const k = (f + 1) / n; sc = lerp(1.14, 1, k); a = Math.min(1, .35 + k); dy = -(sc - 1) * 160; }
  }

  const title = String(p.title ?? '').toUpperCase();
  const sub = String(p.sub ?? '').toUpperCase();
  const mark = tcClean(p.mark ?? '');
  const lines = title.split('\n').filter((l, i, arr) => l.length || arr.length === 1);
  const seed = 13;
  const rot = 1.5 * Math.PI / 180;
  const path = () => tcCardPath(c, seed);

  c.save();
  c.globalAlpha *= a;
  c.translate(0, dy);
  c.scale(sc, sc);

  // the hard 6 px charcoal shadow
  pieceShadow(c, 0, 0, rot, 1, path);

  c.save();
  c.rotate(rot);

  // a visible paper thickness, then the white card face
  c.save(); c.translate(1.6, 1.8); path(); c.fillStyle = P.dim; c.fill(); c.restore();
  path(); c.fillStyle = P.card; c.fill();

  // fibre whiskers standing out of the torn right edge
  c.save();
  c.strokeStyle = P.card; c.lineWidth = 1.4; c.lineCap = 'round';
  c.beginPath();
  for (let i = 0; i < 26; i++) {
    const py = -TC_H / 2 + 12 + hash(seed + 21, i) * (TC_H - 24);
    const px = TC_W / 2 - 8 - hash(seed + 23, i) * 4;
    const ang = (hash(seed + 25, i) - .5) * 1.2, len = 3 + hash(seed + 27, i) * 5;
    c.moveTo(px, py); c.lineTo(px + Math.cos(ang) * len, py + Math.sin(ang) * len);
  }
  c.stroke();
  c.restore();

  // faint fibre texture and grain on the card
  c.save();
  path(); c.clip();
  c.strokeStyle = P.muted; c.lineWidth = 1; c.lineCap = 'round';
  c.globalAlpha *= .09;
  c.beginPath();
  for (let i = 0; i < 140; i++) {
    const fx = (hash(31, i) - .5) * TC_W, fy = (hash(37, i) - .5) * TC_H;
    const ang = (hash(41, i) - .5) * 1.1, len = 8 + hash(43, i) * 20;
    c.moveTo(fx, fy); c.lineTo(fx + Math.cos(ang) * len, fy + Math.sin(ang) * len);
  }
  c.stroke();
  // a slightly greyer torn lip just inside the ragged edge
  c.globalAlpha = a * .35;
  c.fillStyle = P.bg;
  c.fillRect(TC_W / 2 - 18, -TC_H / 2, 18, TC_H);
  c.globalAlpha = a * .12;
  c.fillStyle = texture('grain', { col: P.ink, size: 2, density: .06 });
  c.fillRect(-TC_W / 2, -TC_H / 2, TC_W, TC_H);
  c.restore();

  // type layout: fit the title inside the card
  const padX = 64, padY = 38, maxW = TC_W - padX * 2 - 14;
  let size = 110;
  c.font = FD(size, 900);
  const widest = Math.max(1, ...lines.map(l => c.measureText(l).width));
  if (widest > maxW) size = size * maxW / widest;
  const lh = size * .96;
  let subSize = sub ? Math.max(20, size * .3) : 0, gap = sub ? size * .26 : 0;
  let blockH = lines.length * lh + gap + subSize;
  const maxH = TC_H - padY * 2;
  if (blockH > maxH) {
    const k = maxH / blockH;
    size *= k; subSize *= k; gap *= k; blockH = maxH;
  }
  const lh2 = size * .96, capH = size * .72;
  const left = -TC_W / 2 + padX;
  const top = -blockH / 2;

  // the title, heavy condensed charcoal caps
  c.font = FD(size, 900);
  c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  c.fillStyle = P.ink;
  let markBox = null;
  lines.forEach((ln, i) => {
    const base = top + i * lh2 + (lh2 + capH) / 2;
    c.fillText(ln, left, base);
    if (mark && !markBox) {
      const words = ln.split(' ');
      for (let wi = 0; wi < words.length; wi++) {
        if (tcClean(words[wi]) === mark) {
          const pre = words.slice(0, wi).join(' ') + (wi ? ' ' : '');
          const wx = left + c.measureText(pre).width;
          const core = words[wi].replace(/[^A-Za-z0-9\-']+$/, '');
          markBox = { x: wx, w: c.measureText(core).width, y: base - capH / 2 };
          break;
        }
      }
    }
  });

  // specks where the ink missed the print
  c.save();
  c.fillStyle = P.card;
  lines.forEach((ln, i) => {
    const base = top + i * lh2 + (lh2 + capH) / 2, lw = c.measureText(ln).width;
    for (let k = 0; k < 40; k++) {
      const sx = left + hash(61 + i, k) * lw, sy = base - hash(67 + i, k) * capH, r = .7 + hash(71 + i, k) * 1.3;
      c.beginPath(); c.arc(sx, sy, r, 0, Math.PI * 2); c.fill();
    }
  });
  c.restore();

  // the optional smaller line beneath, small condensed caps
  if (sub) {
    c.save();
    c.font = FD(subSize, 700);
    c.fillStyle = P.ink; c.globalAlpha *= .82;
    c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    c.fillText(sub, left + 3, top + lines.length * lh2 + gap + subSize * .82);
    c.restore();
  }

  // the highlighter sweep under the marked word, laid left to right in multiply
  if (markBox && sw > 0) {
    markerSweep(c, markBox.x + markBox.w / 2, markBox.y + capH * .04, markBox.w + size * .24, capH * 1.14, sw, { seed: seed + 7, tilt: -.012 });
  }

  c.restore();
  c.restore();
}
