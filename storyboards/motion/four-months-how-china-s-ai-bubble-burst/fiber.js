// ---- fiber: a loose coil of fibre-optic cable as a duotone halftone photo cutout ----

function fbQuad(a, b, wa, wb) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  return [
    [a[0] + nx * wa / 2, a[1] + ny * wa / 2], [b[0] + nx * wb / 2, b[1] + ny * wb / 2],
    [b[0] - nx * wb / 2, b[1] - ny * wb / 2], [a[0] - nx * wa / 2, a[1] - ny * wa / 2],
  ];
}

// wound the same way as fbQuad so a nonzero union never cancels
function fbCirc(cx, cy, r, n = 10) {
  const out = [];
  for (let i = 0; i < n; i++) { const t = -i / n * Math.PI * 2; out.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]); }
  return out;
}

// a tube along pts: quads per segment plus joint discs; wf(i) gives the width at sample i
function fbTube(pts, wf, ox = 0, oy = 0) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = [pts[i][0] + ox, pts[i][1] + oy], b = [pts[i + 1][0] + ox, pts[i + 1][1] + oy];
    out.push(fbQuad(a, b, wf(i), wf(i + 1)));
    if (i > 0) out.push(fbCirc(a[0], a[1], wf(i) / 2, 10));
  }
  return out;
}

function fbPath(c, polys) {
  c.beginPath();
  polys.forEach(pl => {
    pl.forEach(([px, py], i) => i ? c.lineTo(px, py) : c.moveTo(px, py));
    c.closePath();
  });
}

// one part of the photo: clipped to its union, photo paper under a coarse charcoal dot screen
function fbHalftone(c, polys, tone, seed, g) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  polys.forEach(pl => pl.forEach(([px, py]) => {
    x0 = Math.min(x0, px); y0 = Math.min(y0, py); x1 = Math.max(x1, px); y1 = Math.max(y1, py);
  }));
  if (x1 < x0) return;
  c.save();
  fbPath(c, polys); c.clip();
  c.fillStyle = P.bg; c.fillRect(x0 - 2, y0 - 2, x1 - x0 + 4, y1 - y0 + 4);
  c.beginPath();
  const r0 = Math.floor(y0 / g) - 1, r1 = Math.ceil(y1 / g) + 1;
  for (let r = r0; r <= r1; r++) {
    const py = r * g, sh = (r & 1) ? g / 2 : 0;
    const q0 = Math.floor((x0 - sh) / g) - 1, q1 = Math.ceil((x1 - sh) / g) + 1;
    for (let q = q0; q <= q1; q++) {
      const px = q * g + sh;
      let k = typeof tone === 'function' ? tone(px, py) : tone;
      k = clamp(k + (hash(seed * 13 + r, q) - .5) * .08);
      if (k < .04) continue;
      const rad = g * .56 * Math.sqrt(k);
      c.moveTo(px + rad, py); c.arc(px, py, rad, 0, Math.PI * 2);
    }
  }
  c.fillStyle = P.ink; c.fill();
  c.restore();
}

function fbNorm(dx, dy) { const L = Math.hypot(dx, dy) || 1; return [dx / L, dy / L]; }

function fbBez(a, q, b, step = 8) {
  const L = Math.hypot(q[0] - a[0], q[1] - a[1]) + Math.hypot(b[0] - q[0], b[1] - q[1]);
  const n = Math.max(2, Math.ceil(L / step)), out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    out.push([u * u * a[0] + 2 * u * t * q[0] + t * t * b[0], u * u * a[1] + 2 * u * t * q[1] + t * t * b[1]]);
  }
  return out;
}

// the cable's centreline: tail A in, three or four wandering loops, tail B out
function fbCoil(seed) {
  const TAU = Math.PI * 2, cx = -46, cy = -24;
  const turns = (hash(seed, 1) < .5 ? 2.84 : 3.84) + hash(seed, 2) * .05;
  const th0 = 1.3, N = Math.ceil(turns * 66), sp = [];
  for (let i = 0; i <= N; i++) {
    const f = i / N, k = f * turns, th = th0 + k * TAU;
    const rx = 100 + wn(seed * 5 + 1, k * 1.4) * 12, ry = 58 + wn(seed * 5 + 2, k * 1.4) * 8;
    const ox = cx + wn(seed * 5 + 3, k) * 14, oy = cy + wn(seed * 5 + 4, k) * 9;
    sp.push([ox + Math.cos(th) * rx, oy + Math.sin(th) * ry]);
  }
  const s0 = sp[0], tA = fbNorm(sp[1][0] - s0[0], sp[1][1] - s0[1]);
  const EA = [128 + (hash(seed, 3) - .5) * 10, 90 + (hash(seed, 4) - .5) * 6];
  const tailA = fbBez(EA, [s0[0] - tA[0] * 70, s0[1] - tA[1] * 70], s0);
  const e = sp[N], tB = fbNorm(e[0] - sp[N - 1][0], e[1] - sp[N - 1][1]);
  const EB = [140 + (hash(seed, 5) - .5) * 8, 60 + hash(seed, 6) * 8];
  const tailB = fbBez(e, [e[0] + tB[0] * 55, e[1] + tB[1] * 55], EB);
  const pts = tailA.slice(0, -1).concat(sp, tailB.slice(1));
  const n = pts.length;
  return {
    pts,
    ends: [
      { E: pts[0], d: fbNorm(pts[0][0] - pts[1][0], pts[0][1] - pts[1][1]) },
      { E: pts[n - 1], d: fbNorm(pts[n - 1][0] - pts[n - 2][0], pts[n - 1][1] - pts[n - 2][1]) },
    ],
  };
}

function draw(c, p, ch, x) {
  const v = clamp(ch.in ?? 0); if (v <= 0) return;
  const seed = Math.floor(p.seed ?? 1);

  // appear(): 4 stepped slam frames, one overshoot frame, 2 shake frames
  let dx = 0, dy = 0, s = 1, a = 1, rx = 0;
  if (v < 1) {
    const f = Math.min(6, Math.floor(v * 7));
    if (f < 4) { const k = (f + 1) / 4; dy = -48 * (1 - k); s = lerp(1.12, 1, k); a = Math.min(1, .4 + k); }
    else if (f === 4) { s = .96; dy = 4; }
    else { dx = f === 5 ? -4 : 3; dy = f === 5 ? 1 : -1; }
  } else {
    // held: tremble one frame in four
    const f12 = Math.floor(((x && x.t) || 0) * 12 + 1e-6);
    if (f12 % 4 === 0) {
      dx = hash(seed, f12) > .5 ? 1 : -1; dy = hash(seed + 1, f12) > .5 ? 1 : -1;
      rx = (hash(seed + 2, f12) - .5) * .4;
    }
  }
  const rot = (-2 + (hash(seed, 7) - .5) * .8 + rx) * Math.PI / 180;
  const g = 4, CW = 20, GL = 15;

  const coil = fbCoil(seed), pts = coil.pts, n = pts.length;
  const glass = coil.ends.map(({ E, d }) => ({
    E, d,
    G: [E[0] + d[0] * GL, E[1] + d[1] * GL],
    T: [E[0] + d[0] * (GL + 2), E[1] + d[1] * (GL + 2)],
  }));

  // the blunt torn white border following the coil
  const border = fbTube(pts, i => CW + 26 - hash(seed * 31 + 3, i) * 9);
  glass.forEach((gl, k) => {
    border.push(...fbTube([gl.E, gl.G], () => 30));
    border.push(fbCirc(gl.T[0], gl.T[1], 17 - hash(seed, 50 + k) * 3, 9));
  });

  c.save();
  c.globalAlpha *= a;
  c.translate(dx, dy); c.rotate(rot); c.scale(s, s);

  // hard shadow, then the paper border (one union each)
  c.save(); c.translate(SH, SH); fbPath(c, border); c.fillStyle = P.shadow; c.fill(); c.restore();
  fbPath(c, border); c.fillStyle = P.card; c.fill();
  if (typeof texture === 'function') {
    c.save(); fbPath(c, border); c.clip();
    c.globalAlpha *= .18; c.fillStyle = texture('grain', { col: P.dim, size: 2, density: .2 });
    c.fillRect(-190, -130, 380, 260); c.restore();
  }

  // ---- the photo: the cable laid back to front, half a loop at a time ----
  const step = 32;
  const jacket = (px, py) => .8 + wn(seed * 7 + 9, (px + py) / 60) * .06;
  for (let s0 = 0, ci = 0; s0 < n - 1; s0 += step, ci++) {
    const e0 = Math.min(n - 1, s0 + step + 1);
    const seg = pts.slice(Math.max(0, s0 - 1), e0 + 1);
    if (s0 > 0) {
      // where a loop crosses over another, a thin paper rim separates them
      fbPath(c, fbTube(pts.slice(s0, e0 + 1), () => CW + 6));
      c.fillStyle = P.card; c.fill();
    }
    fbHalftone(c, fbTube(seg, () => CW), jacket, seed + ci, g);
    // light from the upper left: a pale band along the jacket
    fbHalftone(c, fbTube(seg, () => 6, -3.6, -3.6), .24, seed + ci + 40, g);
  }

  // ---- the two glass ends ----
  glass.forEach((gl, k) => {
    const { E, G, T, d } = gl;
    // bare glass core, drawn in ink
    c.save();
    fbPath(c, fbTube([E, G], () => 7)); c.fillStyle = P.card; c.fill();
    c.strokeStyle = P.ink; c.lineWidth = 1.6; c.lineJoin = 'round';
    const nx = -d[1], ny = d[0];
    c.beginPath();
    c.moveTo(E[0] + nx * 3.5, E[1] + ny * 3.5); c.lineTo(G[0] + nx * 3.5, G[1] + ny * 3.5);
    c.moveTo(E[0] - nx * 3.5, E[1] - ny * 3.5); c.lineTo(G[0] - nx * 3.5, G[1] - ny * 3.5);
    c.stroke();
    // the jacket's cut end: a short ink sleeve
    c.fillStyle = P.ink;
    fbPath(c, [fbQuad([E[0] - d[0] * 4, E[1] - d[1] * 4], [E[0] + d[0] * 1, E[1] + d[1] * 1], CW + 2, CW + 2)]);
    c.fill();
    // the bright tip: white paper dot in an ink ring
    c.beginPath(); c.arc(T[0], T[1], 4.8, 0, Math.PI * 2);
    c.fillStyle = P.card; c.fill();
    c.lineWidth = 2.2; c.stroke();
    c.restore();
    // three or four short ink rays
    const cnt = 3 + (hash(seed, 60 + k) > .5 ? 1 : 0), base = Math.atan2(d[1], d[0]);
    for (let i = 0; i < cnt; i++) {
      const ang = base + (cnt > 1 ? (i / (cnt - 1) - .5) * 2.1 : 0) + (hash(seed * 3 + k, i) - .5) * .25;
      const r0 = 8, r1 = r0 + 7 + hash(seed * 5 + k, i) * 5;
      handLine(c, [
        [T[0] + Math.cos(ang) * r0, T[1] + Math.sin(ang) * r0],
        [T[0] + Math.cos(ang) * r1, T[1] + Math.sin(ang) * r1],
      ], 1, { col: P.ink, lw: 2.4, seed: seed * 11 + k * 5 + i, wob: .6 });
    }
  });

  c.restore();
}
