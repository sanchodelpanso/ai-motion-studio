/* RECIPE — Ledger, the statistics channel's look (from the creator's twelve reference sheets, 2026-12-08;
 docs/statistics-for-finance/art-direction/ledger).
 Ground: cream graph paper (#F2F0E0) with a faint square grid, flat, no light and no shadow. The dark ground is the same
 grid on charcoal (#1C2121), used as a block or a wedge laid over the page for the moment a model breaks.
 Everything is flat 2D vector: hairline ink frames and axes, thick round-joined data lines, solid bars, a curve with a
 pale fill of its own colour. No gradients, no glow, no drop shadows, no 3D.
 Colour roles, one meaning each: cobalt = the model, the average, the expectation, a gain; crimson = a loss, the tail,
 what the model missed; slate grey = the data as counted; ink = type, axes, frames. A fill is the role's colour at a
 fixed pale step, never another hue.
 Type: a heavy serif for headlines and questions, with a thick rule of the role's colour under it; a bold grotesque for
 one big figure; mono for every label, tick and number, caps for names.
 Motion: lines draw on along their length, bars rise from their baseline, words rise out of a mask, a thing arrives with
 a short overshoot and three speed lines behind it. Nothing fades in place except a fill.
*/

const P = {
  paper: '#F2F0E0', paperHi: '#F7F5EA', grid: '#E1DED0', gridBold: '#D2CFC0',
  ink: '#1C2020', inkSoft: '#3D4244', muted: '#7E8187', faint: '#BAB8AB',
  cobalt: '#2C5ABA', cobaltDeep: '#1F4595', cobaltPale: '#A4B5DC', cobaltWash: '#DBE1EC',
  crimson: '#BA2430', crimsonDeep: '#8F1A24', crimsonPale: '#E3B2B0', crimsonWash: '#F1DDD6',
  slate: '#747A86', slateDeep: '#555A64', slatePale: '#B3B6BB', slateWash: '#E0DFD6',
  night: '#1C2121', nightGrid: '#2B3131', chalk: '#F2F0E0', chalkDim: '#A3A69F',
  cobaltNight: '#6A93EA', crimsonNight: '#E2474F', slateNight: '#8E949E',
  // the motion kit's own names
  bg: '#F2F0E0', bg2: '#F7F5EA', ind: '#F7F5EA', dim: '#D2CFC0', shadow: '#1C2020', deep: '#1C2121', accent: '#2C5ABA', warn: '#BA2430',
};

// The look's knobs: one place for every weight and pitch the components share.
const TUNE = {
  grid: 80,        // the paper's grid pitch, px
  hair: 1.5,       // frames, axes, table rules
  line: 6,         // a data line
  curve: 6,        // the bell and other model curves
  bar: 0.86,       // a bar's width as a share of its bin
  rule: 14,        // the thick rule under a headline
  fill: 0.42,      // how strong a curve's own-colour fill is
};

const LOOK = { shadow: false, r: 0, line: null, font: '"Source Serif 4 Variable", "Source Serif 4", Georgia, serif', weight: 900, mono: '"JetBrains Mono", "DM Mono", monospace', flat: true };

// SERIES: named lists of values a board's own data adds (SERIES.dow100), drawn by a chart whose `series` param names one.
const SERIES = {};

// tone(name, night): the colour of a role on paper, or on the dark ground.
function tone(name, night) {
  const N = { ink: 'chalk', inkSoft: 'chalkDim', muted: 'chalkDim', cobalt: 'cobaltNight', crimson: 'crimsonNight', slate: 'slateNight', paper: 'night', grid: 'nightGrid', faint: 'nightGrid' };
  if (night && N[name]) return P[N[name]];
  return P[name] || (typeof name === 'string' && /^(#|rgb)/.test(name) ? name : P.ink);
}
// pale(name): the role's pale step, for fills and bars stepped back.  wash(name): its faintest step, for a block of ground.
function pale(name) { return P[name + 'Pale'] || P.slatePale; }
function wash(name) { return P[name + 'Wash'] || P.slateWash; }
// chv(v, d): a channel's value, or d when the node has not keyed it.
function chv(v, d) { return v === undefined || v === null ? d : v; }
function _rgb(h) { if (h[0] === 'r') return h.match(/[\d.]+/g).slice(0, 3).map(Number); h = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); }
// mixc(a, b, k): colour a turned towards b by k.
function mixc(a, b, k) { k = clamp(k); const x = _rgb(a), y = _rgb(b); return 'rgb(' + x.map((v, i) => Math.round(v + (y[i] - v) * k)).join(',') + ')'; }
// alpha(col, a): a colour with opacity a.
function alpha(col, a) { const x = _rgb(col); return 'rgba(' + x.join(',') + ',' + a + ')'; }
// over(e): an entrance with a short overshoot, 0 → 1.
function over(p) { p = clamp(p); const s = 1.7, q = p - 1; return 1 + q * q * ((s + 1) * q + s); }
// seq(p, i, n, each = .35): the progress of item i of n inside one channel, staggered; each is an item's share of the whole.
function seq(p, i, n, each = .35) { if (n <= 1) return clamp(p); const step = (1 - each) / (n - 1); return clamp((p - i * step) / each); }
