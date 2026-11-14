// One byte on the move: a coral cube (14 mm, edges rounded) with a little light of its own (drawn in by the node's
// opacity).
function build(p) {
  const o = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: P.coral, emissive: P.coral, emissiveIntensity: .22, roughness: .42, metalness: 0, envMapIntensity: .6 });
  o.add(named(rbox(14, 14, 14, m, { r: 2.2 }), 'byte'));
  return o;
}

