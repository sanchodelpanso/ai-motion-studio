// One byte on the move (the creator's reference): a coral cube (14 mm, edges rounded) like coloured resin, light coming
// through it and a glow of its own that blooms a little (drawn in by the node's opacity).
function build(p) {
  const o = new THREE.Group();
  const m = new THREE.MeshPhysicalMaterial({ color: P.coral, emissive: P.coral, emissiveIntensity: 1.25, roughness: .28, metalness: 0, transmission: .3, thickness: 12, ior: 1.45, clearcoat: .7, clearcoatRoughness: .2 });
  o.add(named(rbox(14, 14, 14, m, { r: 2.2 }), 'byte'));
  return o;
}
