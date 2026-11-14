// An empty place on the road: a pane of clear glass (130 × 96 mm, 5 thick, its edges polished) standing in a slim
// brushed-aluminium foot, nothing behind it. Turned to face params.yaw; drawn in by the node's opacity.
const W = 130, H = 96, T = 5;

function build(p) {
  const o = new THREE.Group(), root = named(new THREE.Group(), 'glass'); o.add(root);
  root.rotation.y = (p.yaw ?? 40) * Math.PI / 180;
  root.add(named(rbox(W + 14, 4, 16, metal('#c9ccd0', .28), { r: 1.4 }), 'foot'));
  const glassMat = new THREE.MeshPhysicalMaterial({ color: '#f2faf8', roughness: .03, metalness: 0, transmission: .94, thickness: T, ior: 1.5, envMapIntensity: 1.3, transparent: true, opacity: 1 });
  const pane = named(rbox(W, H, T, glassMat, { r: 1.2, cast: false }), 'pane');
  pane.position.y = 2; root.add(pane);
  return o;
}

