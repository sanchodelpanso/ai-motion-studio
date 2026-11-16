// A 1970s–80s memory chip at three times life size: a black plastic (or params.body ceramic) package, two rows of silver
// legs, the maker's logo (params.logo, asset id) printed in white on its top with params.mark under it. Channel glow: a
// soft highlight round it; channel pale.
function build(p) {
  const L = Number(p.l) || 62, W = 20, H = 8, lift = 5, n = Math.max(4, Math.round(L / 7)), o = new THREE.Group(), g = DS.named(new THREE.Group(), 'dip'); o.add(g);
  const body = DS.box(L, H, W, p.body || '#1d1c1e', { bevel: 1.1 }); body.position.y = lift; g.add(body);
  const notch = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 1, 20, 1, false, 0, Math.PI), DS.mat('#111')); notch.rotation.set(0, Math.PI / 2, 0); notch.position.set(-L / 2, lift + H - .4, 0); g.add(notch);
  const legG = DS.shared('dipLeg', () => {
    const s = new THREE.Shape(); s.moveTo(0, 5.6); s.lineTo(2.4, 5.6); s.lineTo(3.1, 1.6); s.lineTo(3.1, 0); s.lineTo(2.4, 0); s.lineTo(2.4, 1.6); s.lineTo(1.8, 5.0); s.lineTo(0, 5.0);
    const e = new THREE.ExtrudeGeometry(s, { depth: 2, bevelEnabled: false }); e.translate(0, 0, -1); return e;
  });
  const legs = new THREE.InstancedMesh(legG, DS.mat('solder'), n * 2), m = new THREE.Object3D(); let k = 0;
  for (let i = 0; i < n; i++) { const x = -L / 2 + 4 + i * (L - 8) / (n - 1); for (const s of [1, -1]) { m.position.set(x, 0, s * W / 2); m.rotation.set(0, s > 0 ? -Math.PI / 2 : Math.PI / 2, 0); m.updateMatrix(); legs.setMatrixAt(k++, m.matrix); } }
  legs.castShadow = true; g.add(legs);
  const id = String(p.logo || ''), mark = String(p.mark || '');
  const top = DS.print(L * .78, W * .74, (c, cw, cd) => {
    const ok = id && DS.logo(c, id, cw * .06, cd * .04, cw * .88, cd * .52, { tint: '#f1ebe0' });
    if (!ok && p.word) DS.text(c, String(p.word), cw / 2, cd * .3, cd * .28, { face: 'strong', col: '#f1ebe0', align: 'center', base: 'middle', caps: true });
    if (mark) DS.text(c, mark, cw / 2, cd * .8, cd * .2, { face: 'code', col: '#d9d1c4', align: 'center', base: 'middle' });
  }, { ppu: 24, state: { r: '' } });
  top.position.y = lift + H + .04; g.add(top);
  const halo = new THREE.Mesh(new THREE.RingGeometry(40, 54, 48), new THREE.MeshBasicMaterial({ color: '#fff2d8', transparent: true, opacity: 0, depthWrite: false }));
  halo.rotation.x = -Math.PI / 2; halo.position.y = .4; o.add(halo);
  o.userData.k = { g, top, halo, id };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k;
  DS.reprint(k.top, { r: DS.ready(k.id) });
  k.halo.material.opacity = DS.clamp01(ch.glow ?? 0) * .55;
  DS.state(k.g, { pale: DS.clamp01(ch.pale ?? 0) });
}
