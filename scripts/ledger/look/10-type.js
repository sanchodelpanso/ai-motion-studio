// Type: SERIF for headlines, GROT for one big figure, MONO for labels, ticks and numbers.
const SERIF = (size, w = 900) => w + ' ' + size + 'px "Source Serif 4 Variable", "Source Serif 4", Georgia, serif';
const GROT = (size, w = 700) => w + ' ' + size + 'px "Archivo Variable", "Archivo", "DM Sans Variable", sans-serif';
const MONO = (size, w = 500) => w + ' ' + size + 'px "JetBrains Mono", "DM Mono", monospace';

// put(c, text, x, y, font, o = {col, align = 'left', base = 'middle', a = 1, track = 0}): one line of type.
function put(c, text, x, y, font, o = {}) {
  const { col = P.ink, align = 'left', base = 'middle', a = 1, track = 0 } = o;
  if (a <= 0) return 0;
  c.save(); c.globalAlpha *= a; c.font = font; c.fillStyle = col; c.textAlign = align; c.textBaseline = base;
  try { c.letterSpacing = track + 'px'; } catch (e) {}
  c.fillText(String(text), x, y); const w = c.measureText(String(text)).width;
  c.restore(); return w;
}
// textW(c, text, font, track = 0): a line's width.
function textW(c, text, font, track = 0) { c.save(); c.font = font; try { c.letterSpacing = track + 'px'; } catch (e) {} const w = c.measureText(String(text)).width; c.restore(); return w; }
// serif(c, text, x, y, o = {size = 96, w = 900, …put}): headline type.
function serif(c, text, x, y, o = {}) { return put(c, text, x, y, SERIF(o.size || 96, o.w || 900), { track: -(o.size || 96) * .012, ...o }); }
// grot(c, text, x, y, o = {size = 120, w = 700, …put}): the big figure.
function grot(c, text, x, y, o = {}) { return put(c, text, x, y, GROT(o.size || 120, o.w || 700), { track: -(o.size || 120) * .02, ...o }); }
// mono(c, text, x, y, o = {size = 22, w = 500, …put}): labels, ticks, numbers.
function mono(c, text, x, y, o = {}) { return put(c, text, x, y, MONO(o.size || 22, o.w || 500), o); }
// caps(c, text, x, y, o = {size = 20, w = 500, …put}): a name in mono capitals.
// up(text): capitals, with σ and μ left as they are.
function up(text) { return String(text).toUpperCase().replace(/Σ/g, 'σ').replace(/Μ/g, 'μ'); }
function caps(c, text, x, y, o = {}) { return put(c, up(text), x, y, MONO(o.size || 20, o.w || 500), { track: (o.size || 20) * .04, ...o }); }
// riseText(c, text, x, y, font, p, o): a line rising out of a mask at its baseline (p 0 hidden … 1 set).
function riseText(c, text, x, y, font, p, o = {}) {
  p = clamp(p); if (p <= 0) return;
  const size = parseFloat(/(\d+(?:\.\d+)?)px/.exec(font)[1]), w = textW(c, text, font, o.track || 0), x0 = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x;
  c.save(); c.beginPath(); c.rect(x0 - size * .1, y - size * .62, w + size * .2, size * 1.2); c.clip();
  put(c, text, x, y + size * .9 * (1 - eout(p)), font, o);
  c.restore();
}
