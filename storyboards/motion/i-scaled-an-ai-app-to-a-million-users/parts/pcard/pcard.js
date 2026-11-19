// A small photo card (the photo the app restyles): a cream paper card with the photo printed on it, lying flat; it
// rides on a request bead. params.photo (an asset), params.w (mm; 4:3). Channel noir (0 → 1): the photo restyled
// CYBERPUNK NOIR (a magenta/cyan duotone).
function build(p) {
  const W = Number(p.w) || 70, D = Math.round(W * .78), photo = String(p.photo || '');
  const draw = (c, w, h, s) => {
    c.fillStyle = '#f6f3ec'; c.fillRect(0, 0, w, h);
    const img = DS.asset(photo), m = 3.5; if (!img) return;
    const pw = w - 2 * m, ph = h - 2 * m, sc = Math.max(pw / img.w, ph / img.h);
    c.save(); c.beginPath(); c.rect(m, m, pw, ph); c.clip();
    c.drawImage(img.img, m + (pw - img.w * sc) / 2, m + (ph - img.h * sc) / 2, img.w * sc, img.h * sc);
    const nz = s?.noir ?? 0;
    if (nz > 0) { c.globalAlpha = nz; c.globalCompositeOperation = 'multiply'; const g = c.createLinearGradient(m, m, w - m, h - m); g.addColorStop(0, '#ff3fb0'); g.addColorStop(1, '#3fd8ff'); c.fillStyle = g; c.fillRect(m, m, pw, ph); }
    c.globalCompositeOperation = 'lighten'; c.globalAlpha = 1; c.fillStyle = '#3a3835'; c.fillRect(m, m, pw, ph);
    c.restore();
  };
  const piece = VOX.piece(W, D, draw, { color: '#f6f3ec', ppu: 8, t: .6, lift: 0, state: { noir: 0, ready: DS.ready(photo) } });
  piece.traverse(m => { if (m.isMesh && m.name === 'paper') m.castShadow = true; });
  const o = new THREE.Group(); o.add(DS.named(piece, 'pcard')); o.userData.k = { print: piece.userData.print, photo };
  return o;
}
function update(o, p, ch) { DS.reprint(o.userData.k.print, { noir: Math.round(DS.clamp01(ch.noir ?? 0) * 10) / 10, ready: DS.ready(o.userData.k.photo) }); }
