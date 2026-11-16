// A real photograph as a print standing on the table (sheet A1's portraits): a halftone in black and warm white (or
// params.color true for the photo's own colours) on a small foot, leaning back a little. With params.cut (a cut-out of
// the photo, its ground removed: 2026-11-16) it is A1's die-cut: the people alone, a white border following their
// outline, and its shadow following it too; without, the photo inside a white border card. params.caption (its date
// and credit) is printed on the border's foot (or on a small white tab under the cut-out). params.photo (asset id),
// params.w the print's width (mm), params.ratio the picture's height over its width. Channels: up (it stands up from
// lying flat, 0 → 1), sway (from the clock).
function halftone(c, img, x, y, w, h, cell) {
  // the photo's light, cell by cell, as dots on warm white (the newspaper print the sheet draws)
  const cw = Math.max(8, Math.round(w / cell)), chh = Math.max(8, Math.round(h / cell));
  const sc = document.createElement('canvas'); sc.width = cw; sc.height = chh; const sx = sc.getContext('2d', { willReadFrequently: true });
  sx.fillStyle = '#ffffff'; sx.fillRect(0, 0, cw, chh); sx.drawImage(img, 0, 0, cw, chh);
  let px; try { px = sx.getImageData(0, 0, cw, chh).data; } catch { c.drawImage(img, x, y, w, h); return; }
  c.fillStyle = '#f1eadd'; c.fillRect(x, y, w, h); c.fillStyle = '#1f1a16';
  const dx = w / cw, dy = h / chh;
  for (let j = 0; j < chh; j++) for (let i = 0; i < cw; i++) {
    const q = (j * cw + i) * 4, l = (.299 * px[q] + .587 * px[q + 1] + .114 * px[q + 2]) / 255, r = Math.sqrt(1 - Math.min(1, l * 1.06)) * .64 * Math.min(dx, dy);
    if (r > .05) { c.beginPath(); c.arc(x + (i + .5) * dx, y + (j + .5) * dy, r, 0, 6.283); c.fill(); }
  }
}
// the die-cut: a white outline round the cut-out (its alpha spread by M), the halftone kept to the cut-out itself
function dieCut(c, a, M, iw, ih, cell) {
  const k = c.getTransform().a, PW = Math.max(2, Math.round((iw + 2 * M) * k)), PH = Math.max(2, Math.round((ih + 2 * M) * k));
  const sil = document.createElement('canvas'); sil.width = PW; sil.height = PH; const sx = sil.getContext('2d');
  sx.drawImage(a.img, M * k, M * k, iw * k, ih * k); sx.globalCompositeOperation = 'source-in'; sx.fillStyle = '#fbf8f1'; sx.fillRect(0, 0, PW, PH);
  const ht = document.createElement('canvas'); ht.width = PW; ht.height = PH; const hx = ht.getContext('2d');
  hx.scale(k, k); halftone(hx, a.img, M, M, iw, ih, cell); hx.setTransform(1, 0, 0, 1, 0, 0);
  hx.globalCompositeOperation = 'destination-in'; hx.drawImage(a.img, M * k, M * k, iw * k, ih * k);
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
  for (let i = 0; i < 32; i++) { const an = i / 32 * 6.283; c.drawImage(sil, Math.cos(an) * M * k * .92, Math.sin(an) * M * k * .92); }
  c.drawImage(sil, 0, 0); c.drawImage(ht, 0, 0);
  c.restore();
}
function build(p) {
  const id = String(p.photo || ''), cut = String(p.cut || ''), ratio = Number(p.ratio) || 1.3, w = Number(p.w) || 220, ih = w * ratio;
  const B = w * .05, BB = w * .12, M = w * .028, TAB = w * .075;
  const h = cut ? ih + 2 * M + TAB : ih + B + BB, pw = cut ? w + 2 * M : w;
  const o = new THREE.Group(), stand = DS.named(new THREE.Group(), 'photo'); o.add(stand);
  const foot = DS.box(w * .5, 3, 40, 'graphite.700', { bevel: .6 }); foot.position.z = -14; stand.add(foot);
  const card = new THREE.Group(); card.rotation.x = -.12; stand.add(card);
  const body = DS.box(w, h, 1.6, '#f6f1e7', { bevel: .4 }); body.position.z = -.8; body.visible = !cut; card.add(DS.named(body, 'photo-card'));
  const print = DS.printFront(pw, h, (c, cw, chh) => {
    const a = DS.asset(cut || id);
    if (cut) {
      if (a) dieCut(c, a, M, cw - 2 * M, ih, w / 170);
      if (p.caption) {
        const tw = DS.textWidth(String(p.caption), TAB * .32, { face: 'label', track: .06 }) + TAB * .9, ty = M + ih + M * .2;
        c.fillStyle = '#fbf8f1'; DS.rr(c, cw - M - tw, ty - M * .6, tw, TAB * .82, TAB * .2); c.fill();
        DS.text(c, String(p.caption), cw - M - TAB * .45, ty - M * .6 + TAB * .41, TAB * .32, { face: 'label', col: 'inkSoft', align: 'right', base: 'middle', track: .06 });
      }
      return;
    }
    if (a) { if (p.color) c.drawImage(a.img, B, B, cw - 2 * B, ih); else halftone(c, a.img, B, B, cw - 2 * B, ih, w / 150); }
    else { c.fillStyle = '#d8d0c2'; c.fillRect(B, B, cw - 2 * B, ih); }
    if (p.caption) DS.text(c, String(p.caption), cw - B, chh - BB * .38, BB * .22, { face: 'label', col: 'inkSoft', align: 'right', track: .06 });
  }, { ppu: Math.max(4, 1100 / w), state: { r: '' } });
  print.material.depthWrite = true; print.position.set(0, h / 2, .05); card.add(DS.named(print, 'photo-print'));
  if (cut) {
    // the cut-out casts the shadow of its outline, and only its outline hides what is behind it
    print.material.alphaTest = .5; print.castShadow = true;
    print.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: print.material.map, alphaTest: .5, side: THREE.DoubleSide });
    print.material.side = THREE.DoubleSide;
  }
  o.userData.k = { stand, card, print, id: cut || id, h };
  return o;
}
function update(o, p, ch, x) {
  const k = o.userData.k, up = DS.ease.out(DS.clamp01(ch.up ?? 1)), t = x?.t ?? 0;
  DS.reprint(k.print, { r: DS.ready(k.id) });
  k.stand.visible = up > .002;
  k.card.rotation.set(-.12 - (1 - up) * (Math.PI / 2 - .12), Math.sin(t * .5) * .01 * (ch.sway ?? 1), 0);
}
