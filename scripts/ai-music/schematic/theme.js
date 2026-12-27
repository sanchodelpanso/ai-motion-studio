// Light versions of the schematic stage, for choosing one (2026-12-23). index.html?theme=lab | print | daylight | score | dawn
// (or the page light-<name>.html, a copy of index.html: the board's stage takes are pages, and the export takes no query)
// Without ?theme= this file does nothing and the film is exactly as it was.
//
// The scenes keep their own colours; a theme remaps each one by its ROLE as it is painted, on every canvas:
//   ground / panel   the navy field, its grid, the dark boxes          → light ground and panels
//   signal           the song and its machinery (blues, by lightness)  → th.ramp, from ground to ink
//   chips            the four token tones                              → th.chips
//   active           yellow, the one thing being pointed at            → th.active (fill, line, words)
//   flag             red, an error or the AI mark                      → th.flag
//   ink / card       words and white cards                             → th.ink, th.card
// A word painted on something it would vanish into takes ink or white, whichever reads (see `behind`).
// Light does not glow on paper, so shadows used as light go, and 'screen'/'lighter' become 'multiply'.
import { F } from './kit.js';

const W = 1920, H = 1080, TAU = Math.PI * 2;
const name = new URLSearchParams(location.search).get('theme') ?? /\/light-(\w+)\.html$/.exec(location.pathname)?.[1];

// ── colour ──
const lin = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; };
const hex = h => { h = h.slice(1); if (h.length < 6) h = [...h].map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
function parse(c) {
  if (typeof c !== 'string') return null;
  if (c[0] === '#') { const v = hex(c); return c.length === 9 ? [...v, parseInt(c.slice(7), 16) / 255] : [...v, 1]; }
  const m = c.match(/[\d.]+/g); return /^rgba?\(/.test(c) && m ? [+m[0], +m[1], +m[2], m[3] == null ? 1 : +m[3]] : c === 'white' ? [255, 255, 255, 1] : c === 'black' ? [0, 0, 0, 1] : null;
}
function lab([r, g, b]) {
  const R = lin(r), G = lin(g), B = lin(b);
  const l = Math.cbrt(.4122214708 * R + .5363325363 * G + .0514459929 * B), m = Math.cbrt(.2119034982 * R + .6806995451 * G + .1073969566 * B), s = Math.cbrt(.0883024619 * R + .2817188376 * G + .6299787005 * B);
  const L = .2104542553 * l + .793617785 * m - .0040720468 * s, a = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, bb = .0259040371 * l + .7827717662 * m - .808675766 * s;
  return { L, C: Math.hypot(a, bb), h: (Math.atan2(bb, a) * 180 / Math.PI + 360) % 360 };
}
const lum = ([r, g, b]) => .2126 * lin(r) + .7152 * lin(g) + .0722 * lin(b);
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const mixc = (a, b, p) => a.map((v, i) => v + (b[i] - v) * p);
const css = (c, a = 1) => `rgba(${c.slice(0, 3).map(Math.round).join(',')},${+a.toFixed(3)})`;
const along = (stops, L) => { if (L <= stops[0][0]) return stops[0][1]; for (let i = 1; i < stops.length; i++) if (L <= stops[i][0]) return mixc(stops[i - 1][1], stops[i][1], (L - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0])); return stops.at(-1)[1]; };
const rampOf = o => Object.entries(o).map(([L, c]) => [+L, hex(c)]).sort((a, b) => a[0] - b[0]);

// ── the light versions ──
const cvs = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const noise = (g, amt, seed = 7, size = 1) => { let s = seed; const r = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; for (let i = 0; i < W * H / 60; i++) { g.fillStyle = r() < .5 ? `rgba(0,0,0,${amt * r()})` : `rgba(255,255,255,${amt * 1.6 * r()})`; g.fillRect(r() * W, r() * H, size, size); } };
const THEMES = {
  // 1 · Lab sheet: the creator's own schematic references taken all the way: graph paper, blue pen, a yellow marker
  lab: {
    ink: '#101A33', card: '#FFFFFF', panel: '#FFFFFF', panelEdge: '#9FB0CF', tag: '#1B2A4E',
    ramp: { .23: '#F4F6FA', .31: '#D5DDEC', .43: '#A9B9D8', .58: '#5E86D6', .72: '#1F5BD8', .86: '#24437F', 1: '#101A33' },
    chips: ['#1C3F94', '#2F67DA', '#7FA8F2', '#C9DBFB'],
    active: { fill: '#FFD21F', line: '#FFD21F', edge: '#101A33', thin: '#DB9B00', words: '#101A33', marker: '#FFE14D' },
    flag: { fill: '#E5342B', line: '#E5342B', words: '#D3261E' },
    ground(g) {
      g.fillStyle = '#F4F6FA'; g.fillRect(0, 0, W, H);
      for (const [d, c, lw] of [[24, '#E6EBF4', 1], [120, '#D3DCEB', 1.4]]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); for (let x = d; x < W; x += d) { g.moveTo(x, 0); g.lineTo(x, H); } for (let y = d; y < H; y += d) { g.moveTo(0, y); g.lineTo(W, y); } g.stroke(); }
    },
    finish(g) { const v = g.createRadialGradient(W / 2, H / 2, H * .6, W / 2, H / 2, 1100); v.addColorStop(0, 'rgba(40,60,110,0)'); v.addColorStop(1, 'rgba(40,60,110,.07)'); g.fillStyle = v; g.fillRect(0, 0, W, H); },
  },
  // 2 · Print: a two-colour gig poster: flat ultramarine and one hot red on newsprint, halftone, inks a hair out of register
  print: {
    ink: '#16166B', card: '#FBFBF8', panel: '#E3E5E1', panelEdge: '#16166B', tag: '#16166B', bold: 1.35,
    ramp: { .23: '#ECEDE8', .31: '#D9DBDC', .43: '#B3B7DD', .58: '#6A6EE0', .72: '#2B2BD9', .86: '#1D1D94', 1: '#16166B' },
    chips: ['#16166B', '#2B2BD9', '#7D80EC', '#C3C5F6'],
    active: { fill: '#FFC400', line: '#FFC400', edge: '#16166B', thin: '#E09A00', words: '#16166B', marker: '#FFD54A' },
    flag: { fill: '#FF3B30', line: '#FF3B30', words: '#F02A20' },
    ground(g) { g.fillStyle = '#ECEDE8'; g.fillRect(0, 0, W, H); noise(g, .10, 11, 1.6); },
    halftone: { ink: '#2B2BD9', paper: '#ECEDE8', size: 8, angle: .26 },     // tints and gradients are printed as dots (see `tint`)
    // the second ink pass lands a hair off its place
    finish(g) { const o = (this.off ??= cvs(W, H)).getContext('2d'); o.__raw = true; o.globalCompositeOperation = 'copy'; o.drawImage(g.canvas, 0, 0); g.globalCompositeOperation = 'multiply'; g.globalAlpha = .16; g.drawImage(this.off, 3, 2); },
  },
  // 3 · Daylight: the same instruments with the lights on: a pale grey console, white panels with real shadows, graphite
  // signal, cobalt for what is active, signal red for the mark
  daylight: {
    ink: '#17191D', card: '#FFFFFF', panel: '#F9FAFB', panelEdge: '#C3C8CF', tag: '#2A2E35', lift: true,
    ramp: { .23: '#E4E7EA', .31: '#D3D7DC', .43: '#B3B9C1', .58: '#848B95', .72: '#4A515B', .86: '#2A2E35', 1: '#17191D' },
    chips: ['#23272E', '#59616C', '#9AA2AD', '#D0D5DB'],
    active: { fill: '#1A49FF', line: '#1A49FF', words: '#1A49FF' }, sun: '#17191D',
    flag: { fill: '#FF4B1F', line: '#FF4B1F', words: '#E63C12' },
    fonts: { sans: '"JB Mono", Menlo, monospace', only: s => s <= 34 },
    ground(g) {
      const l = g.createLinearGradient(0, 0, 0, H); l.addColorStop(0, '#F0F2F4'); l.addColorStop(1, '#E2E5E8'); g.fillStyle = l; g.fillRect(0, 0, W, H);
      g.fillStyle = 'rgba(23,25,29,.13)'; for (let y = 30; y < H; y += 60) for (let x = 30; x < W; x += 60) { g.beginPath(); g.arc(x, y, 1.7, 0, TAU); g.fill(); }
    },
    finish(g) { const v = g.createRadialGradient(W * .4, H * .2, 0, W * .4, H * .2, 1500); v.addColorStop(0, 'rgba(255,255,255,.16)'); v.addColorStop(1, 'rgba(30,40,55,.05)'); g.fillStyle = v; g.fillRect(0, 0, W, H); },
  },
  // 4 · Score: a conductor's marked-up score: black engraving on white, staves for a grid, blue pencil for what is
  // active and red pencil for the mark, big numbers set in the engraver's serif
  score: {
    ink: '#111111', card: '#FFFFFF', panel: 'rgba(252,252,251,.94)', panelEdge: '#111111', tag: '#111111',
    ramp: { .23: '#FAFAF8', .31: '#E2E2DF', .43: '#BEBEBA', .58: '#80807C', .72: '#2B2B2A', .86: '#1C1C1B', 1: '#111111' },
    chips: ['#111111', '#4A4A48', '#8D8D89', '#D2D2CE'],
    active: { fill: '#0E6BD6', line: '#0E6BD6', words: '#0E6BD6' }, sun: '#111111',
    flag: { fill: '#E02B20', line: '#E02B20', words: '#D42318' },
    fonts: { sans: '"Source Serif", Georgia, serif', only: () => true },
    ground(g) {
      g.fillStyle = '#FAFAF8'; g.fillRect(0, 0, W, H); g.strokeStyle = '#DCDCD7'; g.lineWidth = 1.5; g.beginPath();
      for (let y = 66; y < H; y += 212) { for (let k = 0; k < 5; k++) { g.moveTo(0, y + k * 23); g.lineTo(W, y + k * 23); } for (let x = 480; x < W; x += 480) { g.moveTo(x, y); g.lineTo(x, y + 92); } }
      g.stroke();
    },
  },
  // 5 · Dawn: the lullaby's own light: a soft sky from periwinkle to rose, indigo signal, mint for what is active
  dawn: {
    ink: '#241A52', card: '#FFFFFF', panel: 'rgba(255,255,255,.62)', panelEdge: '#B7ADE0', tag: '#3B2E7E',
    ramp: { .23: '#E4E2F7', .31: '#D0CBF0', .43: '#B1A8E6', .58: '#7E70D8', .72: '#4F3FC4', .86: '#36298F', 1: '#241A52' },
    chips: ['#36298F', '#5B4BD0', '#9A8EEA', '#D3CCFA'],
    active: { fill: '#18C9A2', line: '#0DB08C', words: '#078468' }, sun: '#FFB238',
    flag: { fill: '#F2355B', line: '#F2355B', words: '#DB1F47' },
    fonts: { sans: '"Source Serif", Georgia, serif', only: s => s >= 60 }, soft: true,
    ground(g) {
      const l = g.createLinearGradient(0, 0, W * .25, H); l.addColorStop(0, '#D9DEFA'); l.addColorStop(.55, '#EAE3F8'); l.addColorStop(1, '#FBE3E6'); g.fillStyle = l; g.fillRect(0, 0, W, H);
      const s = g.createRadialGradient(W * .78, H * 1.02, 0, W * .78, H * 1.02, 900); s.addColorStop(0, 'rgba(255,246,226,.85)'); s.addColorStop(1, 'rgba(255,246,226,0)'); g.fillStyle = s; g.fillRect(0, 0, W, H);
      noise(g, .035, 5, 1.5);
    },
  },
};

const th = name && THEMES[name];
if (name && !th) console.error(`theme: no "${name}" (${Object.keys(THEMES).join(', ')})`);
if (th) install();

function install() {
  const P = CanvasRenderingContext2D.prototype, prop = k => Object.getOwnPropertyDescriptor(P, k), N = {};
  for (const k of ['fill', 'stroke', 'fillRect', 'strokeRect', 'fillText', 'beginPath', 'roundRect', 'rect', 'arc', 'moveTo', 'lineTo', 'quadraticCurveTo', 'bezierCurveTo', 'save', 'restore', 'putImageData', 'createLinearGradient', 'createRadialGradient', 'clearRect', 'getImageData']) N[k] = P[k];
  const FS = prop('fillStyle'), SS = prop('strokeStyle'), SC = prop('shadowColor'), SB = prop('shadowBlur'), GO = prop('globalCompositeOperation');
  const ST = new WeakMap(), st = c => { let s = ST.get(c); if (!s) ST.set(c, s = { f: '#000', s: '#000', sh: null, stack: [], box: null, fills: [] }); return s; };
  const ramp = rampOf(th.ramp), ink = hex(th.ink), card = hex(th.card), WHITE = [255, 255, 255];
  let dark = true, inside = 0;                      // inside > 0: painting for the theme itself, colours as they are
  const CHIP = { '#2E4F8C': 0, '#3B64AA': 1, '#7B9BD0': 2, '#BDD0EC': 3, '#24427A': 0 };
  const GROUNDS = new Set(['#111828', '#F2F0E8', '#F4F2EB']), PANELS = new Set(['#0D1320', '#0F1626', '#0C1220']);

  /** A colour's role as [r, g, b, a] for this theme. op: 'fill' | 'line' | 'text'; big = a large box. */
  const cache = new Map();
  function role(c, op, big) {
    const key = `${c}|${op}|${big}|${dark}`; let r = cache.get(key); if (r !== undefined) return r;
    const p = parse(c); if (!p) { cache.set(key, null); return null; }
    const a = p[3], { L, C, h } = lab(p), up = c[0] === '#' ? c.toUpperCase() : null; let out;
    if (up === '#243049') out = [...along(ramp, .31), a, 'signal'];                          // the instrument's grid
    else if (C > .07 && h > 55 && h < 112) out = [...hex(op === 'text' ? th.active.words : op === 'line' ? th.active.line : th.active.fill), a, 'active'];
    else if (C > .09 && (h > 350 || h < 45)) out = [...hex(op === 'text' ? th.flag.words : op === 'line' ? th.flag.line : th.flag.fill), a, 'flag'];
    else if (op === 'fill' && up in CHIP) out = [...hex(th.chips[CHIP[up]]), a, 'chip'];
    else if (dark || (L < .26 && C > .02 && op !== 'text') || (h > 240 && h < 275 && C > .13)) {        // the dark field's own scale, also inside a screen on paper
      if (op === 'fill' && big > 1 && (L > .97 || up === '#F2F0E8' || up === '#E2EAF6')) out = [...card, a, 'card'];
      else if (op === 'text' && L < .32) out = [...ink, a, 'ink'];
      else if (op === 'fill' && big && L > .3 && L < .52 && a > .8) out = [...hex(th.tag), a, 'tag'];
      else out = [...along(ramp, L), a, 'signal'];
    } else out = L > .9 && op !== 'text' ? [...(L > .985 ? card : hex(th.ramp['.23'] ?? th.ramp[.23])), a, 'card'] : L > .9 ? [...WHITE, a, 'ink'] : [...along([[.2, ink], [.42, ink], [.52, hex(th.chips[1])], [.68, hex(th.chips[2])], [.86, hex(th.chips[3])], [.95, card]], L), a, 'signal'];
    cache.set(key, out); return out;
  }
  // what was painted under a point, so a word can pick a colour that reads there
  const device = (c, b) => { const m = c.getTransform(), q = [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]].map(([x, y]) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]); return [Math.min(...q.map(p => p[0])), Math.min(...q.map(p => p[1])), Math.max(...q.map(p => p[0])), Math.max(...q.map(p => p[1]))]; };
  const grow = (s, x, y, kind) => { const b = s.box; if (!b) { s.box = [x, y, x, y]; s.kind = kind; } else { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); if (kind === 'path') s.kind = 'path'; } };
  const note = (c, s, box, col) => { const a = col ? col[3] * c.globalAlpha : 0; if (a < .12) return; const d = device(c, box); if (d[2] - d[0] < 14 || d[3] - d[1] < 14) return; s.fills.push([d, a > .97 ? col : mixc(under(s, (d[0] + d[2]) / 2, (d[1] + d[3]) / 2), col.slice(0, 3), a)]); if (s.fills.length > 5000) s.fills.splice(0, 2500); };
  const under = (s, x, y) => { for (let i = s.fills.length - 1; i >= 0; i--) { const [d, col] = s.fills[i]; if (x > d[0] && x < d[2] && y > d[1] && y < d[3]) return col.slice(0, 3); } return ramp[0][1]; };
  function behind(c, s, w) { const m = c.getTransform(), px = parseFloat(/([\d.]+)px/.exec(c.font)?.[1] ?? 20), x = m.a * w / 2 + m.e, y = m.b * w / 2 - m.d * px * .34 + m.f; return under(s, x, y); }

  // the ground, painted once; anything the scenes paint in the field's own colour (a cut-out, a ridge's front) shows it
  let GR = null; const groundCv = () => { if (!GR) { GR = cvs(W, H); const g = GR.getContext('2d'); inside++; th.ground(g); inside--; } return GR; };
  const groundFill = c => { const p = c.createPattern(groundCv(), 'no-repeat'); try { p.setTransform(c.getTransform().inverse()); } catch { /* flat */ } return p; };

  // a tint as dots of one ink: v = 0 (paper) … 1 (solid). One screen for the whole frame, so neighbours line up.
  const HT = th.halftone, TILE = new Map();
  const tint = (c, v) => {
    const k = Math.round(Math.max(0, Math.min(1, v)) * 20); let t = TILE.get(k);
    if (!t) { const n = HT.size * 4; t = cvs(n, n); const q = t.getContext('2d'); q.__raw = true; inside++; q.fillStyle = HT.paper; q.fillRect(0, 0, n, n); q.fillStyle = HT.ink; const r = n * Math.sqrt(k / 20 / Math.PI) * 1.02; for (const [x, y] of [[0, 0], [n, 0], [0, n], [n, n], [n / 2, n / 2]]) { q.beginPath(); q.arc(x, y, r * .707, 0, TAU); q.fill(); } inside--; TILE.set(k, t); }
    const p = c.createPattern(t, 'repeat'), m = new DOMMatrix().rotateSelf(HT.angle * 57.3).scaleSelf(.35); p.setTransform(c.getTransform().inverse().multiply(m)); return p;
  };
  // a gradient, printed: bands of tint inside the shape (fillRect leaves the path alone, so an outline can still follow)
  const printGradient = (c, gr, box, rule) => {
    N.save.call(c); if (rule !== undefined) c.clip(rule); else { const r = new Path2D(); r.rect(box[0], box[1], box[2] - box[0], box[3] - box[1]); c.clip(r); }
    const [x0, y0, x1, y1] = gr.__line, horiz = Math.abs(x1 - x0) > Math.abs(y1 - y0), n = 26, at = u => { const S = gr.__stops; let i = 1; while (i < S.length - 1 && u > S[i][0]) i++; const [a, va] = S[i - 1], [b, vb] = S[i] ?? S[i - 1]; return va + (vb - va) * Math.max(0, Math.min(1, (u - a) / ((b - a) || 1))); };
    for (let i = 0; i < n; i++) { const v = at((i + .5) / n); if (v < .02) continue; FS.set.call(c, tint(c, v)); const a = i / n, b = (i + 1) / n; if (horiz) N.fillRect.call(c, x0 + (x1 - x0) * a, box[1], (x1 - x0) * (b - a) + 1, box[3] - box[1]); else N.fillRect.call(c, box[0], y0 + (y1 - y0) * a, box[2] - box[0], (y1 - y0) * (b - a) + 1); }
    N.restore.call(c);
  };
  const paint = (c, s, raw, op, box, desc) => {
    if (inside || c.__raw) { desc.set.call(c, raw); return null; }
    if (typeof raw !== 'string') { desc.set.call(c, raw); return raw?.__light ? [...card, 1, 'card'] : null; }
    let big = 0, d = null; if (op === 'fill' && box) { d = device(c, box); big = d[2] - d[0] > 60 && d[3] - d[1] > 26 && s.kind !== 'path' ? (d[3] - d[1] > 56 ? 2 : 1) : 0; }   // 2: a card, 1: a tag or a bar
    const up = raw[0] === '#' ? raw.toUpperCase() : raw;
    if (op === 'fill' && (GROUNDS.has(up) || up === 'RGB(17,24,40)') && c.canvas.width === W) { desc.set.call(c, groundFill(c)); return [...ramp[0][1], 1, 'ground']; }
    if (op === 'fill' && PANELS.has(up)) { desc.set.call(c, th.panel); return [...(parse(th.panel) ?? WHITE).slice(0, 3), 1, 'panel']; }
    let col = role(raw, op, big);
    if (col?.[4] === 'active' && op === 'fill' && s.kind === 'arc' && d && d[2] - d[0] > 60 && th.sun) col = [...hex(th.sun), col[3], 'active'];   // the band's sun is a sun
    desc.set.call(c, col ? css(col, col[3]) : raw); return col;
  };
  for (const [k, slot, D] of [['fillStyle', 'f', FS], ['strokeStyle', 's', SS]]) Object.defineProperty(P, k, { configurable: true, get() { return st(this)[slot]; }, set(v) { st(this)[slot] = v; } });
  // a light behind a thing goes; a card's shadow stays (and is deeper on the console)
  Object.defineProperty(P, 'shadowColor', { configurable: true, get() { return SC.get.call(this); }, set(v) {
    const p = parse(v); if (inside || !p) return SC.set.call(this, v); const { L } = lab(p);
    SC.set.call(this, L < .35 && p[3] < .9 ? css(hex(th.ink), p[3] * (th.lift ? 1.5 : 1)) : 'rgba(0,0,0,0)'); } });
  Object.defineProperty(P, 'globalCompositeOperation', { configurable: true, get() { return GO.get.call(this); }, set(v) { GO.set.call(this, !inside && (v === 'screen' || v === 'lighter') ? 'multiply' : v); } });
  P.save = function () { const s = st(this); s.stack.push([s.f, s.s]); N.save.call(this); };
  P.restore = function () { const s = st(this), q = s.stack.pop(); if (q) [s.f, s.s] = q; N.restore.call(this); };
  P.beginPath = function () { const s = st(this); s.box = null; s.kind = null; N.beginPath.call(this); };
  P.roundRect = function (x, y, w, h, r) { const s = st(this); grow(s, x, y, 'box'); grow(s, x + w, y + h, 'box'); return N.roundRect.call(this, x, y, w, h, r); };
  P.rect = function (x, y, w, h) { const s = st(this); grow(s, x, y, 'box'); grow(s, x + w, y + h, 'box'); return N.rect.call(this, x, y, w, h); };
  P.arc = function (x, y, r, ...a) { const s = st(this); grow(s, x - r, y - r, 'arc'); grow(s, x + r, y + r, 'arc'); return N.arc.call(this, x, y, r, ...a); };
  for (const k of ['moveTo', 'lineTo']) P[k] = function (x, y) { grow(st(this), x, y, 'path'); return N[k].call(this, x, y); };
  P.fill = function (...a) { const s = st(this); if (HT && !inside && !this.__raw && s.f?.__stops && s.box) return printGradient(this, s.f, s.box, typeof a[0] === 'string' ? a[0] : 'nonzero'); const col = paint(this, s, s.f, 'fill', s.box, FS); if (col && s.box && s.kind !== 'path' || col?.[4] === 'card') note(this, s, s.box, col); return N.fill.apply(this, a); };
  P.fillRect = function (x, y, w, h) { const s = st(this), k = s.kind, b = [x, y, x + w, y + h]; if (HT && !inside && !this.__raw && s.f?.__stops) return printGradient(this, s.f, b); s.kind = 'box'; const col = paint(this, s, s.f, 'fill', b, FS); s.kind = k; if (!inside && this.canvas.width === W && w >= W * .98 && h >= H * .98) s.fills.length = 0; else if (col) note(this, s, b, col); return N.fillRect.call(this, x, y, w, h); };
  const edged = (c, s, col, draw) => {
    const lw = c.lineWidth; if (th.bold && !inside && !c.__raw) c.lineWidth = lw * th.bold;
    const solid = col?.[4] === 'active' && th.active.edge && !inside && col[3] * c.globalAlpha > .8 && c.lineWidth >= 2.6;
    if (!solid && col?.[4] === 'active' && th.active.thin && !inside) SS.set.call(c, css(hex(th.active.thin), col[3]));
    if (solid) { const k = c.lineWidth; SS.set.call(c, css(hex(th.active.edge), col[3])); c.lineWidth = k + 2.6; draw(); SS.set.call(c, css(col, col[3])); c.lineWidth = Math.max(k, 3); }
    draw(); c.lineWidth = lw;
  };
  P.stroke = function (...a) { const s = st(this), col = paint(this, s, s.s, 'line', null, SS); edged(this, s, col, () => N.stroke.apply(this, a)); };
  P.strokeRect = function (...a) { const s = st(this), col = paint(this, s, s.s, 'line', null, SS); edged(this, s, col, () => N.strokeRect.apply(this, a)); };
  P.fillText = function (str, x, y, ...a) {
    const s = st(this); if (inside || this.__raw) { FS.set.call(this, s.f); return N.fillText.call(this, str, x, y, ...a); }
    const w = this.measureText(str).width; let col = role(s.f, 'text', false), bg = behind(this, s, w); if (!col) { FS.set.call(this, s.f); return N.fillText.call(this, str, x, y, ...a); }
    const onGround = ratio(bg, ramp[0][1]) < 1.03, vis = Math.min(1, col[3] * this.globalAlpha);
    const seen = c => ratio(mixc(bg, c.slice(0, 3), vis), bg);
    // a word that was yellow light on the field is a marker stroke under ink (themes with a marker)
    if (col[4] === 'active' && th.active.marker && onGround) { const px = parseFloat(/([\d.]+)px/.exec(this.font)?.[1] ?? 20); FS.set.call(this, css(hex(th.active.marker), col[3])); N.fillRect.call(this, x - px * .12, y - px * .5, w + px * .24, px * .56); }
    const rp = parse(s.f), pale = lum(rp) > .6 && lum(bg) < .5 && !onGround;   // pale words on a coloured tag stay pale
    if (pale && ratio(WHITE, bg) >= 2.7) col = [...WHITE, col[3], 'ink'];
    else if (seen(col) < 3.2 || (!onGround && col[4] !== 'active' && seen(WHITE) > seen(col) * 1.1)) { const i = seen(ink), q = seen(WHITE), k = Math.max(i, q); if (k > seen(col)) col = [...(i > q ? ink : WHITE), k < 3 && !onGround ? Math.min(1, col[3] * 1.8) : col[3], 'ink']; }
    FS.set.call(this, css(col, col[3])); return N.fillText.call(this, str, x, y, ...a);
  };
  for (const k of ['createLinearGradient', 'createRadialGradient']) P[k] = function (...a) {
    const gr = N[k].apply(this, a); if (inside) return gr; const sig = [], add = gr.addColorStop.bind(gr); let light = true;
    gr.addColorStop = (o, c) => { const p = parse(c); if (!p) return add(o, c); const { L, C } = lab(p); if (!(L > .85 && C < .03)) light = false; gr.__light = light; if (light) return add(o, css(mixc(card, p.slice(0, 3), .5), p[3])); const r = role(c, 'fill', false); add(o, css(r, r[3]));
      if (HT && k === 'createLinearGradient') { if (r[4] === 'signal' || r[4] === 'chip') { sig.push([o, p[3] * (1 - (lum(r) - lum(hex(HT.ink))) / (lum(hex(HT.paper)) - lum(hex(HT.ink))))]); gr.__line = a; gr.__stops = sig; } else gr.__stops = null; } };
    return gr;
  };
  // pictures made pixel by pixel (the spectrograms) go through the same scale; grey ones (grain) are left alone
  const PX = new Map();
  P.putImageData = function (im, ...a) {
    if (!inside && !this.__raw) { const d = im.data; for (let i = 0; i < d.length; i += 4) { if (!d[i + 3] || (d[i] === d[i + 1] && d[i] === d[i + 2])) continue; const k = (d[i] >> 1) << 16 | (d[i + 1] >> 1) << 8 | d[i + 2] >> 1; let q = PX.get(k); if (!q) { const { L, C, h } = lab([d[i], d[i + 1], d[i + 2]]); q = C > .07 && h > 45 && h < 115 ? mixc(along(ramp, .72), hex(th.active.fill), Math.min(1, (C - .07) / .06)) : along(ramp, L); PX.set(k, q); } d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; } }
    if (!inside && !this.__raw && im.width > 300) this.canvas.__spec = true;
    return N.putImageData.call(this, im, ...a);
  };
  if (HT) { const DI = P.drawImage; P.drawImage = function (im, ...a) { DI.call(this, im, ...a); if (inside || !im.__spec || a.length < 8) return; const n = 9, [x, y, w, h] = a.slice(4);
    const t = (im.__dots ??= (() => { const t = cvs(n * 4, n * 4), q = t.getContext('2d'); q.__raw = true; inside++; q.fillStyle = HT.paper; for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1], [.5, .5]]) { q.beginPath(); q.arc(u * n * 4, v * n * 4, n * .78, 0, TAU); q.fill(); } inside--; return t; })());
    const p = this.createPattern(t, 'repeat'); p.setTransform(this.getTransform().inverse().multiply(new DOMMatrix().rotateSelf(HT.angle * 57.3).scaleSelf(.3))); FS.set.call(this, p); N.fillRect.call(this, x, y, w, h); }; }
  // type: a theme may swap the family for one range of sizes
  if (th.fonts) { const fd = prop('font'), base = F.sans; Object.defineProperty(P, 'font', { configurable: true, get() { return fd.get.call(this); }, set(v) { const m = /([\d.]+)px/.exec(v); if (!inside && m && v.includes(base) && th.fonts.only(+m[1])) v = v.replace(base, th.fonts.sans).replace(/^([\d.]+)/, w => String(Math.min(700, +w))); fd.set.call(this, v); } }); }

  globalThis.__theme = {
    ground(g, d) { dark = d > .5; const s = st(g); s.fills.length = 0; inside++; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(groundCv(), 0, 0); g.restore(); inside--; },
    finish(g) { inside++; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; try { th.finish?.(g); } finally { g.restore(); inside--; } },
  };
}
