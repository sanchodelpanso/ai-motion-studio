// A title card (the experiment and rate-limit pictures, the sheets' header): a pale card with a thin dark rim and a
// soft shadow, its title in bold capitals (p.title; p.face strong, or numeral for the sheets' condensed heads) and a
// line under it (p.sub). It stands facing +z: turn the node to face the camera (p.tilt back by the camera's pitch);
// p.anchor left puts the node at its left end. in (0 → 1) it comes in.
function build(p) {
  const t = String(p.title ?? 'THE EXPERIMENT'), sub = String(p.sub ?? ''), px = Number(p.px) || 22, spx = px * .62, face = String(p.face || 'strong');
  const w = Math.max(textW(t, px, { face }), sub ? textW(sub, spx, { face: 'label' }) : 0) + px * 1.8, h = sub ? px * 3.3 : px * 2.7, o = new THREE.Group(), body = new THREE.Group(); body.name = 'title';
  const card = plate([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]], 4, mat('#f4f1e7'), { r: px * .32, b: 1.4 }); body.add(card);
  const print = decalFront(w, h, (c, W, H) => { write(c, t, px * .9, sub ? H * .35 : H / 2, px, { col: P.ink, face }); if (sub) write(c, sub, px * .9, H * .72, spx, { col: '#4a443b', face: 'label' }); }, { z: 2.05, ppu: 8 });
  body.add(print); if (p.anchor === 'left') body.position.x = w / 2;
  // p.tilt (degrees): it leans back to face a camera looking down that much (turn the node to the camera's yaw)
  const g = new THREE.Group(); g.add(body); if (Number(p.tilt)) g.rotation.x = -Number(p.tilt) * Math.PI / 180;
  o.add(g); o.userData.k = { body }; return o;
}
function update(o, p, ch) { const k = o.userData.k, inn = clamp01(ch.in ?? 1), e = 1 - Math.pow(1 - inn, 3); k.body.scale.setScalar(Math.max(.001, e)); k.body.visible = inn > .01; }
