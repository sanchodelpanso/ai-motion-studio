function build(p) {
  const g = new THREE.Group();
  g.name = 'data-link';

  const start = new THREE.Vector3(0, 0, 0);
  const end = new THREE.Vector3(4100, 1050, -900);
  const dir = end.clone().sub(start);
  const len = dir.length();

  const lineMat = new THREE.LineBasicMaterial({ color: P.cyan, transparent: true, opacity: 0.9 });
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([start, end]), lineMat);
  g.add(line);

  const coneGeo = new THREE.CylinderGeometry(360, 45, len, 18, 1, true);
  coneGeo.translate(0, len / 2, 0);
  coneGeo.rotateX(Math.PI / 2);
  const coneMat = new THREE.MeshBasicMaterial({ color: P.cyan, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false });
  const cone = new THREE.Mesh(coneGeo, coneMat);
  cone.lookAt(end);
  g.add(cone);

  const packets = [];
  const pktGeo = new THREE.SphereGeometry(68, 12, 12);
  for (let i = 0; i < 12; i++) {
    const m = new THREE.Mesh(pktGeo, new THREE.MeshBasicMaterial({ color: P.cyanWhite, transparent: true, opacity: 0.95 }));
    g.add(m);
    packets.push(m);
  }

  const earth = new THREE.Group();
  earth.position.copy(end);
  const globe = new THREE.Mesh(
    new THREE.SphereGeometry(520, 24, 18),
    mat(P.lift, { rough: 0.55, metal: 0.15 })
  );
  earth.add(globe);
  const wire = new THREE.Mesh(
    new THREE.SphereGeometry(532, 16, 12),
    new THREE.MeshBasicMaterial({ color: P.cyan, wireframe: true, transparent: true, opacity: 0.42 })
  );
  earth.add(wire);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(580, 625, 36),
    new THREE.MeshBasicMaterial({ color: P.cyanSoft, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
  );
  ring.rotation.y = 0.65;
  earth.add(ring);
  g.add(earth);

  g.userData = { start, end, line, lineMat, cone, coneMat, packets, earth, wire };
  return g;
}

function update(g, p, ch) {
  const u = g.userData;
  const beam = clamp01(ch && ch.beam != null ? ch.beam : 0);
  const pulse = ch && ch.pulse != null ? ch.pulse : 0;
  g.visible = beam > 0.005;
  if (!g.visible) return;

  const k = eio(beam);
  u.lineMat.opacity = 0.9 * k;
  u.coneMat.opacity = 0.13 * k;
  u.cone.scale.set(1, 1, Math.max(0.01, k));
  u.earth.scale.setScalar(0.2 + 0.8 * k);
  u.wire.rotation.y = pulse * Math.PI * 1.2;

  for (let i = 0; i < u.packets.length; i++) {
    const f = ((i / u.packets.length) + pulse * 3.5) % 1;
    const vis = f <= k;
    u.packets[i].visible = vis;
    if (vis) {
      u.packets[i].position.lerpVectors(u.start, u.end, f);
      const s = 0.65 + 0.55 * Math.sin(f * Math.PI);
      u.packets[i].scale.setScalar(s);
    }
  }

  HUD.obj.earth = u.earth;
}