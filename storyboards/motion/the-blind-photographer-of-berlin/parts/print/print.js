// ref: scene 1 stills (archive-look-the-listing), the print() of the still code ported as it is.
// The print: a sepia-toned archival photo on a scalloped cream deckle border, dropped onto the desk.
function _prSoft(c, blur, off, a) { c.shadowColor = 'rgba(45,28,10,' + a + ')'; c.shadowBlur = blur; c.shadowOffsetX = off; c.shadowOffsetY = off; }
function _prNoSoft(c) { c.shadowColor = 'rgba(0,0,0,0)'; c.shadowBlur = 0; c.shadowOffsetX = 0; c.shadowOffsetY = 0; }
function _prHash(s) { let h = 7; s = String(s || ''); for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 100003; return h; }
function _prBox(p, x) {
  const b = (p && p.box) || (x && x.box);
  if (Array.isArray(b) && b.length >= 4) return { w: b[2], h: b[3] };
  if (p && p.w && p.h) return { w: p.w, h: p.h };
  if (x && x.w && x.h) return { w: x.w, h: x.h };
  return { w: 400, h: 300 };
}
function _prDeckle(c, w, h, seed, amp = 5, step = 10) {
  const sides = [[-w / 2, -h / 2, w / 2, -h / 2, 0, 1], [w / 2, -h / 2, w / 2, h / 2, -1, 0], [w / 2, h / 2, -w / 2, h / 2, 0, -1], [-w / 2, h / 2, -w / 2, -h / 2, 1, 0]];
  c.beginPath(); let first = true;
  sides.forEach(([x0, y0, x1, y1, nx, ny], si) => {
    const len = Math.hypot(x1 - x0, y1 - y0), st = step * (.9 + hash(seed, si) * .25);
    for (let u = 0; u < len; u += 1.6) {
      const k = Math.floor(u / st), ph = (u % st) / st;
      const a = amp * (.6 + .6 * hash(seed + si * 17, k));
      const inset = a * (1 - Math.sin(Math.PI * ph)) + (hash(seed + 3, k) > .93 ? amp * .9 : 0);
      const px = x0 + (x1 - x0) * u / len + nx * inset, py = y0 + (y1 - y0) * u / len + ny * inset;
      if (first) { c.moveTo(px, py); first = false; } else c.lineTo(px, py);
    }
  });
  c.closePath();
}
function _prClip(c, x, y, rot, len = 110) {
  c.save(); c.translate(x, y); c.rotate(rot * Math.PI / 180); c.lineCap = 'round'; c.lineJoin = 'round';
  _prSoft(c, 6, 4, .4); c.strokeStyle = '#9C978E'; c.lineWidth = 4.5;
  c.beginPath(); c.roundRect(-14, -len / 2, 28, len, 14); c.stroke();
  c.beginPath(); c.roundRect(-7.5, -len / 2 + 11, 15, len * .68, 7.5); c.stroke(); _prNoSoft(c);
  c.strokeStyle = 'rgba(250,248,240,.85)'; c.lineWidth = 1.5;
  c.beginPath(); c.moveTo(-12, -len / 2 + 16); c.lineTo(-12, len / 2 - 16); c.stroke();
  c.beginPath(); c.moveTo(5.5, -len / 2 + 22); c.lineTo(5.5, len * .1); c.stroke();
  c.restore();
}
function _prPrint(c, id, w, h, seed, sh) {
  const b = Math.max(16, Math.min(w, h) * .055), ga = c.globalAlpha;
  c.save();
  _prSoft(c, sh.blur, sh.off, sh.a);
  _prDeckle(c, w, h, seed); c.fillStyle = '#EFE2C6'; c.fill(); _prNoSoft(c);
  c.save(); _prDeckle(c, w, h, seed); c.clip();
  const g = c.createRadialGradient(0, 0, Math.min(w, h) * .35, 0, 0, Math.hypot(w, h) * .55);
  g.addColorStop(0, 'rgba(210,180,130,0)'); g.addColorStop(1, 'rgba(165,120,65,.55)');
  c.fillStyle = g; c.fillRect(-w / 2, -h / 2, w, h);
  c.globalAlpha = ga * .35; c.fillStyle = texture('grain', { col: '#8A6A3E', size: 2, density: .25 }); c.fillRect(-w / 2, -h / 2, w, h); c.globalAlpha = ga;
  const iw = w - 2 * b, ih = h - 2 * b;
  c.save(); c.beginPath(); c.rect(-iw / 2, -ih / 2, iw, ih); c.clip();
  if (id) pic(c, id, 0, 0, iw, ih, { fit: 'cover' }); else { c.fillStyle = '#4A3B2C'; c.fillRect(-iw / 2, -ih / 2, iw, ih); }
  c.globalCompositeOperation = 'color'; c.fillStyle = '#8F6E48'; c.fillRect(-iw / 2, -ih / 2, iw, ih);
  c.globalCompositeOperation = 'screen'; c.fillStyle = 'rgba(78,56,34,.38)'; c.fillRect(-iw / 2, -ih / 2, iw, ih);
  c.globalCompositeOperation = 'multiply'; c.fillStyle = 'rgba(236,214,176,.55)'; c.fillRect(-iw / 2, -ih / 2, iw, ih);
  c.globalCompositeOperation = 'source-over';
  const v = c.createRadialGradient(0, 0, Math.min(iw, ih) * .3, 0, 0, Math.hypot(iw, ih) * .55);
  v.addColorStop(0, 'rgba(60,38,18,0)'); v.addColorStop(1, 'rgba(60,38,18,.35)'); c.fillStyle = v; c.fillRect(-iw / 2, -ih / 2, iw, ih);
  c.restore();
  c.strokeStyle = 'rgba(90,62,32,.35)'; c.lineWidth = 1.2; c.strokeRect(-iw / 2, -ih / 2, iw, ih);
  c.strokeStyle = 'rgba(255,248,232,.5)'; c.lineWidth = 1.2; c.strokeRect(-iw / 2 - 3, -ih / 2 - 3, iw + 6, ih + 6);
  c.restore();
  _prDeckle(c, w, h, seed); c.strokeStyle = 'rgba(120,82,40,.45)'; c.lineWidth = 1.4; c.stroke();
  c.restore();
}
function draw(c, p, ch, x) {
  const inP = clamp(ch && ch.in != null ? ch.in : 1);
  if (inP <= 0) return;
  const { w, h } = _prBox(p, x);
  const seed = (_prHash(p && p.photo) % 997) + Math.round(w + h);
  // Dropped on the desk: a quick fade-on and a settle from 1.05, its shadow tightening as it lands.
  const e = eout(clamp(inP / .75)), a = clamp(inP * 2.4), sc = 1 + .05 * (1 - e);
  c.save();
  c.globalAlpha *= a;
  c.scale(sc, sc);
  _prPrint(c, p && p.photo, w, h, seed, { blur: 22 + 14 * (1 - e), off: 9 + 10 * (1 - e), a: .5 });
  // A silver paper clip where the node names one: clip [dx, dy, degrees].
  const cl = p && p.clip;
  if (Array.isArray(cl) && cl.length >= 2) {
    const ca = clamp((inP - .7) / .3);
    if (ca > 0) { c.globalAlpha *= ca; _prClip(c, cl[0], cl[1] - (1 - eout(ca)) * 6, cl[2] || 0); }
  }
  c.restore();
}
