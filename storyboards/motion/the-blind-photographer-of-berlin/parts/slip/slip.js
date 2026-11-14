// ref: scene 1 stills, slip() and crossed() of the still code ported as they are.
// A cream label slip in Rockwell Extra Bold caps. params: text, size (17), to: [dx, dy] a pencil leader to what it names.
// struck: 0 → 1 two red pencil strokes cross it out, one after the other.
const _slRWF = '"Rockwell Extra Bold", "Rockwell", "Roboto Slab", "Arvo", "Clarendon", Georgia, serif';
function _slRW(size) { return '800 ' + size + 'px ' + _slRWF; }
function _slSoft(c, blur, off, a) { c.shadowColor = 'rgba(45,28,10,' + a + ')'; c.shadowBlur = blur; c.shadowOffsetX = off; c.shadowOffsetY = off; }
function _slNoSoft(c) { c.shadowColor = 'rgba(0,0,0,0)'; c.shadowBlur = 0; c.shadowOffsetX = 0; c.shadowOffsetY = 0; }
function _slTyped(c, str, x, y, size) {
  c.font = _slRW(size); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = '#2A251F';
  try { c.letterSpacing = Math.round(size * .02) + 'px'; } catch (e) {}
  c.fillText(str, x, y); c.globalAlpha *= .3; c.fillText(str, x + .8, y + .6); c.globalAlpha /= .3;
  try { c.letterSpacing = '0px'; } catch (e) {}
}
function _slPencil(c, a, b, col, lw, seed, k) {
  if (k <= 0) return;
  const e = [lerp(a[0], b[0], k), lerp(a[1], b[1], k)], ga = c.globalAlpha;
  c.save(); c.strokeStyle = col; c.lineCap = 'round';
  for (let pass = 0; pass < 2; pass++) {
    c.globalAlpha = ga * (pass ? .45 : .85); c.lineWidth = pass ? lw * .6 : lw; c.beginPath();
    [a, e].forEach((p, i) => { const jx = (hash(seed + pass, i) - .5) * 3, jy = (hash(i, seed + pass) - .5) * 3; i ? c.lineTo(p[0] + jx, p[1] + jy) : c.moveTo(p[0] + jx, p[1] + jy); });
    c.stroke();
  }
  c.restore();
}
function draw(c, p, ch, x) {
  const inP = clamp(ch && ch.in != null ? ch.in : 1);
  if (inP <= 0) return;
  const text = String((p && p.text) || ''), size = (p && p.size) || 17;
  c.font = _slRW(size);
  const w = c.measureText(text).width + size * 2.2, h = size * 2.3;
  const e = eout(clamp(inP / .7)), a = clamp(inP * 2.4), sc = 1 + .06 * (1 - e);
  c.save();
  c.globalAlpha *= a;
  // The pencil leader to what it names, drawn out once the slip has landed
  const to = p && p.to;
  if (Array.isArray(to) && to.length >= 2) {
    const lp = eio(clamp((inP - .4) / .6));
    if (lp > 0) {
      c.save(); c.strokeStyle = '#4A4036'; c.fillStyle = '#4A4036'; c.lineWidth = 1.8;
      c.beginPath(); c.moveTo(0, 0); c.lineTo(to[0] * lp, to[1] * lp); c.stroke();
      if (lp > .95) { c.beginPath(); c.arc(to[0], to[1], 4.5, 0, Math.PI * 2); c.fill(); }
      c.restore();
    }
  }
  c.save(); c.scale(sc, sc);
  _slSoft(c, 18, 7, .45); c.fillStyle = '#EEE6CE'; c.fillRect(-w / 2, -h / 2, w, h); _slNoSoft(c);
  c.strokeStyle = 'rgba(120,88,45,.2)'; c.lineWidth = 10; c.strokeRect(-w / 2 + 5, -h / 2 + 5, w - 10, h - 10);
  _slTyped(c, text, 0, size * .36, size);
  c.restore();
  // Crossed out in red pencil
  const st = clamp(ch && ch.struck != null ? ch.struck : 0), k = size / 17;
  _slPencil(c, [-w / 2 + 4, -14 * k], [w / 2 - 4, 12 * k], '#9A3A30', 3, 3, eio(clamp(st / .5)));
  _slPencil(c, [-w / 2 + 4, 12 * k], [w / 2 - 4, -14 * k], '#9A3A30', 3, 8, eio(clamp((st - .5) / .5)));
  c.restore();
}
