// ---- note: a charcoal marker note written straight onto the board, with a wobbly double underline ----

// a filled marker stroke along a centreline, uneven in width (the family's marker hand, as the bubble)
function noteMarker(c, pts, hwFn) {
  const n = pts.length; if (n < 2) return;
  const L = [], R = [];
  for (let i = 0; i < n; i++) {
    const A = pts[Math.max(0, i - 1)], B = pts[Math.min(n - 1, i + 1)];
    const dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1;
    const nx = -dy / l, ny = dx / l, w = hwFn(i / (n - 1), i);
    L.push([pts[i][0] + nx * w, pts[i][1] + ny * w]);
    R.push([pts[i][0] - nx * w, pts[i][1] - ny * w]);
  }
  c.beginPath();
  L.forEach(([px, py], i) => i ? c.lineTo(px, py) : c.moveTo(px, py));
  for (let i = n - 1; i >= 0; i--) c.lineTo(R[i][0], R[i][1]);
  c.closePath(); c.fill();
}

// one wobbly underline from xa to xb at y, as centreline points
function noteUnderline(xa, xb, y, slope, seed) {
  const n = 16, pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, px = lerp(xa, xb, t);
    const py = y + slope * (px - xa) + wn(seed, i * .55) * 1.8 - Math.sin(t * Math.PI) * 1.5;
    pts.push([px, py]);
  }
  return pts;
}

function draw(c, p, ch, x) {
  const v = clamp(ch.in ?? 0); if (v <= 0) return;
  const text = String(p.text ?? '').trim(); if (!text) return;
  const seed = Math.floor(p.seed ?? 1);
  const D = Math.PI / 180;

  // ---- layout: hand-set glyphs, fitted into the box ----
  const glyphs = Array.from(text);
  let size = 64;
  c.save();
  c.font = FD(size, 700);
  const track = 3;
  let ws = glyphs.map(g => c.measureText(g).width);
  let tw = ws.reduce((s, w) => s + w, 0) + track * (glyphs.length - 1);
  const f = Math.min(1, 232 / Math.max(1, tw));
  size *= f; ws = ws.map(w => w * f); tw *= f;
  c.font = FD(size, 700);

  const x0 = -tw / 2, x1 = tw / 2, by = 14;
  const nG = glyphs.filter(g => g.trim() !== '').length;

  // ---- stepped write-on: two strokes per glyph, then two per underline ----
  const S = nG * 2 + 4;
  const k = Math.floor(v * S + 1e-6);

  // tilted slightly anticlockwise, as a hand writes on a board
  const rot = -(1.5 + hash(seed, 1) * 2.5) * D;
  c.rotate(rot);
  c.fillStyle = P.ink; c.strokeStyle = P.ink;
  c.lineJoin = 'round'; c.lineCap = 'round';
  c.textAlign = 'center'; c.textBaseline = 'alphabetic';

  // ---- the words ----
  let gx = x0, j = 0;
  glyphs.forEach((g, i) => {
    const gw = ws[i];
    if (g.trim() !== '') {
      const done = k - j * 2;
      if (done > 0) {
        const frac = done >= 2 ? 1 : .55;
        const dy = wn(seed * 3 + 1, i * .6) * 3 + (gx - x0) * -0.012;
        const r = (hash(seed * 3 + 2, i) - .5) * .09;
        const sx = .94 + hash(seed * 3 + 3, i) * .12, sy = .95 + hash(seed * 3 + 4, i) * .1;
        const lw = (1 + hash(seed * 3 + 5, i) * 3.5) * f;
        c.save();
        c.translate(gx + gw / 2, by + dy);
        c.rotate(r); c.scale(sx, sy);
        if (frac < 1) {
          c.beginPath(); c.rect(-gw / 2 - 6, -size * 1.2, (gw + 12) * frac, size * 1.7); c.clip();
        }
        c.fillText(g, 0, 0);
        c.lineWidth = lw; c.strokeText(g, 0, 0);
        // a little ink drag where the marker pressed hardest
        c.lineWidth = lw * .5;
        c.strokeText(g, .8 * f, -.6 * f);
        c.restore();
      }
      j++;
    }
    gx += gw + track * f;
  });

  // ---- the double underline, last ----
  const uk = k - nG * 2;
  const p1 = clamp(uk / 2), p2 = clamp((uk - 2) / 2);
  const hw = (sd) => (t, i) => {
    let w = 3.2 + wn(sd, i * .5) * 1.3;
    if (t < .1) w *= .55 + t / .1 * .45;
    if (t > .9) w *= .55 + (1 - t) / .1 * .45;
    return w;
  };
  [[p1, x0 - 8, x1 + 6, by + 16, -.02, seed * 7 + 1],
   [p2, x0 + 4, x1 - 12, by + 28, -.012, seed * 7 + 2]].forEach(([pp, xa, xb, yy, sl, sd]) => {
    if (pp <= 0) return;
    const pts = noteUnderline(xa, xb, yy, sl, sd);
    const m = Math.max(2, Math.round(pp * (pts.length - 1)) + 1);
    noteMarker(c, pts.slice(0, m), hw(sd + 11));
  });

  c.restore();
}
