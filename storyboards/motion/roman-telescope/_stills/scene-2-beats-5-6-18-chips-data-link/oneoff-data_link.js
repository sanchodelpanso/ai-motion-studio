function build(p) {
  const g = new THREE.Group();
  const start = new THREE.Vector3(-1400, -400, 1200);
  const end = new THREE.Vector3(3600, 1300, -1400);
  const dir = new THREE.Vector3().subVectors(end, start);
  const len = dir.length();

  // Main faint beam
  const beamGeo = new THREE.CylinderGeometry(35, 160, len, 16, 1, true);
  const beamMat = new THREE.MeshBasicMaterial({ color: P.cyan, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false });
  const beam = new THREE.Mesh(beamGeo, beamMat);
  beam.position.copy(start).addScaledVector(dir, 0.5);
  beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  g.add(beam);

  // Core laser line + 7 bright cyan data packet pulses along the beam
  const pulseMat = glowMat(P.cyanWhite, 2.0);
  for (let i = 0; i < 7; i++) {
    const f = 0.08 + i * 0.13;
    const pulse = new THREE.Mesh(new THREE.CylinderGeometry(55, 55, 220, 12), pulseMat);
    pulse.position.copy(start).addScaledVector(dir, f);
    pulse.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    g.add(pulse);
  }

  // Small Earth target at end of stream (deep blue ocean + cyan atmosphere ring)
  const earth = new THREE.Mesh(new THREE.SphereGeometry(520, 28, 20), mat('#1A4B8C', { rough: 0.45, metal: 0.1 }));
  earth.position.copy(end);
  g.add(earth);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(620, 18, 10, 48), glowMat(P.cyan, 1.4));
  ring.position.copy(end);
  ring.rotation.y = 0.6;
  g.add(ring);

  HUD.obj['link'] = g;
  return g;
}
function update(g, p, ch) {}