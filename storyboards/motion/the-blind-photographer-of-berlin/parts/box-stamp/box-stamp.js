// ref: scene 1 stills (archive-look-the-folder), boxStamp() of the still code ported as it is.
const _bsRWF = '"Rockwell Extra Bold", "Rockwell", "Roboto Slab", "Arvo", "Clarendon", Georgia, serif';
function draw(c, p, ch, x) {
  const inP = clamp(ch && ch.in != null ? ch.in : 1);
  if (inP <= 0) return;
  const text = String((p && p.text) || ''), size = (p && p.size) || 22;
  // Thumped down: from large and faint to its size, the ink landing at once
  const e = eout(clamp(inP / .6)), sc = 1 + .5 * (1 - e);
  c.save(); c.scale(sc, sc); c.globalAlpha *= .65 * clamp(inP * 3);
  c.font = '800 ' + size + 'px ' + _bsRWF;
  const w = c.measureText(text).width + size * 1.4, h = size * 2;
  c.strokeStyle = '#9A3A30'; c.fillStyle = '#9A3A30'; c.lineWidth = 4; c.strokeRect(-w / 2, -h / 2, w, h);
  c.lineWidth = 1.5; c.strokeRect(-w / 2 + 6, -h / 2 + 6, w - 12, h - 12);
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 0, 2);
  c.restore();
}
