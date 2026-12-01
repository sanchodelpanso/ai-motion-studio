// ── The desk (episode 1 v4, after the creator's seven reference sheets, 2026-12-01) ──
// The references are one paper desk in sunlight: warm cream stock, soft diagonal bands of sun and shade that lie
// over everything on it, sheets and slips with real shadows, heavy ink, notes in a hand, marker loops, watercolour
// washes, and a lit crimson line on obsidian for the crash. Everything here is drawn in frame pixels (1600 × 900).

const DESK = {
  lit: '#F3E4C6', sheet: '#F7EFDC', sheetEdge: '#DDD0B6', tan: '#E2D3B8', vellum: '#EFE9DC', blue: '#D5DFEA',
  ink: '#1C1A18', inkSoft: '#4A443B', grid: '#D9CBB0', gridInk: '#C4B596',
  cobalt: '#2450A6', cobaltPale: '#9DB3DA', crimson: '#B4233A', crimsonLit: '#F0495C', stone: '#B9A888', stoneLit: '#D6C6A6', stoneDark: '#7C6E56',
  brass: '#B79A54', night: '#070B0E', nightGrid: '#1B2228', ivory: '#EFE6D2',
  shade: [160, 144, 122],
};

// The sun's light, as strips of shade across the frame. A strip: n the unit normal it is measured along, [s0, s1]
// its span along that normal (px, s = x·nx + y·ny), k its depth. `base` shades the whole frame first (beams then light it).
const _DESK_LIGHT = {
  // a: shade from the upper left, a broad lit band running down-left through the middle, shade again at the lower right
  a: { strips: [{ n: [.8, .6], s: [-400, 330], k: .78 }, { n: [.8, .6], s: [1400, 2300], k: .5 }, { n: [.8, .6], s: [770, 860], k: .14 }] },
  // b: the fact sheet's light: shade at the left, a lit band falling down-right, a softer shade right of it
  b: { strips: [{ n: [.82, -.57], s: [-900, 230], k: .92 }, { n: [.82, -.57], s: [700, 960], k: .6 }, { n: [.82, -.57], s: [1200, 1700], k: .34 }] },
  // v: two beams that meet low in the frame (the title, the odds, the teaser)
  v: { base: .62, beams: [{ n: [.86, -.5], s: [140, 520], k: 1 }, { n: [.86, .5], s: [1010, 1390], k: 1 }] },
  // d: the two charts' light: a band of shade down the middle, lit either side
  d: { strips: [{ n: [.8, .6], s: [640, 1010], k: .7 }, { n: [.8, .6], s: [1720, 2300], k: .55 }, { n: [.8, .6], s: [-400, 40], k: .45 }] },
  // c: a quiet light: shade in two corners only
  c: { strips: [{ n: [.8, .6], s: [-400, 250], k: .6 }, { n: [.8, .6], s: [1500, 2300], k: .62 }] },
};
const _DESK_MAPS = {};
function _strip(g, n, s0, s1, q) {
  // the band between s0 and s1 along n, as a long quad (q the map's scale)
  const tx = -n[1], ty = n[0], L = 3000, p = (s, l) => [(n[0] * s + tx * l) * q, (n[1] * s + ty * l) * q];
  const a = p(s0, -L), b = p(s1, -L), d = p(s1, L), e = p(s0, L);
  g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(d[0], d[1]); g.lineTo(e[0], e[1]); g.closePath(); g.fill();
}
function _deskMap(name, shift) {
  const key = name + '|' + Math.round(shift);
  if (_DESK_MAPS[key]) return _DESK_MAPS[key];
  const q = .125, cv = _cv(Math.ceil(W * q), Math.ceil(H * q)); if (!cv) return null;
  const L = _DESK_LIGHT[name] || _DESK_LIGHT.a, g = cv.getContext('2d'), raw = _cv(cv.width, cv.height), r = raw.getContext('2d');
  const col = (k) => 'rgb(' + DESK.shade.map(v => Math.round(255 - (255 - v) * k)).join(',') + ')';
  r.fillStyle = L.base ? col(L.base) : '#fff'; r.fillRect(0, 0, raw.width, raw.height);
  for (const s of L.strips || []) { r.fillStyle = col(s.k); r.globalCompositeOperation = 'multiply'; _strip(r, s.n, s.s[0] + shift, s.s[1] + shift, q); }
  r.globalCompositeOperation = 'source-over';
  for (const s of L.beams || []) { r.fillStyle = 'rgba(255,255,255,' + s.k + ')'; _strip(r, s.n, s.s[0] + shift, s.s[1] + shift, q); }
  // the penumbra: the map is small, so a few pixels of blur are a wide soft edge on the page
  g.filter = 'blur(5px)'; g.drawImage(raw, -8, -8, cv.width + 16, cv.height + 16); g.filter = 'none';
  const keys = Object.keys(_DESK_MAPS); if (keys.length > 40) delete _DESK_MAPS[keys[0]];
  return (_DESK_MAPS[key] = cv);
}
// deskBase(c, o = {grid = 0, dark = 0}): the bare paper of the desk in screen space: warm cream stock, its tooth and
// fibres, an optional hairline grid; `dark` dissolves it to obsidian (the crash) with a faint grid.
function deskBase(c, o = {}) {
  const { grid = 0, dark = 0, gridStep = 80 } = o, k = clamp(dark);
  c.fillStyle = DESK.lit; c.fillRect(0, 0, W, H);
  if (k < 1) {
    paperGrain(c, 1);
    if (grid > 0) { c.save(); c.strokeStyle = DESK.gridInk; c.lineWidth = 1; c.globalAlpha = .5 * grid; c.beginPath(); for (let x = 40; x < W; x += gridStep) { c.moveTo(x + .5, 0); c.lineTo(x + .5, H); } for (let y = 50; y < H; y += gridStep) { c.moveTo(0, y + .5); c.lineTo(W, y + .5); } c.stroke(); c.restore(); }
  }
  if (k > 0) {
    c.save(); c.globalAlpha = k; c.fillStyle = DESK.night; c.fillRect(0, 0, W, H);
    const v = c.createRadialGradient(W * .5, H * .45, 80, W * .5, H * .5, W * .7); v.addColorStop(0, 'rgba(30,38,44,.5)'); v.addColorStop(1, 'rgba(2,4,6,.55)'); c.fillStyle = v; c.fillRect(0, 0, W, H);
    c.restore();
  }
}
// nightGrid(c, a = 1, step = 80, ox = 0): the hairline grid of the obsidian page (screen space, or world space with ox).
function nightGrid(c, a = 1, step = 80, ox = 0) {
  if (a <= 0) return;
  c.save(); c.strokeStyle = '#2A3238'; c.lineWidth = 1; c.globalAlpha *= .75 * a; c.beginPath();
  for (let x = ((40 + ox) % step + step) % step; x < W; x += step) { c.moveTo(Math.round(x) + .5, 0); c.lineTo(Math.round(x) + .5, H); }
  for (let y = 50; y < H; y += step) { c.moveTo(0, y + .5); c.lineTo(W, y + .5); }
  c.stroke(); c.restore();
}
// deskLight(c, o = {light = 'a', k = 1, t = 0}): the sun's light and shade, multiplied over everything drawn so far
// (screen space). Draw it last, so sheets, ink and props all lie in the same light. t lets it drift a little.
function deskLight(c, o = {}) {
  const { light = 'a', k = 1, t = 0 } = o; if (k <= 0) return;
  const m = _deskMap(light, Math.sin(t * .11) * 18); if (!m) return;
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); const dw = c.canvas.width, dh = c.canvas.height;
  c.globalCompositeOperation = 'multiply'; c.globalAlpha = clamp(k); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
  c.drawImage(m, 0, 0, dw, dh);
  // the lit bands are a touch warmer and brighter than the bare stock
  c.restore();
}

// _zoom(c): the camera's zoom (canvas filters and shadow blurs are in device pixels).
function _zoom(c) { const m = c.getTransform(); return Math.hypot(m.a, m.b); }
// sheet(c, x, y, w, h, o = {rot = 0, col, lift = 10, r = 3, a = 1, edge, grain = true}, draw): a sheet or slip of paper
// centred at (x, y), turned by rot (radians), with its soft shadow down-right; draw(c) then draws on it in the sheet's
// own coordinates (origin at its centre, clipped to the sheet).
function sheet(c, x, y, w, h, o = {}, draw) {
  const { rot = 0, col = DESK.sheet, lift = 10, r = 3, a = 1, edge = DESK.sheetEdge, clip = true } = o; if (a <= 0) return;
  const z = _zoom(c);
  c.save(); c.globalAlpha *= clamp(a);
  // the shadow: the sheet's own outline slid away from the light and blurred with its height
  c.save(); c.translate(x + lift * .9, y + lift * 1.05); c.rotate(rot); c.filter = 'blur(' + (Math.max(2, lift * .85) * z).toFixed(1) + 'px)';
  c.globalAlpha *= .5 / (1 + lift / 60); c.fillStyle = 'rgb(58,46,30)'; c.fillRect(-w / 2, -h / 2, w, h); c.restore();
  c.save(); c.translate(x + 2, y + 2.5); c.rotate(rot); c.filter = 'blur(' + (1.6 * z).toFixed(1) + 'px)'; c.globalAlpha *= .34; c.fillStyle = 'rgb(58,46,30)'; c.fillRect(-w / 2, -h / 2, w, h); c.restore();
  c.translate(x, y); c.rotate(rot);
  c.beginPath(); if (c.roundRect) c.roundRect(-w / 2, -h / 2, w, h, r); else c.rect(-w / 2, -h / 2, w, h);
  c.fillStyle = col; c.fill();
  if (edge) { c.strokeStyle = edge; c.lineWidth = 1; c.globalAlpha *= .7; c.stroke(); c.globalAlpha /= .7; }
  if (draw) { c.save(); if (clip) c.clip(); draw(c); c.restore(); }
  c.restore();
}

// ── The hand ──
const _HANDP = {};
// strokes for the letters Caveat does not have, in the same units (y up)
const _HANDX = {
  'μ': [470, [[[120, 400], [100, 120], [62, -170]], [[120, 400], [118, 150], [150, 40], [230, 30], [320, 110], [382, 400]], [[382, 400], [372, 120], [400, 40], [452, 60]]]],
  'σ': [560, [[[330, 352], [210, 420], [110, 320], [70, 160], [160, 40], [290, 30], [380, 140], [400, 270], [330, 352]], [[320, 356], [430, 372], [540, 348]]]],
  '±': [470, [[[80, 340], [390, 340]], [[235, 500], [235, 190]], [[80, 70], [390, 70]]]],
  '−': [450, [[[80, 250], [370, 250]]]],
  '→': [620, [[[60, 250], [540, 250]], [[410, 370], [545, 250], [410, 130]]]],
};
function _handAdv(ch) { const g = HAND.g[ch] || _HANDX[ch]; return g ? g[0] : HAND.g['n'][0]; }
// handW(text, size): the width of a note in the hand at that size (size = the em, capitals are .61 of it).
function handW(text, size) { let w = 0; for (const ch of String(text)) w += _handAdv(ch); return w * size / HAND.upm; }
// hand(c, text, x, y, o = {size = 44, col, align = 'left', a = 1, k = 1, rot = 0}): a note written on the page in a
// marker hand, on the baseline y. k writes it on from the left (0 nothing … 1 all).
function hand(c, text, x, y, o = {}) {
  const { size = 44, col = DESK.cobalt, align = 'left', a = 1, k = 1, rot = 0 } = o; if (a <= 0 || k <= 0) return;
  const s = size / HAND.upm, w = handW(text, size), x0 = align === 'center' ? -w / 2 : align === 'right' ? -w : 0;
  c.save(); c.globalAlpha *= clamp(a); c.translate(x, y); c.rotate(rot);
  if (k < 1) { c.beginPath(); c.rect(x0 - size * .2, -size * 1.1, (w + size * .4) * clamp(k), size * 1.7); c.clip(); }
  c.fillStyle = col; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round';
  let px = x0;
  for (const ch of String(text)) {
    const g = HAND.g[ch];
    if (g) { if (g[1]) { const p = _HANDP[ch] || (_HANDP[ch] = new Path2D(g[1])); c.save(); c.translate(px, 0); c.scale(s, -s); c.fill(p); c.restore(); } }
    else if (_HANDX[ch]) {
      c.save(); c.translate(px, 0); c.scale(s, -s); c.lineWidth = 62;
      for (const st of _HANDX[ch][1]) { c.beginPath(); c.moveTo(st[0][0], st[0][1]); if (st.length === 2) c.lineTo(st[1][0], st[1][1]); else { for (let i = 1; i < st.length - 1; i++) { const mx = (st[i][0] + st[i + 1][0]) / 2, my = (st[i][1] + st[i + 1][1]) / 2; c.quadraticCurveTo(st[i][0], st[i][1], i === st.length - 2 ? st[i + 1][0] : mx, i === st.length - 2 ? st[i + 1][1] : my); } } c.stroke(); }
      c.restore();
    }
    px += _handAdv(ch) * s;
  }
  c.restore();
}
// markerLoop(c, x, y, rx, ry, k = 1, o = {col, lw = 5, a = 1, turns = 1.12, seed = 1}): a loop drawn round something
// with a marker: a little uneven, overshooting its start. k draws it on.
function markerLoop(c, x, y, rx, ry, k = 1, o = {}) {
  const { col = DESK.cobalt, lw = 5, a = 1, turns = 1.12, seed = 1, rot = -.06 } = o; k = clamp(k); if (k <= 0 || a <= 0) return;
  const n = 90, th0 = -2.5 + hash(seed, 3) * .4, end = Math.max(2, Math.round(n * k));
  const pt = (i) => { const u = i / n, th = th0 + u * turns * Math.PI * 2, w = 1 + .035 * Math.sin(th * 2 + seed) + .05 * u; return [Math.cos(th) * rx * w, Math.sin(th) * ry * (w + .03 * Math.cos(th * 3 + seed))]; };
  c.save(); c.globalAlpha *= a; c.translate(x, y); c.rotate(rot); c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round';
  for (const [dw, da, off] of [[lw, .92, 0], [lw * .55, .5, 1.6]]) { c.lineWidth = dw; c.globalAlpha *= da; c.beginPath(); for (let i = 0; i <= end; i++) { const p = pt(i); if (i) c.lineTo(p[0] + off, p[1] + off * .5); else c.moveTo(p[0] + off, p[1] + off * .5); } c.stroke(); c.globalAlpha /= da; }
  c.restore();
}
// handArrow(c, x0, y0, x1, y1, k = 1, o = {col, lw = 4, bend = .25, head = 16}): an arrow drawn by hand from (x0, y0)
// to (x1, y1), bowed to one side; its head opens at the end. k draws it on.
function handArrow(c, x0, y0, x1, y1, k = 1, o = {}) {
  const { col = DESK.cobalt, lw = 4, bend = .25, head = 16, a = 1 } = o; k = clamp(k); if (k <= 0 || a <= 0) return;
  const dx = x1 - x0, dy = y1 - y0, cx = (x0 + x1) / 2 - dy * bend, cy = (y0 + y1) / 2 + dx * bend, n = 24, e = Math.max(1, Math.round(n * clamp(k / .8)));
  const q = (u) => [(1 - u) * (1 - u) * x0 + 2 * u * (1 - u) * cx + u * u * x1, (1 - u) * (1 - u) * y0 + 2 * u * (1 - u) * cy + u * u * y1];
  c.save(); c.globalAlpha *= a; c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); for (let i = 0; i <= e; i++) { const p = q(i / n); if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); } c.stroke();
  const hk = clamp((k - .8) / .2);
  if (hk > 0) { const p = q(1), b = q(.9), ang = Math.atan2(p[1] - b[1], p[0] - b[0]); c.beginPath(); c.moveTo(p[0] - Math.cos(ang - .5) * head * hk, p[1] - Math.sin(ang - .5) * head * hk); c.lineTo(p[0], p[1]); c.lineTo(p[0] - Math.cos(ang + .5) * head * hk, p[1] - Math.sin(ang + .5) * head * hk); c.stroke(); }
  c.restore();
}
// brace(c, x0, x1, y, o = {col, lw = 3, h = 16, down = true, a = 1, k = 1}): a curly brace under (or over) a span.
function brace(c, x0, x1, y, o = {}) {
  const { col = DESK.cobalt, lw = 3, h = 16, down = true, a = 1, k = 1 } = o; if (a <= 0 || k <= 0) return;
  const m = (x0 + x1) / 2, d = down ? 1 : -1, q = Math.min(h * 1.2, (x1 - x0) / 4);
  c.save(); c.globalAlpha *= a; if (k < 1) { c.beginPath(); c.rect(m - (m - x0 + lw) * k, y - h * 2.4, (x1 - x0 + lw * 2) * k, h * 4.8); c.clip(); }
  c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath();
  c.moveTo(x0, y); c.quadraticCurveTo(x0, y + d * h, x0 + q, y + d * h); c.lineTo(m - q, y + d * h); c.quadraticCurveTo(m, y + d * h, m, y + d * h * 2);
  c.quadraticCurveTo(m, y + d * h, m + q, y + d * h); c.lineTo(x1 - q, y + d * h); c.quadraticCurveTo(x1, y + d * h, x1, y);
  c.stroke(); c.restore();
}
// wash(c, path, col, o = {a = .6, seed = 1, streak = true}): a watercolour wash inside path(c) (which traces the shape):
// uneven pigment, vertical brush marks, and the darker rim where the water dried.
function wash(c, path, col, o = {}) {
  const { a = .6, seed = 1, streak = true, box } = o; if (a <= 0) return;
  const [bx, by, bw, bh] = box || [0, 0, W, H];
  c.save(); c.beginPath(); path(c); c.clip();
  c.globalAlpha *= a; c.fillStyle = col; c.fillRect(bx, by, bw, bh);
  if (streak) { c.save(); c.filter = 'blur(' + (9 * _zoom(c)).toFixed(1) + 'px)'; for (let i = 0; i < 14; i++) { const x = bx + hash(i, seed) * bw, w = bw * (.05 + .12 * hash(i, seed + 1)); c.globalAlpha = a * (.1 + .2 * hash(i, seed + 2)); c.fillStyle = hash(i, seed + 3) < .5 ? col : '#FFFFFF'; c.fillRect(x, by - 20, w, bh + 40); } c.restore(); }
  for (let i = 0; i < 22; i++) { const x = bx + hash(i, seed + 5) * bw, y = by + hash(i, seed + 6) * bh, r = Math.max(bw, bh) * (.08 + .2 * hash(i, seed + 7)); const g = c.createRadialGradient(x, y, 0, x, y, r); const lite = hash(i, seed + 8) < .45; g.addColorStop(0, lite ? 'rgba(255,255,255,.3)' : col); g.addColorStop(1, 'rgba(255,255,255,0)'); c.globalAlpha = a * (lite ? .6 : .28); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
  c.restore();
  c.save(); c.beginPath(); path(c); c.clip(); c.globalAlpha *= a * .5; c.strokeStyle = col; c.lineJoin = 'round'; c.filter = 'blur(' + (3 * _zoom(c)).toFixed(1) + 'px)'; c.lineWidth = 12; c.beginPath(); path(c); c.stroke(); c.restore();
  c.save(); c.globalAlpha *= a * .55; c.strokeStyle = col; c.lineWidth = 2; c.lineJoin = 'round'; c.beginPath(); path(c); c.stroke(); c.restore();
}
// glowLine(c, pts, o = {col, core, lw = 4, a = 1, k = 1, glow = 18}): the lit line of the obsidian page: a soft halo
// and a bright core. k draws it on along its length.
function glowLine(c, pts, o = {}) {
  const { col = DESK.crimsonLit, core = '#FFD9DC', lw = 4, a = 1, k = 1, glow = 18 } = o; if (a <= 0 || k <= 0 || pts.length < 2) return;
  const n = Math.max(2, Math.round(1 + (pts.length - 1) * clamp(k))), z = _zoom(c);
  const trace = () => { c.beginPath(); for (let i = 0; i < n; i++) { if (i) c.lineTo(pts[i][0], pts[i][1]); else c.moveTo(pts[0][0], pts[0][1]); } };
  c.save(); c.globalAlpha *= a; c.lineCap = 'round'; c.lineJoin = 'round';
  c.shadowColor = col; c.shadowBlur = glow * z; c.strokeStyle = col; c.lineWidth = lw; trace(); c.stroke(); c.shadowBlur = glow * 2.4 * z; c.globalAlpha *= .7; c.stroke(); c.globalAlpha /= .7;
  c.shadowBlur = 0; c.strokeStyle = core; c.lineWidth = Math.max(1, lw * .38); c.globalAlpha *= .9; trace(); c.stroke();
  c.restore();
}
// inkLine(c, pts, o = {col, lw = 4.5, a = 1, k = 1}): the heavy ink line of the references' charts (round joins, a
// hair of bleed). k draws it on.
function inkLine(c, pts, o = {}) {
  const { col = DESK.ink, lw = 4.5, a = 1, k = 1 } = o; if (a <= 0 || k <= 0 || pts.length < 2) return;
  const f = (pts.length - 1) * clamp(k), n = Math.floor(f), r = f - n;
  c.save(); c.globalAlpha *= a; c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i <= n; i++) c.lineTo(pts[i][0], pts[i][1]);
  if (r > 0 && n + 1 < pts.length) c.lineTo(pts[n][0] + (pts[n + 1][0] - pts[n][0]) * r, pts[n][1] + (pts[n + 1][1] - pts[n][1]) * r);
  c.stroke(); c.restore();
}
// peel(c, k, o = {from = [1700, -100], to = [-500, 1000], ang = 1.92, wTop = 300, wBot = 120}, top): the dark sheet
// lying over the page peels away: top(c) draws the sheet that is leaving (screen space), shown only where it still lies;
// its curl (the pale underside, rolled) rides the fold line, with its shadow on the page it uncovers.
function peel(c, k, o, top) {
  const { from = [1750, -80], to = [-420, 980], ang = 1.95, wTop = 90, wBot = 520 } = o || {}; k = clamp(k);
  if (k <= 0) { top(c); return; } if (k >= 1) return;
  const fx = from[0] + (to[0] - from[0]) * k, fy = from[1] + (to[1] - from[1]) * k, dx = Math.cos(ang), dy = Math.sin(ang), nx = dy, ny = -dx;   // n points to the side still covered (left)
  const sgn = nx < 0 ? 1 : -1, NX = nx * sgn, NY = ny * sgn, L = 2600;
  const P0 = [fx - dx * L, fy - dy * L], P1 = [fx + dx * L, fy + dy * L];
  // the sheet where it still lies
  c.save(); c.beginPath(); c.moveTo(P0[0], P0[1]); c.lineTo(P1[0], P1[1]); c.lineTo(P1[0] + NX * 4000, P1[1] + NY * 4000); c.lineTo(P0[0] + NX * 4000, P0[1] + NY * 4000); c.closePath(); c.clip(); top(c); c.restore();
  // the curl's shadow on the page it uncovers
  const z = _zoom(c), grow = Math.sin(Math.PI * clamp(k * 1.15)) * .6 + .4;
  c.save(); const sg = c.createLinearGradient(fx, fy, fx - NX * 190, fy - NY * 190); sg.addColorStop(0, 'rgba(40,30,18,.5)'); sg.addColorStop(.35, 'rgba(40,30,18,.2)'); sg.addColorStop(1, 'rgba(40,30,18,0)');
  c.fillStyle = sg; c.beginPath(); c.moveTo(P0[0], P0[1]); c.lineTo(P1[0], P1[1]); c.lineTo(P1[0] - NX * 190, P1[1] - NY * 190); c.lineTo(P0[0] - NX * 190, P0[1] - NY * 190); c.closePath(); c.fill(); c.restore();
  // the curl: the underside rolled back over the sheet, wider at the top (a cone), shaded round
  const along = (p, l) => [p[0] + dx * l, p[1] + dy * l], T = along([fx, fy], -(fy + 200) / (dy || 1)), B = along([fx, fy], (H + 200 - fy) / (dy || 1));
  const wt = wTop * grow, wb = wBot * grow;
  c.save();
  c.beginPath(); c.moveTo(T[0], T[1]); c.lineTo(B[0], B[1]); c.lineTo(B[0] + NX * wb, B[1] + NY * wb); c.lineTo(T[0] + NX * wt, T[1] + NY * wt); c.closePath();
  const mw = (wt + wb) / 2, g = c.createLinearGradient(fx, fy, fx + NX * mw, fy + NY * mw);
  g.addColorStop(0, '#2B2620'); g.addColorStop(.1, '#6F6656'); g.addColorStop(.3, '#CDC2AA'); g.addColorStop(.48, '#9C907A'); g.addColorStop(.8, '#766B58'); g.addColorStop(1, '#4A4236');
  c.fillStyle = g; c.globalAlpha *= .93; c.fill();
  // the roll's bright rim, where it turns towards the light
  c.strokeStyle = 'rgba(255,248,230,.55)'; c.lineWidth = 2; c.beginPath(); c.moveTo(T[0] + NX * wt * .3, T[1] + NY * wt * .3); c.lineTo(B[0] + NX * wb * .3, B[1] + NY * wb * .3); c.stroke();
  c.restore();
  // the curl's own shadow on the sheet beyond it
  c.save(); c.beginPath(); c.moveTo(T[0] + NX * wt, T[1] + NY * wt); c.lineTo(B[0] + NX * wb, B[1] + NY * wb); c.lineTo(B[0] + NX * (wb + 150), B[1] + NY * (wb + 150)); c.lineTo(T[0] + NX * (wt + 150), T[1] + NY * (wt + 150)); c.closePath();
  const g2 = c.createLinearGradient(fx + NX * mw, fy + NY * mw, fx + NX * (mw + 150), fy + NY * (mw + 150)); g2.addColorStop(0, 'rgba(0,0,0,.55)'); g2.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g2; c.fill(); c.restore();
}
// slabBars(c, x0, base, bw, hs, o = {col, lit, dark, gap = 2, a = 1, k = 1, hot = -1, hotCol, depth = 9}): a histogram
// of standing slabs seen from above the page: each bar has a lit left edge and a shaded right edge, and lays a soft
// shadow down-right. hs the heights (px); hot the index of the bar drawn in hotCol; k grows them from the base.
function slabBars(c, x0, base, bw, hs, o = {}) {
  const { col = DESK.stone, lit = DESK.stoneLit, dark = DESK.stoneDark, gap = 2, a = 1, k = 1, hot = -1, hotCol = DESK.cobalt, depth = 9, shadow = 1 } = o; if (a <= 0) return;
  const z = _zoom(c);
  c.save(); c.globalAlpha *= a;
  if (shadow > 0) {
    c.save(); c.filter = 'blur(' + (6 * z).toFixed(1) + 'px)'; c.globalAlpha *= .46 * shadow; c.fillStyle = 'rgb(58,46,30)'; c.beginPath();
    hs.forEach((h, i) => { const hh = h * k; if (hh < 1) return; const x = x0 + i * bw; c.moveTo(x + gap, base); c.lineTo(x + bw, base); c.lineTo(x + bw + depth * 1.6, base - hh * .06); c.lineTo(x + bw + depth * 1.6, base - hh + depth); c.lineTo(x + gap + depth, base - hh + depth); c.closePath(); });
    c.fill(); c.restore();
  }
  hs.forEach((h, i) => {
    const hh = h * k; if (hh < .5) return; const x = x0 + i * bw + gap / 2, w = bw - gap, is = i === hot;
    const g = c.createLinearGradient(x, 0, x + w, 0);
    if (is) { g.addColorStop(0, '#5C86D6'); g.addColorStop(.18, hotCol); g.addColorStop(.8, hotCol); g.addColorStop(1, '#17357A'); }
    else { g.addColorStop(0, lit); g.addColorStop(.28, col); g.addColorStop(.62, col); g.addColorStop(1, dark); }
    c.fillStyle = g; c.fillRect(x, base - hh, w, hh);
    c.fillStyle = is ? 'rgba(255,255,255,.35)' : 'rgba(255,250,236,.55)'; c.fillRect(x, base - hh, w, Math.min(2, hh));
  });
  c.restore();
}
// tag(c, text, x, y, o = {size = 15, col, bg, a = 1, align = 'center', pad = 10}): a small strip of paper with a label.
function tag(c, text, x, y, o = {}) {
  const { size = 15, col = DESK.ink, bg = DESK.sheet, a = 1, align = 'center', pad = 10, track = 1.2, w = 600 } = o; if (a <= 0) return;
  c.save(); c.font = SANS(size, w); try { c.letterSpacing = track + 'px'; } catch (e) {} const tw = c.measureText(o.upper === false ? String(text) : String(text).toUpperCase()).width; c.restore();
  const bw = tw + pad * 2, bx = align === 'center' ? x - bw / 2 : align === 'right' ? x - bw : x;
  c.save(); c.globalAlpha *= a; c.fillStyle = 'rgba(58,46,30,.22)'; c.fillRect(bx + 2, y - size * .85 + 3, bw, size * 1.7); c.fillStyle = bg; c.fillRect(bx, y - size * .85, bw, size * 1.7); c.restore();
  caps2(c, text, bx + pad, y + 1, { size, col, a, track, w, upper: o.upper !== false });
}
// caps2(c, text, x, y, o): a label in the references' plain grotesque capitals (little tracking, heavier than caps()).
function caps2(c, text, x, y, o = {}) {
  const { size = 18, col = DESK.ink, align = 'left', track = .8, w = 500, a = 1, upper = true } = o; if (a <= 0) return;
  c.save(); c.globalAlpha *= a; c.font = SANS(size, w); c.fillStyle = col; c.textBaseline = 'middle'; c.textAlign = align; try { c.letterSpacing = track + 'px'; } catch (e) {}
  c.fillText(upper ? String(text).toUpperCase() : String(text), x, y); c.restore();
}
// brassRuler(c, x, y, w, h, o = {x0, unit, a = 1, title}): a brass rule lying on the desk, its scale along the top edge:
// x0 where 0% is, unit px per 1%; fine ticks every 0.1%, labels every 2% (engraved, so the numbers stay sharp).
function brassRuler(c, x, y, w, h, o = {}) {
  const { x0 = x + w / 2, unit = 94, a = 1, title = 'Daily return', lo = -5, hi = 6, big = false } = o; if (a <= 0) return;
  const z = _zoom(c);
  if (typeof SPR !== 'undefined' && SPR.rule && _asset('sff-rule') && _asset('sff-rule').img && w === 1100 && h === 300) {
    // the Blender rule (sprite `rule`, 1100 by 300, 0 at 60 left of its middle, 94 units a percent): its numbers are set here
    c.save(); c.globalAlpha *= a; prop(c, 'rule', x + w / 2, y + h / 2, {});
    // ink in the cut scale, so the ticks read at any size
    c.strokeStyle = '#2E230E'; c.lineCap = 'butt';
    for (let k = Math.ceil((x + 8 - x0) / unit * 10); k <= Math.floor((x + w - 8 - x0) / unit * 10); k++) { const tx = x0 + k * unit / 10, big = k % 10 === 0, mid = k % 5 === 0; c.lineWidth = big ? 3.4 : mid ? 2.6 : 1.9; c.globalAlpha = a * (big ? .8 : mid ? .68 : .52); c.beginPath(); c.moveTo(tx, y + 4); c.lineTo(tx, y + 3 + (big ? 74 : mid ? 54 : 34)); c.stroke(); }
    c.globalAlpha = a * .8; c.strokeStyle = '#FFF0BE'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(x + 1.5, y + h - 2); c.lineTo(x + 1.5, y + 1.5); c.lineTo(x + w - 2, y + 1.5); c.stroke();
    c.globalAlpha = a;
    c.fillStyle = '#2A2010'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = SANS(o.big ? 58 : 46, 500);
    for (let v = lo; v <= hi; v++) if (v % 2 === 0) { const tx = x0 + v * unit; if (tx > x + 50 && tx < x + w - 30) { c.fillStyle = 'rgba(255,236,170,.5)'; c.fillText((v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + '%', tx + 1, y + h * .58 + 1.5); c.fillStyle = '#2A2010'; c.fillText((v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + '%', tx, y + h * .58); } }
    if (title) { try { c.letterSpacing = '1px'; } catch (e) {} c.font = SANS(o.big ? 44 : 38, 500); c.fillStyle = 'rgba(255,236,170,.5)'; c.fillText(String(title).toUpperCase(), x0 + 1, y + h * .83 + 1.5); c.fillStyle = '#2A2010'; c.fillText(String(title).toUpperCase(), x0, y + h * .83); }
    c.restore(); return;
  }
  c.save(); c.globalAlpha *= a;
  c.save(); c.translate(12, 16); c.filter = 'blur(' + (9 * z).toFixed(1) + 'px)'; c.globalAlpha *= .45; c.fillStyle = 'rgb(58,46,30)'; c.fillRect(x, y, w, h); c.restore();
  const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#DCC27A'); g.addColorStop(.05, '#C8AB5E'); g.addColorStop(.5, '#B4974C'); g.addColorStop(.92, '#9A7F40'); g.addColorStop(1, '#7E6731');
  c.fillStyle = g; c.fillRect(x, y, w, h);
  // the brushed grain, along its length
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  for (let i = 0; i < 150; i++) { const yy = y + hash(i, 61) * h, lite = hash(i, 62) < .5; c.globalAlpha = a * (.04 + .09 * hash(i, 63)); c.fillStyle = lite ? '#FFF2C4' : '#5E4A1E'; c.fillRect(x + hash(i, 64) * w * .4 - 50, yy, w * (.4 + hash(i, 65) * .7), 1 + hash(i, 66) * 1.2); }
  c.restore();
  c.fillStyle = 'rgba(255,244,205,.75)'; c.fillRect(x, y, w, 2.5); c.fillStyle = 'rgba(70,54,20,.5)'; c.fillRect(x, y + h - 2, w, 2);
  // the scale
  c.strokeStyle = '#33270F'; c.lineCap = 'butt';
  for (let k = Math.ceil((x - x0) / unit * 10); k <= Math.floor((x + w - x0) / unit * 10); k++) {
    const tx = Math.round(x0 + k * unit / 10) + .5, big = k % 10 === 0, mid = k % 5 === 0;
    c.lineWidth = big ? 3 : mid ? 2.2 : 1.6; c.globalAlpha = a * (big ? .95 : mid ? .85 : .7); c.beginPath(); c.moveTo(tx, y + 3); c.lineTo(tx, y + (big ? 74 : mid ? 54 : 34)); c.stroke();
  }
  c.globalAlpha = a; c.fillStyle = '#2A2010'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = SANS(o.big ? 58 : 46, 500);
  for (let v = lo; v <= hi; v++) if (v % 2 === 0) { const tx = x0 + v * unit; if (tx > x + 50 && tx < x + w - 30) c.fillText((v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + '%', tx, y + h * .58); }
  if (title) { try { c.letterSpacing = '1px'; } catch (e) {} c.font = SANS(o.big ? 44 : 38, 500); c.fillText(String(title).toUpperCase(), x0, y + h * .83); }
  c.restore();
}
// lens(c, x, y, r, inside, o = {a = 1, lift = 0}): a thick glass disc lying on the page: its soft shadow with the light
// it gathers, then inside(c) drawn clipped to the disc (the caller magnifies what is under it), then the glass itself:
// a faint tint, a bright rim towards the light, a darker rim away from it, and a sheen.
function lens(c, x, y, r, inside, o = {}) {
  const { a = 1, lift = 0 } = o; if (a <= 0) return;
  if (typeof SPR !== 'undefined' && SPR.lens && _asset('sff-lens') && _asset('sff-lens').img) {
    // the glass is the Blender lens (sprite `lens`, radius 200): its pale shadow, the page and what is under it, then the glass
    const sc = r / 200; c.save(); c.globalAlpha *= a;
    c.save(); c.filter = 'blur(' + ((10 + lift * .5) * _zoom(c)).toFixed(1) + 'px)'; c.globalAlpha *= .3 / (1 + lift / 50); c.fillStyle = 'rgb(58,46,30)'; c.beginPath(); c.arc(x + (r * .12 + lift) * 1.05, y + (r * .12 + lift) * 1.2, r, 0, Math.PI * 2); c.fill(); c.restore();
    propShadow(c, 'lens', x, y, { sc, lift });
    c.save(); c.filter = 'blur(' + (7 * _zoom(c)).toFixed(1) + 'px)'; c.globalAlpha *= .55; c.strokeStyle = '#FFF6DC'; c.lineWidth = r * .08; c.lineCap = 'round'; c.beginPath(); c.arc(x + (r * .12 + lift) * .9, y + (r * .12 + lift) * 1.05, r * .9, .3, 1.3); c.stroke(); c.restore();
    c.save(); c.beginPath(); c.arc(x, y, r - 1, 0, Math.PI * 2); c.clip(); c.fillStyle = DESK.lit; c.fillRect(x - r, y - r, r * 2, r * 2); paperGrain(c, .6); if (inside) inside(c); c.restore();
    prop(c, 'lens', x, y, { sc, shadow: false, a: .5 });
    // the rim where it catches the sun, and where it turns away from it (the bake's own rim is faint at this size)
    c.lineCap = 'round';
    c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = r * .05; c.beginPath(); c.arc(x, y, r * .965, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 4.5; c.beginPath(); c.arc(x, y, r - 3, Math.PI * .95, Math.PI * 1.68); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.34)'; c.lineWidth = r * .045; c.beginPath(); c.arc(x, y, r * .82, Math.PI * 1.1, Math.PI * 1.36); c.stroke();
    c.strokeStyle = 'rgba(70,58,36,.42)'; c.lineWidth = 3.5; c.beginPath(); c.arc(x, y, r - 2.5, Math.PI * .02, Math.PI * .62); c.stroke();
    c.restore(); return;
  }
  const z = _zoom(c), d = r * .17 + lift;
  c.save(); c.globalAlpha *= a;
  c.save(); c.filter = 'blur(' + ((9 + lift * .5) * z).toFixed(1) + 'px)'; c.globalAlpha *= .56 / (1 + lift / 50); c.fillStyle = 'rgb(58,46,30)'; c.beginPath(); c.arc(x + d * 1.05, y + d * 1.25, r * 1.01, 0, Math.PI * 2); c.fill(); c.restore();
  // the light the glass gathers, a pale crescent inside its own shadow
  c.save(); c.filter = 'blur(' + (6 * z).toFixed(1) + 'px)'; c.globalAlpha *= .5; c.strokeStyle = '#FFF6DC'; c.lineWidth = r * .09; c.beginPath(); c.arc(x + d * .9, y + d * 1.1, r * .86, .25, 1.35); c.stroke(); c.restore();
  c.save(); c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.clip();
  c.fillStyle = DESK.lit; c.fillRect(x - r, y - r, r * 2, r * 2); paperGrain(c, .6);
  if (inside) inside(c);
  const t = c.createRadialGradient(x - r * .2, y - r * .25, r * .2, x, y, r); t.addColorStop(0, 'rgba(255,255,255,.24)'); t.addColorStop(.78, 'rgba(255,255,255,.12)'); t.addColorStop(.9, 'rgba(255,255,255,.3)'); t.addColorStop(1, 'rgba(120,108,84,.34)'); c.fillStyle = t; c.fillRect(x - r, y - r, r * 2, r * 2);
  c.restore();
  c.lineCap = 'round';
  c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = r * .07; c.beginPath(); c.arc(x, y, r * .955, 0, Math.PI * 2); c.stroke();
  c.strokeStyle = 'rgba(92,80,58,.5)'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, r - 1, 0, Math.PI * 2); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 4; c.beginPath(); c.arc(x, y, r - 2.5, Math.PI * .95, Math.PI * 1.7); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r * .92, Math.PI * 1.05, Math.PI * 1.5); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = r * .05; c.beginPath(); c.arc(x, y, r * .8, Math.PI * 1.12, Math.PI * 1.34); c.stroke();
  c.strokeStyle = 'rgba(70,60,40,.35)'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, r - 3, Math.PI * .05, Math.PI * .6); c.stroke();
  c.restore();
}
