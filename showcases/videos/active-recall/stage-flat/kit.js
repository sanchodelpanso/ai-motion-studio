// The flat kit for video D's stage, 2026-12-19: the creator's "redo visual style to such" (UI8 Sapiens-like people
// and scenes: flat shapes with soft top-to-bottom gradients, white cards with soft shadows, pale rounds behind things,
// a geometric sans). Same names as the pencil kit (../stage/kit.js), so app.js keeps its logic and timing:
// line() is a clean round stroke, shape() a soft-gradient fill with no outline, smudge() a soft floor shadow.
// People are our own: generated on this Mac, traced to SVG (people/*.svg), their faces drawn here so they blink.

export const W = 1920, H = 1080;
export const C = {
  paper: '#F6F7FB', gr: '#2E3252', ink2: '#5B6280', grey: '#8E96AE', putty: '#E4E8F1', line: '#CDD3E1',
  cream: '#FFFFFF', chip: '#2E3252',
  orange: '#F39A2E', rust: '#E0781C', orangeSoft: '#FDEBD3',
  blue: '#7F9BD8', blueDeep: '#5B77BE', blueSoft: '#E4EBF8',
  yellow: '#FFD95A', yellowDeep: '#F4C23A',
  teal: '#1E7A68', pink: '#F3B7C6', wood: '#F4D7A1', woodDeep: '#E2B672',
  round: '#E9EFF9', roundWarm: '#FDF2E3',
};
export const FONT = 'DM Sans';
export const COND = (s, w = 800) => `${w} ${s}px "${FONT}", sans-serif`;
export const MONO = (s, w = 700) => `${w} ${s}px "${FONT}", sans-serif`;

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
const hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
export function mix(a, b, k) { const x = hex(a), y = hex(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * k)).join(',')})`; }
/** Lighter (k > 0, towards white) or darker (k < 0, towards the ink) version of a hex colour. */
export const tone = (c, k) => (k >= 0 ? mix(c, '#FFFFFF', k) : mix(c, '#1E2140', -k));

// ── shapes as point lists ──
export function rrPts(x, y, w, h, r) {
  const pts = [], k = 7; r = Math.min(r, w / 2, h / 2);
  const arc = (cx, cy, a0) => { for (let i = 0; i <= k; i++) { const a = a0 + i / k * Math.PI / 2; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } };
  arc(x + w - r, y + r, -Math.PI / 2); arc(x + w - r, y + h - r, 0); arc(x + r, y + h - r, Math.PI / 2); arc(x + r, y + r, Math.PI);
  return pts;
}
export function rot(pts, cx, cy, a) { const c = Math.cos(a), s = Math.sin(a); return pts.map(([x, y]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]); }
export function pathOf(g, pts, closed = true) { g.beginPath(); g.moveTo(...pts[0]); for (let i = 1; i < pts.length; i++) g.lineTo(...pts[i]); if (closed) g.closePath(); }
export function bez(p0, c1, c2, p3, n = 60) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    out.push([u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p3[1]]);
  }
  return out;
}
/** The first fraction `upto` of a polyline, by length. */
export function partOf(pts, upto) {
  if (upto >= 1) return pts;
  const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const goal = L[L.length - 1] * clamp(upto), out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    if (L[i] <= goal) { out.push(pts[i]); continue; }
    const f = (goal - L[i - 1]) / (L[i] - L[i - 1] || 1); out.push([lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)]); break;
  }
  return out;
}

// ── drawing ──
/** A clean round stroke along pts, drawn up to `upto` of its length (jit and seed are kept for the pencil API). */
export function line(g, pts, { closed = false, lw = 2.5, col = C.gr, alpha = 1, upto = 1, dash = null } = {}) {
  if (upto <= 0 || pts.length < 2) return;
  const p = closed && upto >= 1 ? [...pts, pts[0]] : partOf(closed ? [...pts, pts[0]] : pts, upto);
  g.save(); g.globalAlpha *= alpha; g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round';
  if (dash) g.setLineDash(dash);
  pathOf(g, p, false); g.stroke(); g.restore();
}
/** A soft top-to-bottom gradient for a colour over [y0, y1]. */
export function grad(g, col, y0, y1, k = .1) {
  const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, tone(col, k)); gr.addColorStop(1, tone(col, -k * .45)); return gr;
}
function boundsY(pts) { let a = Infinity, b = -Infinity; for (const p of pts) { a = Math.min(a, p[1]); b = Math.max(b, p[1]); } return [a, b]; }
/** A flat object: its colour as a soft gradient, no outline; `shadow` lifts it off the ground as a card. */
export function shape(g, pts, col, { flat = false, k = .1, shadow = false, alpha = 1 } = {}) {
  if (!col) return;
  g.save(); g.globalAlpha *= alpha;
  if (shadow) { g.shadowColor = 'rgba(46,50,82,.13)'; g.shadowBlur = 28; g.shadowOffsetY = 10; }
  const [y0, y1] = boundsY(pts);
  g.fillStyle = flat ? col : grad(g, col, y0, y1, k); pathOf(g, pts); g.fill(); g.restore();
}
/** A plain fill (the pencil kit's hatched fill). */
export function fill(g, pts, col, { alpha = 1 } = {}) { g.save(); g.globalAlpha *= alpha; g.fillStyle = col; pathOf(g, pts); g.fill(); g.restore(); }
/** A white card with a soft shadow. */
export function card(g, x, y, w, h, r = 18, col = C.cream, { shadow = true } = {}) { shape(g, rrPts(x, y, w, h, r), col, { flat: col === C.cream, k: .05, shadow }); }
/** The soft floor shadow under a thing standing on the ground. */
export function smudge(g, cx, y, w, _seed = 1, k = 1) {
  g.save(); const r = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  r.addColorStop(0, `rgba(46,50,82,${.12 * k})`); r.addColorStop(1, 'rgba(46,50,82,0)');
  g.translate(cx, y); g.scale(w * .55, 14); g.fillStyle = r; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore();
}

// ── text ──
export function chip(g, text, x, y, { star = false, size = 19, align = 'left', fg = C.cream, bg = C.chip } = {}) {
  g.save(); g.font = COND(size, 700); g.letterSpacing = '0px';
  const tw = g.measureText(text).width + (star ? size * 1.1 : 0), w = tw + size * 1.5, h = size * 2;
  const lx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  g.fillStyle = bg; g.beginPath(); g.roundRect(lx, y - h / 2, w, h, h / 2); g.fill();
  let tx = lx + size * .75;
  if (star) { g.fillStyle = C.orange; g.beginPath(); g.arc(tx + size * .32, y, size * .3, 0, 7); g.fill(); tx += size * 1.1; }
  g.fillStyle = fg; g.fillText(text, tx, y + size * .36);
  g.restore();
  return w;
}
export function caps(g, text, x, y, size, col = C.grey, align = 'center') { g.save(); g.font = COND(size, 700); g.letterSpacing = `${size * .16}px`; g.fillStyle = col; g.textAlign = align; g.fillText(text, x, y); g.restore(); }
export function big(g, text, x, y, size, col = C.gr, align = 'left') { g.save(); g.font = COND(size); g.letterSpacing = `${-size * .01}px`; g.fillStyle = col; g.textAlign = align; g.fillText(text, x, y); g.restore(); }

// ── sprites: drawn once, at twice the size, then placed ──
const SPR = new Map();
/** A sprite of w × h world px; draw(g, w, h) draws in sprite space. Cached by key. */
export function sprite(key, w, h, draw, { pad = 40, k = 2 } = {}) {
  let s = SPR.get(key); if (s) return s;
  const cv = document.createElement('canvas'); cv.width = Math.ceil((w + 2 * pad) * k); cv.height = Math.ceil((h + 2 * pad) * k);
  const g = cv.getContext('2d'); g.scale(k, k); g.translate(pad, pad); draw(g, w, h);
  s = { cv, w, h, pad }; SPR.set(key, s); return s;
}
/** Place a sprite: (x, y) is its anchor in world px (ax, ay as fractions of w, h; default bottom centre). */
export function put(g, s, x, y, { sx = 1, sy = 1, r = 0, a = 1, ax = .5, ay = 1 } = {}) {
  if (a <= 0 || sx === 0 || sy === 0) return;
  g.save(); g.globalAlpha *= a; g.translate(x, y); if (r) g.rotate(r); g.scale(sx, sy);
  g.drawImage(s.cv, -s.w * ax - s.pad, -s.h * ay - s.pad, s.w + 2 * s.pad, s.h + 2 * s.pad);
  g.restore();
}
/** An SVG file as an image (people, plants), loaded once. */
const IMG = new Map();
export function loadImage(src) {
  if (!IMG.has(src)) IMG.set(src, new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error(`image ${src}`)); im.src = src; }));
  return IMG.get(src);
}
