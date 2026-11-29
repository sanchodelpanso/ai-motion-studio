/* RECIPE — Statistics for Finance, the Sunlit Alabaster editorial look (series-plan.md, Art direction, 2026-11-29)
 Ground: warm sunlit alabaster (#F3EFE6) with a faint warm grid and a soft light falloff; crash mode is matte obsidian
 (#111622) with ivory ink, dissolved in by the ground part's `dark` channel while the chart stays where it is.
 Charts are flat 2D vector, razor sharp, sitting straight on the ground with no box round them.
 Slips (ledgers, formula card, fact sheet, ladder) are wafer-thin warm cards (#FAF7F2) with a 1 px stone border and a
 soft contact shadow; right-aligned tabular figures under hairline rules.
 Colour roles, one meaning each: cobalt = the model, the average, sigma, the bell, the sphere; warm stone = what actually
 happened (price path, return tiles, histogram blocks); crimson = loss, the tail, the crash, the blind spot (solid on
 marks, 45° hatching on zones); deep ink and warm greys = type, axes, rules.
 Type: editorial serif for headlines and questions; tracked-out caps sans for labels; mono with tabular figures for every
 number that changes. Maths in the serif with σ and μ underlined in cobalt, x in stone.
 Never: 3D charts, decorative circles or blobs, textbook slide headers, gradients on charts, glow.
*/

const P = {
  paper: '#F3EFE6', paperHi: '#F7F4EC', grid: '#E5DFD3',
  slip: '#FAF7F2', slipEdge: '#D6CFC2', slipShadow: '#6B6252',
  ink: '#14171F', inkSoft: '#3B3F48', muted: '#7A756C', faint: '#B9B3A8',
  stone: '#9A958C', stoneDark: '#5C5852', stoneLight: '#B7B2A8',
  cobalt: '#1E4D8C', cobaltPale: '#C9D6E8', crimson: '#C2272D', crimsonPale: '#EBC4C2',
  obsidian: '#111622', obsGrid: '#1D2432', ivory: '#F2EFE9', ivoryDim: '#9A9CA3', cobaltNight: '#4A80C4', crimsonNight: '#E03E3E', stoneNight: '#7D7971',
  // the kit's own names
  bg: '#F3EFE6', bg2: '#FAF7F2', ind: '#FAF7F2', dim: '#D6CFC2', shadow: '#6B6252', deep: '#111622', accent: '#1E4D8C', warn: '#C2272D',
};

const LOOK = { shadow: false, r: 3, line: null, font: '"Source Serif 4 Variable", "Source Serif 4", Georgia, serif', weight: 700, mono: '"JetBrains Mono", "DM Mono", monospace', flat: true };

// Type: SERIF for headlines and maths, SANS for tracked caps and labels, MONO for every number that changes.
const SERIF = (size, w = 700) => w + ' ' + size + 'px "Source Serif 4 Variable", "Source Serif 4", Georgia, serif';
const SANS = (size, w = 600) => w + ' ' + size + 'px "DM Sans Variable", "DM Sans", sans-serif';
const MONO = (size, w = 500) => w + ' ' + size + 'px "JetBrains Mono", "DM Mono", monospace';

// The colour of a role in the light and in the dark (k 0 alabaster … 1 obsidian).
function _hx(h) { h = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); }
function mixc(a, b, k) { k = clamp(k); const x = _hx(a), y = _hx(b); return 'rgb(' + x.map((v, i) => Math.round(v + (y[i] - v) * k)).join(',') + ')'; }
function role(name, k = 0) {
  const pair = { ink: ['ink', 'ivory'], soft: ['inkSoft', 'ivoryDim'], muted: ['muted', 'ivoryDim'], cobalt: ['cobalt', 'cobaltNight'], crimson: ['crimson', 'crimsonNight'], stone: ['stone', 'stoneNight'], stoneDark: ['stoneDark', 'stoneNight'], rule: ['faint', 'obsGrid'] }[name];
  if (!pair) return P[name] || P.ink;
  return k <= 0 ? P[pair[0]] : k >= 1 ? P[pair[1]] : mixc(P[pair[0]], P[pair[1]], k);
}

// background(c, s): sunlit alabaster, a soft light falling from the upper left, a faint warm grid. Static.
function background(c, s) {
  c.fillStyle = P.paper; c.fillRect(0, 0, W, H);
  const g = c.createRadialGradient(W * .3, H * .2, 80, W * .45, H * .45, W * .85);
  g.addColorStop(0, 'rgba(255,253,246,.55)'); g.addColorStop(1, 'rgba(214,205,188,.28)');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.strokeStyle = P.grid; c.lineWidth = 1; c.globalAlpha = .55; c.beginPath();
  for (let x = 40; x < W; x += 80) { c.moveTo(x + .5, 0); c.lineTo(x + .5, H); }
  for (let y = 50; y < H; y += 80) { c.moveTo(0, y + .5); c.lineTo(W, y + .5); }
  c.stroke(); c.globalAlpha = 1;
}

// caps(c, text, x, y, o = {size = 16, col, align = 'left', track = 3, w = 600, a = 1}): tracked-out uppercase label.
function caps(c, text, x, y, o = {}) {
  const { size = 16, col = P.inkSoft, align = 'left', track = 3, w = 600, a = 1 } = o;
  if (a <= 0) return;
  c.save(); c.globalAlpha *= a; c.font = SANS(size, w); c.fillStyle = col; c.textBaseline = 'middle'; c.textAlign = align;
  try { c.letterSpacing = track + 'px'; } catch (e) {}
  c.fillText(String(text).toUpperCase(), x, y);
  c.restore();
}
// num(c, text, x, y, o = {size = 22, col, align = 'right', w = 500, a = 1}): a number in tabular mono.
function num(c, text, x, y, o = {}) {
  const { size = 22, col = P.ink, align = 'right', w = 500, a = 1 } = o;
  if (a <= 0) return;
  c.save(); c.globalAlpha *= a; c.font = MONO(size, w); c.fillStyle = col; c.textBaseline = 'middle'; c.textAlign = align;
  try { c.fontVariantNumeric = 'tabular-nums'; } catch (e) {}
  c.fillText(String(text), x, y);
  c.restore();
}
// serif(c, text, x, y, o = {size = 48, col, align = 'left', w = 700, a = 1, italic}): editorial headline type.
function serif(c, text, x, y, o = {}) {
  const { size = 48, col = P.ink, align = 'left', w = 700, a = 1, italic = false } = o;
  if (a <= 0) return;
  c.save(); c.globalAlpha *= a; c.font = (italic ? 'italic ' : '') + SERIF(size, w); c.fillStyle = col; c.textBaseline = 'middle'; c.textAlign = align;
  c.fillText(String(text), x, y);
  c.restore();
}
// textW(c, text, font): the width of a text in a font.
function textW(c, text, font) { c.save(); c.font = font; const w = c.measureText(String(text)).width; c.restore(); return w; }

// slip(c, x, y, w, h, o = {a = 1, k = 0}): a wafer-thin warm card centred on x, y, 1 px stone edge, soft contact shadow.
function slip(c, x, y, w, h, o = {}) {
  const { a = 1, k = 0 } = o;
  if (a <= 0) return;
  c.save(); c.globalAlpha *= a;
  c.shadowColor = 'rgba(70,58,40,' + (.16 * (1 - k * .5)) + ')'; c.shadowBlur = 18; c.shadowOffsetY = 6;
  c.fillStyle = k > 0 ? mixc(P.slip, '#1A2030', k) : P.slip; c.fillRect(x - w / 2, y - h / 2, w, h);
  c.shadowColor = 'rgba(0,0,0,0)';
  c.strokeStyle = k > 0 ? mixc(P.slipEdge, '#2E3646', k) : P.slipEdge; c.lineWidth = 1; c.strokeRect(x - w / 2 + .5, y - h / 2 + .5, w - 1, h - 1);
  c.restore();
}
// rule(c, x0, y0, x1, y1, o = {col, lw = 1, p = 1}): a hairline drawn on from x0, y0.
function rule(c, x0, y0, x1, y1, o = {}) {
  const { col = P.faint, lw = 1, p = 1 } = o;
  if (p <= 0) return;
  c.save(); c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + (x1 - x0) * p, y0 + (y1 - y0) * p); c.stroke(); c.restore();
}
// hatchFill(c, col, o = {gap = 10, lw = 3, a = 1}): fills the current path with clean 45° hatching fixed to the ground.
function hatchFill(c, col, o = {}) {
  const { gap = 10, lw = 3, a = 1 } = o;
  c.save(); c.clip(); c.globalAlpha *= a; c.strokeStyle = col; c.lineWidth = lw; c.beginPath();
  const m = c.getTransform(), inv = m.inverse(), pts = [[0, 0], [c.canvas.width, 0], [0, c.canvas.height], [c.canvas.width, c.canvas.height]].map(([x, y]) => inv.transformPoint({ x, y }));
  const xs = pts.map(p => p.x), ys = pts.map(p => p.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  for (let u = Math.floor((x0 + y0) / gap) * gap - gap; u < x1 + y1 + gap; u += gap) { c.moveTo(u - y0, y0); c.lineTo(u - y1, y1); }
  c.stroke(); c.restore();
}
// sigmaChar(c, sym, x, y, o = {size, col, under}): a maths symbol in the serif italic, underlined in its role's colour.
function sym(c, t, x, y, o = {}) {
  const { size = 40, col = P.ink, under = null, align = 'left', a = 1 } = o;
  if (a <= 0) return 0;
  c.save(); c.globalAlpha *= a; c.font = 'italic ' + SERIF(size, 500); c.fillStyle = col; c.textBaseline = 'alphabetic'; c.textAlign = align;
  const w = c.measureText(t).width; c.fillText(t, x, y);
  if (under) { const x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x; c.strokeStyle = under; c.lineWidth = 3; c.beginPath(); c.moveTo(x0, y + size * .2); c.lineTo(x0 + w, y + size * .2); c.stroke(); }
  c.restore(); return w;
}
// sgn(v, d): a signed percent with a true minus sign: +0.8%, −0.3%.
function sgn(v, d = 1) { const t = Math.abs(v).toFixed(d); return (v < 0 ? '−' : v > 0 ? '+' : '') + t + '%'; }
// thou(v): 2,528 — thousands with commas.
function thou(v) { return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

// ── The Dow Jones Industrial Average, daily closes 17 Oct 1977 – 16 Oct 1987 (MeasuringWorth; docs/statistics-for-finance/data) ──
