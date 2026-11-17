// A real photograph as a die-cut print lying on the desk (the flashback frame's Grove and Moore): a black-and-white
// halftone of a cut-out (its ground removed), a white border following the outline, its shadow following it too.
// params.photo (the cut-out asset), params.crop [x0, y0, x1, y1] (shares of the picture), params.w (mm).
function halftone(c, img, sx, sy, sw, sh, x, y, w, h, cell) {
  const cw = Math.max(8, Math.round(w / cell)), chh = Math.max(8, Math.round(h / cell));
  const sc = document.createElement('canvas'); sc.width = cw; sc.height = chh; const g = sc.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, cw, chh); g.drawImage(img, sx, sy, sw, sh, 0, 0, cw, chh);
  let px; try { px = g.getImageData(0, 0, cw, chh).data; } catch { c.drawImage(img, sx, sy, sw, sh, x, y, w, h); return; }
  c.fillStyle = '#f1eadd'; c.fillRect(x, y, w, h); c.fillStyle = '#1f1a16';
  const dx = w / cw, dy = h / chh;
  for (let j = 0; j < chh; j++) for (let i = 0; i < cw; i++) { const q = (j * cw + i) * 4, l = (.299 * px[q] + .587 * px[q + 1] + .114 * px[q + 2]) / 255, r = Math.sqrt(1 - Math.min(1, l * 1.06)) * .64 * Math.min(dx, dy); if (r > .05) { c.beginPath(); c.arc(x + (i + .5) * dx, y + (j + .5) * dy, r, 0, 6.283); c.fill(); } }
}
function build(p) {
  const id = String(p.photo || ''), cr = (Array.isArray(p.crop) ? p.crop : [0, 0, 1, 1]).map(Number), w = Number(p.w) || 240, ratio = Number(p.ratio) || 1, ih = w * ratio, M = w * .035;
  const draw = (c, W, H) => {
    const a = DS.asset(id); if (!a) return;
    const sx = cr[0] * a.w, sy = cr[1] * a.h, sw = (cr[2] - cr[0]) * a.w, sh = (cr[3] - cr[1]) * a.h, k = c.getTransform().a, PW = Math.round(W * k), PH = Math.round(H * k);
    const sil = document.createElement('canvas'); sil.width = PW; sil.height = PH; const s2 = sil.getContext('2d');
    s2.drawImage(a.img, sx, sy, sw, sh, M * k, M * k, w * k, ih * k); s2.globalCompositeOperation = 'source-in'; s2.fillStyle = '#fbf8f1'; s2.fillRect(0, 0, PW, PH);
    const ht = document.createElement('canvas'); ht.width = PW; ht.height = PH; const hx = ht.getContext('2d');
    hx.scale(k, k); halftone(hx, a.img, sx, sy, sw, sh, M, M, w, ih, w / 150); hx.setTransform(1, 0, 0, 1, 0, 0);
    hx.globalCompositeOperation = 'destination-in'; hx.drawImage(a.img, sx, sy, sw, sh, M * k, M * k, w * k, ih * k);
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
    for (let i = 0; i < 28; i++) { const an = i / 28 * 6.283; c.drawImage(sil, Math.cos(an) * M * k * .9, Math.sin(an) * M * k * .9); }
    c.drawImage(sil, 0, 0); c.drawImage(ht, 0, 0); c.restore();
  };
  const m = DS.print(w + 2 * M, ih + 2 * M, draw, { ppu: Math.max(3, 700 / w), y: Number(p.y ?? 2), state: { r: '' }, depthWrite: true });
  m.material.alphaTest = .5; m.castShadow = true; m.material.side = THREE.DoubleSide;
  m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: m.material.map, alphaTest: .5, side: THREE.DoubleSide });
  m.renderOrder = 2;
  const o = new THREE.Group(); o.add(DS.named(m, 'photo')); o.userData.k = { m, id };
  return o;
}
function update(o) { const k = o.userData.k; DS.reprint(k.m, { r: DS.ready(k.id) }); }
