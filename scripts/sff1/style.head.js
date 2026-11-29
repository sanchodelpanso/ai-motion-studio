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
function _hx(h) { if (h[0] === 'r') { const m = h.match(/[\d.]+/g); return m.slice(0, 3).map(Number); } h = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); }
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
// ── Things (v3.1, "lively"): glossy balls, glass tubes, brass pegs, small figures; one drawing for every part ──
// Tones: stone = a real day (what happened), cobalt = the coin / the model, crimson = a loss in the tail, brass = a peg.
const BALL = { stone: ['#F4F1EA', '#ADA79B', '#55514A'], cobalt: ['#B9D0F2', '#2F64B0', '#0E2A57'], crimson: ['#F6B9B5', '#C93036', '#6A1013'], brass: ['#FFF4D6', '#C2A46C', '#6F5631'], ivory: ['#FFFFFF', '#D9D6CF', '#8E8A82'] };
const _SPR = {};
function _cv(w, h) { try { if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h); if (typeof document !== 'undefined') { const e = document.createElement('canvas'); e.width = w; e.height = h; return e; } } catch (e) { } return null; }
function _ballSprite(tone) {
  if (tone in _SPR) return _SPR[tone];
  const S = 128, cv = _cv(S, S); if (!cv) return (_SPR[tone] = null);
  const g = cv.getContext('2d'), [hi, mid, lo] = BALL[tone] || BALL.stone, R = S / 2 - 1, o = S / 2;
  const body = g.createRadialGradient(S * .37, S * .33, S * .03, o, o, R); body.addColorStop(0, hi); body.addColorStop(.48, mid); body.addColorStop(1, lo);
  g.fillStyle = body; g.beginPath(); g.arc(o, o, R, 0, Math.PI * 2); g.fill();
  const rim = g.createRadialGradient(o + R * .18, o + R * .22, R * .55, o, o, R); rim.addColorStop(0, 'rgba(255,255,255,0)'); rim.addColorStop(.85, 'rgba(255,255,255,0)'); rim.addColorStop(1, 'rgba(255,255,255,.22)');
  g.fillStyle = rim; g.beginPath(); g.arc(o, o, R, 0, Math.PI * 2); g.fill();
  const sp = g.createRadialGradient(S * .35, S * .3, 0, S * .35, S * .3, S * .17); sp.addColorStop(0, 'rgba(255,255,255,.95)'); sp.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = sp; g.beginPath(); g.arc(S * .35, S * .3, S * .17, 0, Math.PI * 2); g.fill();
  return (_SPR[tone] = cv);
}
// ball(c, x, y, r, tone = 'stone', a = 1, shadow = true): a small glossy sphere (key light from the upper left) with a soft contact shadow.
function ball(c, x, y, r, tone = 'stone', a = 1, shadow = true) {
  if (a <= 0 || r <= .3) return;
  c.save(); c.globalAlpha *= a;
  if (shadow) { c.fillStyle = 'rgba(60,50,36,.2)'; c.beginPath(); c.ellipse(x + r * .3, y + r * .92, r * .95, r * .3, 0, 0, Math.PI * 2); c.fill(); }
  const sp = _ballSprite(tone);
  if (sp) c.drawImage(sp, x - r, y - r, 2 * r, 2 * r);
  else { const [hi, mid, lo] = BALL[tone] || BALL.stone, g = c.createRadialGradient(x - r * .3, y - r * .35, r * .08, x, y, r); g.addColorStop(0, hi); g.addColorStop(.5, mid); g.addColorStop(1, lo); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
  c.restore();
}
// tube(c, x0, w, base, h, k = 0, a = 1): a glass tube standing on the axis: a light 2 px rim, a rounded floor, a highlight streak; faint glass.
function tube(c, x0, w, base, h, k = 0, a = 1) {
  if (a <= 0 || h <= 0) return;
  const r = Math.min(10, w * .3), x1 = x0 + w, top = base - h;
  c.save(); c.globalAlpha *= a;
  c.beginPath(); c.moveTo(x0, top); c.lineTo(x0, base - r); c.quadraticCurveTo(x0, base, x0 + r, base); c.lineTo(x1 - r, base); c.quadraticCurveTo(x1, base, x1, base - r); c.lineTo(x1, top);
  c.fillStyle = k > 0 ? 'rgba(170,190,220,' + (.05 * k) + ')' : 'rgba(255,255,255,.28)'; c.fill();
  c.strokeStyle = k > 0 ? 'rgba(190,205,230,' + (.18 + .1 * (1 - k)) + ')' : 'rgba(255,255,255,.95)'; c.lineWidth = 2; c.stroke();
  c.strokeStyle = k > 0 ? 'rgba(120,135,160,.35)' : 'rgba(150,140,120,.28)'; c.lineWidth = 1; c.stroke();
  c.fillStyle = 'rgba(255,255,255,' + (k > 0 ? .06 : .6) + ')'; c.fillRect(x0 + 3, top + 8, Math.min(6, w * .14), Math.max(0, h - 16 - r));
  c.restore();
}
// ballStack(c, x0, w, base, h, tone, a, d = 9): a column of whole balls packed up to height h (no halves at the walls). Seen small (a ball under
// ~7 device px) it draws as a solid lit column with only its top row as balls, so it never turns into a moiré texture.
function ballStack(c, x0, w, base, h, tone = 'stone', a = 1, d = 9, count = Infinity) {
  if (a <= 0 || count <= 0) return;
  const n = Math.max(1, Math.floor(w / d)), r = w / n / 2;
  if (count < n) { c.save(); c.globalAlpha *= a; for (let i = 0; i < count; i++) ball(c, x0 + w / 2 + (i - (count - 1) / 2) * 2 * r, base - r, r * .97, tone, 1, false); c.restore(); return; }
  if (h <= .5) return;
  const dy = r * 1.74, rows = Math.max(1, Math.floor((h - r * .3) / dy) + 1), m = c.getTransform(), dev = 2 * r * Math.hypot(m.a, m.b);
  c.save(); c.globalAlpha *= a;
  if (dev < 7) {
    const [hi, mid, lo] = BALL[tone] || BALL.stone, g = c.createLinearGradient(x0, 0, x0 + w, 0); g.addColorStop(0, mixc(hi, mid, .55)); g.addColorStop(.45, mid); g.addColorStop(1, mixc(mid, lo, .6));
    c.fillStyle = g; c.fillRect(x0 + 1, base - h + r, w - 2, h - r);
    for (let i = 0; i < n; i++) ball(c, x0 + r + i * 2 * r, base - h + r, r * .96, tone, 1, false);
    c.restore(); return;
  }
  for (let j = 0; j < rows; j++) { const y = base - r - j * dy, odd = j % 2, cnt = odd ? n - 1 : n; if (y - r < base - h - r * .4) break; for (let i = 0; i < cnt; i++) ball(c, x0 + r + i * 2 * r + (odd ? r : 0), y, r * .97, tone, 1, false); }
  c.restore();
}
// peg(c, x, y, r = 4, a = 1): a brass pin seen end-on, with a soft shadow.
function peg(c, x, y, r = 4, a = 1) { ball(c, x, y, r, 'brass', a, true); }
// figure(c, x, y, h, o = {col, lean, arm, a, stride}): a small figurine, feet at x, y, h tall, lit from the upper left like the balls:
// a glossy head, a capsule coat and legs shaded across; lean tilts it (radians); arm −1/1 reaches left/right.
function _caps(c, x0, y0, x1, y1, w, col) { const g = c.createLinearGradient(Math.min(x0, x1) - w / 2, 0, Math.max(x0, x1) + w / 2, 0); g.addColorStop(0, mixc(col, '#FFFFFF', .28)); g.addColorStop(.5, col); g.addColorStop(1, mixc(col, '#000000', .35)); c.strokeStyle = g; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
function figure(c, x, y, h, o = {}) {
  const { col = '#4A4E57', lean = 0, arm = 0, a = 1, shadow = true, stride = 0, head = 'ivory', up = 0 } = o;
  if (a <= 0) return;
  c.save(); c.globalAlpha *= a;
  if (shadow) { c.fillStyle = 'rgba(60,50,36,.22)'; c.beginPath(); c.ellipse(x + h * .12, y + 1, h * .24, h * .05, 0, 0, Math.PI * 2); c.fill(); }
  c.translate(x, y); c.rotate(lean);
  const lw = h * .1, st = stride * h * .12;
  _caps(c, -h * .05 - st, -lw / 2, -h * .045, -h * .4, lw, col); _caps(c, h * .05 + st, -lw / 2, h * .045, -h * .4, lw, col);
  _caps(c, 0, -h * .45, 0, -h * .68, h * .25, col);
  const sx = arm * h * .1, sy = -h * .64; _caps(c, sx, sy, arm ? arm * h * .36 : -h * .14, arm ? -h * .6 : -h * .44, h * .075, col);
  if (!arm && !up) _caps(c, h * .13, sy, h * .14, -h * .44, h * .075, col);
  if (up) _caps(c, h * .1, sy - h * .02, up * h * .16, -h * 1.1, h * .075, col);
  ball(c, 0, -h * .87, h * .115, head, 1, false);
  c.restore();
}
// sgn(v, d): a signed percent with a true minus sign: +0.8%, −0.3%.
function sgn(v, d = 1) { const t = Math.abs(v).toFixed(d); return (v < 0 ? '−' : v > 0 ? '+' : '') + t + '%'; }
// thou(v): 2,528 — thousands with commas.
function thou(v) { return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

// ── The Dow Jones Industrial Average, daily closes 17 Oct 1977 – 16 Oct 1987 (MeasuringWorth; docs/statistics-for-finance/data) ──
