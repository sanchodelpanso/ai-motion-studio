// ---------- cutout: one of the video's real photos or clips, printed as a coarse charcoal halftone ----------
// The picture (an asset) is screened into dots on the paper: each dot's size is how dark the picture is there, so a
// product shot on white comes out as the thing alone on bare paper. It sits in a torn white border with the hard
// shadow ("photo"), or in a cut-card television set ("tv"), with a white caption tag and, when driven, a crimson
// stamp hit across it. A clip (a sheet of frames) plays by "play", looping back and forth.

const CU_DARK = new Map();

// the picture's darkness on a cols × rows grid of dots, cover-fitted and cropped in by zoom about fx, fy (frame f of a
// clip's sheet), its ink scaled; inverted for a thing shot on black. A cut-out picture (transparent round the thing)
// prints only where the thing is, tint giving the whole of it a light screen so a white thing still shows. Cached.
function cuDarkness(id, it, f, cols, rows, o) {
  const { fx, fy, zoom, ink, invert, tint } = o;
  const key = `${id}|${f}|${cols}|${rows}|${fx}|${fy}|${zoom}|${ink}|${invert}|${tint}`;
  if (CU_DARK.has(key)) return CU_DARK.get(key);
  let out = null;
  try {
    const cv = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(cols, rows) : Object.assign(document.createElement('canvas'), { width: cols, height: rows });
    const g = cv.getContext('2d', { willReadFrequently: true });
    const k = Math.max(cols / it.w, rows / it.h) * zoom, sw = cols / k, sh = rows / k;
    const sx = (it.w - sw) * fx, sy = (it.h - sh) * fy;
    const ox = it.clip ? (f % it.clip.cols) * it.w : 0, oy = it.clip ? Math.floor(f / it.clip.cols) * it.h : 0;
    g.clearRect(0, 0, cols, rows);
    g.drawImage(it.img, ox + sx, oy + sy, sw, sh, 0, 0, cols, rows);
    const d = g.getImageData(0, 0, cols, rows).data;
    out = new Float32Array(cols * rows);
    for (let i = 0; i < cols * rows; i++) {
      const lum = (d[i * 4] * .299 + d[i * 4 + 1] * .587 + d[i * 4 + 2] * .114) / 255, al = d[i * 4 + 3] / 255;
      out[i] = clamp(al * (tint + Math.max(0, (invert ? lum : 1 - lum) - .06) * ink));
    }
  } catch (e) { out = null; }
  if (CU_DARK.size > 400) CU_DARK.clear();
  CU_DARK.set(key, out);
  return out;
}

// the cut-card television round the screen: kraft casing, charcoal bezel, a side panel of dials, two antennae
function cuTv(c, w, h, seed) {
  const bx = 34, by = 30, side = 74, W = w + bx * 2 + side, Hh = h + by * 2;
  const x0 = -w / 2 - bx, y0 = -h / 2 - by;
  handLine(c, [[-w * .05, y0 + 4], [-w * .22, y0 - 70]], 1, { col: P.ink, lw: 4, seed: seed + 1, wob: .6 });
  handLine(c, [[w * .05, y0 + 4], [w * .2, y0 - 64]], 1, { col: P.ink, lw: 4, seed: seed + 2, wob: .6 });
  c.save(); c.translate(x0 + W / 2, y0 + Hh / 2);
  pieceShadow(c, 0, 0, 0, 1, () => tornRectPath(c, W, Hh, seed, 3, 13));
  tornRectPath(c, W, Hh, seed, 3, 13); c.fillStyle = P.kraft; c.fill();
  c.restore();
  c.fillStyle = P.ink; c.fillRect(-w / 2 - 10, -h / 2 - 10, w + 20, h + 20);
  const px = w / 2 + bx + side / 2 - 4;
  [[-h * .22, 17], [h * .06, 13]].forEach(([py, r], i) => {
    c.beginPath(); c.arc(px, py, r, 0, Math.PI * 2); c.fillStyle = P.card; c.fill();
    c.lineWidth = 3; c.strokeStyle = P.ink; c.stroke();
    handLine(c, [[px, py], [px + Math.cos(i * 2 + 1) * r * .8, py + Math.sin(i * 2 + 1) * r * .8]], 1, { col: P.ink, lw: 3, seed: seed + 5 + i, wob: .2 });
  });
  c.fillStyle = P.flute;
  for (let k = 0; k < 5; k++) c.fillRect(px - 20, h * .26 + k * 9, 40, 3.5);
}

function draw(c, p, ch, x) {
  const vin = clamp(ch.in ?? 0, 0, 1);
  if (vin <= 0) return;
  const [bx, by, bw, bh] = x.box || [-240, -170, 480, 340];
  const w = bw, h = bh, cx = bx + bw / 2, cy = by + bh / 2;
  const seed = Math.floor(p.seed ?? 4), gap = p.gap || 5, tv = p.frame === 'tv';
  const fr = Math.floor(stop12(x.t ?? 0) * 12 + 1e-6);

  // ---- appear: 4 stepped slam frames, one overshoot frame, 2 shake frames ----
  let dx = 0, dy = 0, sc = 1, a = 1;
  if (vin < 1) {
    const f = Math.min(6, Math.floor(vin * 7 + 1e-6));
    if (f < 4) { const k = (f + 1) / 4; dy = -46 * (1 - k); sc = lerp(1.12, 1, k); a = Math.min(1, .4 + k); }
    else if (f === 4) { sc = 1.05; dy = 3; }
    else { dx = f === 5 ? -5 : 4; dy = f === 5 ? 2 : -1; }
  } else if (fr % 4 === 0) { dx = .5; dy = -.4; }
  const st = clamp(ch.stamp ?? 0), hit = st > 0 && st < .34;
  if (hit) { dx += (fr % 2 ? -4 : 4); dy += (fr % 2 ? 2 : -2); }

  c.save();
  c.globalAlpha *= a;
  c.translate(cx + dx, cy + dy); c.scale(sc, sc);
  c.rotate((p.tilt ?? (hash(seed, 1) - .5) * 4) * Math.PI / 180);

  // ---- the mount: torn white border, or the television ----
  const bwid = 13;
  if (tv) cuTv(c, w, h, seed);
  else {
    pieceShadow(c, 0, 0, 0, 1, () => tornRectPath(c, w + bwid * 2, h + bwid * 2, seed, 5, 10));
    tornRectPath(c, w + bwid * 2, h + bwid * 2, seed, 5, 10); c.fillStyle = P.card; c.fill();
  }

  // ---- the halftone print ----
  c.save();
  if (tv) { c.beginPath(); c.rect(-w / 2, -h / 2, w, h); } else tornRectPath(c, w, h, seed + 1, 2, 16);
  c.clip();
  c.fillStyle = tv ? '#E9E5DA' : P.bg; c.fillRect(-w / 2, -h / 2, w, h);
  const it = (globalThis.__ASSETS || {})[p.asset];
  const cols = Math.max(2, Math.ceil(w / gap) + 1), rows = Math.max(2, Math.ceil(h / gap) + 1);
  let f = 0;
  if (it && it.clip) {
    const n = it.clip.frames, k = Math.floor(Math.max(0, ch.play ?? 0) * it.clip.fps + 1e-6), per = Math.max(1, n * 2 - 2);
    f = n < 2 ? 0 : (k % per < n ? k % per : per - k % per);
  }
  // no picture, but a kind of scene: the look's own halftone "photograph" of it, re-screened as it plays (a ticker
  // wall's lights changing)
  if (!(it && it.img) && p.scene) {
    halftonePhoto(c, 0, 0, w, h, { kind: p.scene, rot: 0, gap, seed: seed + Math.floor(Math.max(0, ch.play ?? 0) * 3) });
    if (tv) { c.fillStyle = P.ink; c.globalAlpha *= .12; for (let yy = -h / 2 + ((fr * 2) % 6); yy < h / 2; yy += 6) c.fillRect(-w / 2, yy, w, 2); }
    c.restore();
    if (p.caption) tag(c, String(p.caption).toUpperCase(), (p.capX ?? -.18) * w, h / 2 + (tv ? 30 : 12), { size: p.capSize || 20, rot: (hash(seed, 7) - .5) * 5, seed: seed + 3 });
    c.restore();
    return;
  }
  const dark = it && it.img ? cuDarkness(p.asset, it, f, cols, rows, { fx: p.fx ?? .5, fy: p.fy ?? .5, zoom: Math.max(1, p.zoom || 1), ink: p.ink || 1.25, invert: p.invert === 'yes', tint: p.tint || 0 }) : null;
  c.beginPath();
  for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
    const k = dark ? dark[r * cols + q] : .18 + .3 * (r / rows) + (hash(seed + r, q) < .1 ? .2 : 0);
    if (k < .05) continue;
    const px = -w / 2 + q * gap + (r % 2 ? gap / 2 : 0), py = -h / 2 + r * gap, rad = gap * .58 * Math.sqrt(k);
    c.moveTo(px + rad, py); c.arc(px, py, rad, 0, Math.PI * 2);
  }
  c.fillStyle = P.ink; c.fill();
  if (tv) {
    // scan lines and a grey glass sheen: it is a screen
    c.fillStyle = P.ink; c.globalAlpha *= .12;
    for (let yy = -h / 2 + ((fr * 2) % 6); yy < h / 2; yy += 6) c.fillRect(-w / 2, yy, w, 2);
  }
  c.restore();

  // ---- the caption tag, pinned over the bottom edge ----
  if (p.caption) tag(c, String(p.caption).toUpperCase(), (p.capX ?? -.18) * w, h / 2 + (tv ? 30 : 12), { size: p.capSize || 20, rot: (hash(seed, 7) - .5) * 5, seed: seed + 3 });

  // ---- the stamp, hit across it ----
  if (st > 0 && p.stamp) {
    const k = st < .34 ? lerp(1.3, 1, st / .34) : 1;
    stamp(c, String(p.stamp).toUpperCase(), w * .08, -h * .02, { size: p.stampSize || Math.min(72, h * .24), rot: -9, sc: k, a: st < .17 ? .6 : 1 });
  }
  c.restore();
}
