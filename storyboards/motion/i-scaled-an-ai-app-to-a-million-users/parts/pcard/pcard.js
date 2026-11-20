// A small photo card (the photo the app restyles): a cream paper card with the photo printed on it, lying flat; it
// rides on a request bead. params.photo (an asset), params.w (mm; a portrait, its depth 1.18 of it). Channel noir (0 → 1): the photo restyled
// CYBERPUNK NOIR (a magenta/cyan duotone).
function build(p) {
  // (2026-11-20, frames: a landscape crop of the portrait showed only the eyes and smile) a portrait card, the face at
  // its top, in graphite on white like the phone's screen; noir: dark, lit magenta to cyan
  const W = Number(p.w) || 70, D = Math.round(W * 1.18), photo = String(p.photo || '');
  const draw = (c, w, h, s) => {
    c.fillStyle = '#f7f5f0'; c.fillRect(0, 0, w, h);
    const img = DS.asset(photo), m = 3.5; if (!img) return;
    const pw = w - 2 * m, ph = h - 2 * m, sc = pw / img.w, nz = s?.noir ?? 0;
    c.save(); c.beginPath(); c.rect(m, m, pw, ph); c.clip();
    if (nz > 0) { c.fillStyle = '#16131c'; c.fillRect(m, m, pw, ph); }
    c.filter = nz > 0 ? 'grayscale(1) contrast(1.9) brightness(.95)' : 'grayscale(1) contrast(2.4) brightness(1.18)';
    c.drawImage(img.img, m, m - img.h * sc * .04, pw, img.h * sc); c.filter = 'none';
    if (nz > 0) { c.globalAlpha = nz; c.globalCompositeOperation = 'multiply'; const g = c.createLinearGradient(m, m, w - m, h - m); g.addColorStop(0, '#ff3fb0'); g.addColorStop(1, '#3fd8ff'); c.fillStyle = g; c.fillRect(m, m, pw, ph); }
    c.restore();
  };
  const piece = VOX.piece(W, D, draw, { color: '#f6f3ec', ppu: 8, t: .6, lift: 0, state: { noir: 0, ready: DS.ready(photo) } });
  piece.traverse(m => { if (m.isMesh && m.name === 'paper') m.castShadow = true; });
  const o = new THREE.Group(); o.add(DS.named(piece, 'pcard')); o.userData.k = { print: piece.userData.print, photo };
  return o;
}
function update(o, p, ch) { DS.reprint(o.userData.k.print, { noir: Math.round(DS.clamp01(ch.noir ?? 0) * 10) / 10, ready: DS.ready(o.userData.k.photo) }); }
