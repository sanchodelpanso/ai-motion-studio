// The coloured-pencil kit for video D's stage (decision 6: library/looks/penil-drawing.json v2).
// Graphite lines with a slow wobble and pressure, fills laid in as broken pencil strokes, paper tooth. Everything has
// a fixed seed, so a drawing never boils from frame to frame. Objects are drawn once into sprites and then moved;
// things that change every frame (needles, digits, writing, the rope) are drawn with cheap strokes and hatch patterns.

export const W = 1920, H = 1080;
export const C = {
  paper: '#ECEAE5', gr: '#2B2724', orange: '#E06A3E', rust: '#B9482B', putty: '#DDD7CB', chip: '#1F1D1B',
  cream: '#F2E4CF', grey: '#8C857C', yellow: '#F2C94C', yellowDeep: '#D9A92E',
};
export const COND = (s, w = 800) => `${w} ${s}px "Roboto Condensed", sans-serif`;
export const MONO = (s, w = 700) => `${w} ${s}px "JetBrains Mono", monospace`;

export function rnd(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9E3779B9 >>> 0) / 4294967296); }
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, p) => a + (b - a) * p;
export const win = (t, a, d) => clamp((t - a) / d);
export const E = {
  out: p => 1 - (1 - p) ** 3, in: p => p ** 3, io: p => (p < .5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2),
  out5: p => 1 - (1 - p) ** 5,
};
/** A damped spring 0 → 1 over p in [0, 1]: a small overshoot, settled at 1. */
export const spring = (p, k = 5.5, w = 9) => (p <= 0 ? 0 : p >= 1 ? 1 : 1 - Math.exp(-k * p) * Math.cos(w * p));
export const bump = (t, a, d) => { const p = win(t, a, d); return p > 0 && p < 1 ? Math.sin(Math.PI * p) : 0; };
export function mix(a, b, k) { const h = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)); const x = h(a), y = h(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * k)).join(',')})`; }

// ── shapes as point lists ──
export function rrPts(x, y, w, h, r) {
  const pts = [], k = 7; r = Math.min(r, w / 2, h / 2);
  const arc = (cx, cy, a0) => { for (let i = 0; i <= k; i++) { const a = a0 + i / k * Math.PI / 2; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } };
  arc(x + w - r, y + r, -Math.PI / 2); arc(x + w - r, y + h - r, 0); arc(x + r, y + h - r, Math.PI / 2); arc(x + r, y + r, Math.PI);
  return pts;
}
export function rot(pts, cx, cy, a) { const c = Math.cos(a), s = Math.sin(a); return pts.map(([x, y]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]); }
export function resample(pts, closed, step = 5) {
  const out = [], P = closed ? [...pts, pts[0]] : pts;
  for (let i = 0; i < P.length - 1; i++) {
    const [x0, y0] = P[i], [x1, y1] = P[i + 1], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / step));
    for (let j = 0; j < n; j++) out.push([x0 + (x1 - x0) * j / n, y0 + (y1 - y0) * j / n]);
  }
  if (!closed) out.push(P[P.length - 1]);
  return out;
}
export function pathOf(g, pts, closed = true) { g.beginPath(); g.moveTo(...pts[0]); for (let i = 1; i < pts.length; i++) g.lineTo(...pts[i]); if (closed) g.closePath(); }
export function bez(p0, c1, c2, p3, n = 60) {
  const out = [];
  for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; out.push([u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p3[1]]); }
  return out;
}

// ── pencil ──
/** A graphite line: two passes, a slow wobble, pressure that swells and fades. upto ∈ [0, 1] draws only the first part. */
export function line(g, pts, { closed = true, lw = 2.5, col = C.gr, jit = 1.2, alpha = .92, seed = 1, upto = 1, step = 5 } = {}) {
  if (upto <= 0) return;
  const s = resample(pts, closed, step), r = rnd(seed);
  const n = Math.floor((s.length - (closed ? 0 : 1)) * clamp(upto));
  g.save(); g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round';
  for (let pass = 0; pass < 2; pass++) {
    const ph = [r() * 9, r() * 9, r() * 9];
    for (let i = 0; i < n; i++) {
      const a = s[i], b = s[(i + 1) % s.length];
      const nx = -(b[1] - a[1]), ny = b[0] - a[0], L = Math.hypot(nx, ny) || 1;
      const off = k => jit * (Math.sin(k * .21 + ph[0]) + .6 * Math.sin(k * .67 + ph[1])) * (pass ? 1.6 : 1);
      g.globalAlpha = alpha * (pass ? .42 : 1) * (.72 + .28 * Math.sin(i * .09 + ph[2]));
      g.lineWidth = lw * (pass ? .6 : 1) * (.8 + .3 * Math.sin(i * .13 + ph[1]));
      g.beginPath(); g.moveTo(a[0] + nx / L * off(i), a[1] + ny / L * off(i)); g.lineTo(b[0] + nx / L * off(i + 1), b[1] + ny / L * off(i + 1)); g.stroke();
    }
  }
  g.restore();
}
/** Coloured pencil laid in strokes: a light wash, broken diagonal strokes, an optional darker second layer. */
export function fill(g, pts, col, { ang = -1.05, gap = 3.1, lw = 1.5, alpha = .78, wash = .30, shade = null, seed = 1 } = {}) {
  const r = rnd(seed);
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, D = Math.hypot(x1 - x0, y1 - y0) / 2 + 8;
  g.save(); pathOf(g, pts); g.clip();
  g.globalAlpha = wash; g.fillStyle = col; g.fillRect(x0 - 4, y0 - 4, x1 - x0 + 8, y1 - y0 + 8);
  const layer = (c, an, gp, al) => {
    const dx = Math.cos(an), dy = Math.sin(an), nx = -dy, ny = dx;
    g.strokeStyle = c; g.lineCap = 'round';
    for (let o = -D; o < D; o += gp * (.75 + r() * .5)) {
      let t = -D;
      while (t < D) {
        const seg = 18 + r() * 46, cx = mx + nx * o, cy = my + ny * o;
        g.globalAlpha = al * (.35 + r() * .65); g.lineWidth = lw * (.65 + r() * .7);
        g.beginPath(); g.moveTo(cx + dx * t, cy + dy * t); g.lineTo(cx + dx * (t + seg) + nx * (r() - .5) * 1.4, cy + dy * (t + seg) + ny * (r() - .5) * 1.4); g.stroke();
        t += seg - 3 + r() * 6;
      }
    }
  };
  layer(col, ang, gap, alpha);
  if (shade) layer(shade, ang + .5, gap * 1.6, alpha * .55);
  g.restore();
}
/** An opaque pencil object: a solid light tint, the pencil strokes, the graphite outline. */
export function shape(g, pts, col, o = {}) {
  const seed = o.seed ?? 1;
  if (col) { g.save(); g.fillStyle = mix(col, C.paper, o.tint ?? .55); pathOf(g, pts); g.fill(); g.restore(); fill(g, pts, col, { ...o, seed }); }
  if (o.line !== false) line(g, pts, { seed: seed + 7, ...(o.line || {}) });
}
/** The hatched graphite smudge under a thing standing on the ground. */
export function smudge(g, cx, y, w, seed = 1, k = 1) {
  const r = rnd(seed); g.save(); g.strokeStyle = C.gr; g.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const q = 1 - Math.abs(i / 25 - .5) * 2, ww = w * (.35 + .65 * q) * (.8 + r() * .3), yy = y + 2 + (i % 5) * 1.6;
    g.globalAlpha = (.07 + .16 * q * r()) * k; g.lineWidth = .9 + r();
    g.beginPath(); g.moveTo(cx - ww / 2 + r() * 8, yy); g.lineTo(cx + ww / 2 - r() * 8, yy + (r() - .5) * 1.5); g.stroke();
  }
  g.restore();
}
/** Paper tooth on what is drawn so far: pigment skips the paper's valleys (only on drawn pixels). */
export function tooth(g, w, h, seed = 8, density = 1) {
  const r = rnd(seed); g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = C.paper;
  for (let i = 0; i < w * h / 13 * density; i++) { g.globalAlpha = .3 + r() * .4; g.fillRect(r() * w, r() * h, .5 + r() * .9, .5 + r() * .7); }
  g.restore();
}

// ── text ──
export function chip(g, text, x, y, { star = false, size = 19, align = 'left', fg = C.cream, bg = C.chip } = {}) {
  g.save(); g.font = MONO(size, 700); g.letterSpacing = '0px';
  const tw = g.measureText(text).width + (star ? size * 1.25 : 0), w = tw + size * 1.4, h = size * 2;
  const lx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  g.fillStyle = bg; g.beginPath(); g.roundRect(lx, y - h / 2, w, h, h * .32); g.fill();
  let tx = lx + size * .7;
  if (star) { g.fillStyle = C.orange; g.fillText('✦', tx, y + size * .36); tx += size * 1.25; }
  g.fillStyle = fg; g.fillText(text, tx, y + size * .36);
  g.restore();
  return w;
}
export function caps(g, text, x, y, size, col = C.grey, align = 'center') { g.save(); g.font = MONO(size, 500); g.letterSpacing = `${size * .28}px`; g.fillStyle = col; g.textAlign = align; g.fillText(text, x, y); g.restore(); }
export function big(g, text, x, y, size, col = C.gr, align = 'left') { g.save(); g.font = COND(size); g.fillStyle = col; g.textAlign = align; g.fillText(text, x, y); g.restore(); }

// ── sprites: drawn once, at twice the size, then placed ──
const SPR = new Map();
/** A sprite of w × h world px; draw(g, w, h) draws in sprite space. Cached by key. */
export function sprite(key, w, h, draw, { pad = 24, k = 2, toothy = true } = {}) {
  let s = SPR.get(key); if (s) return s;
  const cv = document.createElement('canvas'); cv.width = Math.ceil((w + 2 * pad) * k); cv.height = Math.ceil((h + 2 * pad) * k);
  const g = cv.getContext('2d'); g.scale(k, k); g.translate(pad, pad); draw(g, w, h);
  if (toothy) { g.setTransform(1, 0, 0, 1, 0, 0); tooth(g, cv.width, cv.height, key.length * 31 + 7, .55); }
  s = { cv, w, h, pad }; SPR.set(key, s); return s;
}
/** Place a sprite: (x, y) is its anchor in world px (ax, ay as fractions of w, h; default bottom centre). */
export function put(g, s, x, y, { sx = 1, sy = 1, r = 0, a = 1, ax = .5, ay = 1 } = {}) {
  if (a <= 0 || sx === 0 || sy === 0) return;
  g.save(); g.globalAlpha *= a; g.translate(x, y); if (r) g.rotate(r); g.scale(sx, sy);
  g.drawImage(s.cv, -s.w * ax - s.pad, -s.h * ay - s.pad, s.w + 2 * s.pad, s.h + 2 * s.pad);
  g.restore();
}

// ── hatch patterns, for things drawn every frame (the rope, the pulled drawer's sides) ──
const PAT = new Map();
export function hatch(g, col, { ang = -1.05, gap = 3.1, seed = 3, tint = .5 } = {}) {
  const key = `${col}|${ang}|${gap}|${tint}`;
  let p = PAT.get(key);
  if (!p) {
    const S = 160, cv = document.createElement('canvas'); cv.width = cv.height = S;
    const h = cv.getContext('2d'); h.fillStyle = mix(col, C.paper, tint); h.fillRect(0, 0, S, S);
    fill(h, [[-40, -40], [S + 40, -40], [S + 40, S + 40], [-40, S + 40]], col, { ang, gap, seed, wash: .25 });
    tooth(h, S, S, seed, .5);
    p = h.createPattern(cv, 'repeat'); PAT.set(key, p);
  }
  return p;
}

// ── the paper, as a repeating tile that moves with the camera ──
let PAPER = null;
export function paperPattern(g) {
  if (PAPER) return PAPER;
  const S = 512, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const h = cv.getContext('2d'); h.fillStyle = C.paper; h.fillRect(0, 0, S, S);
  const r = rnd(7);
  for (let i = 0; i < 9000; i++) { h.globalAlpha = .05 * r(); h.fillStyle = r() < .5 ? '#FFFFFF' : '#9C958A'; h.fillRect(r() * S, r() * S, .6 + r() * 1.6, .5 + r()); }
  PAPER = g.createPattern(cv, 'repeat'); return PAPER;
}
