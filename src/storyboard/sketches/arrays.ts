// The 2D animatic of the arrays storyboard (storyboards/arrays.json), ported from the storyboard artifact it
// was imported from. Flat blocking for composition and pacing: each scene draws itself at t, a fraction of
// the scene, on a 1600 × 900 canvas.
type Ctx = CanvasRenderingContext2D;

const W = 1600, H = 900;
const K = { bg: '#121417', recess: '#181B1F', div: '#2B3037', slab: '#30353C', slabFront: '#252A30', vol: '#3B4149', volHi: '#4B525B', ink: '#E7E9EC', muted: '#8C939C', cyan: '#52D4E4', amber: '#F2A33C', ghost: '#5B6169', others: ['#3A3548', '#2F3D3C', '#433A30', '#2E394A', '#3B3F45'] };
const F = {
  d: (s: number, w = 650) => `${w} ${s}px "Archivo Variable", Archivo, "Helvetica Neue", Arial, sans-serif`,
  m: (s: number, w = 500) => `${w} ${s}px "JetBrains Mono", Menlo, Consolas, monospace`,
};
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
const eio = (p: number) => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
const eout = (p: number) => 1 - Math.pow(1 - p, 3);
/** Fades in at a and out at b; a window that runs past the end never fades out. */
const win = (t: number, a: number, b: number, f = .05) => b > 1 ? seg(t, a, a + f) : seg(t, a, a + f) * (1 - seg(t, b - f, b));
function hash(a: number, b: number) { let n = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); n ^= n >>> 16; return (n >>> 0) / 4294967296; }
function rr(c: Ctx, x: number, y: number, w: number, h: number, r: number) { r = Math.max(0, Math.min(r, w / 2, h / 2)); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

export function background(c: Ctx) {
  c.fillStyle = K.bg; c.fillRect(0, 0, W, H);
  const g = c.createRadialGradient(800, 380, 40, 800, 380, 950); g.addColorStop(0, 'rgba(255,255,255,0.05)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
}

interface ShelfSpec { x: number; y: number; n: number; sw: number; sh: number; alpha?: number; numbers?: boolean; start?: number }
function shelf(c: Ctx, { x, y, n, sw, sh, alpha = 1, numbers = true, start = 0 }: ShelfSpec) {
  if (alpha <= 0) return;
  c.save(); c.globalAlpha *= alpha;
  const w = n * sw;
  c.fillStyle = K.recess; c.fillRect(x, y, w, sh);
  const g = c.createLinearGradient(0, y, 0, y + sh); g.addColorStop(0, 'rgba(255,255,255,0.03)'); g.addColorStop(1, 'rgba(0,0,0,0.18)'); c.fillStyle = g; c.fillRect(x, y, w, sh);
  c.fillStyle = K.div; for (let i = 0; i <= n; i++) c.fillRect(x + i * sw - 3, y, 6, sh);
  c.fillStyle = K.slab; c.fillRect(x - 14, y - 12, w + 28, 12); c.fillRect(x - 14, y + sh, w + 28, 10);
  c.fillStyle = K.slabFront; c.fillRect(x - 14, y + sh + 10, w + 28, 26);
  if (numbers) { c.fillStyle = K.muted; c.font = F.m(Math.max(12, sw * 0.1)); c.textAlign = 'center'; c.textBaseline = 'middle'; for (let i = 0; i < n; i++) c.fillText(String(start + i), x + (i + .5) * sw, y + sh + 23); }
  c.restore();
}

interface VolOpts { alpha?: number; glow?: string | null; lift?: number; ghost?: boolean; fs?: number | null }
/** A volume on the shelf: an array item, standing on its base line `by`. */
function vol(c: Ctx, cx: number, by: number, w: number, h: number, label: string | null, o: VolOpts = {}) {
  const { alpha = 1, glow = null, lift = 0, ghost = false, fs = null } = o;
  if (alpha <= 0) return;
  c.save(); c.globalAlpha *= alpha;
  const x = cx - w / 2, y = by - h - lift, r = Math.min(8, w * .12);
  if (ghost) { c.setLineDash([8, 7]); c.strokeStyle = K.ghost; c.lineWidth = 2.5; rr(c, x, y, w, h, r); c.stroke(); c.restore(); return; }
  if (glow) { c.shadowColor = glow; c.shadowBlur = 26; }
  const g = c.createLinearGradient(x, y, x + w, y); g.addColorStop(0, K.volHi); g.addColorStop(1, K.vol);
  c.fillStyle = g; rr(c, x, y, w, h, r); c.fill(); c.shadowBlur = 0;
  if (glow) { c.strokeStyle = glow; c.lineWidth = Math.max(1.5, Math.min(3, w * .03)); rr(c, x, y, w, h, r); c.stroke(); }
  if (w > 20) { c.fillStyle = 'rgba(255,255,255,0.06)'; rr(c, x + 4, y + 4, w - 8, Math.min(10, h * .08), 4); c.fill(); }
  if (label != null && w > 8) {
    c.fillStyle = K.ink; c.font = F.d(fs || Math.min(w * .42, h * .42, 54), 700); c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(label, x + w / 2, h > w * 1.3 ? y + h * .28 : y + h / 2 + 1);
  }
  c.restore();
}
/** Memory that belongs to something else: a muted, hatched block. */
function other(c: Ctx, x: number, y: number, w: number, h: number, k: number, label = true) {
  c.save(); c.fillStyle = K.others[k]; rr(c, x, y, w, h, 8); c.fill(); c.clip();
  c.strokeStyle = 'rgba(255,255,255,.06)'; c.lineWidth = 2;
  for (let d = -h; d < w; d += 18) { c.beginPath(); c.moveTo(x + d, y + h); c.lineTo(x + d + h, y); c.stroke(); }
  c.restore();
  if (label) { c.save(); c.fillStyle = 'rgba(230,232,235,.55)'; c.font = F.m(15); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('other data', x + w / 2, y + h / 2); c.restore(); }
}
/** On-screen text, lower left over a soft gradient. */
function osd(c: Ctx, text: string, a: number, col = K.ink) {
  if (a <= 0) return;
  c.save(); c.globalAlpha = a * .9;
  const g = c.createLinearGradient(0, 690, 0, 900); g.addColorStop(0, 'rgba(10,11,13,0)'); g.addColorStop(1, 'rgba(10,11,13,.72)');
  c.fillStyle = g; c.fillRect(0, 690, W, 210);
  c.globalAlpha = a; c.font = F.d(46, 700); c.fillStyle = col; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  c.fillText(text, 120, 808 + (1 - a) * 10); c.restore();
}
function counter(c: Ctx, text: string, col: string, a: number, y = 120) { if (a <= 0) return; c.save(); c.globalAlpha = a; c.font = F.m(28, 500); c.fillStyle = col; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillText(text, 1480, y); c.restore(); }
function chip(c: Ctx, text: string, x: number, y: number, a: number, col = K.ink, stroke = 'rgba(82,212,228,.6)') { if (a <= 0) return; c.save(); c.globalAlpha = a; c.font = F.m(26, 500); const w = c.measureText(text).width + 44; rr(c, x - w / 2, y - 24, w, 48, 24); c.fillStyle = '#22272D'; c.fill(); c.strokeStyle = stroke; c.lineWidth = 2; c.stroke(); c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, x, y + 1); c.restore(); }
function lab(c: Ctx, text: string, x: number, y: number, a: number, col = K.muted, size = 20, align: CanvasTextAlign = 'center') { if (a <= 0) return; c.save(); c.globalAlpha = a; c.font = F.m(size, 500); c.fillStyle = col; c.textAlign = align; c.textBaseline = 'middle'; if ('letterSpacing' in c) c.letterSpacing = '2px'; c.fillText(text.toUpperCase(), x, y); c.restore(); }
/** A centred formula whose parts fade in one by one: [text, colour, opacity]. */
function formula(c: Ctx, parts: [string, string, number][], y: number, size = 64) {
  c.save(); c.font = F.d(size, 700); c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  const ws = parts.map(p => c.measureText(p[0]).width); let x = 800 - ws.reduce((a, b) => a + b, 0) / 2; const base = c.globalAlpha;
  parts.forEach((p, k) => { c.globalAlpha = base * p[2]; c.fillStyle = p[1]; c.fillText(p[0], x, y); x += ws[k]; });
  c.restore();
}
/** A glowing jump drawn up to p, with a dot at its head. */
function arc(c: Ctx, x0: number, y0: number, x1: number, y1: number, hh: number, p: number, col: string, lw = 3) {
  if (p <= 0) return;
  const mx = (x0 + x1) / 2, my = Math.min(y0, y1) - hh, N = 48;
  c.save(); c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.shadowColor = col; c.shadowBlur = 14; c.beginPath();
  let hx = x0, hy = y0;
  for (let i = 0; i <= N; i++) { const u = Math.min(p, i / N); hx = (1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * mx + u * u * x1; hy = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * my + u * u * y1; if (i) c.lineTo(hx, hy); else c.moveTo(hx, hy); if (u >= p) break; }
  c.stroke(); c.fillStyle = col; c.beginPath(); c.arc(hx, hy, lw * 2.6, 0, Math.PI * 2); c.fill(); c.restore();
}
function line(c: Ctx, x0: number, y0: number, x1: number, y1: number, p: number, col: string, lw = 2, head = false) {
  if (p <= 0) return; const x = lerp(x0, x1, p), y = lerp(y0, y1, p);
  c.save(); c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x, y); c.stroke();
  if (head) { const an = Math.atan2(y1 - y0, x1 - x0); c.fillStyle = col; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 14 * Math.cos(an - .45), y - 14 * Math.sin(an - .45)); c.lineTo(x - 14 * Math.cos(an + .45), y - 14 * Math.sin(an + .45)); c.closePath(); c.fill(); }
  c.restore();
}
function dot(c: Ctx, x: number, y: number, r: number, col: string) { c.save(); c.fillStyle = col; c.shadowColor = col; c.shadowBlur = 14; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); c.restore(); }

/* The million-cell strip, receding to a vanishing point (scenes 12 and 15). */
interface Cell { x: number; w: number; h: number; yc: number; s: number }
const STRIP: Cell[] = (() => { const N = 150, r = .94, cells: Cell[] = []; let x = 110; for (let i = 0; i < N; i++) { const s = Math.pow(r, i); cells.push({ x, w: 80 * s, h: 150 * s, yc: 380 + 150 * s, s }); x += 87 * s; } return cells; })();
function drawStrip(c: Ctx, tint?: (i: number, k: Cell) => { col: string; a: number; glow?: boolean } | undefined) {
  for (let i = STRIP.length - 1; i >= 0; i--) {
    const k = STRIP[i], X = k.x, Y = k.yc - k.h / 2;
    c.fillStyle = '#2B3037'; if (k.w > 6) { rr(c, X, Y, k.w, k.h, 6 * k.s); c.fill(); } else c.fillRect(X, Y, k.w, k.h);
    const o = tint?.(i, k);
    if (o && o.a > .02) { c.save(); c.globalAlpha *= o.a; c.fillStyle = o.col; if (o.glow) { c.shadowColor = o.col; c.shadowBlur = 18 * k.s + 4; } c.fillRect(X, Y, k.w, k.h); c.restore(); }
    if (i < 8) { c.save(); c.fillStyle = K.ink; c.globalAlpha *= .8; c.font = F.d(30 * k.s, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String((hash(i, 7) * 20 | 0) + 1), X + k.w / 2, k.yc); c.restore(); }
  }
}

/* A photo made of pixels, each one a grey value (scenes 1 and 17). Row 24 holds the array's values. */
const IC = 48, IR = 27, BASE = W / IC, TROW = 24, TVALS = [12, 5, 9, 3, 7, 1];
const LUM: number[][] = [];
for (let j = 0; j < IR; j++) {
  LUM.push([]);
  for (let i = 0; i < IC; i++) {
    const hill = 16.5 + 2.6 * Math.sin(i * .23) + 1.6 * Math.sin(i * .61 + 1.2), hill2 = 19 + 1.8 * Math.sin(i * .17 + 2), ds = Math.hypot(i - 33.5, j - 7.5);
    let v: number;
    if (j >= hill2) v = Math.max(8, 58 - (j - hill2) * 6.2);
    else if (j >= hill) v = 96 - (j - hill) * 9;
    else { v = 205 - j * 3.4; if (ds < 3.6) v = 246; else if (ds < 5.2) v = Math.max(v, 246 - (ds - 3.6) * 22); }
    LUM[j].push(Math.round(clamp(v, 0, 255)));
  }
}
TVALS.forEach((v, k) => LUM[TROW][21 + k] = v);
/** The photo at zoom z, centred on pixel (cx, cy). */
function pixels(c: Ctx, z: number, cx: number, cy: number, o: { dim?: number; lift?: number; hl?: number; reveal?: number } = {}) {
  const { dim = 0, lift = 0, hl = 0, reveal = 1 } = o;
  const cs = BASE * z, gap = cs > 8 ? cs * .06 : 0, base = c.globalAlpha;
  const i0 = Math.max(0, Math.floor(cx - 800 / cs) - 1), i1 = Math.min(IC - 1, Math.ceil(cx + 800 / cs) + 1);
  const j0 = Math.max(0, Math.floor(cy - 450 / cs) - 1), j1 = Math.min(IR - 1, Math.ceil(cy + 450 / cs) + 1);
  const numA = seg(cs, 46, 80);
  c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = F.m(Math.max(10, cs * .3), 500);
  for (let j = j0; j <= j1; j++) {
    const ra = clamp(reveal * (IR + 3) - Math.abs(j - TROW) + 1);
    for (let i = i0; i <= i1; i++) {
      const isT = j === TROW && i >= 21 && i <= 26, a = isT ? 1 : (1 - dim) * ra;
      if (a < .01) continue;
      const X = 800 + (i - cx) * cs, Y = 450 + (j - cy) * cs - (isT ? lift : 0), l = LUM[j][i], sh = 24 + l * .85;
      c.globalAlpha = base * a; c.fillStyle = `rgb(${sh * .94 | 0},${sh * .97 | 0},${Math.min(255, sh + 6) | 0})`;
      if (cs > 30) { rr(c, X + gap / 2, Y + gap / 2, cs - gap, cs - gap, Math.min(10, cs * .07)); c.fill(); }
      else c.fillRect(X + gap / 2, Y + gap / 2, cs - gap + (gap ? 0 : .6), cs - gap + (gap ? 0 : .6));
      if (isT && hl > 0) { c.globalAlpha = base * hl; c.strokeStyle = K.cyan; c.lineWidth = 2.5; rr(c, X + gap / 2, Y + gap / 2, cs - gap, cs - gap, Math.min(10, cs * .07)); c.stroke(); }
      if (numA > 0) { c.globalAlpha = base * a * numA; c.fillStyle = sh > 140 ? '#14171A' : '#D2D6DB'; c.fillText(String(l), X + cs / 2, Y + cs / 2); }
    }
  }
  c.restore();
}

/* The six-slot shelf most scenes share, and its values. */
const S6 = { x: 350, y: 300, n: 6, sw: 150, sh: 260 }, V = [12, 5, 9, 3, 7, 1];
const cx6 = (i: number) => S6.x + (i + .5) * S6.sw;

function sCold(c: Ctx, t: number) {
  const zp = eio(seg(t, .04, .7));
  pixels(c, lerp(1, 4.5, zp), 24, lerp(13.5, 24.5, zp), { dim: eio(seg(t, .72, .86)), lift: 60 * eio(seg(t, .76, .95)), hl: seg(t, .78, .9) });
  osd(c, 'How do we keep things in order?', win(t, .42, 1.01));
  const fb = 1 - seg(t, 0, .06); if (fb > 0) { c.fillStyle = `rgba(0,0,0,${fb})`; c.fillRect(0, 0, W, H); }
}
function sShelf(c: Ctx, t: number) {
  shelf(c, { ...S6, alpha: seg(t, 0, .25) });
  for (let i = 0; i < 6; i++) { const p = eio(seg(t, .04 + i * .07, .2 + i * .07)); vol(c, cx6(i), lerp(456, 560, p), lerp(141, 117, p), lerp(141, 224, p), String(V[i])); }
  osd(c, 'one item per slot', win(t, .6, 1.01));
}
function sAccess(c: Ctx, t: number) {
  shelf(c, S6);
  const hit = seg(t, .55, .62);
  for (let i = 0; i < 6; i++) { const o: VolOpts = {}; if (i === 4 && t >= .55) { o.glow = K.cyan; o.lift = 28 * eout(hit); } vol(c, cx6(i), 560, 117, 224, String(V[i]), o); }
  chip(c, 'slot 4', 800, 110, seg(t, .02, .08));
  const gp = seg(t, .1, .38), ga = seg(t, .1, .14) * (1 - seg(t, .44, .52));
  if (ga > 0) {
    const k = Math.min(2, Math.floor(gp * 3));
    c.save(); c.globalAlpha = ga;
    for (let j = 0; j <= k; j++) {
      const x = cx6(j); c.fillStyle = j === k ? '#8A9098' : '#50565E'; c.beginPath(); c.arc(x, 262, 10, 0, Math.PI * 2); c.fill();
      if (j < k) { c.strokeStyle = '#50565E'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 14, 262); c.lineTo(cx6(j + 1) - 14, 262); c.stroke(); }
    }
    c.fillStyle = '#8A9098'; c.font = F.m(20); c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('check 0, 1, 2 …', cx6(0) - 30, 216);
    const sp = seg(t, .38, .44); if (sp > 0) { const tw = c.measureText('check 0, 1, 2 …').width; c.strokeStyle = '#8A9098'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(cx6(0) - 34, 216); c.lineTo(cx6(0) - 34 + (tw + 8) * sp, 216); c.stroke(); }
    c.restore();
  }
  c.save(); c.globalAlpha = 1 - seg(t, .8, .9); arc(c, S6.x, 262, cx6(4), 262, 200, seg(t, .45, .55), K.cyan); c.restore();
  counter(c, 'steps: 1', K.cyan, seg(t, .55, .6));
  osd(c, 'go straight to it', win(t, .5, .78));
  osd(c, 'array: values in numbered positions', win(t, .8, 1.01));
}
function sMemory(c: Ctx, t: number) {
  const m = eio(seg(t, 0, .28));
  shelf(c, { ...S6, alpha: 1 - m });
  const w = lerp(117, 138, m), h = lerp(224, 138, m), by = lerp(560, 520, m);
  for (let i = 0; i < 6; i++) vol(c, cx6(i), by, w, h, String(V[i]), i === 4 && t >= .86 ? { glow: K.cyan } : {});
  const aa = seg(t, .25, .4);
  if (aa > 0) {
    c.save(); c.globalAlpha = aa; c.font = F.m(22); c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let i = 0; i < 6; i++) { c.fillStyle = K.muted; c.fillText(String(1000 + i * 4), cx6(i), 562); c.fillStyle = '#6E757E'; c.fillText(String(i), cx6(i), 356); }
    c.restore();
  }
  const fa = seg(t, .35, .45) * .55; if (fa > 0) { c.save(); c.globalAlpha = fa; c.strokeStyle = K.cyan; c.lineWidth = 1.5; rr(c, 340, 372, 920, 158, 10); c.stroke(); c.restore(); }
  formula(c, [['1000', K.ink, seg(t, .5, .56)], [' + 4 × 4', K.ink, seg(t, .6, .66)], [' = 1016', K.cyan, seg(t, .72, .78)]], 200);
  lab(c, 'start + index × slot width', 800, 240, seg(t, .62, .7), K.muted, 18);
  const pa = seg(t, .5, .56); if (pa > 0 && t < .78) { c.save(); c.globalAlpha = pa; dot(c, 356, 372, 8, K.cyan); c.restore(); }
  arc(c, 356, 372, cx6(4), 372, 220, seg(t, .78, .86), K.cyan);
  osd(c, 'stored side by side in memory', win(t, .3, .62));
}
function sZero(c: Ctx, t: number) {
  const x0 = 200, pitch = 240, size = 224, top = 400;
  const cur = t < .08 ? -1 : Math.min(3, Math.floor((t - .08) / .2));
  c.save(); c.strokeStyle = K.cyan; c.globalAlpha = .8; c.lineWidth = 2; c.beginPath(); c.moveTo(x0, top - 40); c.lineTo(x0, top + size + 14); c.stroke(); c.restore();
  lab(c, 'start', x0, top - 64, .9, K.cyan, 18);
  for (let i = 0; i < 6; i++) {
    vol(c, x0 + i * pitch + 120, top + size, size, size, String(V[i]), i === cur ? { glow: K.cyan } : {});
    c.save(); c.font = F.m(i === cur ? 34 : 26, 500); c.fillStyle = i === cur ? K.cyan : '#6E757E'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(i), x0 + i * pitch + 120, top + size + 46); c.restore();
  }
  if (cur >= 0) {
    const a = .08 + cur * .2;
    for (let j = 0; j < cur; j++) arc(c, x0 + j * pitch + 6, top - 12, x0 + (j + 1) * pitch + 6, top - 12, 120, seg(t, a + j * .045, a + (j + 1) * .045), K.cyan, 2.5);
    lab(c, `${cur} step${cur === 1 ? '' : 's'} from the start`, x0 + cur * pitch + 120, top - 110, seg(t, a + cur * .045, a + cur * .045 + .03), K.cyan, 20);
  }
  osd(c, 'index = steps from the start', win(t, .22, 1.01));
}
function sTrip(c: Ctx, t: number) {
  const by = 430, sz = 138, tb = 700, ts = 110;
  lab(c, 'memory', S6.x - 8, by - sz - 30, 1, K.muted, 15, 'left');
  for (let i = 0; i < 6; i++) {
    const grabbed = (i < 4 && t >= .12 && t < .3) || (i >= 4 && t >= .6 && t < .72);
    vol(c, cx6(i), by, sz, sz, String(V[i]), grabbed ? { glow: K.cyan } : {});
  }
  c.save(); c.font = F.m(18); c.fillStyle = K.muted; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let i = 0; i < 6; i++) c.fillText(String(1000 + i * 4), cx6(i), by + 22); c.restore();
  const b1 = win(t, .1, .3, .03), b2 = win(t, .58, .72, .03);
  c.save(); c.strokeStyle = K.cyan; c.lineWidth = 2; c.setLineDash([10, 7]);
  if (b1 > 0) { c.globalAlpha = b1; rr(c, S6.x - 8, by - sz - 10, 4 * 150 + 16, sz + 20, 12); c.stroke(); }
  if (b2 > 0) { c.globalAlpha = b2; rr(c, S6.x + 4 * 150 - 8, by - sz - 10, 2 * 150 + 16, sz + 20, 12); c.stroke(); }
  c.restore();
  chip(c, 'read slot 0', 800, 120, seg(t, .03, .08));
  c.save(); c.strokeStyle = 'rgba(140,147,156,.35)'; c.lineWidth = 1.5; c.setLineDash([6, 6]); rr(c, 335, 540, 930, 186, 14); c.stroke(); c.restore();
  lab(c, 'close at hand', 352, 562, 1, K.muted, 14, 'left');
  const readAt = (i: number) => i < 4 ? .36 + i * .045 : .76 + (i - 4) * .045;
  let trips = 0, reads = 0;
  for (let i = 0; i < 6; i++) {
    const d = eio(i < 4 ? seg(t, .2 + i * .02, .3 + i * .02) : seg(t, .66 + (i - 4) * .02, .74 + (i - 4) * .02));
    if (i === 0 && t >= .2) trips = 1; if (i === 4 && t >= .66) trips = 2;
    const out = i < 4 ? seg(t, .56, .62) : 0;
    if (d <= 0 || out >= 1) continue;
    const ra = readAt(i), on = t >= ra && t < ra + .045;
    if (t >= ra + .02) reads++;
    vol(c, cx6(i), lerp(by, tb, d), lerp(sz, ts, d), lerp(sz, ts, d), String(V[i]), { alpha: Math.min(1, d * 2) * (1 - out), glow: on ? K.cyan : null });
    if (on) dot(c, cx6(i), tb - ts - 18, 8, K.cyan);
  }
  counter(c, `trips to memory: ${trips}`, K.cyan, seg(t, .18, .22));
  counter(c, `items read: ${reads}`, K.ink, seg(t, .36, .4), 166);
  osd(c, 'one trip, many items', win(t, .42, 1.01));
}
function sZoom(c: Ctx, t: number) {
  const p = eio(seg(t, 0, .75)), s = Math.exp(lerp(0, Math.log(.07), p)), fa = seg(t, 0, .12), px = 800, py = 451;
  const size = 138 * s;
  const cmin = Math.floor((px - px / s - 356) / 150) - 1, cmax = Math.ceil((px + (W - px) / s - 356) / 150) + 1;
  const rmin = Math.floor((py - py / s - 382) / 150) - 1, rmax = Math.ceil((py + (H - py) / s - 382) / 150) + 1;
  c.save(); c.globalAlpha = fa * lerp(1, .6, p);
  for (let r = rmin; r <= rmax; r++) for (let q = cmin; q <= cmax; q++) {
    if (r === 0 && q >= 0 && q <= 5) continue;
    const occ = hash(q, r) < .6 || (r === 0 && (q === -1 || q === 6));
    c.fillStyle = occ ? K.others[(hash(r + 99, q) * 5) | 0] : '#1A1D21';
    const X = px + (356 + q * 150 - px) * s, Y = py + (382 + r * 150 - py) * s;
    if (s > .3) { rr(c, X, Y, size, size, 8 * s); c.fill(); } else c.fillRect(X, Y, size, size);
  }
  c.restore();
  if (s > .3) { for (let i = 0; i < 6; i++) vol(c, px + (cx6(i) - px) * s, py + (520 - py) * s, size, size, String(V[i]), s < .8 ? { glow: K.cyan } : {}); }
  else { c.save(); c.fillStyle = K.cyan; c.shadowColor = K.cyan; c.shadowBlur = 18; for (let i = 0; i < 6; i++) { c.fillRect(px + (356 + i * 150 - px) * s, py + (382 - py) * s, size, size); } c.restore(); }
  osd(c, 'one continuous block', win(t, .55, 1.01));
}
function sFixed(c: Ctx, t: number, sec: number) {
  other(c, 142, 288, 180, 308, 3); other(c, 1278, 288, 180, 308, 0);
  shelf(c, S6);
  for (let i = 0; i < 6; i++) vol(c, cx6(i), 560, 117, 224, String(V[i]));
  const a1 = eout(seg(t, .05, .3)); const x = lerp(1560, 1368, a1); let by = lerp(-40, 250, a1);
  const d = seg(t, .32, .42); if (t > .32) by = lerp(250, 288, d * d);
  if (t > .42) by = lerp(288, 190, eout(seg(t, .42, .56)));
  if (t > .56) by = 190 + Math.sin(sec * 2) * 4;
  const flash = t > .42 ? 1 - seg(t, .42, .62) : 0, shake = t > .42 && t < .47 ? Math.sin(sec * 90) * 4 : 0;
  vol(c, x + shake, by, 117, 224, '42', flash > .05 ? { glow: K.amber } : {});
  if (flash > 0) { c.save(); c.globalAlpha = flash; c.strokeStyle = K.amber; c.lineWidth = 3; rr(c, 1278, 288, 180, 308, 8); c.stroke(); c.restore(); }
  const ea = seg(t, .56, .64) * .8; if (ea > 0) { c.save(); c.globalAlpha = ea; c.strokeStyle = K.amber; c.lineWidth = 2.5; c.setLineDash([10, 8]); c.beginPath(); c.moveTo(1271, 262); c.lineTo(1271, 620); c.stroke(); c.restore(); }
  osd(c, 'fixed size', win(t, .1, .55)); osd(c, 'the neighbor is taken', win(t, .58, 1.01));
}
function sPast(c: Ctx, t: number) {
  other(c, 142, 288, 180, 308, 3); other(c, 1278, 288, 180, 308, 0);
  shelf(c, S6);
  for (let i = 0; i < 6; i++) vol(c, cx6(i), 560, 117, 224, String(V[i]));
  chip(c, 'slot 6', 800, 110, seg(t, .03, .08));
  const ap = seg(t, .3, .4);
  c.save(); c.globalAlpha = 1 - seg(t, .66, .74); arc(c, S6.x, 262, 1368, 262, 220, ap, ap >= 1 ? K.amber : K.cyan); c.restore();
  const flash = t > .4 ? 1 - seg(t, .4, .6) : 0;
  if (flash > 0) { c.save(); c.globalAlpha = flash; c.strokeStyle = K.amber; c.lineWidth = 3; rr(c, 1278, 288, 180, 308, 8); c.stroke(); c.restore(); }
  const qp = eout(seg(t, .42, .52));
  if (qp > 0) { const y = 288 - qp * 100; c.save(); rr(c, 1318, y - 60, 100, 60, 8); c.fillStyle = K.others[0]; c.fill(); c.strokeStyle = K.amber; c.lineWidth = 2; c.stroke(); c.fillStyle = K.amber; c.font = F.d(32, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('??', 1368, y - 29); c.restore(); }
  lab(c, 'someone else’s data', 1368, 640, seg(t, .48, .56), K.amber, 15);
  const fa = 1 - seg(t, .62, .68);
  c.save(); c.globalAlpha = fa; formula(c, [['1000 + 6 × 4', K.ink, seg(t, .14, .2)], [' = 1024', K.amber, seg(t, .22, .28)]], 700, 48); c.restore();
  chip(c, 'error: out of range', 560, 680, seg(t, .66, .72));
  chip(c, 'or: wrong data, silently', 1000, 680, seg(t, .72, .78), K.amber, 'rgba(242,163,60,.6)');
  osd(c, 'slot 6 doesn’t exist', win(t, .06, .5));
  osd(c, 'past the end is someone else’s space', win(t, .82, 1.01));
}
function sBigger(c: Ctx, t: number, sec: number) {
  const LO = { x: 200, y: 150, n: 6, sw: 90, sh: 150 }, LN = { x: 280, y: 520, n: 12, sw: 90, sh: 150 };
  const dimOld = seg(t, .72, .85), oa = 1 - .7 * dimOld;
  other(c, 768, 138, 110, 198, 2); other(c, 60, 138, 110, 198, 1, false);
  shelf(c, { ...LO, alpha: oa }); shelf(c, LN);
  const oc = (i: number) => LO.x + (i + .5) * 90, nc = (i: number) => LN.x + (i + .5) * 90;
  for (let i = 0; i < 6; i++) vol(c, oc(i), 300, 70, 129, String(V[i]), { alpha: oa });
  for (let i = 0; i < 6; i++) { const p = eio(seg(t, .1 + i * .07, .2 + i * .07)); if (p > 0) vol(c, lerp(oc(i), nc(i), p), lerp(300, 670, p) - Math.sin(p * Math.PI) * 80, 70, 129, String(V[i]), p < 1 ? { glow: K.cyan } : {}); }
  const q = eio(seg(t, .58, .7));
  vol(c, lerp(1300, nc(6), q), lerp(250 + Math.sin(sec * 2) * 4, 670, q), 70, 129, '42', q > 0 && q < 1 ? { glow: K.cyan } : {});
  const na = seg(t, .72, .8); if (na > 0) { c.save(); c.globalAlpha = na * .8; c.strokeStyle = K.cyan; c.lineWidth = 2; rr(c, LN.x - 22, LN.y - 20, LN.n * 90 + 44, LN.sh + 64, 10); c.stroke(); c.restore(); }
  lab(c, 'released', LO.x + 270, 372, seg(t, .8, .9), K.muted, 18);
  osd(c, 'copy every item', win(t, .08, .55)); osd(c, 'bigger shelf → copy → continue', win(t, .58, 1.01));
}
function sInsert(c: Ctx, t: number, sec: number) {
  const L = { x: 200, y: 320, n: 10, sw: 120, sh: 220 }, cx = (i: number) => L.x + (i + .5) * L.sw;
  shelf(c, L);
  const dx = [0, 0, 0, 0, 0, 0], gl: boolean[] = []; let moves = 0;
  [5, 4, 3, 2].forEach((idx, j) => { const p = seg(t, .2 + j * .1, .28 + j * .1); dx[idx] = 120 * eio(p); if (p >= 1) moves++; gl[idx] = p > 0 && p < 1; });
  for (let i = 0; i < 6; i++) vol(c, cx(i) + dx[i], 540, 94, 189, String(V[i]), gl[i] ? { glow: K.amber } : {});
  const q = eio(seg(t, .66, .76));
  vol(c, lerp(440, cx(2), q), lerp(290 + Math.sin(sec * 2.2) * 5, 540, q), 94, 189, '25', { glow: K.cyan, alpha: seg(t, .02, .08) });
  counter(c, `moves: ${moves}`, K.amber, seg(t, .18, .22));
  osd(c, 'insert in the middle', win(t, .05, .5)); osd(c, 'everything after it moves', win(t, .52, 1.01));
}
function sScale(c: Ctx, t: number, sec: number) {
  const P = seg(t, .12, .62) * (STRIP.length + 10), fade = 1 - seg(t, .7, .9), S = STRIP;
  drawStrip(c, i => { if (i === 40 && t >= .77) return { col: K.cyan, a: 1, glow: true }; const g = Math.max(Math.exp(-Math.pow((i - P) / 2.5, 2)), i < P ? .2 : 0); return { col: K.amber, a: g * fade, glow: g > .5 }; });
  const q = eio(seg(t, .62, .68)), na = seg(t, .03, .1);
  vol(c, S[0].x + 40, lerp(372 + Math.sin(sec * 2) * 4, S[0].yc + 75, q), 80, 150, '8', { glow: K.cyan, alpha: na * (q < 1 ? 1 : 0) });
  counter(c, `moves: ${Math.round(1e6 * eio(seg(t, .12, .66))).toLocaleString('en-US')}`, K.amber, seg(t, .12, .16));
  arc(c, S[0].x + 40, S[0].yc - S[0].h / 2 - 12, S[40].x + S[40].w / 2, S[40].yc - S[40].h / 2 - 8, 260, seg(t, .74, .77), K.cyan);
  counter(c, 'steps: 1', K.cyan, seg(t, .77, .8), 170);
  osd(c, 'reshaping: costly', win(t, .14, .7)); osd(c, 'reading: instant', win(t, .76, 1.01), K.cyan);
}
function sGrow(c: Ctx, t: number) {
  const sw = 75, sh = 120, vw = 58, vh = 100, fs = 30;
  const A = { x: 200, y: 150 }, B = { x: 200, y: 380 }, C = { x: 200, y: 150 };
  const VALS = [12, 5, 9, 3, 7, 1, 4, 8, 6, 2, 11, 10];
  // Each add, in order; g marks the ones that grow the shelf (1: to 8 slots, 2: to 16).
  const EV = [{ g: 0, i: 3 }, { g: 1, i: 4 }, { g: 0, i: 5 }, { g: 0, i: 6 }, { g: 0, i: 7 }, { g: 2, i: 8 }, { g: 0, i: 9 }, { g: 0, i: 10 }, { g: 0, i: 11 }].map(e => ({ ...e, a: 0, b: 0, cost: 0 }));
  const wsum = EV.reduce((a, e) => a + (e.g ? 2.6 : 1), 0); let acc = .06;
  EV.forEach(e => { const d = (e.g ? 2.6 : 1) / wsum * .84; e.a = acc; e.b = acc + d; acc += d; e.cost = e.g === 1 ? 5 : e.g === 2 ? 9 : 1; });
  type Row = { x: number; y: number };
  const sx = (S: Row, k: number) => S.x + (k + .5) * sw, sb = (S: Row) => S.y + sh;
  const p1 = seg(t, EV[1].a, EV[1].b), p2 = seg(t, EV[5].a, EV[5].b);
  const aA = 1 - seg(p1, .75, .9), aB = seg(p1, 0, .15) * (1 - seg(p2, .75, .9)), aC = seg(p2, 0, .15);
  shelf(c, { ...A, n: 4, sw, sh, alpha: aA }); shelf(c, { ...B, n: 8, sw, sh, alpha: aB }); shelf(c, { ...C, n: 16, sw, sh, alpha: aC });
  const dropP = (j: number) => { if (j < 3) return 1; const e = EV.find(e => e.i === j)!, p = seg(t, e.a, e.b); return e.g ? seg(p, .8, 1) : seg(p, .15, .85); };
  const drop = (S: Row, j: number, p: number, a: number) => { if (p <= 0 || a <= 0) return; vol(c, sx(S, j), sb(S) - (1 - eout(p)) * 140, vw, vh, String(VALS[j]), { alpha: a * Math.min(1, p * 3), glow: p < 1 ? K.cyan : null, fs }); };
  const move = (S0: Row, S1: Row, j: number, cp: number, a: number) => {
    if (cp <= 0) return;
    if (cp >= 1) { vol(c, sx(S1, j), sb(S1), vw, vh, String(VALS[j]), { alpha: a, fs }); return; }
    const e = eio(cp); vol(c, lerp(sx(S0, j), sx(S1, j), e), lerp(sb(S0), sb(S1), e) - Math.sin(cp * Math.PI) * 40, vw, vh, String(VALS[j]), { glow: K.amber, fs });
  };
  for (let j = 0; j < 12; j++) {
    const bp = dropP(j);
    if (j < 4) drop(A, j, bp, aA);
    if (j < 4) move(A, B, j, seg(p1, .12 + j * .12, .32 + j * .12), aB); else if (j < 8) drop(B, j, bp, aB);
    if (j < 8) move(B, C, j, seg(p2, .1 + j * .075, .24 + j * .075), aC); else drop(C, j, bp, aC);
  }
  let n = 0; for (let j = 0; j < 12; j++) if (dropP(j) >= 1) n++;
  const cap = p2 > 0 ? 16 : p1 > 0 ? 8 : 4;
  counter(c, `items: ${n}  ·  room: ${cap}`, K.ink, seg(t, .02, .06));
  const ca = seg(t, .06, .1);
  if (ca > 0) {
    c.save(); c.globalAlpha = ca; c.fillStyle = K.div; c.fillRect(190, 700, 520, 2);
    EV.forEach((e, k) => {
      const g = eout(seg(t, e.a, e.b)); if (g <= 0) return; const h = e.cost * 14 * g;
      c.globalAlpha = ca * .9; c.fillStyle = e.cost > 1 ? K.amber : K.cyan; rr(c, 210 + k * 54, 700 - h, 30, h, 4); c.fill();
      if (e.cost > 1 && g >= 1) { c.font = F.m(15); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText(`${e.cost - 1} moves`, 225 + k * 54, 700 - h - 10); }
    });
    c.restore();
    lab(c, 'cost of each add', 190, 728, ca, K.muted, 14, 'left');
  }
  osd(c, 'double the room', win(t, .1, .55)); osd(c, 'big moves get rarer', win(t, .6, 1.01));
}
function sRemove(c: Ctx, t: number, sec: number) {
  const LL = { x: 115, y: 330, n: 6, sw: 95, sh: 170 }, LR = { x: 915, y: 330, n: 6, sw: 95, sh: 170 };
  c.save(); c.globalAlpha = .4; c.fillStyle = K.div; c.fillRect(799, 110, 2, 640); c.restore();
  shelf(c, LL); shelf(c, LR);
  const lp = eio(seg(t, .1, .28)), la = 1 - seg(t, .18, .3);
  [LL, LR].forEach(L => vol(c, L.x + 47.5, 500, 74, 146, '12', { lift: 150 * lp, alpha: la }));
  let moves = 0;
  for (let k = 1; k < 6; k++) {
    const p = seg(t, .36 + (k - 1) * .05, .5 + (k - 1) * .05); if (p >= 1) moves++;
    vol(c, LL.x + (k + .5) * 95 - 95 * eio(p), 500, 74, 146, String(V[k]), p > 0 && p < 1 ? { glow: K.amber } : {});
    vol(c, LR.x + (k + .5) * 95, 500, 74, 146, String(V[k]));
  }
  if (t > .3) vol(c, LR.x + 47.5, 500, 74, 146, null, { ghost: true, alpha: seg(t, .3, .36) * (.6 + .3 * Math.sin(sec * 4)) });
  const ta = seg(t, .3, .4);
  lab(c, 'shift left', 400, 240, ta, K.ink, 22); lab(c, 'leave an empty slot', 1200, 240, ta, K.ink, 22);
  const ca = seg(t, .36, .42);
  lab(c, `moves: ${moves}`, 400, 610, ca, K.amber, 20);
  lab(c, 'moves: 0', 1200, 610, ca, K.muted, 20);
  lab(c, 'but one gap to track', 1200, 648, seg(t, .8, .88), K.muted, 16);
}
function sSearch(c: Ctx, t: number) {
  const A = 1 - seg(t, .46, .52);
  if (A > 0) {
    c.save(); c.globalAlpha = A;
    shelf(c, S6);
    let n = 0;
    for (let i = 0; i < 6; i++) {
      const ci = .12 + i * .08, done = i < 3 && t >= ci + .05;
      if (i < 3 && t >= ci) n++;
      const o: VolOpts = {};
      if (done && i < 2) o.alpha = .4;
      if (i === 2 && done) { o.glow = K.cyan; o.lift = 28 * eout(seg(t, .33, .39)); }
      vol(c, cx6(i), 560, 117, 224, String(V[i]), o);
      if (done) { c.save(); c.font = F.m(30, 500); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = i < 2 ? K.amber : K.cyan; c.fillText(i < 2 ? '×' : '✓', cx6(i), 262); c.restore(); }
    }
    const k = t < .12 ? -1 : Math.min(2, Math.floor((t - .12) / .08));
    if (k >= 0 && t < .33 && !(t >= .12 + k * .08 + .05)) dot(c, cx6(k), 262, 10, K.amber);
    c.restore();
    chip(c, 'where is 9?', 800, 110, seg(t, .03, .08) * A);
    counter(c, `checks: ${n}`, K.amber, seg(t, .11, .15) * A);
    osd(c, 'check one by one', win(t, .1, .46));
  }
  const B = seg(t, .5, .56) * (1 - seg(t, .85, .89));
  if (B > 0) {
    const P = seg(t, .54, .84) * (STRIP.length + 10);
    c.save(); c.globalAlpha = B;
    drawStrip(c, i => { const g = Math.exp(-Math.pow((i - P) / 2, 2)); return { col: K.amber, a: Math.max(g, i < P ? .14 : 0), glow: g > .5 }; });
    c.restore();
    counter(c, `checks: ${Math.round(1e6 * seg(t, .54, .84)).toLocaleString('en-US')}`, K.amber, B);
    osd(c, 'a million items, a million checks', win(t, .56, .86));
  }
  const C1 = seg(t, .88, .92), C2 = seg(t, .91, .95);
  if (C1 > 0) {
    c.save(); c.font = F.d(52, 700); c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.globalAlpha = C1; c.fillStyle = K.cyan; c.fillText('know where it is → 1 step', 800, 360);
    c.globalAlpha = C2; c.fillStyle = K.amber; c.fillText('know what it is → check them all', 800, 450);
    c.restore();
    lab(c, 'solved later: hash tables', 800, 540, seg(t, .95, .99), K.muted, 18);
  }
}
function nameCard(c: Ctx, name: string, x: number, y: number, s: number, a: number) {
  c.save(); c.globalAlpha = a; c.font = F.d(28 * s, 600);
  const w = c.measureText(name).width + 44 * s, h = 58 * s;
  rr(c, x - w / 2, y, w, h, 10 * s); c.fillStyle = '#262B31'; c.fill(); c.strokeStyle = 'rgba(140,147,156,.45)'; c.lineWidth = 1.5; c.stroke();
  c.fillStyle = K.ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(name, x, y + h / 2 + 1); c.restore();
  return y + h;
}
function ticket(c: Ctx, cx: number, by: number, a: number, dy = 0) {
  if (a <= 0) return; const w = 64, h = 90, x = cx - w / 2, y = by - h + dy;
  c.save(); c.globalAlpha = a; rr(c, x, y, w, h, 8); c.fillStyle = '#2B3138'; c.fill(); c.strokeStyle = 'rgba(82,212,228,.7)'; c.lineWidth = 2; c.stroke();
  c.fillStyle = K.bg; c.beginPath(); c.arc(cx, y + 17, 6, 0, Math.PI * 2); c.fill();
  c.fillStyle = 'rgba(140,147,156,.65)'; c.fillRect(cx - 18, y + 42, 36, 5); c.fillRect(cx - 13, y + 56, 26, 5); c.restore();
}
function sRefs(c: Ctx, t: number, sec: number) {
  const L = { x: 500, y: 500, n: 4, sw: 150, sh: 200 }, cx = (i: number) => L.x + (i + .5) * L.sw, by = 700;
  const cards: [string, number, number, number][] = [['Leo', 300, 170, .85], ['Maximilian', 770, 120, 1.1], ['Sara', 1190, 190, .95], ['Noah', 1390, 350, .75]];
  const ends: [number, number][] = [];
  cards.forEach(([nm, x, y, s], k) => { const a = seg(t, .58 + k * .03, .66 + k * .03); const yy = y + Math.sin(sec * .8 + k * 1.7) * 6; ends[k] = [x, a > 0 ? nameCard(c, nm, x, yy, s, a * (s < .8 ? .8 : 1)) : yy + 58 * s]; });
  shelf(c, L);
  for (let k = 0; k < 4; k++) { const a = seg(t, .52 + k * .03, .58 + k * .03); ticket(c, cx(k), by, a, -(1 - eout(a)) * 30); }
  c.save(); c.globalAlpha = .6;
  for (let k = 0; k < 4; k++) line(c, cx(k), by - 96, ends[k][0], ends[k][1] + 4, seg(t, .64 + k * .03, .74 + k * .03), K.cyan, 1.8);
  c.restore();
  const rp = eio(seg(t, .44, .52)), ra = 1 - seg(t, .46, .52);
  vol(c, lerp(-120, cx(0), eout(seg(t, .05, .16))), by, 117, 172, 'Leo', { fs: 34, lift: rp * 120, alpha: ra });
  const flash = t > .32 && t < .44;
  vol(c, lerp(1720, cx(1) + 50, eout(seg(t, .2, .32))), by, 250, 172, 'Maximilian', { fs: 30, lift: rp * 120, alpha: ra, glow: flash ? K.amber : null });
  osd(c, 'every slot, same size', win(t, .14, .5)); osd(c, 'stores tickets, not names', win(t, .66, 1.01));
}
function sGrid(c: Ctx, t: number) {
  const R = 4, C = 6, G = { x0: 476, y0: 150, p: 108, s: 100 }, SP = { x0: 104, p: 58, s: 52, by: 640 };
  const pa = 1 - seg(t, .16, .24);
  if (pa > 0) {
    c.save(); c.globalAlpha = pa; pixels(c, 1, 24, 13.5); c.restore();
    const ha = seg(t, .04, .1) * pa; if (ha > 0) { c.save(); c.globalAlpha = ha; c.strokeStyle = K.cyan; c.lineWidth = 3; c.strokeRect(697, 697, 206, 139); c.restore(); }
  }
  const gp = eio(seg(t, .12, .26)), ga = seg(t, .12, .16);
  for (let r = 0; r < R; r++) for (let q = 0; q < C; q++) {
    const idx = r * C + q;
    let x = lerp(700 + q * BASE + BASE / 2, G.x0 + q * G.p + G.s / 2, gp), by = lerp(700 + (r + 1) * BASE, G.y0 + r * G.p + G.s, gp), s = lerp(BASE - 2, G.s, gp);
    const sp = eio(seg(t, .3 + r * .05, .42 + r * .05));
    x = lerp(x, SP.x0 + idx * SP.p + SP.s / 2, sp); by = lerp(by, SP.by, sp); s = lerp(s, SP.s, sp);
    vol(c, x, by, s, s, String(LUM[21 + r][21 + q]), { alpha: ga, glow: idx === 15 && t >= .78 ? K.cyan : null });
  }
  const la = win(t, .2, .32, .03);
  if (la > 0) {
    c.save(); c.globalAlpha = la; c.font = F.m(18); c.fillStyle = K.muted; c.textBaseline = 'middle';
    c.textAlign = 'right'; for (let r = 0; r < R; r++) c.fillText(`row ${r}`, G.x0 - 20, G.y0 + r * G.p + G.s / 2);
    c.textAlign = 'center'; for (let q = 0; q < C; q++) c.fillText(`col ${q}`, G.x0 + q * G.p + G.s / 2, G.y0 - 22); c.restore();
  }
  const ba = seg(t, .5, .56);
  if (ba > 0) {
    c.save(); c.globalAlpha = ba; c.strokeStyle = K.ghost; c.lineWidth = 2;
    for (let r = 0; r < R; r++) { const x0 = SP.x0 + r * C * SP.p, x1 = x0 + C * SP.p - 6; c.beginPath(); c.moveTo(x0, 652); c.lineTo(x0, 660); c.lineTo(x1, 660); c.lineTo(x1, 652); c.stroke(); }
    c.restore();
    for (let r = 0; r < R; r++) lab(c, `row ${r}`, SP.x0 + r * C * SP.p + C * SP.p / 2 - 3, 684, ba, K.muted, 14);
  }
  chip(c, 'row 2, col 3', 800, 160, seg(t, .58, .62));
  const sk = win(t, .62, .82, .03);
  if (sk > 0) {
    c.save(); c.globalAlpha = sk * .8; c.strokeStyle = K.cyan; c.lineWidth = 2; c.setLineDash([8, 6]); rr(c, SP.x0 - 6, SP.by - SP.s - 8, 12 * SP.p, SP.s + 16, 8); c.stroke(); c.restore();
    lab(c, '2 rows × 6', SP.x0 + 6 * SP.p - 3, SP.by - SP.s - 30, sk, K.cyan, 16);
  }
  const s3 = win(t, .68, .82, .03);
  if (s3 > 0) {
    c.save(); c.globalAlpha = s3 * .8; c.strokeStyle = K.cyan; c.lineWidth = 2; c.setLineDash([8, 6]); rr(c, SP.x0 + 12 * SP.p - 6, SP.by - SP.s - 8, 3 * SP.p, SP.s + 16, 8); c.stroke(); c.restore();
    lab(c, '+ 3', SP.x0 + 13.5 * SP.p - 3, SP.by - SP.s - 30, s3, K.cyan, 16);
  }
  arc(c, SP.x0, SP.by - SP.s - 10, SP.x0 + 15 * SP.p + SP.s / 2, SP.by - SP.s - 10, 300, seg(t, .72, .78), K.cyan);
  formula(c, [['2 × 6', K.ink, seg(t, .62, .66)], [' + 3', K.ink, seg(t, .68, .72)], [' = 15', K.cyan, seg(t, .76, .8)]], 300, 60);
  osd(c, 'a grid is rows and columns', win(t, .06, .28)); osd(c, 'stored as one long row', win(t, .44, .6)); osd(c, 'row × width + column', win(t, .84, 1.01));
}
function sTrade(c: Ctx, t: number, sec: number) {
  const lt = (sec % 3.2) / 3.2, X = [245, 615, 985, 1355];
  X.forEach(x => { c.save(); c.strokeStyle = 'rgba(140,147,156,.22)'; c.lineWidth = 1.5; rr(c, x - 170, 300, 340, 300, 14); c.stroke(); c.restore(); });
  {
    const x0 = X[0] - 145;
    for (let i = 0; i < 5; i++) vol(c, x0 + i * 58 + 25, 500, 50, 50, null, i === 3 && lt > .4 && lt < .9 ? { glow: K.cyan } : {});
    c.save(); c.globalAlpha = 1 - seg(lt, .85, .95); arc(c, x0, 440, x0 + 3 * 58 + 25, 440, 140, seg(lt, .12, .4), K.cyan, 2.5); c.restore();
  }
  {
    const x0 = X[1] - 145, p = seg(lt, .1, .45) - seg(lt, .6, .9);
    for (let i = 0; i < 5; i++) { const mv = i >= 2; vol(c, x0 + i * 58 + 25 + (mv ? 58 * eio(clamp(p)) : 0), 500, 50, 50, null, mv && p > 0 && p < 1 ? { glow: K.amber } : {}); }
  }
  {
    const xt = X[2] - 66, xb = X[2] - 132;
    for (let i = 0; i < 3; i++) vol(c, xt + i * 44 + 18, 420, 36, 36, null, { alpha: 1 - .6 * seg(lt, .6, .7) });
    for (let i = 0; i < 6; i++) { const done = i < 3 && seg(lt, .1 + i * .15, .35 + i * .15) >= 1 && lt < .9; vol(c, xb + i * 44 + 18, 530, 36, 36, null, done ? { glow: K.cyan } : {}); }
    for (let i = 0; i < 3; i++) { const p = seg(lt, .1 + i * .15, .35 + i * .15); if (p > 0 && p < 1) dot(c, lerp(xt + i * 44 + 18, xb + i * 44 + 18, eio(p)), lerp(402, 512, eio(p)), 7, K.amber); }
  }
  {
    const x0 = X[3] - 145, k = Math.floor((lt - .1) / .14);
    for (let i = 0; i < 5; i++) { const o: VolOpts = {}; if (lt >= .1 && k > i && i < 4) o.alpha = .4; if (i === 4 && lt >= .7 && lt < .95) o.glow = K.cyan; vol(c, x0 + i * 58 + 25, 500, 50, 50, null, o); }
    if (lt >= .1 && lt < .7) dot(c, x0 + Math.min(4, k) * 58 + 25, 428, 7, K.amber);
  }
  ['direct jump', 'shift to insert', 'copy to grow', 'scan to find'].forEach((s, k) => lab(c, s, X[k], 570, 1, K.muted, 15));
  const ph: [string, string, number][] = [['fast to read', K.cyan, seg(t, .05, .12)], ['costly to reshape', K.amber, seg(t, .2, .27)], ['slow to search', K.amber, seg(t, .36, .43)]];
  c.save(); c.font = F.d(44, 700); c.textBaseline = 'alphabetic'; c.textAlign = 'left';
  const sep = '   ·   ', sw = c.measureText(sep).width, ws = ph.map(p => c.measureText(p[0]).width);
  let x = 800 - (ws.reduce((a, b) => a + b, 0) + 2 * sw) / 2;
  ph.forEach((p, k) => { c.globalAlpha = p[2]; c.fillStyle = p[1]; c.fillText(p[0], x, 210); x += ws[k]; if (k < 2) { c.globalAlpha = ph[k + 1][2]; c.fillStyle = K.ghost; c.fillText(sep, x, 210); x += sw; } });
  c.restore();
}
function sEvery(c: Ctx, t: number) {
  const B = seg(t, .02, .08) * (1 - seg(t, .86, .9));
  if (B > 0) { c.save(); c.globalAlpha = B * .35; c.strokeStyle = K.ghost; c.setLineDash([6, 6]); c.lineWidth = 1.5; for (let i = 0; i < 6; i++) { rr(c, cx6(i) - 69, 382, 138, 138, 8); c.stroke(); } c.restore(); }
  const fa = win(t, .05, .36, .04);
  if (fa > 0) {
    c.save(); c.globalAlpha = fa; c.fillStyle = '#0B0C0E'; c.fillRect(335, 360, 930, 170);
    c.fillStyle = '#2A2E34'; for (let x = 345; x < 1255; x += 26) { c.fillRect(x, 368, 12, 9); c.fillRect(x, 513, 12, 9); }
    for (let i = 0; i < 6; i++) {
      const fx = cx6(i) - 66, fy = 392; c.save(); rr(c, fx, fy, 132, 106, 4); c.clip();
      const g = c.createLinearGradient(0, fy, 0, fy + 106); g.addColorStop(0, '#8D96A0'); g.addColorStop(1, '#56606A'); c.fillStyle = g; c.fillRect(fx, fy, 132, 106);
      c.fillStyle = '#E8EBEE'; c.beginPath(); c.arc(fx + 22 + i * 17, fy + 30, 11, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#2C3238'; c.beginPath(); c.ellipse(fx + 66, fy + 120, 110, 52, 0, 0, Math.PI * 2); c.fill(); c.restore();
    }
    c.restore(); lab(c, 'video frames', 800, 300, fa, K.muted, 20);
  }
  const ba = win(t, .36, .62, .04);
  if (ba > 0) {
    c.save(); c.globalAlpha = ba;
    [8, 11, 6, 12, 9, 10].forEach((v, i) => {
      const h = v * 24 * eout(seg(t, .36, .44)); rr(c, cx6(i) - 40, 560 - h, 80, h, 6); c.fillStyle = '#8AA0B5'; c.fill();
      c.fillStyle = K.ink; c.font = F.m(20); c.textAlign = 'center'; c.fillText(`${v}k`, cx6(i), 548 - h);
    });
    c.fillStyle = K.div; c.fillRect(340, 560, 920, 2); c.restore(); lab(c, 'steps per day', 800, 230, ba, K.muted, 20);
  }
  const la = win(t, .62, .86, .04);
  if (la > 0) {
    const tv = [14, 17, 16, 21, 19, 23], py = (v: number) => 560 - (v - 10) * 22, p = seg(t, .62, .7);
    c.save(); c.globalAlpha = la; c.fillStyle = K.div; c.fillRect(340, 560, 920, 2);
    c.strokeStyle = '#D0D5DB'; c.lineWidth = 3; c.beginPath(); tv.forEach((v, i) => { const x = cx6(i), y = lerp(560, py(v), p); if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.stroke();
    tv.forEach((v, i) => { const y = lerp(560, py(v), p); c.fillStyle = K.ink; c.beginPath(); c.arc(cx6(i), y, 8, 0, Math.PI * 2); c.fill(); c.font = F.m(20); c.textAlign = 'center'; c.fillText(`${v}°`, cx6(i), y - 24); });
    c.restore(); lab(c, 'temperatures', 800, 230, la, K.muted, 20);
  }
  const ca = seg(t, .88, .96);
  if (ca > 0) { shelf(c, { ...S6, alpha: ca }); for (let i = 0; i < 6; i++) vol(c, cx6(i), 560, 117, 224, String(V[i]), { alpha: ca }); }
  osd(c, 'arrays are everywhere', win(t, .1, 1.01));
}
function sNext(c: Ctx, t: number, sec: number) {
  shelf(c, { ...S6, alpha: 1 - seg(t, .1, .4) });
  const TG = [[250, 330], [560, 640], [830, 300], [1080, 610], [1310, 330], [1450, 660]], pos: { x: number; by: number; w: number; h: number }[] = [];
  for (let i = 0; i < 6; i++) {
    const p = eio(seg(t, .08 + i * .05, .42 + i * .05)), sc = lerp(1, .68, p), w = 117 * sc, h = 224 * sc;
    pos.push({ x: lerp(cx6(i), TG[i][0], p), by: lerp(560, TG[i][1], p) + Math.sin(sec * 1.1 + i) * 4 * p, w, h });
  }
  for (let i = 0; i < 5; i++) { const a = pos[i], b = pos[i + 1]; line(c, a.x + a.w / 2 + 10, a.by - a.h / 2, b.x - b.w / 2 - 12, b.by - b.h / 2, seg(t, .5 + i * .05, .6 + i * .05), K.cyan, 2.5, true); }
  pos.forEach((q, i) => vol(c, q.x, q.by, q.w, q.h, String(V[i])));
  osd(c, 'next: linked lists', win(t, .68, 1.01));
}

const SCENES: Record<string, (c: Ctx, t: number, sec: number) => void> = {
  'cold-open': sCold, 'bookshelf': sShelf, 'direct-access': sAccess, 'inside-memory': sMemory, 'count-from-0': sZero,
  'one-trip': sTrip, 'zoom-out': sZoom, 'fixed-size': sFixed, 'past-the-end': sPast, 'bigger-shelf': sBigger,
  'insert': sInsert, 'at-scale': sScale, 'room-to-grow': sGrow, 'remove': sRemove, 'search': sSearch,
  'references': sRefs, 'grids': sGrid, 'trade-off': sTrade, 'everywhere': sEvery, 'whats-next': sNext,
};

/** Draw scene `id` at t (a fraction of the scene) and `sec` seconds into it. False when it has no drawing. */
export function draw(c: Ctx, id: string, t: number, sec: number): boolean {
  const scene = SCENES[id];
  if (!scene) return false;
  scene(c, t, sec);
  return true;
}
