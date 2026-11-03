// ---------- share: a torn newsprint strip of a hundred hand-ruled squares, filling crimson ----------

// the strip outline: near-straight long edges, ragged torn ends; g grows it (the fibre core)
function shStripPath(c, w, h, seed, g, jag) {
  const x0 = -w / 2 - g, x1 = w / 2 + g, y0 = -h / 2 - g, y1 = h / 2 + g;
  const nT = Math.max(2, Math.round(w / 22)), nE = 9;
  c.beginPath();
  c.moveTo(x0 + hash(seed + 4, 0) * jag, y0);
  for (let i = 1; i < nT; i++) c.lineTo(lerp(x0, x1, i / nT), y0 + (hash(seed + 1, i) - .5) * 1.6);
  for (let i = 0; i <= nE; i++) c.lineTo(x1 - hash(seed + 2, i) * jag, lerp(y0, y1, i / nE));
  for (let i = nT - 1; i >= 1; i--) c.lineTo(lerp(x0, x1, i / nT), y1 + (hash(seed + 3, i) - .5) * 1.6);
  for (let i = nE; i >= 0; i--) c.lineTo(x0 + hash(seed + 4, i) * jag, lerp(y0, y1, i / nE));
  c.closePath();
}

function draw(c, p, ch, x) {
  const vin = clamp(ch.in ?? 0, 0, 1);
  if (vin <= 0) return;
  const fill = clamp(ch.fill ?? 0, 0, 1);
  const V = Math.max(0, Math.min(100, Math.round(Number(p.value ?? 0) || 0)));
  const label = String(p.of ?? '').toUpperCase().trim();
  const seed = 17 + V;

  // ---- appear: 4 stepped slam frames, one overshoot frame, 2 shake frames ----
  let dx = 0, dy = 0, sc = 1, a = 1;
  if (vin < 1) {
    const f = Math.min(6, Math.floor(vin * 7 + 1e-6));
    if (f < 4) { const k = (f + 1) / 4; dy = -44 * (1 - k); sc = lerp(1.1, 1, k); a = Math.min(1, .4 + k); }
    else if (f === 4) { sc = 1.06; dy = 3; }
    else { dx = f === 5 ? -5 : 4; dy = f === 5 ? 2 : -1; }
  }

  // ---- fill: column steps over 0..TK, landing shake, then the sweep ----
  const TK = .72;
  const steps = Math.max(1, Math.ceil(V / 5));
  let count;
  if (V <= 0) count = 0;
  else if (fill >= TK) count = V;
  else count = Math.min(V, Math.floor(fill / TK * steps + 1e-6) * 5);

  let fdx = 0, fdy = 0, landing = false;
  if (fill >= TK && fill < .8) {
    landing = true;
    const g = Math.floor((fill - TK) / .04 + 1e-6);
    fdx = g === 0 ? -5 : 4; fdy = g === 0 ? 2 : -1;
  }
  let q = 0;
  if (fill >= 1) q = 1;
  else if (fill >= .8) q = Math.floor((fill - .8) / .2 * 8 + 1e-6) / 8;

  // ---- idle tremble: one frame in four ----
  let tx = 0, ty = 0, tr = 0;
  if (vin >= 1 && !landing) {
    const fr = Math.floor(stop12(x.t ?? 0) * 12 + 1e-6);
    if (fr % 4 === 0) { tx = (hash(fr, 3) - .5) * 1.8; ty = (hash(fr, 5) - .5) * 1.4; tr = (hash(fr, 7) - .5) * .3; }
  }

  const rotDeg = p.rot ?? (V % 2 === 0 ? -2 : 2);
  const rot = (rotDeg + tr) * Math.PI / 180;

  c.save();
  c.globalAlpha *= a;
  c.translate(dx + tx, dy + ty);
  c.scale(sc, sc);

  // ---- the strip ----
  const SW = 282, SHh = 102, SX = -62, SY = 8;
  c.save();
  c.translate(SX, SY);
  c.rotate(rot);
  // hard shadow
  c.save(); c.translate(SH, SH); shStripPath(c, SW, SHh, seed, 2.5, 11); c.fillStyle = P.shadow; c.fill(); c.restore();
  // lighter fibre core at the torn edge
  shStripPath(c, SW, SHh, seed, 2.5, 11); c.fillStyle = P.card; c.fill();
  // newsprint face
  c.save();
  shStripPath(c, SW, SHh, seed + 9, 0, 13); c.fillStyle = P.bg; c.fill();
  c.clip();
  if (typeof texture === 'function') {
    c.globalAlpha *= .45;
    c.fillStyle = texture('grain', { col: P.dim, size: 3, density: .16 });
    c.fillRect(-SW / 2 - 4, -SHh / 2 - 4, SW + 8, SHh + 8);
  }
  c.restore();

  // grid geometry: 20 × 5
  const cs = 12.6, GW = cs * 20, GH = cs * 5, gx0 = -GW / 2 + 4, gy0 = -GH / 2 + 10;

  // crimson paper squares, column by column, top to bottom within a column
  for (let i = 0; i < count; i++) {
    const col = Math.floor(i / 5), row = i % 5;
    const jx = (hash(seed + 31, i) - .5) * 1.2, jy = (hash(seed + 37, i) - .5) * 1.2;
    c.fillStyle = P.warn;
    c.fillRect(gx0 + col * cs + 1.4 + jx, gy0 + row * cs + 1.4 + jy, cs - 2.8, cs - 2.8);
  }

  // hand-ruled charcoal grid
  for (let i = 0; i <= 20; i++) {
    const xx = gx0 + i * cs;
    handLine(c, [[xx, gy0 - 1], [xx, gy0 + GH + 1]], 1, { col: P.ink, lw: i % 20 === 0 ? 2 : 1.3, seed: seed + 50 + i, wob: .7 });
  }
  for (let j = 0; j <= 5; j++) {
    const yy = gy0 + j * cs;
    handLine(c, [[gx0 - 1, yy], [gx0 + GW + 1, yy]], 1, { col: P.ink, lw: j % 5 === 0 ? 2 : 1.3, seed: seed + 80 + j, wob: .8 });
  }

  // the tag pinned over the top-left corner
  if (label) {
    const tgx = -SW / 2 + 52, tgy = -SHh / 2 - 2;
    tag(c, label, tgx, tgy, { size: 14, rot: -4, seed: seed + 3 });
    c.font = FD(14, 700);
    const tw = c.measureText(label).width + 14 * 1.1;
    const px = tgx - tw / 2 + 8, py = tgy - 1;
    c.fillStyle = P.shadow; c.beginPath(); c.arc(px + 2, py + 2, 3.6, 0, Math.PI * 2); c.fill();
    c.fillStyle = P.ink; c.beginPath(); c.arc(px, py, 3.6, 0, Math.PI * 2); c.fill();
  }
  c.restore();

  // ---- the figure beside the right end ----
  const txt = count + '%', finalTxt = V + '%';
  let size = 84;
  c.font = FD(size, 700);
  const fw = c.measureText(finalTxt).width;
  if (fw > 116) size *= 116 / fw;
  c.font = FD(size, 700);
  const fx = SX + SW / 2 + 16 + fdx, fy = SY + 4 + fdy;
  const finalW = c.measureText(finalTxt).width;
  c.save();
  c.translate(fx, fy);
  c.rotate(rot * .5);
  if (q > 0) markerSweep(c, finalW / 2, size * .02, finalW + 18, size * .52, q, { seed: seed + 11, tilt: -0.015 });
  c.fillStyle = P.ink; c.textAlign = 'left'; c.textBaseline = 'middle';
  c.fillText(txt, 0, 0);
  c.restore();

  c.restore();
}
