// The schematic look: a technical diagram on clean paper (the creator's art-direction boards, scenes/refs/ai-music-schematic/
// ref-1…5.png, 2026-12-20), pushed "a bit more vivid colours and more contrast". Everything here is a drawing primitive;
// scenes compose them. One 1920 × 1080 canvas; every function draws from nothing for the time it is given.
//
// Colour roles (never mixed up):
//   BLUE family  the song and its machinery: waveforms, chips (tokens), tables, panes.
//   YEL          the one thing being pointed at right now (a winner, a highlighted word, the window being heard).
//   RED          a fault or a flag: a broken arc, an error, the fingerprint's spikes, an AI flag.
//   TAG          dark pills with mono text: a number or a term, never a sentence.
//   INK / INK2   words; LINE for leaders and dimension lines.

export const W = 1920, H = 1080;
export const C = {
  GROUND: '#F2F0E8', DOT: '#B9B4A6',
  INK: '#141821', INK2: '#3A4250', LINE: '#7A8594', LINE2: '#B3B9C3',
  BLUE: '#3B64AA', BLUE_D: '#24427A', BLUE_M: '#7B9BD0', BLUE_L: '#BDD0EC', BLUE_P: '#E2EAF6',
  YEL: '#FFD23A', YEL_P: '#FFE681',
  RED: '#DC4334', RED_P: '#F7D2CC',
  TAG: '#1D2432', TAG_TX: '#F2F0E8',
  CARD: '#FFFFFF', CARD_EDGE: '#8E95A1',
  GLASS: 'rgba(150,182,228,0.28)', GLASS_EDGE: '#6B8CC4',
};
export const F = {
  sans: '"Archivo", "Helvetica Neue", Arial, sans-serif',
  mono: '"JB Mono", "SF Mono", Menlo, monospace',
  serif: '"Source Serif", Georgia, serif',
};

// ── time ──
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, p) => a + (b - a) * p;
export const win = (t, a, d) => d <= 0 ? (t >= a ? 1 : 0) : clamp((t - a) / d);
export const E = {
  io: x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2,
  // fast entry, long smooth deceleration
  out: x => 1 - Math.pow(1 - x, 4),
  /** Ease-out that passes its target by ~3% and settles back: things arrive with weight. */
  settle: x => { const c = .75; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); },
  in: x => x * x * x,
  back: x => { const c = 1.05; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); },
};
/** 0→1 over [a, a+d] with an ease; 1→0 again over [b, b+d2] when b is given. */
export function vis(t, a, d = .45, b = Infinity, d2 = .4) { return E.out(win(t, a, d)) * (1 - E.io(win(t, b, d2))); }
export const pop = (t, a, d = .5) => E.back(win(t, a, d));
export const fmt = n => Math.round(n).toLocaleString('en-US');

// ── drawing state ──
export let g = null;
export function bindCanvas(ctx) { g = ctx; }
export function save(fn) { g.save(); try { fn(); } finally { g.restore(); } }
export function alpha(a, fn) { if (a <= 0.001) return; g.save(); g.globalAlpha *= a; try { fn(); } finally { g.restore(); } }
export function at(x, y, s, fn) { g.save(); g.translate(x, y); g.scale(s, s); try { fn(); } finally { g.restore(); } }

/**
 * The ground under a scene. dark = 0: the cream paper (real-world and editorial beats). dark = 1: the instrument's own
 * dark field with its grid, edge to edge (technical beats). Between: a blend, for a scene that changes mode.
 * (ox, oy) slides the grid and dots with the camera, so a pan reads as travel over one surface.
 */
export function ground(dark = 0, ox = 0, oy = 0) {
  if (globalThis.__theme) return globalThis.__theme.ground(g, dark);   // a light version (theme.js, ?theme=)
  if (dark < 1) {
    g.fillStyle = C.GROUND; g.fillRect(0, 0, W, H);
    g.fillStyle = C.DOT;
    const mx = ((ox % 36) + 36) % 36, my = ((oy % 36) + 36) % 36;
    g.globalAlpha = .7; for (let y = my; y < H + 36; y += 36) for (let x = mx; x < W + 36; x += 36) { g.beginPath(); g.arc(x, y, 1.3, 0, Math.PI * 2); g.fill(); }
    g.globalAlpha = 1;
  }
  if (dark > 0) {
    g.save(); g.globalAlpha = dark;
    g.fillStyle = SCR.BG; g.fillRect(0, 0, W, H);
    const mx = ((ox % 60) + 60) % 60, my = ((oy % 60) + 60) % 60;
    g.strokeStyle = SCR.GRID; g.lineWidth = 1; g.beginPath();
    for (let X = mx; X < W + 60; X += 60) { g.moveTo(X, 0); g.lineTo(X, H); }
    for (let Y = my; Y < H + 60; Y += 60) { g.moveTo(0, Y); g.lineTo(W, Y); }
    g.stroke(); g.restore();
  }
}
/** True while the scene being drawn is full-bleed dark (set by app.js from the scene's `dark`). */
export let DARK = false;
export function setDark(v) { DARK = v; }
/** Light ink for words and lines that sit straight on the dark field. */
export const INKD = '#E8EEFB', INKD2 = '#9FB0D0';
/**
 * A camera over the scene's own world: draws fn so that world point (cx, cy) sits at the frame's centre at zoom z.
 * Lay a scene out on a board larger than the frame and move this, instead of popping things in a fixed frame.
 */
export function camera(cx, cy, z, fn) { g.save(); g.translate(W / 2, H / 2); g.scale(z, z); g.translate(-cx, -cy); try { fn(); } finally { g.restore(); } }

// ── type ──
export function font(size, weight = 600, fam = 'sans') { return `${weight} ${size}px ${F[fam]}`; }
/** Text with letter spacing (px), upper-casing, alignment and an optional max width (squeezes). Returns its width. */
export function text(str, x, y, o = {}) {
  const { size = 24, weight = 600, fam = 'sans', color = C.INK, align = 'left', base = 'alphabetic', track = 0, upper = false, maxW } = o;
  const s = upper ? String(str).toUpperCase() : String(str);
  g.font = font(size, weight, fam); g.fillStyle = color; g.textBaseline = base;
  g.letterSpacing = `${track}px`;
  let w = g.measureText(s).width;
  let sx = 1; if (maxW && w > maxW) { sx = maxW / w; w = maxW; }
  const x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  g.save(); g.translate(x0, y); g.scale(sx, 1); g.textAlign = 'left'; g.fillText(s, 0, 0); g.restore();
  g.letterSpacing = '0px';
  return w;
}
export function measure(str, size = 24, weight = 600, fam = 'sans', track = 0, upper = false) {
  g.font = font(size, weight, fam); g.letterSpacing = `${track}px`;
  const w = g.measureText(upper ? String(str).toUpperCase() : String(str)).width; g.letterSpacing = '0px'; return w;
}
/** A diagram label: upper-case Archivo, with an optional smaller grey second line. */
export function label(str, x, y, o = {}) {
  const { size = 22, color = C.INK, align = 'left', sub, subSize = 18, weight = 700 } = o;
  const w = text(str, x, y, { size, weight, color, align, track: size * .04, upper: true });
  if (sub) text(sub, x, y + subSize + 8, { size: subSize, weight: 500, color: C.INK2, align, track: subSize * .05, upper: true });
  return w;
}
/** Dark pill with mono text: a number or a term. (x, y) is the pill's centre unless align says otherwise. */
export function tag(str, x, y, o = {}) {
  const { size = 22, align = 'center', fill = C.TAG, color = C.TAG_TX, padX = 14, h = size * 1.6, weight = 500 } = o;
  const w = measure(str, size, weight, 'mono') + padX * 2;
  const x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  rr(x0, y - h / 2, w, h, 7); g.fillStyle = fill; g.fill();
  text(str, x0 + padX, y + size * .36, { size, weight, fam: 'mono', color });
  return { x: x0, y: y - h / 2, w, h };
}
/** Big number in heavy Archivo. */
export function big(str, x, y, o = {}) { return text(str, x, y, { size: 120, weight: 800, track: -2, ...o }); }

// ── shapes ──
export function rr(x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.roundRect(x, y, w, h, r); }
export function card(x, y, w, h, o = {}) {
  const { r = 14, fill = C.CARD, edge = C.CARD_EDGE, shadow = true, lw = 1.5 } = o;
  if (shadow) save(() => { g.shadowColor = 'rgba(20,30,50,0.12)'; g.shadowBlur = 14; g.shadowOffsetY = 6; rr(x, y, w, h, r); g.fillStyle = fill; g.fill(); });
  rr(x, y, w, h, r); g.fillStyle = fill; g.fill();
  if (edge) { g.lineWidth = lw; g.strokeStyle = edge; g.stroke(); }
}
export function chip(x, y, w, h, fill = C.BLUE, o = {}) {
  const { r = Math.min(w, h) * .22, edge = null, lw = 1.5 } = o;
  rr(x, y, w, h, r); g.fillStyle = fill; g.fill();
  if (edge) { g.lineWidth = lw; g.strokeStyle = edge; g.stroke(); }
}
/** Yellow marker band behind (x, y, w, h), swept left→right as p goes 0→1. */
export function highlight(x, y, w, h, p = 1, color = C.YEL_P) {
  if (p <= 0) return; rr(x - 4, y, (w + 8) * clamp(p), h, 4); g.fillStyle = color; g.fill();
}
export function line(x1, y1, x2, y2, o = {}) {
  const { color = C.LINE, lw = 2, dash = null, p = 1, cap = 'round', dashOffset = 0 } = o;
  if (p <= 0) return;
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(lerp(x1, x2, p), lerp(y1, y2, p));
  g.lineWidth = lw; g.strokeStyle = color; g.lineCap = cap; g.setLineDash(dash ?? []); g.lineDashOffset = dashOffset; g.stroke(); g.setLineDash([]); g.lineDashOffset = 0;
}
/** A leader from a label to its object: thin grey line, a small ring on the object's end. */
export function leader(x1, y1, x2, y2, o = {}) {
  const { p = 1, color = C.LINE, ring = true } = o;
  line(x1, y1, x2, y2, { color, lw: 1.6, p });
  if (ring && p >= 1) { g.beginPath(); g.arc(x2, y2, 4.5, 0, Math.PI * 2); g.fillStyle = C.GROUND; g.fill(); g.lineWidth = 1.6; g.strokeStyle = color; g.stroke(); }
}
export function arrowHead(x, y, ang, s = 12, color = C.LINE) {
  g.save(); g.translate(x, y); g.rotate(ang);
  g.beginPath(); g.moveTo(0, 0); g.lineTo(-s, -s * .48); g.lineTo(-s * .78, 0); g.lineTo(-s, s * .48); g.closePath();
  g.fillStyle = color; g.fill(); g.restore();
}
/** Straight or curved (bend = sideways offset of the middle) arrow, drawn on as p goes 0→1. */
export function arrow(x1, y1, x2, y2, o = {}) {
  const { color = C.LINE, lw = 2, dash = null, p = 1, bend = 0, head = 12, dashOffset = 0 } = o;
  if (p <= 0) return;
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1;
  const cx = mx - dy / L * bend, cy = my + dx / L * bend;
  const pt = u => [(1 - u) * (1 - u) * x1 + 2 * (1 - u) * u * cx + u * u * x2, (1 - u) * (1 - u) * y1 + 2 * (1 - u) * u * cy + u * u * y2];
  g.beginPath(); g.moveTo(x1, y1);
  const n = 40, end = clamp(p); for (let i = 1; i <= n; i++) { const [x, y] = pt(end * i / n); g.lineTo(x, y); }
  g.lineWidth = lw; g.strokeStyle = color; g.lineCap = 'round'; g.setLineDash(dash ?? []); g.lineDashOffset = dashOffset; g.stroke(); g.setLineDash([]); g.lineDashOffset = 0;
  if (head && p > .02) { const [xa, ya] = pt(Math.max(0, end - .02)), [xb, yb] = pt(end); arrowHead(xb, yb, Math.atan2(yb - ya, xb - xa), head, color); }
}
/** Dimension line |——| from x1 to x2 at y, label centred under it. */
export function dim(x1, x2, y, str, o = {}) {
  const { p = 1, color = C.LINE, size = 18, below = true, sub } = o;
  if (p <= 0) return;
  const xe = lerp(x1, x2, p);
  line(x1, y, xe, y, { color, lw: 1.6 }); line(x1, y - 9, x1, y + 9, { color, lw: 1.6 });
  if (p >= 1) line(x2, y - 9, x2, y + 9, { color, lw: 1.6 });
  if (str && p >= .6) alpha(win(p, .6, .4), () => label(str, (x1 + x2) / 2, below ? y + size + 16 : y - 16, { size, align: 'center', color: C.INK, sub, weight: 700 }));
}
export function pin(x, y, color = '#3B3F48') {
  save(() => { g.shadowColor = 'rgba(0,0,0,.25)'; g.shadowBlur = 4; g.shadowOffsetY = 2; g.beginPath(); g.arc(x, y, 9, 0, Math.PI * 2); g.fillStyle = color; g.fill(); });
  g.beginPath(); g.arc(x - 3, y - 3, 3, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,.55)'; g.fill();
}

// ── the song ──
let SONG = null;
export function setSong(s) { SONG = s; }
export const songPeak = sec => { if (!SONG) return .5; const i = clamp(Math.floor(sec * SONG.rate), 0, SONG.peaks.length - 1); return SONG.peaks[i]; };
/**
 * The song as an audio editor draws it: dense symmetric vertical bars. [from, to] are seconds of the song; draw: 0→1
 * reveals it left to right; hot: [s0, s1] seconds drawn in YEL behind as the window being heard.
 */
export function wave(x, y, w, h, o = {}) {
  const { from = 0, to = 180, color = C.BLUE, draw = 1, bar = 3, gap = 2, gain = 1, min = .05, alpha: a = 1 } = o;
  const n = Math.floor(w / (bar + gap)), end = Math.floor(n * clamp(draw));
  g.fillStyle = color; g.globalAlpha *= a;
  for (let i = 0; i < end; i++) {
    const s0 = lerp(from, to, i / n), s1 = lerp(from, to, (i + 1) / n);
    // the bar's mean loudness (RMS bins), stretched for contrast: the master is loud and flat
    let sum = 0, k = 0; for (let s = s0; s < s1 || k === 0; s += 1 / 30) { sum += songPeak(s); k++; }
    const v = clamp((sum / k * gain - .22) / .7);
    let m = min + (1 - min) * Math.pow(v, 1.35);
    const bh = Math.round(m * h / 2) * 2; g.fillRect(Math.round(x + i * (bar + gap)), Math.round(y - bh / 2), bar, bh);
  }
  g.globalAlpha /= a;
  return { x, y, w, h, n };
}
/** The x on a wave drawn over [from, to] for song second s. */
export const waveX = (x, w, from, to, s) => x + (s - from) / (to - from) * w;
/** A smooth illustrative waveform (sum of sines), as a stroked line; seed picks the shape. */
export function smooth(x, y, w, h, o = {}) {
  const { color = C.BLUE, lw = 2.5, seed = 3, cycles = 6, draw = 1 } = o;
  g.beginPath();
  const n = Math.max(2, Math.floor(w / 2 * clamp(draw)));
  for (let i = 0; i <= n; i++) {
    const u = i / Math.floor(w / 2), X = x + u * w;
    const v = Math.sin(u * cycles * Math.PI * 2 + seed) * .55 + Math.sin(u * cycles * 2.3 * Math.PI * 2 + seed * 1.7) * .3 + Math.sin(u * cycles * 5.1 * Math.PI * 2 + seed * .4) * .15;
    const env = .55 + .45 * Math.sin(u * Math.PI * 1.3 + seed);
    const Y = y - v * env * h / 2;
    i ? g.lineTo(X, Y) : g.moveTo(X, Y);
  }
  g.lineWidth = lw; g.strokeStyle = color; g.lineJoin = 'round'; g.stroke();
}
export const smoothY = (u, seed = 3, cycles = 6) => {
  const v = Math.sin(u * cycles * Math.PI * 2 + seed) * .55 + Math.sin(u * cycles * 2.3 * Math.PI * 2 + seed * 1.7) * .3 + Math.sin(u * cycles * 5.1 * Math.PI * 2 + seed * .4) * .15;
  return v * (.55 + .45 * Math.sin(u * Math.PI * 1.3 + seed));
};

// ── iso ──
// World units in px; x goes right-down, z goes left-down, y up. (ox, oy) is the screen point of the world origin.
export const ISO = { c: Math.cos(Math.PI / 6), s: Math.sin(Math.PI / 6) };
export function iso(ox, oy, x, y, z) { return [ox + (x - z) * ISO.c, oy + (x + z) * ISO.s - y]; }
export function poly(pts, fill, edge, lw = 1.6) {
  g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (edge) { g.lineWidth = lw; g.strokeStyle = edge; g.lineJoin = 'round'; g.stroke(); }
}
/** A glass pane standing in the y–z plane at x (a layer seen from the side), corners projected from (ox, oy). */
export function paneYZ(ox, oy, x, y0, y1, z0, z1, o = {}) {
  const { fill = C.GLASS, edge = C.GLASS_EDGE, thick = 10 } = o;
  const P = (xx, yy, zz) => iso(ox, oy, xx, yy, zz);
  if (thick) poly([P(x, y0, z1), P(x + thick, y0, z1), P(x + thick, y1, z1), P(x, y1, z1)], 'rgba(120,150,200,0.22)', edge, 1.2);
  poly([P(x, y0, z0), P(x, y0, z1), P(x, y1, z1), P(x, y1, z0)], fill, edge, 1.8);
  // glint along the top edge
  line(...P(x, y1 - 6, z0 + 8), ...P(x, y1 - 6, z1 - 8), { color: 'rgba(255,255,255,0.75)', lw: 2 });
}
/** A glass plate lying flat (x–z plane) at height y. */
export function plateXZ(ox, oy, x0, x1, y, z0, z1, o = {}) {
  const { fill = C.GLASS, edge = C.GLASS_EDGE, thick = 8 } = o;
  const P = (xx, yy, zz) => iso(ox, oy, xx, yy, zz);
  if (thick) {
    poly([P(x0, y, z1), P(x1, y, z1), P(x1, y - thick, z1), P(x0, y - thick, z1)], 'rgba(120,150,200,0.25)', edge, 1.2);
    poly([P(x1, y, z0), P(x1, y, z1), P(x1, y - thick, z1), P(x1, y - thick, z0)], 'rgba(120,150,200,0.18)', edge, 1.2);
  }
  poly([P(x0, y, z0), P(x1, y, z0), P(x1, y, z1), P(x0, y, z1)], fill, edge, 1.8);
}
/** A box (bar) in iso: base corner (x, z), size (dx, dz), height h; three faces shaded from one colour set. */
export function isoBox(ox, oy, x, z, dx, dz, h, top, left, right, edge = null) {
  const P = (xx, yy, zz) => iso(ox, oy, xx, yy, zz);
  poly([P(x, 0, z + dz), P(x + dx, 0, z + dz), P(x + dx, h, z + dz), P(x, h, z + dz)], left, edge, 1);
  poly([P(x + dx, 0, z), P(x + dx, 0, z + dz), P(x + dx, h, z + dz), P(x + dx, h, z)], right, edge, 1);
  poly([P(x, h, z), P(x + dx, h, z), P(x + dx, h, z + dz), P(x, h, z + dz)], top, edge, 1);
}

// ── things ──
/** A listener: round head and shoulders. q: a "?" in place of the face; lit: yellow. */
export function person(x, y, s, o = {}) {
  const { color = '#8C94A1', q = 0, lit = false } = o;
  const c = lit ? C.YEL : color;
  g.fillStyle = c;
  g.beginPath(); g.arc(x, y - s * .55, s * .3, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.moveTo(x - s * .5, y + s * .42); g.quadraticCurveTo(x - s * .5, y - s * .14, x, y - s * .14); g.quadraticCurveTo(x + s * .5, y - s * .14, x + s * .5, y + s * .42); g.closePath(); g.fill();
  if (lit) { g.lineWidth = 1.5; g.strokeStyle = '#C79A00'; g.beginPath(); g.arc(x, y - s * .55, s * .3, 0, Math.PI * 2); g.stroke(); }
  if (q > 0) alpha(q, () => text('?', x, y - s * .37, { size: s * .52, weight: 800, color: '#FFFFFF', align: 'center' }));
}
export function magnifier(x, y, r, o = {}) {
  const { ring = C.INK, lw = 4, ang = Math.PI / 4 } = o;
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.lineWidth = lw; g.strokeStyle = ring; g.stroke();
  const hx = x + Math.cos(ang) * r, hy = y + Math.sin(ang) * r;
  line(hx + Math.cos(ang) * 3, hy + Math.sin(ang) * 3, hx + Math.cos(ang) * r * .55, hy + Math.sin(ang) * r * .55, { color: ring, lw: 10 });
}
/** Clip to a circle while fn draws (a lens's inside). */
export function insideCircle(x, y, r, fn) { g.save(); g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.clip(); try { fn(); } finally { g.restore(); } }
export function stopwatch(x, y, r, p, o = {}) {
  const { color = C.INK } = o;
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = C.CARD; g.fill(); g.lineWidth = 4; g.strokeStyle = color; g.stroke();
  rr(x - 7, y - r - 14, 14, 10, 2); g.fillStyle = color; g.fill();
  if (p > 0) { g.beginPath(); g.moveTo(x, y); g.arc(x, y, r - 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(p)); g.closePath(); g.fillStyle = C.YEL; g.fill(); }
  const a = -Math.PI / 2 + Math.PI * 2 * clamp(p);
  line(x, y, x + Math.cos(a) * (r - 10), y + Math.sin(a) * (r - 10), { color, lw: 3.5 });
  g.beginPath(); g.arc(x, y, 5, 0, Math.PI * 2); g.fillStyle = color; g.fill();
}

// ── images ──
const IMGS = new Map();
export function loadImage(key, src) {
  return new Promise(res => { const im = new Image(); im.onload = () => { IMGS.set(key, im); res(im); }; im.onerror = () => { console.warn('image failed', src); res(null); }; im.src = src; });
}
export const img = k => IMGS.get(k);
/** An image fitted to height h (or width w), centred on (x, y). */
export function logo(key, x, y, h, o = {}) {
  const im = IMGS.get(key); if (!im) return null;
  const { w: wMax } = o; let w = im.naturalWidth / im.naturalHeight * h, hh = h;
  if (wMax && w > wMax) { hh = h * wMax / w; w = wMax; }
  g.drawImage(im, x - w / 2, y - hh / 2, w, hh); return { w, h: hh };
}
/** A name tile for a company whose logo we don't have: white card, the name in heavy type. */
export function nameTile(name, x, y, o = {}) {
  const { size = 30, padX = 26, h = 64, color = C.INK, sub } = o;
  const w = measure(name, size, 800) + padX * 2;
  card(x - w / 2, y - h / 2, w, h, { r: 10 });
  text(name, x, y + size * .36 - (sub ? 8 : 0), { size, weight: 800, align: 'center', color });
  if (sub) text(sub, x, y + 22, { size: 14, weight: 600, align: 'center', color: C.INK2, upper: true, track: .7 });
  return { w, h };
}

// ── the song as a living signal (spectrum.json: the take's real spectrogram and wave; make-spectrum.mjs) ──
// Dark "instrument screens" on the paper carry these: the one place light glows. Every picture here is the real audio
// at a song time, so it moves exactly as the song does while it plays.
export const SCR = { BG: '#111828', GRID: '#243049', LINE: '#5BA8FF', DIM: '#35507E', HOT: '#FFD23A', TXT: '#C9D6EE' };
let SPEC = null, SPEC_CV = null;
const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
export function mix(a, b, p) {
  const h = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), A = h(a), B = h(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * clamp(p))).join(',')})`;
}
const RAMP = [[0, '#111828'], [.38, '#1F3A6E'], [.62, '#3B74D0'], [.8, '#6FC0FF'], [.92, '#FFD23A'], [1, '#FFF4C2']];
function ramp(v) { for (let i = 1; i < RAMP.length; i++) if (v <= RAMP[i][0]) return mix(RAMP[i - 1][1], RAMP[i][1], (v - RAMP[i - 1][0]) / (RAMP[i][0] - RAMP[i - 1][0])); return RAMP.at(-1)[1]; }
export function setSpectrum(s) {
  SPEC = { ...s, data: b64(s.data), wave: new Int8Array(b64(s.wave).buffer) };
  // the whole spectrogram as one picture (a column per frame, low notes at the bottom), cut out and stretched by spectro()
  SPEC_CV = Object.assign(document.createElement('canvas'), { width: SPEC.frames, height: SPEC.bands });
  const c = SPEC_CV.getContext('2d'), im = c.createImageData(SPEC.frames, SPEC.bands);
  const lut = Array.from({ length: 256 }, (_, v) => ramp(Math.pow(v / 255, 1.5)).match(/\d+/g).map(Number));
  for (let f = 0; f < SPEC.frames; f++) for (let b = 0; b < SPEC.bands; b++) {
    const col = lut[SPEC.data[f * SPEC.bands + b]], o = ((SPEC.bands - 1 - b) * SPEC.frames + f) * 4;
    im.data[o] = col[0]; im.data[o + 1] = col[1]; im.data[o + 2] = col[2]; im.data[o + 3] = 255;
  }
  c.putImageData(im, 0, 0);
}
/** Loudness 0..1 of band b (0 = lowest) at song second sec, smoothed between frames. */
export function specAt(sec, b) {
  if (!SPEC || sec < 0) return 0;
  const f = sec * SPEC.rate, i = Math.floor(f), u = f - i; if (i >= SPEC.frames - 1) return 0;
  const B = clamp(Math.round(b), 0, SPEC.bands - 1);
  return (SPEC.data[i * SPEC.bands + B] * (1 - u) + SPEC.data[(i + 1) * SPEC.bands + B] * u) / 255;
}
/** The wave's real value −1..1 at song second sec. */
export function sampleAt(sec) {
  if (!SPEC || sec < 0) return 0;
  const f = sec * SPEC.waveRate, i = Math.floor(f), u = f - i; if (i >= SPEC.wave.length - 1) return 0;
  return (SPEC.wave[i] * (1 - u) + SPEC.wave[i + 1] * u) / 127;
}
/** A dark instrument screen with a faint grid. */
export function screen(x, y, w, h, o = {}) {
  const { r = 18, grid = 60, edge = C.INK } = o;
  // on the full-bleed dark field a screen is the field itself: no box, unless the scene asks for a panel
  if (DARK && !o.panel) return;
  if (DARK) { rr(x, y, w, h, r); g.fillStyle = '#0D1320'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#2B3A5C'; g.stroke(); return; }
  g.save(); rr(x, y, w, h, r); g.fillStyle = SCR.BG; g.fill(); g.clip();
  if (grid) { g.strokeStyle = SCR.GRID; g.lineWidth = 1; g.beginPath(); for (let X = x + grid; X < x + w; X += grid) { g.moveTo(X, y); g.lineTo(X, y + h); } for (let Y = y + grid; Y < y + h; Y += grid) { g.moveTo(x, Y); g.lineTo(x + w, Y); } g.stroke(); }
  g.restore();
  rr(x, y, w, h, r); g.lineWidth = 3; g.strokeStyle = edge; g.stroke();
}
/**
 * The waterfall: the song's spectrum at time `at` as the front ridge, and the moments before it receding behind
 * (each row dt earlier, narrower and higher), every ridge hiding the ones behind it. x, y = the front row's left end
 * and baseline; w = its width; h = the whole picture's height. spread > 0 pulls the rows apart (the exploded view).
 */
export function ridge(x, y, w, h, o = {}) {
  const { at: T0 = 0, rows = 30, dt = 1 / 12, bands = 60, shrink = .58, gain = 1, lw = 2.2, spread = 0, front = SCR.HOT, back = SCR.LINE, fill = SCR.BG, fade = .28, rowAlpha = null } = o;
  const depth = h * (.56 + .5 * spread), amp = h * .4;
  for (let r = rows - 1; r >= 0; r--) {
    const u = r / (rows - 1), k = 1 - u * (1 - shrink), yy = y - depth * Math.pow(u, .85), ww = w * k, x0 = x + (w - ww) / 2, ts = T0 - r * dt;
    g.beginPath(); g.moveTo(x0, yy);
    for (let b = 0; b < bands; b++) {
      const v = (specAt(ts, b - 1) + 2 * specAt(ts, b) + specAt(ts, b + 1)) / 4, edge = Math.sin(Math.PI * (b + .5) / bands) ** .35;
      g.lineTo(x0 + (b + .5) / bands * ww, yy - Math.pow(v, 1.7) * amp * k * gain * edge);
    }
    g.lineTo(x0 + ww, yy);
    g.save(); g.globalAlpha *= rowAlpha ? rowAlpha(r, u) : 1;
    g.fillStyle = fill; g.fill();
    g.globalAlpha *= lerp(1, fade, u); g.lineWidth = lw * lerp(1.25, .7, u); g.lineJoin = 'round';
    g.strokeStyle = r === 0 ? front : mix(back, SCR.DIM, u); g.stroke();
    g.restore();
  }
}
/** Where row r of a waterfall sits: its left end x0, baseline yy, width ww and scale k (the same maths ridge() uses). */
export function ridgeRow(x, y, w, h, r, rows, shrink = .58, spread = 0) {
  const u = r / (rows - 1), k = 1 - u * (1 - shrink), ww = w * k;
  return { u, k, ww, x0: x + (w - ww) / 2, yy: y - h * (.56 + .5 * spread) * Math.pow(u, .85) };
}
/** The oscilloscope: the wave's real samples around song time `at` (span seconds across w). */
export function scope(x, y, w, h, o = {}) {
  const { at: T0 = 0, span = .09, color = SCR.LINE, lw = 2.5, gain = 1, draw = 1, n = 220 } = o;
  g.beginPath();
  for (let i = 0; i <= n * clamp(draw); i++) { const u = i / n, v = sampleAt(T0 - span / 2 + u * span) * gain; const X = x + u * w, Y = y - clamp(v, -1, 1) * h / 2; i ? g.lineTo(X, Y) : g.moveTo(X, Y); }
  g.lineWidth = lw; g.strokeStyle = color; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke();
}
/** Live spectrum bars (an equaliser) at song time `at`: n bars rising from baseline y. */
export function bars(x, y, w, h, o = {}) {
  const { at: T0 = 0, n = 32, color = SCR.LINE, hot = SCR.HOT, gap = .28, gain = 1, bands = 60 } = o;
  const bw = w / n;
  for (let i = 0; i < n; i++) {
    const v = Math.pow(specAt(T0, (i + .5) / n * bands), 1.6) * gain, bh = Math.max(3, clamp(v) * h);
    g.fillStyle = v > .62 ? hot : color; g.fillRect(x + i * bw + bw * gap / 2, y - bh, bw * (1 - gap), bh);
  }
}
/** The spectrogram of song seconds [from, to]: time left to right, low notes at the bottom. */
export function spectro(x, y, w, h, from, to) {
  if (!SPEC_CV) return;
  const a = clamp(from * SPEC.rate, 0, SPEC.frames - 1), b = clamp(to * SPEC.rate, a + 1, SPEC.frames);
  g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(SPEC_CV, a, 0, b - a, SPEC.bands, x + (a / SPEC.rate - from) / (to - from) * w, y, (b - a) / SPEC.rate / (to - from) * w, h);
  g.restore();
}
/** A soft glow under whatever fn draws (a light on a dark screen). */
export function glow(color, blur, fn) { g.save(); g.shadowColor = color; g.shadowBlur = blur; try { fn(); } finally { g.restore(); } }
