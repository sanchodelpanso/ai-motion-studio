// ref: scene 1 stills (archive-look-the-listing), the auction note card of the still code ported as it is.
// The 2016 auction listing, printed out: a cream card with its lines typed in Rockwell Extra Bold, a red pencil underline and a violet МОСКВА stamp.
const _auRWF = '"Rockwell Extra Bold", "Rockwell", "Roboto Slab", "Arvo", "Clarendon", Georgia, serif';
const _auC = { note: '#EEE6CE', ink: '#2A251F', faded: '#5B4E3E', red: '#9A3A30', violet: '#5E4A78' };
function _auRW(size) { return '800 ' + size + 'px ' + _auRWF; }
function _auSoft(c, blur, off, a) { c.shadowColor = 'rgba(45,28,10,' + a + ')'; c.shadowBlur = blur; c.shadowOffsetX = off; c.shadowOffsetY = off; }
function _auNoSoft(c) { c.shadowColor = 'rgba(0,0,0,0)'; c.shadowBlur = 0; c.shadowOffsetX = 0; c.shadowOffsetY = 0; }
function _auBox(p, x) {
  const b = (p && p.box) || (x && x.box);
  if (Array.isArray(b) && b.length >= 4) return { w: b[2], h: b[3] };
  return { w: 680, h: 420 };
}
function _auTyped(c, str, x, y, size, col) {
  c.font = _auRW(size); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = col;
  try { c.letterSpacing = Math.round(size * .02) + 'px'; } catch (e) {}
  c.fillText(str, x, y); c.globalAlpha *= .3; c.fillText(str, x + .8, y + .6); c.globalAlpha /= .3;
  try { c.letterSpacing = '0px'; } catch (e) {}
}
function _auWidth(c, str, size) {
  c.font = _auRW(size);
  try { c.letterSpacing = Math.round(size * .02) + 'px'; } catch (e) {}
  const w = c.measureText(str).width;
  try { c.letterSpacing = '0px'; } catch (e) {}
  return w;
}
function _auPencil(c, pts, col, lw, seed, k) {
  if (k <= 0) return;
  const a = pts[0], b = pts[1], e = [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
  c.save(); c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round';
  const ga = c.globalAlpha;
  for (let pass = 0; pass < 2; pass++) {
    c.globalAlpha = ga * (pass ? .45 : .85); c.lineWidth = pass ? lw * .6 : lw; c.beginPath();
    [a, e].forEach((p, i) => { const jx = (hash(seed + pass, i) - .5) * 3, jy = (hash(i, seed + pass) - .5) * 3; i ? c.lineTo(p[0] + jx, p[1] + jy) : c.moveTo(p[0] + jx, p[1] + jy); });
    c.stroke();
  }
  c.restore();
}
function _auStamp(c, x, y, r, text, col, rot, a) {
  c.save(); c.translate(x, y); c.rotate(rot * Math.PI / 180); c.globalAlpha *= a; c.strokeStyle = col; c.fillStyle = col;
  c.lineWidth = 3; c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.stroke();
  c.lineWidth = 1.5; c.beginPath(); c.arc(0, 0, r - 8, 0, Math.PI * 2); c.stroke();
  c.font = _auRW(r * .27); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 0, 0);
  c.restore();
}
function _auClip(c, x, y, rot, len = 110) {
  c.save(); c.translate(x, y); c.rotate(rot * Math.PI / 180); c.lineCap = 'round'; c.lineJoin = 'round';
  _auSoft(c, 6, 4, .4); c.strokeStyle = '#9C978E'; c.lineWidth = 4.5;
  c.beginPath(); c.roundRect(-14, -len / 2, 28, len, 14); c.stroke();
  c.beginPath(); c.roundRect(-7.5, -len / 2 + 11, 15, len * .68, 7.5); c.stroke(); _auNoSoft(c);
  c.strokeStyle = 'rgba(250,248,240,.85)'; c.lineWidth = 1.5;
  c.beginPath(); c.moveTo(-12, -len / 2 + 16); c.lineTo(-12, len / 2 - 16); c.stroke();
  c.beginPath(); c.moveTo(5.5, -len / 2 + 22); c.lineTo(5.5, len * .1); c.stroke();
  c.restore();
}
function draw(c, p, ch, x) {
  const inP = clamp(ch && ch.in != null ? ch.in : 1);
  if (inP <= 0) return;
  const typed = clamp(ch && ch.typed != null ? ch.typed : 1);
  const box = _auBox(p, x), k0 = box.w / 680;
  const w = 646, h = 323;
  const e = eout(clamp(inP / .75)), a = clamp(inP * 2.4), sc = 1 + .05 * (1 - e);
  c.save();
  c.scale(k0 * sc, k0 * sc);
  c.globalAlpha *= a;
  // The card
  _auSoft(c, 18 + 12 * (1 - e), 7 + 8 * (1 - e), .45); c.fillStyle = _auC.note; c.fillRect(-w / 2, -h / 2, w, h); _auNoSoft(c);
  c.strokeStyle = 'rgba(120,88,45,.2)'; c.lineWidth = 10; c.strokeRect(-w / 2 + 5, -h / 2 + 5, w - 10, h - 10);
  // Its lines, typed in one after another as typed runs 0 → .8
  const lot = String((p && p.lot) || 'LOT 0417');
  const lines = [
    [String((p && p.url) || 'AUCTION · MOSCOW · 2016'), -290, -112, 17, _auC.ink],
    [lot, 290 - _auWidth(c, lot, 17), -112, 17, _auC.ink],
    [String((p && p.title) || 'WWII NEGATIVES'), -290, -42, 44, _auC.ink],
    [String((p && p.sub) || '35 MM FILM · BERLIN 1945'), -290, -4, 19, _auC.faded],
    [String((p && p.count) || '≈ 500 PCS'), -290, 92, 60, _auC.ink],
  ];
  const total = lines.reduce((n, l) => n + l[0].length, 0);
  let left = Math.floor(clamp(typed / .8) * total + 1e-6);
  for (const [str, lx, ly, size, col] of lines) {
    if (left <= 0) break;
    const shown = str.slice(0, left); left -= str.length;
    _auTyped(c, shown, lx, ly, size, col);
  }
  // The red pencil underline under the count, then the stamp thumps down
  _auPencil(c, [[-292, 116], [40, 112]], _auC.red, 3.2, 5, eio(clamp((typed - .8) / .12)));
  const st = clamp((typed - .92) / .08);
  if (st > 0) {
    const ss = 1 + .25 * (1 - eout(st));
    c.save(); c.translate(220, 62); c.scale(ss, ss);
    _auStamp(c, 0, 0, 58, 'МОСКВА', _auC.violet, -12, .55 * st);
    c.restore();
  }
  // A silver paper clip at its top left, put on once the card has landed
  const ca = clamp((inP - .7) / .3);
  if (ca > 0) { c.globalAlpha *= ca; _auClip(c, -250, -138 - (1 - eout(ca)) * 6, 4); }
  c.restore();
}
