// ---- robot: Unitree four-legged robot dog as a duotone halftone photo cutout ----

function rbSeg(a, b, wa, wb) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  return [
    [a[0] + nx * wa / 2, a[1] + ny * wa / 2], [b[0] + nx * wb / 2, b[1] + ny * wb / 2],
    [b[0] - nx * wb / 2, b[1] - ny * wb / 2], [a[0] - nx * wa / 2, a[1] - ny * wa / 2],
  ];
}

function rbCirc(cx, cy, r, n = 12) {
  const out = [];
  for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2; out.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]); }
  return out;
}

// blunt torn border: each edge pushed outward by d minus a torn bite
function rbExpand(poly, d, amt, seed, k) {
  let cx = 0, cy = 0;
  poly.forEach(q => { cx += q[0]; cy += q[1]; });
  cx /= poly.length; cy /= poly.length;
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const A = poly[i], B = poly[(i + 1) % poly.length];
    const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1;
    let nx = dy / L, ny = -dx / L;
    const mx = (A[0] + B[0]) / 2 - cx, my = (A[1] + B[1]) / 2 - cy;
    if (nx * mx + ny * my < 0) { nx = -nx; ny = -ny; }
    const m = Math.max(1, Math.ceil(L / 10));
    for (let j = 0; j <= m; j++) {
      const t = j / m, off = d - hash(seed * 31 + k * 7 + i, j) * amt;
      out.push([lerp(A[0], B[0], t) + nx * off, lerp(A[1], B[1], t) + ny * off]);
    }
  }
  return out;
}

function rbPath(c, polys) {
  c.beginPath();
  polys.forEach(pl => {
    pl.forEach(([px, py], i) => i ? c.lineTo(px, py) : c.moveTo(px, py));
    c.closePath();
  });
}

// one part of the photo: clipped to its shape, paper under a coarse charcoal dot screen
function rbHalftone(c, poly, tone, seed, g) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  poly.forEach(([px, py]) => { x0 = Math.min(x0, px); y0 = Math.min(y0, py); x1 = Math.max(x1, px); y1 = Math.max(y1, py); });
  c.save();
  rbPath(c, [poly]); c.clip();
  c.fillStyle = P.bg; c.fillRect(x0 - 2, y0 - 2, x1 - x0 + 4, y1 - y0 + 4);
  c.beginPath();
  const r0 = Math.floor(y0 / g) - 1, r1 = Math.ceil(y1 / g) + 1;
  for (let r = r0; r <= r1; r++) {
    const py = r * g, sh = (r & 1) ? g / 2 : 0;
    const q0 = Math.floor((x0 - sh) / g) - 1, q1 = Math.ceil((x1 - sh) / g) + 1;
    for (let q = q0; q <= q1; q++) {
      const px = q * g + sh;
      const u = (px - x0) / ((x1 - x0) || 1), v = (py - y0) / ((y1 - y0) || 1);
      let k = typeof tone === 'function' ? tone(px, py, u, v) : tone;
      k = clamp(k + (hash(seed * 13 + r, q) - .5) * .08);
      if (k < .04) continue;
      const rad = g * .56 * Math.sqrt(k);
      c.moveTo(px + rad, py); c.arc(px, py, rad, 0, Math.PI * 2);
    }
  }
  c.fillStyle = P.ink; c.fill();
  c.restore();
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
    const f12 = Math.floor((x && x.t || 0) * 12 + 1e-6);
    if (f12 % 4 === 0) {
      dx = hash(seed, f12) > .5 ? 1 : -1; dy = hash(seed + 1, f12) > .5 ? 1 : -1;
      rx = (hash(seed + 2, f12) - .5) * .4;
    }
  }
  const rot = (-2 + (hash(seed, 7) - .5) * .8 + rx) * Math.PI / 180;
  const g = 5;

  // ---- geometry (profile, three-quarter, facing left) ----
  const leg = (H, K, F, far) => {
    const fp = [F[0] + (far ? 0 : 0), F[1]];
    return {
      thigh: rbSeg(H, K, far ? 30 : 34, far ? 20 : 22),
      calf: rbSeg(K, fp, far ? 14 : 16, far ? 9 : 10),
      foot: rbCirc(fp[0], fp[1] + 3, far ? 8 : 9.5, 10),
      knee: rbCirc(K[0], K[1], far ? 10 : 12, 10),
      hip: rbCirc(H[0], H[1], far ? 18 : 23, 14),
      hub: rbCirc(H[0], H[1], 9, 10),
      H, far,
    };
  };
  const off = [18, -5];
  const sh2 = (q, o) => [q[0] + o[0], q[1] + o[1]];
  const legs = {
    farF: leg(sh2([-72, -38], off), sh2([-42, 20], off), [-46, 90], true),
    farR: leg(sh2([88, -38], off), sh2([116, 18], off), [114, 90], true),
    nearF: leg([-72, -38], [-40, 22], [-72, 94], false),
    nearR: leg([88, -38], [120, 22], [90, 94], false),
  };

  const ground = [[-150, 100], [-70, 94], [60, 94], [160, 99], [150, 110], [-138, 111]];
  const bodySide = [[-108, -72], [118, -72], [124, -58], [120, -22], [-100, -22], [-110, -40]];
  const rearFace = [[118, -72], [130, -86], [136, -70], [124, -58]];
  const topDeck = [[-108, -72], [-94, -86], [130, -86], [118, -72]];
  const backPlate = [[-58, -86], [-48, -95], [92, -95], [84, -86]];
  const head = [[-152, -66], [-140, -80], [-100, -82], [-96, -30], [-110, -24], [-146, -30], [-158, -46]];
  const visor = [[-156, -62], [-146, -74], [-128, -73], [-130, -40], [-152, -40]];
  const lidar = rbCirc(-126, -24, 13, 12);

  const outline = [ground, bodySide, rearFace, topDeck, backPlate, head, lidar];
  Object.values(legs).forEach(L => outline.push(L.thigh, L.calf, L.foot, L.knee, L.hip));
  const border = outline.map((pl, i) => rbExpand(pl, 13, 5, seed, i));

  c.save();
  c.globalAlpha *= a;
  c.translate(dx, dy); c.rotate(rot); c.scale(s, s);

  // hard shadow, then the white paper border (one union each)
  c.save(); c.translate(SH, SH); rbPath(c, border); c.fillStyle = P.shadow; c.fill(); c.restore();
  rbPath(c, border); c.fillStyle = P.card; c.fill();
  if (typeof texture === 'function') {
    c.save(); rbPath(c, border); c.clip();
    c.globalAlpha *= .18; c.fillStyle = texture('grain', { col: P.dim, size: 2, density: .2 });
    c.fillRect(-190, -140, 380, 280); c.restore();
  }

  // ---- the photo, back to front ----
  const sd = seed * 3;
  rbHalftone(c, ground, (px, py, u, vv) => .62 * (1 - Math.abs(u - .5) * 1.7) * (1 - Math.abs(vv - .4) * .9), sd + 1, g);

  const drawLeg = (L, k) => {
    const dk = L.far ? .26 : 0;
    rbHalftone(c, L.calf, .6 + dk, sd + 10 + k, g);
    rbHalftone(c, L.foot, .96, sd + 20 + k, g);
    rbHalftone(c, L.thigh, (px, py, u, vv) => .42 + dk + vv * .18, sd + 30 + k, g);
    rbHalftone(c, L.knee, .74 + dk * .6, sd + 40 + k, g);
    rbHalftone(c, L.hip, (px, py) => {
      const r = Math.hypot(px - L.H[0], py - L.H[1]);
      return (r > 15 ? .82 : .58) + dk * .5;
    }, sd + 50 + k, g);
    if (!L.far) rbHalftone(c, L.hub, .22, sd + 60 + k, g);
  };
  drawLeg(legs.farF, 1); drawLeg(legs.farR, 2);

  rbHalftone(c, bodySide, (px, py, u, vv) => {
    if (Math.abs(py + 48) < 2.5) return .85;                 // panel seam
    if (px > -40 && px < 40 && py > -42 && py < -32) return .72; // side vent strip
    return .3 + vv * .32 + (u > .92 ? .15 : 0);
  }, sd + 3, g);
  rbHalftone(c, rearFace, .58, sd + 4, g);
  rbHalftone(c, topDeck, (px, py, u) => .1 + u * .08, sd + 5, g);
  rbHalftone(c, backPlate, .26, sd + 6, g);
  rbHalftone(c, head, (px, py, u, vv) => .28 + vv * .22, sd + 7, g);
  rbHalftone(c, visor, .93, sd + 8, g);
  rbHalftone(c, lidar, (px, py) => Math.hypot(px + 126, py + 24) < 6 ? .35 : .78, sd + 9, g);

  // camera lenses on the dark face plate
  c.fillStyle = P.bg;
  [[-148, -57], [-138, -57]].forEach(([ex, ey]) => { c.beginPath(); c.arc(ex, ey, 3.2, 0, Math.PI * 2); c.fill(); });

  drawLeg(legs.nearF, 3); drawLeg(legs.nearR, 4);

  c.restore();
}
