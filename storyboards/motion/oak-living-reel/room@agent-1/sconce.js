// A wall sconce on the ribbed tile wall: a small round black steel backplate (4 cm deep, with its little switch knob),
// a 12 cm black steel arm reaching out and turning down to a dark brass collar, and a 14 cm opal glass globe held
// below it. Its back (the wall) is toward −z, it reaches out toward +z; footprint 16 wide × 26 deep, standing on
// y = 0 (the globe's foot), the node's transform lifts it to its height on the wall.
// Channels: lit (0 off: milky cream opal; 1 glowing warm with its light pooling on the tiles round it).
function build(p, x) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const R = 7, gz = 13 - R - 1, gy = R;              // the globe's centre: 6 cm out from the middle, its foot on y = 0
  const wallZ = -13, plateY = 18.5;
  // the dark brass of the collar: muted, darkened metal rather than bright gold
  const brass = cached('sconceBrassDark', () => new THREE.MeshStandardMaterial({ color: P.walnut, roughness: .4, metalness: .7 }));
  // backplate: a short black steel drum on the wall, its face toward +z
  const plate = cyl(3.6, 4, steel, 28); plate.rotation.x = Math.PI / 2; plate.position.set(0, plateY, wallZ); body.add(plate);
  // the switch: a little knob under the backplate
  const knob = rod([[0, 0, 0], [0, -1.6, 0]], .55, steel); knob.position.set(0, plateY - 3.4, wallZ + 2.2); body.add(knob);
  // the arm: out from the backplate's face, then a short turn down to the collar (12 cm of 0.6 cm steel rod)
  const arm = rod([[0, plateY, wallZ + 4], [0, plateY, gz - 2.2], [0, gy + R + 3.2, gz]], .6, steel); body.add(arm);
  // the collar: a short dark brass cup gripping the globe's neck, a thin steel lip under it
  const collar = cyl(2.3, 2.6, brass, 24, 1.9); collar.position.set(0, gy + R - .9, gz); body.add(collar);
  const lip = cyl(2.6, .5, steel, 24); lip.position.set(0, gy + R - 1.1, gz); body.add(lip);
  // the opal globe, its own glow
  const gm = glowMat(P.glow);
  const globe = new THREE.Mesh(keep('sconceGlobe', () => new THREE.SphereGeometry(R, 32, 22)), gm);
  globe.position.set(0, gy, gz); body.add(globe);
  // the warm light inside it, pooling on the tiles
  const light = lampLight(P.glow, 260); light.position.set(0, gy, gz); body.add(light);
  g.userData = { body, gm, light };
  return g;
}
function update(obj, p, ch, x) {
  const u = obj.userData;
  u.body.visible = (ch.in ?? 1) > .001;
  glow(u.gm, ch.lit ?? 0, u.light);
}
