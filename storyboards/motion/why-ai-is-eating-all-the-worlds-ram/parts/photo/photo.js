// A real photograph as a print standing on the table (sheet A1's portraits): a halftone in black and warm white (or
// params.color true for the photo's own colours) inside a white border, on a small foot, leaning back a little; the
// border's foot carries params.caption (its date and credit). params.photo (asset id), params.w the print's width (mm,
// its height from the photo). Channels: up (it stands up from lying flat, 0 → 1), sway (from the clock).
function halftone(c, img, x, y, w, h, cell) {
  // the photo's light, cell by cell, as dots on warm white (the newspaper print the sheet draws)
  const cw = Math.max(8, Math.round(w / cell)), chh = Math.max(8, Math.round(h / cell));
  const sc = document.createElement('canvas'); sc.width = cw; sc.height = chh; const sx = sc.getContext('2d', { willReadFrequently: true });
  sx.drawImage(img, 0, 0, cw, chh);
  let px; try { px = sx.getImageData(0, 0, cw, chh).data; } catch { c.drawImage(img, x, y, w, h); return; }
  c.fillStyle = '#efe7da'; c.fillRect(x, y, w, h); c.fillStyle = '#211c18';
  const dx = w / cw, dy = h / chh;
  for (let j = 0; j < chh; j++) for (let i = 0; i < cw; i++) {
    const q = (j * cw + i) * 4, l = (.299 * px[q] + .587 * px[q + 1] + .114 * px[q + 2]) / 255, r = Math.sqrt(1 - Math.min(1, l * 1.08)) * .62 * Math.min(dx, dy);
    if (r > .05) { c.beginPath(); c.arc(x + (i + .5) * dx, y + (j + .5) * dy, r, 0, 6.283); c.fill(); }
  }
}
function build(p) {
  const id = String(p.photo || ''), ratio = Number(p.ratio) || 1.3, w = Number(p.w) || 220, ih = w * ratio, B = w * .05, BB = w * .12, h = ih + B + BB;
  const o = new THREE.Group(), stand = DS.named(new THREE.Group(), 'photo'); o.add(stand);
  const foot = DS.box(w * .5, 3, 40, 'graphite.700', { bevel: .6 }); foot.position.z = -14; stand.add(foot);
  const card = new THREE.Group(); card.rotation.x = -.12; stand.add(card);
  const body = DS.box(w, h, 1.6, '#f6f1e7', { bevel: .4 }); body.position.z = -.8; card.add(DS.named(body, 'photo-card'));
  const print = DS.printFront(w, h, (c, cw, chh, s) => {
    const img = DS.asset(id);
    if (img) { if (p.color) c.drawImage(img.img, B, B, cw - 2 * B, ih); else halftone(c, img.img, B, B, cw - 2 * B, ih, w / 150); }
    else { c.fillStyle = '#d8d0c2'; c.fillRect(B, B, cw - 2 * B, ih); }
    if (p.caption) DS.text(c, String(p.caption), cw - B, chh - BB * .38, BB * .22, { face: 'label', col: 'inkSoft', align: 'right', track: .06 });
  }, { ppu: Math.max(4, 1100 / w), state: { r: '' } });
  print.material.depthWrite = true; print.position.set(0, h / 2, .05); card.add(DS.named(print, 'photo-print'));
  o.userData.k = { stand, card, print, id, h };
  return o;
}
function update(o, p, ch, x) {
  const k = o.userData.k, up = DS.ease.out(DS.clamp01(ch.up ?? 1)), t = x?.t ?? 0;
  DS.reprint(k.print, { r: DS.ready(k.id) });
  k.stand.visible = up > .002;
  k.card.rotation.set(-.12 - (1 - up) * (Math.PI / 2 - .12), Math.sin(t * .5) * .01 * (ch.sway ?? 1), 0);
}
