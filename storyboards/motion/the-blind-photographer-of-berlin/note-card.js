// ref: scene 1 stills (archive-look-the-folder), the count card of the still code ported as it is.
const _ncRWF = '"Rockwell Extra Bold", "Rockwell", "Roboto Slab", "Arvo", "Clarendon", Georgia, serif';
function _ncSoft(c, blur, off, a) { c.shadowColor = 'rgba(45,28,10,' + a + ')'; c.shadowBlur = blur; c.shadowOffsetX = off; c.shadowOffsetY = off; }
function _ncNoSoft(c) { c.shadowColor = 'rgba(0,0,0,0)'; c.shadowBlur = 0; c.shadowOffsetX = 0; c.shadowOffsetY = 0; }
function _ncTyped(c, str, y, size) {
  c.font = '800 ' + size + 'px ' + _ncRWF; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = '#2A251F';
  try { c.letterSpacing = Math.round(size * .02) + 'px'; } catch (e) {}
  c.fillText(str, 0, y); c.globalAlpha *= .3; c.fillText(str, .8, y + .6); c.globalAlpha /= .3;
  try { c.letterSpacing = '0px'; } catch (e) {}
}
function _ncClip(c, x, y, rot, len = 110) {
  c.save(); c.translate(x, y); c.rotate(rot * Math.PI / 180); c.lineCap = 'round'; c.lineJoin = 'round';
  _ncSoft(c, 6, 4, .4); c.strokeStyle = '#9C978E'; c.lineWidth = 4.5;
  c.beginPath(); c.roundRect(-14, -len / 2, 28, len, 14); c.stroke();
  c.beginPath(); c.roundRect(-7.5, -len / 2 + 11, 15, len * .68, 7.5); c.stroke(); _ncNoSoft(c);
  c.strokeStyle = 'rgba(250,248,240,.85)'; c.lineWidth = 1.5;
  c.beginPath(); c.moveTo(-12, -len / 2 + 16); c.lineTo(-12, len / 2 - 16); c.stroke();
  c.beginPath(); c.moveTo(5.5, -len / 2 + 22); c.lineTo(5.5, len * .1); c.stroke();
  c.restore();
}
function draw(c, p, ch, x) {
  const inP = clamp(ch && ch.in != null ? ch.in : 1);
  if (inP <= 0) return;
  const w = 542, h = 285;
  const e = eout(clamp(inP / .75)), a = clamp(inP * 2.4), sc = 1 + .05 * (1 - e);
  c.save(); c.globalAlpha *= a; c.scale(sc, sc);
  _ncSoft(c, 18 + 12 * (1 - e), 7 + 8 * (1 - e), .45); c.fillStyle = '#EEE6CE'; c.fillRect(-w / 2, -h / 2, w, h); _ncNoSoft(c);
  c.strokeStyle = 'rgba(120,88,45,.2)'; c.lineWidth = 10; c.strokeRect(-w / 2 + 5, -h / 2 + 5, w - 10, h - 10);
  _ncTyped(c, String((p && p.top) || ''), -72, 22);
  _ncTyped(c, String((p && p.big) || ''), 34, 96);
  _ncTyped(c, String((p && p.bottom) || ''), 102, 22);
  const ca = clamp((inP - .7) / .3);
  if (ca > 0) { c.globalAlpha *= ca; _ncClip(c, 207, -125 - (1 - eout(ca)) * 6, -11.5); }
  c.restore();
}
