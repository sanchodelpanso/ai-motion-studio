// Shared drawings of "I Took an AI Apart" that are not the machine (parts.js): the space of meaning, the map, lists of
// numbers, dials, chips anywhere, wires, panels, chat bubbles, closed boxes, landmarks. ONE owner: scenes only say what
// state each is in. Colour roles as in parts.js.
import { g, alpha, card, logo, C } from '../../ai-music/schematic/kit.js';
import { W, H, HOT, LINE, DIM, RED, EDGE, PANEL, INKD, INKD2, clamp, lerp, win, io, out, back, mix, text, tag, rr, glow, strip } from './parts.js';
export { alpha, card, logo, C };

export const fmt = n => Math.round(n).toLocaleString('en-US');
export const typed = (str, p) => str.slice(0, Math.ceil(str.length * clamp(p)));
export const hash = n => { let s = (n * 2654435761) >>> 0; s = (s ^ (s >>> 13)) * 1274126177 >>> 0; return ((s >>> 8) % 100000) / 100000; };
export const weight = n => { const v = (hash(n) - .5) * .09; return (v < 0 ? '\u2212' : ' ') + Math.abs(v).toFixed(4); };   // a plausible weight
export const PALE = '#A9B8D4', LIT = '#CFE8FF';
/** Draws fn scaled by k round (x, y), at a. */
export const scaled = (x, y, k, a, fn) => alpha(clamp(a), () => { g.translate(x, y); g.scale(k, k); g.translate(-x, -y); fn(); });
export const mixPt = (a, b, p) => [lerp(a[0], b[0], p), lerp(a[1], b[1], p)];

// ── boxes and words ──
export function panel(x, y, w, h, o = {}) { rr(x, y, w, h, o.r ?? 16); g.fillStyle = o.fill ?? PANEL; g.fill(); g.lineWidth = o.lw ?? 2; g.strokeStyle = o.hot ? HOT : o.edge ?? EDGE; if (o.hot) glow(HOT, 12, () => g.stroke()); else g.stroke(); }
/** A token anywhere, (x, y) its top left. o: { size, hot, dim (0..1 grey), a, pad } */
export function chip(x, y, w, h, str, o = {}) {
  const a = clamp(o.a ?? 1); if (a < .01) return; const size = o.size ?? h * .62, d = clamp(o.dim ?? 0);
  alpha(a, () => { rr(x, y, w, h, h * .17); g.fillStyle = o.hot ? HOT : mix('#1F3B72', '#141C2E', d); if (o.hot) glow(HOT, 14, () => g.fill()); else g.fill(); g.lineWidth = 2; g.strokeStyle = o.hot ? HOT : mix('#6F93D2', '#3A4A6C', d); g.stroke();
    text(str, x + w / 2, y + h / 2 + size * .355, { size, weight: 700, fam: 'mono', color: o.hot ? '#141821' : mix(INKD, '#6C7893', d), align: 'center', maxW: w - 10 }); });
}
/** A line through points, drawn to p. o: { a, color, lw, p, head, dash, dots: time (light running along it) } */
export function wire(pts, o = {}) {
  const a = clamp(o.a ?? 1), p = clamp(o.p ?? 1); if (a < .01 || p <= 0) return;
  const seg = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1])), tot = seg.reduce((x, y) => x + y, 0);
  const at = d => { let i = 0; while (i < seg.length - 1 && d > seg[i]) d -= seg[i++]; const f = seg[i] ? clamp(d / seg[i]) : 1; return [lerp(pts[i][0], pts[i + 1][0], f), lerp(pts[i][1], pts[i + 1][1], f), i]; };
  alpha(a, () => {
    g.strokeStyle = g.fillStyle = o.color ?? '#6FA8F5'; g.lineWidth = o.lw ?? 3; g.lineCap = 'round'; g.lineJoin = 'round'; if (o.dash) g.setLineDash(o.dash);
    const [ex, ey, k] = at(tot * p); const go = () => { g.beginPath(); g.moveTo(...pts[0]); for (let i = 1; i <= k; i++) g.lineTo(...pts[i]); g.lineTo(ex, ey); g.stroke(); };
    if (o.color === HOT) glow(HOT, 10, go); else go(); g.setLineDash([]);
    if (o.head) { const an = Math.atan2(ey - pts[k][1], ex - pts[k][0]), r = 8 + (o.lw ?? 3) * 2; g.beginPath(); g.moveTo(ex + 2 * Math.cos(an), ey + 2 * Math.sin(an)); g.lineTo(ex - r * Math.cos(an - .45), ey - r * Math.sin(an - .45)); g.lineTo(ex - r * Math.cos(an + .45), ey - r * Math.sin(an + .45)); g.closePath(); g.fill(); }
    if (o.dots != null && p > .98) glow(LIT, 10, () => { g.fillStyle = '#EAF4FF'; for (let n = 0; n < 3; n++) { const [x, y] = at(tot * ((o.dots * .5 + n / 3) % 1)); g.beginPath(); g.arc(x, y, (o.lw ?? 3) + 2.5, 0, Math.PI * 2); g.fill(); } });
  });
}
/** A chat bubble: who = 'you' (light, tail right) or 'ai' (blue, tail left). lines: strings, already typed. */
export function bubble(x, y, w, h, lines, o = {}) {
  const you = o.who === 'you', size = o.size ?? 34;
  alpha(o.a ?? 1, () => {
    rr(x, y, w, h, 26); g.fillStyle = you ? '#2A3346' : '#1F3B72'; g.fill(); g.lineWidth = 2; g.strokeStyle = you ? '#56637F' : '#6F93D2'; g.stroke();
    g.beginPath(); if (you) { g.moveTo(x + w - 44, y + h - 2); g.lineTo(x + w - 14, y + h + 22); g.lineTo(x + w - 20, y + h - 14); } else { g.moveTo(x + 44, y + h - 2); g.lineTo(x + 14, y + h + 22); g.lineTo(x + 20, y + h - 14); } g.closePath(); g.fillStyle = you ? '#2A3346' : '#1F3B72'; g.fill();
    lines.forEach((l, i) => text(l, x + 28, y + 22 + size * (1 + i * 1.34), { size, weight: 600, color: INKD }));
  });
}
/** A logo on a white tile. */
export function logoTile(key, cx, cy, w, h, lh, a = 1) { alpha(a, () => { card(cx - w / 2, cy - h / 2, w, h, { r: h * .18 }); logo(key, cx, cy, lh, { w: w - 26 }); }); }

// ── numbers ──
/** A tall column of numbers. (x, y) top left. o: { size, row, scroll: rows, a, bright, seed, hot, fold: 0..1 squeezed flat } */
export function numbers(x, y, w, h, o = {}) {
  const a = clamp(o.a ?? 1); if (a < .01 || h < 4) return; const size = o.size ?? 26, row = o.row ?? size * 1.32, sc = o.scroll ?? 0, r0 = Math.floor(sc), rows = Math.ceil(h / row) + 1;
  alpha(a, () => {
    rr(x, y, w, h, 10); g.fillStyle = '#0B1222'; g.fill(); g.lineWidth = o.hot ? 3 : 1.8; g.strokeStyle = o.hot ? HOT : o.bright ? LIT : '#2B3A5C'; if (o.hot) glow(HOT, 12, () => g.stroke()); else g.stroke();
    g.beginPath(); g.rect(x, y + 3, w, h - 6); g.clip();
    for (let r = 0; r < rows; r++) { const yy = y + (r - (sc - r0)) * row + size * 1.12; g.globalAlpha = a * clamp((y + h - yy) / (row * 1.6) + .12); text(weight((o.seed ?? 0) * 97 + (r + r0) * 13 + 5), x + w / 2, yy, { size, weight: 500, fam: 'mono', color: o.bright || o.hot ? '#EAF4FF' : '#7FA8E6', align: 'center' }); }
  });
}
/** One number as a dial: its hand is where it is set. o: { a, hot, lit: 0..1, r } */
export function dial(x, y, r, ang, o = {}) {
  const l = clamp(o.lit ?? 0); g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = o.hot ? HOT : mix('#142240', '#2C56A6', l); g.fill(); g.lineWidth = Math.max(1.4, r * .07); g.strokeStyle = o.hot ? HOT : mix('#4A74BC', '#BFE0FF', l); g.stroke();
  g.strokeStyle = o.hot ? '#141821' : mix('#8DB8F5', '#FFFFFF', l); g.lineWidth = Math.max(2, r * .15); g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(ang) * r * .72, y - Math.cos(ang) * r * .72); g.stroke();
}
export const dialAng = n => (hash(n * 7 + 3) - .5) * 4.4;   // where dial n is set
/** A field of dials. o: { x, y (first centre), cols, rows, pitch, r, a(c, r) = 1, ang(n), lit(c, r), hot(c, r) } */
export function dialField(o) {
  const ga = g.globalAlpha;
  for (let r = 0; r < o.rows; r++) for (let c = 0; c < o.cols; c++) { const n = r * o.cols + c, a = clamp(o.a ? o.a(c, r) : 1); if (a < .02) continue; g.globalAlpha = ga * a; dial(o.x + c * o.pitch, o.y + r * o.pitch, o.r, o.ang ? o.ang(n) : dialAng(n), { lit: o.lit ? o.lit(c, r) : 0, hot: o.hot ? o.hot(c, r) : false }); }
  g.globalAlpha = ga;
}

// ── the space: every token a point ──
/** Where words sit in the space (its own px, the frame's centre at 960, 540). France → Paris and Italy → beside Rome are one arrow. */
export const PT = {
  Paris: [1370, 330], London: [1225, 225], Rome: [1572, 390], Berlin: [1440, 165], Madrid: [1640, 245], France: [1310, 610], Italy: [1492, 684], Germany: [1190, 520],
  tower: [400, 760], castle: [262, 690], bridge: [520, 880], church: [300, 872], 'Eiffel Tower': [850, 440], 'Big Ben': [740, 320], Colosseum: [985, 300],
  run: [300, 250], walk: [205, 340], jump: [405, 330], bread: [990, 860], apple: [1130, 930], cheese: [1090, 800],
};
export const ARROW = [PT.Paris[0] - PT.France[0], PT.Paris[1] - PT.France[1]];
/** The way "Tower" is moved, from any tower to the one in Paris: u = 0..1. */
export const PATH = [PT.tower, [500, 716], [585, 636], [700, 590], [770, 500], PT['Eiffel Tower']];
export const along = (pts, u) => { const f = clamp(u) * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)); return mixPt(pts[i], pts[i + 1], f - i); };
const HUB = [[1400, 330], [1400, 610], [380, 800], [850, 370], [300, 310], [1070, 870]];
const CLOUD = Array.from({ length: 760 }, (_, n) => { const a = hash(n + 1), b = hash(n + 5001), c = hash(n + 9001);
  if (n % 5 < 2) { const h = HUB[n % 6], r = 30 + 210 * b; return [h[0] + r * Math.cos(a * 6.283), h[1] + r * .8 * Math.sin(a * 6.283), 1.8 + 2 * c, c]; }
  return [-500 + 2920 * a, -320 + 1720 * b, 1.6 + 1.9 * c, c]; });
/** The cloud of all tokens. o: { a, from: 0..1 how far the points have come out of `origin`, rays: 0..1, origin } */
export function space(o = {}) {
  const a = clamp(o.a ?? 1), f = clamp(o.from ?? 1), [ox, oy] = o.origin ?? [960, 540]; if (a < .01) return;
  alpha(a, () => {
    const rays = clamp(o.rays ?? 0);
    if (rays > .01) { g.lineWidth = 1.3; const n = 180; for (let i = 0; i < n; i++) { const an = i / n * Math.PI * 2, near = Math.min(...[0, .25, .5, .75, 1].map(q => Math.abs(i / n - q))) / .125, p = clamp(rays * 1.8 - near * .8); if (p <= 0) continue; g.strokeStyle = `rgba(111,162,240,${(.32 * p * (i % 5 ? .55 : 1)).toFixed(3)})`; g.beginPath(); g.moveTo(ox, oy); g.lineTo(ox + Math.cos(an) * 1700 * p, oy + Math.sin(an) * 1700 * p); g.stroke(); } }
    for (const [x, y, r, c] of CLOUD) { g.globalAlpha = a * f * (.35 + .5 * c); g.fillStyle = mix('#3F66A8', '#8FC0FF', c); g.beginPath(); g.arc(lerp(ox, x, f), lerp(oy, y, f), r, 0, Math.PI * 2); g.fill(); }
  });
}
/** A named point. o: { a, hot, r, side: 'r' | 'l' | 't' | 'b', size, dim } */
export function pt(name, o = {}) {
  const a = clamp(o.a ?? 1); if (a < .01) return; const [x, y] = o.at ?? PT[name], r = o.r ?? 10, size = o.size ?? 36, sd = o.side ?? 'r';
  alpha(a, () => { const go = () => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = o.hot ? HOT : mix(LIT, '#5E77A8', o.dim ?? 0); g.fill(); }; glow(o.hot ? HOT : '#5BA8FF', 14, go);
    if (o.label !== false) text(o.label ?? name, sd === 'r' ? x + r + 14 : sd === 'l' ? x - r - 14 : x, sd === 't' ? y - r - 14 : sd === 'b' ? y + r + size : y + size * .35, { size, weight: 700, color: o.hot ? HOT : mix(INKD, '#8794B0', o.dim ?? 0), align: sd === 'r' ? 'left' : sd === 'l' ? 'right' : 'center' }); });
}
/** The token being explained, in the space: a yellow point with its chip over it, and the way it has come. */
export function mover(p, str, o = {}) {
  const a = clamp(o.a ?? 1); if (a < .01) return; const [x, y] = p, w = o.w ?? 118, h = o.h ?? 52;
  if (o.trail) wire(o.trail, { a: a * .9, color: '#8FC0FF', lw: 3, dash: [2, 11] });
  alpha(a, () => { glow(HOT, 18, () => { g.beginPath(); g.arc(x, y, o.r ?? 14, 0, Math.PI * 2); g.fillStyle = HOT; g.fill(); }); if (str) chip(x - w / 2 + (o.dx ?? 0), y - 34 - h + (o.dy ?? 0), w, h, str, { size: h * .62 }); });
}
/** A soft ring round a neighbourhood. */
export function hood(cx, cy, rx, ry, a) { alpha(a, () => { g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.fillStyle = 'rgba(91,168,255,.09)'; g.fill(); g.lineWidth = 2.4; g.strokeStyle = 'rgba(143,192,255,.7)'; g.stroke(); }); }

// ── the map ──
let MAP = [];
export async function loadMap(url) { const r = await fetch(url, { cache: 'no-store' }); if (!r.ok || !(r.headers.get('content-type') || '').includes('json')) throw new Error(`europe.json: ${r.status}`); MAP = await r.json(); }
/** lon, lat → px. m: { x, y: where 0° E, 45° N stands, s: px a degree of latitude } */
export const geo = (m, lon, lat) => [m.x + lon * m.s * .68, m.y - (lat - 45) * m.s];
export const CITY = { Paris: [2.4, 48.9], London: [-.1, 51.5], Rome: [12.5, 41.9] };
/** Western Europe's coast, clipped to a box [x, y, w, h]. */
export function europe(m, box, a = 1) {
  alpha(a, () => { g.beginPath(); g.roundRect(...box, 18); g.clip(); g.strokeStyle = 'rgba(111,162,240,.2)'; g.lineWidth = 1.4; g.beginPath();
    for (let lo = -15; lo <= 30; lo += 5) { const [x] = geo(m, lo, 45); g.moveTo(x, box[1]); g.lineTo(x, box[1] + box[3]); } for (let la = 30; la <= 65; la += 5) { const [, y] = geo(m, 0, la); g.moveTo(box[0], y); g.lineTo(box[0] + box[2], y); } g.stroke();
    g.beginPath(); for (const l of MAP) l.forEach(([lo, la], i) => { const [x, y] = geo(m, lo, la); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.fillStyle = 'rgba(63,102,168,.34)'; g.fill('evenodd'); g.strokeStyle = '#6FA2F0'; g.lineWidth = 2.6; g.lineJoin = 'round'; g.stroke(); });
}

// ── things a tower can be, in line ──
const LK = { color: '#CFE0FF', fill: 'rgba(63,102,168,.35)' };
/** kind: 'eiffel' | 'pisa' | 'pc'. (cx, base) = the middle of its foot; h = its height. */
export function landmark(kind, cx, base, h, o = {}) {
  alpha(o.a ?? 1, () => {
    g.strokeStyle = o.color ?? LK.color; g.fillStyle = LK.fill; g.lineWidth = o.lw ?? Math.max(3, h / 110); g.lineJoin = 'round'; g.lineCap = 'round';
    const L = pts => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(cx + x * h, base - y * h) : g.moveTo(cx + x * h, base - y * h)); };
    if (kind === 'eiffel') {
      const wAt = y => y < .2 ? lerp(.205, .125, y / .2) : y < .4 ? lerp(.115, .062, (y - .2) / .2) : lerp(.055, .012, ((y - .4) / .5) ** .7), side = s => Array.from({ length: 19 }, (_, i) => [s * wAt(i / 20), i / 20]);
      g.beginPath(); side(-1).forEach(([x, y], i) => i ? g.lineTo(cx + x * h, base - y * h) : g.moveTo(cx + x * h, base - y * h)); side(1).reverse().forEach(([x, y]) => g.lineTo(cx + x * h, base - y * h)); g.closePath(); g.fill(); g.stroke();
      g.save(); g.globalCompositeOperation = 'source-over'; g.beginPath(); g.ellipse(cx, base, .115 * h, .13 * h, 0, Math.PI, 0); g.fillStyle = '#111828'; g.fill(); g.stroke(); g.restore();
      for (const [y, w] of [[.2, .15], [.4, .085], [.9, .024]]) { rr(cx - w * h, base - (y + .012) * h, 2 * w * h, .024 * h, 3); g.fillStyle = '#1F3B72'; g.fill(); g.stroke(); }
      g.lineWidth *= .6; for (let i = 0; i < 9; i++) { const y0 = .225 + i * .072 - (i > 2 ? 0 : .01), y1 = Math.min(.89, y0 + .07); L([[-wAt(y0), y0], [wAt(y1), y1]]); g.stroke(); L([[wAt(y0), y0], [-wAt(y1), y1]]); g.stroke(); }
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const y0 = .01 + i * .06, y1 = y0 + .06, inn = y => Math.max(.0, .115 * Math.sqrt(Math.max(0, 1 - (y / .13) ** 2))); L([[s * wAt(y0), y0], [s * inn(y1), y1]]); g.stroke(); L([[s * inn(y0), y0], [s * wAt(y1), y1]]); g.stroke(); }
      g.lineWidth /= .6; L([[0, .91], [0, 1]]); g.stroke();
    } else if (kind === 'pisa') {
      g.save(); g.translate(cx, base); g.rotate(.085); g.translate(-cx, -base);
      const n = 8, lv = .86 / n; for (let i = 0; i < n; i++) { const w = i === 7 ? .1 : .135, y = i * lv; rr(cx - w * h, base - (y + lv) * h, 2 * w * h, lv * h, 2); g.fillStyle = LK.fill; g.fill(); g.stroke(); g.lineWidth *= .55; for (let k = -3; k <= 3; k++) { const x = k / 3.6 * w; g.beginPath(); g.moveTo(cx + x * h, base - y * h - lv * h * .1); g.lineTo(cx + x * h, base - y * h - lv * h * .55); g.stroke(); } g.lineWidth /= .55; rr(cx - (w + .012) * h, base - (y + lv + .008) * h, 2 * (w + .012) * h, .016 * h, 2); g.fillStyle = '#1F3B72'; g.fill(); g.stroke(); }
      g.restore(); g.beginPath(); g.moveTo(cx - .24 * h, base); g.lineTo(cx + .24 * h, base); g.stroke();
    } else {
      const w = .24 * h, H2 = .86 * h; rr(cx - w, base - H2, 2 * w, H2, .02 * h); g.fill(); g.stroke();
      for (const y of [.76, .67]) { rr(cx - w * .78, base - y * h, w * 1.56, .06 * h, 4); g.stroke(); } g.beginPath(); g.arc(cx, base - .52 * h, .045 * h, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.moveTo(cx, base - .555 * h); g.lineTo(cx, base - .515 * h); g.stroke();
      for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(cx - w * .7, base - (.08 + i * .05) * h); g.lineTo(cx + w * .7, base - (.08 + i * .05) * h); g.stroke(); }
    }
  });
}

// ── a machine you cannot see into, and one you can ──
/** A small machine. open: 0 = its cover is on … 1 = its layers show; ghost: 0..1 the layers dashed through the cover; p: a pulse 0..1 up its layers. */
export function smallBox(x, y, w, h, o = {}) {
  const op = clamp(o.open ?? 0), gh = clamp(o.ghost ?? 0), n = 12, ph = (h - 24) / n, p = o.p ?? -1;
  panel(x, y, w, h, { r: 14, hot: o.hot });
  const lay = a => { for (let i = 0; i < n; i++) { const yy = y + h - 12 - (i + 1) * ph, on = p > 0 && p < 1.1 && Math.abs(p * n - i - .5) < .9; g.globalAlpha *= 1; alpha(a, () => { rr(x + 14, yy + 1.5, w - 28, ph / 2 - 2, 2.5); g.fillStyle = on ? HOT : '#4F7FC8'; g.fill(); rr(x + 14, yy + ph / 2 + .5, w - 28, ph / 2 - 2, 2.5); g.fillStyle = on ? HOT : '#345C9E'; g.fill(); }); } };
  if (op > .01) lay(1);
  if (op < .99) { const cw = (w - 16) / 2 * (1 - op); alpha(1, () => { g.beginPath(); g.rect(x + 6, y + 6, w - 12, h - 12); g.clip(); for (const s of [0, 1]) { const cx = s ? x + w - 8 - cw : x + 8; rr(cx, y + 8, cw, h - 16, 8); g.fillStyle = '#1A2338'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#3B4D74'; g.stroke(); } });
    if (gh > .01) alpha(gh, () => { g.setLineDash([9, 7]); g.lineWidth = 2; g.strokeStyle = '#6FA2F0'; for (let i = 0; i < 6; i++) { rr(x + 22, y + h - 20 - (i + 1) * (h - 40) / 6 + 5, w - 44, (h - 40) / 6 - 10, 5); g.stroke(); } g.setLineDash([]); }); }
}
/** The big machine's cover: two halves that meet over the casing. shut: 0 open … 1 shut. (x, y, w, h) = the casing. */
export function cover(x, y, w, h, shut, o = {}) {
  const s = clamp(shut); if (s < .01) return; const cw = (w - 12) / 2 * s;
  alpha(1, () => { g.beginPath(); g.roundRect(x + 4, y + 4, w - 8, h - 8, 15); g.clip();
    for (const r of [0, 1]) { const cx = r ? x + w - 6 - cw : x + 6; g.beginPath(); g.rect(cx, y + 5, cw, h - 10); g.fillStyle = '#1D2B4D'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#5B7DB8'; g.stroke(); if (o.plain) continue; const ex = r ? cx + 14 : cx + cw - 14; g.beginPath(); g.moveTo(ex, y + h * .36); g.lineTo(ex, y + h * .64); g.lineWidth = 5; g.lineCap = 'round'; g.strokeStyle = '#56709F'; g.stroke(); } });
  // something runs up behind it: a band of light through the cover
  if (o.glow > .01) alpha(o.glow * s, () => { const yy = y + h - 10 - (h - 20) * (o.up ?? 1), gr = g.createLinearGradient(0, yy - 90, 0, yy + 90); gr.addColorStop(0, 'rgba(143,192,255,0)'); gr.addColorStop(.5, 'rgba(207,232,255,.55)'); gr.addColorStop(1, 'rgba(143,192,255,0)'); g.beginPath(); g.rect(x + 8, y + 8, w - 16, h - 16); g.clip(); g.fillStyle = gr; g.fillRect(x + 8, yy - 90, w - 16, 180); });
  if (o.seam) alpha(o.glow * s, () => glow(HOT, 22, () => { g.strokeStyle = HOT; g.lineWidth = 4; g.beginPath(); g.moveTo(x + w / 2, y + h - 16 - (h - 32) * (o.up ?? 1)); g.lineTo(x + w / 2, y + h - 16); g.stroke(); }));
}
/** A search through a file. */
export function search(x, y, w, h, str, o = {}) {
  alpha(o.a ?? 1, () => { rr(x, y, w, h, 20); g.fillStyle = '#0B101C'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#5B7DB8'; g.stroke(); const cy = y + h / 2, s = h * .52;
    g.strokeStyle = INKD2; g.lineWidth = 4.5; g.lineCap = 'round'; g.beginPath(); g.arc(x + 52, cy - 3, 16, 0, Math.PI * 2); g.moveTo(x + 64, cy + 9); g.lineTo(x + 78, cy + 23); g.stroke();
    text(str, x + 104, cy + s * .36, { size: s, weight: 700, fam: 'mono', color: INKD }); });
}
/** A cross where something is stopped. */
export function cross(x, y, r = 14, a = 1) { alpha(a, () => { g.strokeStyle = RED; g.lineWidth = r * .45; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - r, y - r); g.lineTo(x + r, y + r); g.moveTo(x + r, y - r); g.lineTo(x - r, y + r); g.stroke(); }); }
