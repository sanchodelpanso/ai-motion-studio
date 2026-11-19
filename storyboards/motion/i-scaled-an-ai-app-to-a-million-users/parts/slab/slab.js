// A big photo as a heavy block: the photo printed on a thick slab, its front edge stamped with its size. params.photo
// (an asset), params.w, params.d, params.t (mm), params.stamp (e.g. "5 MB · JPG").
function build(p) {
  const W = Number(p.w) || 220, D = Number(p.d) || 165, T = Number(p.t) || 45, photo = String(p.photo || ''), stamp = String(p.stamp || '');
  const body = DS.box(W, T, D, '#f2efe8', { bevel: 'soft' }); body.castShadow = true; body.receiveShadow = true;
  const top = DS.print(W - 8, D - 8, (c, w, h) => {
    const img = DS.asset(photo); c.fillStyle = '#f2efe8'; c.fillRect(0, 0, w, h); if (!img) return;
    const s = Math.max(w / img.w, h / img.h); c.drawImage(img.img, (w - img.w * s) / 2, (h - img.h * s) / 2, img.w * s, img.h * s);
    c.globalCompositeOperation = 'lighten'; c.fillStyle = '#3a3835'; c.fillRect(0, 0, w, h);
  }, { ppu: 4, y: T + .1, state: { ready: DS.ready(photo) } });
  top.renderOrder = 1;
  // the stamp on the front edge (+z), facing the camera
  const edge = DS.print(W - 10, T - 8, (c, w, h) => { c.fillStyle = '#f2efe8'; c.fillRect(0, 0, w, h); DS.text(c, stamp, w / 2, h / 2, Math.min(h * .62, (w - 10) / Math.max(1, DS.textWidth(stamp, 1, { face: 'strong' }))), { face: 'strong', col: '#2a2622', align: 'center', base: 'middle' }); }, { ppu: 5, lit: false });
  edge.rotation.x = Math.PI / 2; edge.position.set(0, T / 2, D / 2 + .3); edge.renderOrder = 1;
  const o = new THREE.Group(); o.add(DS.named(body, 'slab')); o.add(DS.named(top, 'slab-photo')); o.add(DS.named(edge, 'slab-stamp'));
  o.userData.k = { print: top, photo };
  return o;
}
function update(o, p, ch) { DS.reprint(o.userData.k.print, { ready: DS.ready(o.userData.k.photo) }); }
