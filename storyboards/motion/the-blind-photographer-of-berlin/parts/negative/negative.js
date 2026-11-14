// ref: scene 1 stills (archive-look-the-film-strip), filmStrip() of the still code ported as it is.
// The negative: black Agfa Isopan 35 mm film at real proportions. 35 mm wide, 24 x 36 mm frames,
// 8 perforations (4.75 mm pitch) a frame, edge print in the 2 mm band. Its box height is the film's width.
// lit 0: filed in the folder, cut straight. lit 1: pulled out and laid on the desk: torn leader, the marked frame
// ringed in red, a strip of yellow tape reading BERLIN 45 on its left end.
const _ngRWF = '"Rockwell Extra Bold", "Rockwell", "Roboto Slab", "Arvo", "Clarendon", Georgia, serif';
function _ngSoft(c, blur, off, a) { c.shadowColor = 'rgba(45,28,10,' + a + ')'; c.shadowBlur = blur; c.shadowOffsetX = off; c.shadowOffsetY = off; }
function _ngNoSoft(c) { c.shadowColor = 'rgba(0,0,0,0)'; c.shadowBlur = 0; c.shadowOffsetX = 0; c.shadowOffsetY = 0; }
function _ngBox(p, x) {
  const b = (p && p.box) || (x && x.box);
  if (Array.isArray(b) && b.length >= 4) return { w: b[2], h: b[3] };
  return { w: 950, h: 175 };
}
function _ngFrame(c, id, x, y, w, h) {
  c.save(); c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, Math.min(w, h) * .03); c.clip();
  if (id) pic(c, id, x, y, w, h, { fit: 'cover' }); else { c.fillStyle = '#3A3634'; c.fillRect(x - w / 2, y - h / 2, w, h); }
  c.globalCompositeOperation = 'saturation'; c.fillStyle = '#808080'; c.fillRect(x - w / 2, y - h / 2, w, h);
  c.globalCompositeOperation = 'soft-light'; c.fillStyle = 'rgba(30,30,30,.4)'; c.fillRect(x - w / 2, y - h / 2, w, h);
  c.globalCompositeOperation = 'source-over';
  const v = c.createRadialGradient(x, y, Math.min(w, h) * .3, x, y, Math.hypot(w, h) * .6);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.4)'); c.fillStyle = v; c.fillRect(x - w / 2, y - h / 2, w, h);
  c.restore();
}
function _ngTape(c, x, y, w, h, rot, text) {
  c.save(); c.translate(x, y); c.rotate(rot * Math.PI / 180);
  c.beginPath(); c.moveTo(-w / 2, -h / 2); c.lineTo(w / 2, -h / 2);
  for (let k = 0; k <= 8; k++) c.lineTo(w / 2 + (hash(k, 31) - .5) * 9, -h / 2 + h * k / 8);
  c.lineTo(-w / 2, h / 2);
  for (let k = 8; k >= 0; k--) c.lineTo(-w / 2 + (hash(k, 37) - .5) * 9, -h / 2 + h * k / 8);
  c.closePath();
  const ga = c.globalAlpha;
  c.globalAlpha = ga * .8; c.fillStyle = '#D6AA34'; c.fill();
  c.globalAlpha = ga * .25; c.fillStyle = texture('grain', { col: '#7A5A10', size: 2, density: .35 }); c.fill();
  c.globalAlpha = ga * .7; c.font = '800 ' + (h * .42) + 'px ' + _ngRWF; c.fillStyle = '#3A2E18'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(text, 0, 2); c.restore();
}
function draw(c, p, ch, x) {
  const inP = clamp(ch && ch.in != null ? ch.in : 1);
  if (inP <= 0) return;
  const L = eio(clamp(ch && ch.lit != null ? ch.lit : 0));
  const ids = (p && Array.isArray(p.frames) && p.frames.length) ? p.frames : [null, null, null, null, null];
  const startNo = (p && p.first != null) ? p.first : 14, mark = (p && p.mark != null) ? p.mark : -1;
  const { h } = _ngBox(p, x);
  const SHt = h, mm = SHt / 35, fh = 24 * mm, fw = 36 * mm, step = 38 * mm, pitch = 4.75 * mm, pw = 1.98 * mm, ph = 2.79 * mm, edgeIn = 2.01 * mm;
  const n = ids.length, FL = n * step;
  const ll = lerp(3, 7, L) * mm, lead = lerp(3 * mm, fh * .9, L);
  const x0 = -FL / 2 - ll, x1 = FL / 2 + lead, top = -SHt / 2, bot = SHt / 2;
  c.save();
  c.globalAlpha *= clamp(inP * 2.4);
  const outline = () => {
    c.beginPath(); c.moveTo(x0, top);
    if (L < .01) { c.lineTo(x1, top); c.lineTo(x1, bot); }
    else {
      c.lineTo(x1 - L * lead * .1, top);
      for (let k = 1; k <= 12; k++) { const t = k / 12; c.lineTo(x1 - L * (lead * (.1 + .6 * t) - (hash(k, 71) - .5) * lead * .22), top + SHt * t); }
    }
    c.lineTo(x0, bot); c.closePath();
  };
  _ngSoft(c, 16 + 6 * L, 7 + 3 * L, .55); outline(); c.fillStyle = '#141210'; c.fill(); _ngNoSoft(c);
  c.save(); outline(); c.clip();
  const g = c.createLinearGradient(0, top, 0, bot); g.addColorStop(0, 'rgba(255,240,210,.08)'); g.addColorStop(.5, 'rgba(255,240,210,0)'); g.addColorStop(1, 'rgba(255,240,210,.05)');
  c.fillStyle = g; c.fillRect(x0, top, x1 - x0, SHt);
  c.fillStyle = '#E3D5B2';
  const u0 = -FL / 2 + (pitch - pw) / 2, uStart = u0 - Math.floor((u0 - x0) / pitch) * pitch;
  for (let u = uStart; u < x1 - pw; u += pitch) {
    c.beginPath(); c.roundRect(u, top + edgeIn, pw, ph, pw * .22); c.fill();
    c.beginPath(); c.roundRect(u, bot - edgeIn - ph, pw, ph, pw * .22); c.fill();
  }
  ids.forEach((id, i) => {
    const cx = -FL / 2 + step * (i + .5);
    _ngFrame(c, id, cx, 0, fw, fh);
    if (i === mark && L > 0) {
      c.save(); c.globalAlpha *= L; c.strokeStyle = '#9A3A30'; c.lineWidth = Math.max(3, fh * .03);
      c.strokeRect(cx - fw / 2 - 5, -fh / 2 - 5, fw + 10, fh + 10); c.restore();
    }
  });
  c.fillStyle = 'rgba(236,226,200,.85)'; c.font = '800 ' + Math.max(7, 1.5 * mm) + 'px ' + _ngRWF; c.textBaseline = 'middle'; c.textAlign = 'center';
  ids.forEach((id, i) => {
    const cx = -FL / 2 + step * (i + .5), no = startNo + i;
    c.fillText(i % 2 === 0 ? 'AGFA ISOPAN F' : '< ' + no + ' ISOPAN', cx, top + edgeIn * .5);
    c.fillText(String(no), cx - step * .3, bot - edgeIn * .5);
    c.fillText('> ' + no + 'A', cx + step * .2, bot - edgeIn * .5);
  });
  c.restore();
  // The archivist's tape on its left end, once it lies on the desk
  const ta = clamp((L - .6) / .4);
  if (ta > 0) { c.globalAlpha *= ta; _ngTape(c, -FL / 2 + 11 * mm, 17 * mm, 27 * mm, 7.7 * mm, -4, 'BERLIN 45'); }
  c.restore();
}
