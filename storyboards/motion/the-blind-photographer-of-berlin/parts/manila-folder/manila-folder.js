// ref: scene 1 stills (archive-look-the-folder), folderBack() and folderFront() of the still code ported as they are.
// The manila folder, drawn as one of its two leaves so the main strip can stand between them.
const _mfID = { tram: 'ruined-berlin-street-with-trams-may-1945', reich: 'reichstag-portico-may-1945', flag: 'victory-banner-sent-to-moscow-20-may-194', ann: 'surrender-announced-to-berliners-may-194', berz: 'col-gen-n-e-berzarin-first-soviet-comman' };
const _mfC = { ink: '#2A251F', faded: '#5B4E3E', violet: '#5E4A78', film: '#141210', note: '#EEE6CE', manila: '#E4D3A6', manilaD: '#CDB582' };
const _mfRWF = '"Rockwell Extra Bold", "Rockwell", "Roboto Slab", "Arvo", "Clarendon", Georgia, serif';
const _mfDEG = Math.PI / 180;
function _mfRW(size) { return '800 ' + size + 'px ' + _mfRWF; }
function _mfSoft(c, blur, off, a) { c.shadowColor = 'rgba(45,28,10,' + a + ')'; c.shadowBlur = blur; c.shadowOffsetX = off; c.shadowOffsetY = off; }
function _mfNoSoft(c) { c.shadowColor = 'rgba(0,0,0,0)'; c.shadowBlur = 0; c.shadowOffsetX = 0; c.shadowOffsetY = 0; }
function _mfGrain(c, a) { c.save(); c.clip(); c.globalAlpha *= a; c.fillStyle = texture('grain', { col: '#7A5E36', size: 2, density: .3 }); c.fillRect(-2000, -2000, 4000, 4000); c.restore(); }
function _mfTyped(c, str, x, y, size, align = 'left', col = _mfC.ink) {
  c.font = _mfRW(size); c.textAlign = align; c.textBaseline = 'alphabetic'; c.fillStyle = col;
  try { c.letterSpacing = Math.round(size * .02) + 'px'; } catch (e) {}
  c.fillText(str, x, y); c.globalAlpha *= .3; c.fillText(str, x + .8, y + .6); c.globalAlpha /= .3;
  try { c.letterSpacing = '0px'; } catch (e) {}
}
function _mfNote(c, x, y, w, h, rot, body) {
  c.save(); c.translate(x, y); c.rotate(rot * _mfDEG);
  _mfSoft(c, 18, 7, .45); c.fillStyle = _mfC.note; c.fillRect(-w / 2, -h / 2, w, h); _mfNoSoft(c);
  c.strokeStyle = 'rgba(120,88,45,.2)'; c.lineWidth = 10; c.strokeRect(-w / 2 + 5, -h / 2 + 5, w - 10, h - 10);
  body(c); c.restore();
}
function _mfSlip(c, text, x, y, rot, size) {
  c.font = _mfRW(size); const w = c.measureText(text).width + size * 2.2, h = size * 2.3;
  _mfNote(c, x, y, w, h, rot, cc => _mfTyped(cc, text, 0, size * .36, size, 'center'));
}
function _mfStamp(c, x, y, r, text, col, rot, a) {
  c.save(); c.translate(x, y); c.rotate(rot * _mfDEG); c.globalAlpha *= a; c.strokeStyle = col; c.fillStyle = col;
  c.lineWidth = 3; c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.stroke();
  c.lineWidth = 1.5; c.beginPath(); c.arc(0, 0, r - 8, 0, Math.PI * 2); c.stroke();
  c.font = _mfRW(r * .27); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 0, 0);
  c.restore();
}
function _mfClip(c, x, y, rot, len = 110) {
  c.save(); c.translate(x, y); c.rotate(rot * _mfDEG); c.lineCap = 'round'; c.lineJoin = 'round';
  _mfSoft(c, 6, 4, .4); c.strokeStyle = '#9C978E'; c.lineWidth = 4.5;
  c.beginPath(); c.roundRect(-14, -len / 2, 28, len, 14); c.stroke();
  c.beginPath(); c.roundRect(-7.5, -len / 2 + 11, 15, len * .68, 7.5); c.stroke(); _mfNoSoft(c);
  c.strokeStyle = 'rgba(250,248,240,.85)'; c.lineWidth = 1.5;
  c.beginPath(); c.moveTo(-12, -len / 2 + 16); c.lineTo(-12, len / 2 - 16); c.stroke();
  c.beginPath(); c.moveTo(5.5, -len / 2 + 22); c.lineTo(5.5, len * .1); c.stroke();
  c.restore();
}
function _mfBinder(c, x, y, rot) {
  c.save(); c.translate(x, y); c.rotate(rot * _mfDEG); c.lineCap = 'round'; c.lineJoin = 'round';
  _mfSoft(c, 8, 4, .45);
  c.strokeStyle = '#A29D94'; c.lineWidth = 4.5;
  c.beginPath(); c.moveTo(-6, -34); c.lineTo(-104, -9); c.stroke();
  c.beginPath(); c.moveTo(-6, 34); c.lineTo(-104, 9); c.stroke();
  c.beginPath(); c.ellipse(-118, 0, 17, 15, 0, Math.PI * .28, Math.PI * 1.72); c.stroke();
  c.fillStyle = '#1C1A18'; c.beginPath(); c.moveTo(-10, -48); c.lineTo(22, -40); c.lineTo(22, 40); c.lineTo(-10, 48); c.closePath(); c.fill();
  _mfNoSoft(c);
  c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(-8, -44, 5, 88);
  c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.3;
  c.beginPath(); c.moveTo(-14, -31); c.lineTo(-100, -10); c.stroke();
  c.restore();
}
function _mfFrame(c, id, x, y, w, h) {
  c.save(); c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, Math.min(w, h) * .03); c.clip();
  pic(c, id, x, y, w, h, { fit: 'cover' });
  c.globalCompositeOperation = 'saturation'; c.fillStyle = '#808080'; c.fillRect(x - w / 2, y - h / 2, w, h);
  c.globalCompositeOperation = 'soft-light'; c.fillStyle = 'rgba(30,30,30,.4)'; c.fillRect(x - w / 2, y - h / 2, w, h);
  c.globalCompositeOperation = 'source-over';
  const v = c.createRadialGradient(x, y, Math.min(w, h) * .3, x, y, Math.hypot(w, h) * .6);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.4)'); c.fillStyle = v; c.fillRect(x - w / 2, y - h / 2, w, h);
  c.restore();
}
// A strip of Agfa Isopan cut straight with scissors, as negatives are filed: real 35 mm geometry
// (24 x 36 mm frames, 8 perforations at 4.75 mm a frame, edge print in the 2 mm band).
function _mfStrip(c, x, y, rot, ids, fh, no) {
  const mm = fh / 24, SHt = 35 * mm, fw = 36 * mm, step = 38 * mm, pitch = 4.75 * mm, pw = 1.98 * mm, ph = 2.79 * mm, edgeIn = 2.01 * mm;
  const n = ids.length, FL = n * step, ll = 3 * mm, x0 = -FL / 2 - ll, x1 = FL / 2 + 3 * mm, top = -SHt / 2, bot = SHt / 2;
  c.save(); c.translate(x, y); c.rotate(rot * _mfDEG);
  const outline = () => { c.beginPath(); c.rect(x0, top, x1 - x0, SHt); };
  _mfSoft(c, 16, 7, .5); outline(); c.fillStyle = _mfC.film; c.fill(); _mfNoSoft(c);
  c.save(); outline(); c.clip();
  const g = c.createLinearGradient(0, top, 0, bot); g.addColorStop(0, 'rgba(255,240,210,.08)'); g.addColorStop(.5, 'rgba(255,240,210,0)'); g.addColorStop(1, 'rgba(255,240,210,.05)');
  c.fillStyle = g; c.fillRect(x0, top, x1 - x0, SHt);
  c.fillStyle = '#E3D5B2';
  const u0 = -FL / 2 + (pitch - pw) / 2, uStart = u0 - Math.floor((u0 - x0) / pitch) * pitch;
  for (let u = uStart; u < x1 - pw; u += pitch) {
    c.beginPath(); c.roundRect(u, top + edgeIn, pw, ph, pw * .22); c.fill();
    c.beginPath(); c.roundRect(u, bot - edgeIn - ph, pw, ph, pw * .22); c.fill();
  }
  ids.forEach((id, i) => _mfFrame(c, id, -FL / 2 + step * (i + .5), 0, fw, fh));
  c.fillStyle = 'rgba(236,226,200,.85)'; c.font = _mfRW(Math.max(7, 1.5 * mm)); c.textBaseline = 'middle'; c.textAlign = 'center';
  ids.forEach((id, i) => {
    const cx = -FL / 2 + step * (i + .5), k = no + i;
    c.fillText(i % 2 === 0 ? 'AGFA ISOPAN F' : '< ' + k + ' ISOPAN', cx, top + edgeIn * .5);
    c.fillText(String(k), cx - step * .3, bot - edgeIn * .5);
    c.fillText('> ' + k + 'A', cx + step * .2, bot - edgeIn * .5);
  });
  c.restore();
  c.restore();
}
function _mfBack(c, p) {
  const path = () => { c.beginPath(); c.moveTo(-325, -215); c.lineTo(95, -215); c.quadraticCurveTo(110, -215, 118, -228); c.lineTo(130, -252); c.quadraticCurveTo(136, -262, 150, -262); c.lineTo(285, -262); c.quadraticCurveTo(299, -262, 305, -252); c.lineTo(318, -228); c.quadraticCurveTo(324, -215, 334, -215); c.lineTo(334, 225); c.lineTo(-325, 225); c.closePath(); };
  c.save(); c.rotate(-.9 * _mfDEG);
  _mfSoft(c, 20, 8, .45); path(); c.fillStyle = _mfC.manilaD; c.fill(); _mfNoSoft(c);
  path(); _mfGrain(c, .35);
  path(); c.strokeStyle = 'rgba(110,80,40,.45)'; c.lineWidth = 1.5; c.stroke();
  _mfTyped(c, 'B · 45', 217, -232, 16, 'center', _mfC.faded);
  c.restore();
  // Two more strips of the lot standing in the folder, either side of the main one (which is its own node).
  _mfStrip(c, -217, -242, 88, [_mfID.tram, _mfID.ann, _mfID.berz], 82, 21);
  _mfStrip(c, 66, -227, 94, [_mfID.ann, _mfID.berz, _mfID.flag], 82, 33);
  const tab = String((p && p.tab) || '').trim();
  if (tab) _mfSlip(c, tab, 213, -190, -3, 14);
}
function _mfFront(c, p) {
  c.save(); c.translate(0, -25); c.rotate(-.4 * _mfDEG);
  const path = () => { c.beginPath(); c.moveTo(-330, -180); c.quadraticCurveTo(0, -194, 335, -178); c.lineTo(335, 190); c.lineTo(-330, 190); c.closePath(); };
  _mfSoft(c, 26, 10, .5); path();
  const g = c.createLinearGradient(0, -190, 0, 190); g.addColorStop(0, '#EADBB2'); g.addColorStop(1, _mfC.manila);
  c.fillStyle = g; c.fill(); _mfNoSoft(c);
  c.save(); path(); c.clip();
  for (let i = 0; i < 4; i++) { c.fillStyle = 'rgba(150,108,55,.1)'; c.beginPath(); c.ellipse((hash(21, i) - .5) * 560, (hash(i, 21) - .5) * 300, 40 + hash(i, 3) * 80, 30 + hash(3, i) * 50, 0, 0, Math.PI * 2); c.fill(); }
  c.strokeStyle = 'rgba(120,88,45,.22)'; c.lineWidth = 12; c.strokeRect(-336, -196, 677, 392);
  c.strokeStyle = 'rgba(120,88,45,.35)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-330, 150); c.lineTo(335, 150); c.stroke();
  c.strokeStyle = 'rgba(255,248,230,.6)'; c.beginPath(); c.moveTo(-330, 153); c.lineTo(335, 153); c.stroke();
  c.strokeStyle = 'rgba(120,88,45,.35)'; c.beginPath(); c.moveTo(-330, 166); c.lineTo(335, 166); c.stroke();
  c.restore();
  path(); _mfGrain(c, .3);
  path(); c.strokeStyle = 'rgba(110,80,40,.5)'; c.lineWidth = 1.5; c.stroke();
  const raw = String((p && p.label) || ''), parts = raw.split('/');
  const main = parts[0].trim(), sub = parts.slice(1).join('/').trim();
  if (main) _mfNote(c, -60, 10, 380, 100, -1, cc => { _mfTyped(cc, main, 0, sub ? -6 : 8, 21, 'center'); if (sub) _mfTyped(cc, sub, 0, 26, 13, 'center', _mfC.faded); });
  _mfStamp(c, 60, 118, 38, 'ARCHIV', _mfC.violet, -10, .45);
  c.restore();
  // The clip holding the left strip at the pocket's edge, and the black binder clip on the right edge
  _mfClip(c, -210, -192, 4);
  _mfBinder(c, 335, 50, 0);
}
function draw(c, p, ch, x) {
  const inP = clamp(ch && ch.in != null ? ch.in : 1);
  if (inP <= 0) return;
  const front = (p && p.leaf) === 'front';
  // Slid onto the desk from below right, easing to a stop; both leaves move as one.
  const k = clamp(inP / .8), ex = expo(k), a = clamp(inP * 2.4);
  c.save();
  c.translate(40 * (1 - ex), 56 * (1 - ex));
  c.globalAlpha *= a;
  if (front) _mfFront(c, p); else _mfBack(c, p);
  c.restore();
}
