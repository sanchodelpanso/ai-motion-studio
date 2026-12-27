function build(p) {
  const g = new THREE.Group();
  g.name = 'data-link';

  const start = new THREE.Vector3(0, 0, 0);
  const end = new THREE.Vector3(3650, 720, 480);
  const dir = end.clone().sub(start);
  const len = dir.length();
  const unitDir = dir.clone().normalize();
  const beamQuat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), unitDir);

  // 1. Core telemetry laser axis + tapered volumetric Ka-band RF cone
  const lineMat = new THREE.LineBasicMaterial({ color: P.cyanWhite, transparent: true, opacity: 0.92 });
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([start, end]), lineMat);
  g.add(line);

  const coneGeo = new THREE.CylinderGeometry(340, 32, len, 28, 1, true);
  coneGeo.translate(0, len / 2, 0);
  coneGeo.rotateX(Math.PI / 2);
  const coneMat = new THREE.MeshBasicMaterial({
    color: P.cyan,
    transparent: true,
    opacity: 0.10,
    side: THREE.DoubleSide,
    depthWrite: false,
    toneMapped: false,
  });
  const cone = new THREE.Mesh(coneGeo, coneMat);
  cone.quaternion.copy(beamQuat);
  g.add(cone);

  // 2. Expanding RF carrier wave rings propagating from Roman's dish toward Earth
  const rings = [];
  const ringGeo = new THREE.TorusGeometry(1, 0.042, 8, 36);
  for (let i = 0; i < 6; i++) {
    const rMat = new THREE.MeshBasicMaterial({ color: P.cyan, transparent: true, opacity: 0.65, toneMapped: false });
    const ring = new THREE.Mesh(ringGeo, rMat);
    ring.quaternion.copy(beamQuat);
    g.add(ring);
    rings.push({ mesh: ring, mat: rMat });
  }

  // 3. Sleek elongated luminous data-burst capsules streaming along the link
  const packets = [];
  const pktGeo = new THREE.CylinderGeometry(24, 24, 210, 10);
  pktGeo.rotateX(Math.PI / 2);
  for (let i = 0; i < 14; i++) {
    const pMat = new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? P.cyanWhite : P.cyan, transparent: true, opacity: 0.95, toneMapped: false });
    const m = new THREE.Mesh(pktGeo, pMat);
    m.quaternion.copy(beamQuat);
    g.add(m);
    packets.push({ mesh: m, mat: pMat, offset: ((i % 5) - 2) * 34 });
  }

  // 4. High-fidelity NASA Blue Marble Earth target with atmospheric Fresnel rim & orbital reticle
  const earth = new THREE.Group();
  earth.position.copy(end);
  const R = 680;
  const earthTex = typeof __tex === 'function' ? __tex('earth') : null;
  const globeMat = new THREE.MeshStandardMaterial({
    color: earthTex ? '#FFFFFF' : '#20588A',
    map: earthTex || null,
    roughness: 0.62,
    metalness: 0.08,
    envMapIntensity: 0.85,
  });
  const globe = new THREE.Mesh(new THREE.SphereGeometry(R, 48, 36), globeMat);
  globe.rotation.z = 23.4 * Math.PI / 180; // Earth axial tilt
  globe.rotation.y = 1.65; // Show sunlit continents/oceans facing camera
  earth.add(globe);

  // Subtle cyan-blue atmospheric rim halo
  const atmoMat = new THREE.MeshBasicMaterial({
    color: P.cyan,
    transparent: true,
    opacity: 0.16,
    side: THREE.BackSide,
    depthWrite: false,
    toneMapped: false,
  });
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(R * 1.075, 36, 28), atmoMat);
  earth.add(atmo);

  // Crisp orbital telemetry reticle ring around Earth
  const orbitRing = new THREE.Mesh(
    new THREE.RingGeometry(R * 1.16, R * 1.195, 64),
    new THREE.MeshBasicMaterial({ color: P.cyanSoft, transparent: true, opacity: 0.55, side: THREE.DoubleSide, toneMapped: false })
  );
  orbitRing.rotation.x = 0.42;
  orbitRing.rotation.y = 0.55;
  earth.add(orbitRing);

  // Glowing Deep Space Network ground-station receiver lock dot on Earth's facing limb
  const dsnPin = new THREE.Mesh(
    new THREE.SphereGeometry(42, 16, 16),
    new THREE.MeshBasicMaterial({ color: P.cyanWhite, toneMapped: false })
  );
  dsnPin.position.copy(unitDir.clone().multiplyScalar(-R * 1.02));
  earth.add(dsnPin);

  g.add(earth);

  // Lateral perpendicular vector for slight multi-stream packet spread
  const perp = new THREE.Vector3(0, 1, 0).cross(unitDir).normalize();

  g.userData = { start, end, unitDir, perp, lineMat, cone, coneMat, rings, packets, earth, globe, globeMat, atmoMat, earthTexBound: !!earthTex };
  return g;
}

function update(g, p, ch) {
  const u = g.userData;
  const beam = clamp01(ch && ch.beam != null ? ch.beam : 0);
  const pulse = ch && ch.pulse != null ? ch.pulse : 0;
  g.visible = beam > 0.005;
  if (!g.visible) return;

  if (!u.earthTexBound && typeof __tex === 'function') {
    const t = __tex('earth');
    if (t) {
      u.globeMat.map = t;
      u.globeMat.color.set('#FFFFFF');
      u.globeMat.needsUpdate = true;
      u.earthTexBound = true;
    }
  }

  const k = eio(beam);
  u.lineMat.opacity = 0.90 * k;
  u.coneMat.opacity = 0.10 * k;
  u.cone.scale.set(1, 1, Math.max(0.01, k));
  u.earth.scale.setScalar(0.25 + 0.75 * k);
  u.atmoMat.opacity = 0.17 * k;
  u.globe.rotation.y = 1.65 + pulse * 0.45;

  // Expanding RF carrier rings
  for (let i = 0; i < u.rings.length; i++) {
    const f = ((i / u.rings.length) + pulse * 2.2) % 1;
    const vis = f <= k && f > 0.04 && f < 0.86;
    u.rings[i].mesh.visible = vis;
    if (vis) {
      u.rings[i].mesh.position.lerpVectors(u.start, u.end, f);
      const rad = 55 + f * 285;
      u.rings[i].mesh.scale.set(rad, rad, rad);
      u.rings[i].mat.opacity = 0.65 * Math.sin(f * Math.PI) * k;
    }
  }

  // Streaming data-burst capsules
  for (let i = 0; i < u.packets.length; i++) {
    const f = ((i / u.packets.length) + pulse * 3.8) % 1;
    const vis = f <= k && f < 0.92;
    u.packets[i].mesh.visible = vis;
    if (vis) {
      u.packets[i].mesh.position.lerpVectors(u.start, u.end, f);
      u.packets[i].mesh.position.addScaledVector(u.perp, u.packets[i].offset * (0.25 + 0.85 * f));
      u.packets[i].mat.opacity = (0.35 + 0.65 * Math.sin(f * Math.PI)) * k;
    }
  }

  HUD.obj.earth = u.earth;
}