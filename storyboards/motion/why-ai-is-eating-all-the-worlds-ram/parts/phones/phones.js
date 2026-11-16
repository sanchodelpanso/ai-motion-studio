// Six phones standing on edge in a line (it-is-in-everything: one phone in six, gone): graphite phones on little stands,
// screens dark. Channels: coral (the last phone turns coral, 0 → 1), gone (it fades to a thin outline, 0 → 1).
function build(p) {
  const n = Math.max(1, Number(p.n) || 6), gap = Number(p.gap) || 74, o = new THREE.Group(), items = [];
  for (let i = 0; i < n; i++) {
    const it = DS.named(new THREE.Group(), `phone-${i + 1}`); it.position.x = i * gap; o.add(it);
    const stand = DS.box(56, 5, 30, 'graphite.700', { bevel: .6 }); it.add(stand);
    const ph = new THREE.Group(); ph.position.set(0, 4, 0); ph.rotation.x = Math.PI / 2 - .25; it.add(ph);
    const bodyM = DS.mat('graphite.500').clone();
    const body = new THREE.Mesh(new ADD.RoundedBoxGeometry(60, 8, 128, 2, 4).translate(0, 4, -64), bodyM); body.castShadow = true; ph.add(body);
    // (2026-11-16) a lock screen's faint light, so a phone reads as a phone and not a black slab
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(54, 120).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#12151b', roughness: .15, transparent: true, emissive: '#3a4f86', emissiveIntensity: .22 })); scr.position.set(0, 8.1, -64); ph.add(scr);
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(60, 8, 128).translate(0, 4, -64)), new THREE.LineBasicMaterial({ color: '#2a241d', transparent: true, opacity: 0 })); ph.add(edge);
    items.push({ bodyM, scr, edge });
  }
  o.userData.k = { items, base: new THREE.Color(DS.color('graphite.500')), coral: new THREE.Color(DS.color('ai')) };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, coral = DS.clamp01(ch.coral ?? 0), gone = DS.clamp01(ch.gone ?? 0), q = k.items[k.items.length - 1];
  q.bodyM.color.copy(k.base).lerp(k.coral, DS.ease.inOut(coral));
  const op = 1 - gone; q.bodyM.transparent = op < .999; q.bodyM.opacity = op; q.bodyM.depthWrite = op > .5;
  q.scr.material.opacity = op; q.edge.material.opacity = gone * .8;
}
