// The taxi: generated through Higgsfield from a product picture and made ready in Blender (blender/models/uth/taxi.py):
// matte ceramic, grey glass. Its number (p.text) is printed on both rear doors and on the boot lid: each print finds the
// body under it and lies on it. Its nose points to +z. lamp (0 → 1) lights the roof sign; lock and lock2 (0 → 1) ring
// the rear door facing −x in teal, once and a second time on top (two rides holding one door).
function build(p) {
  const s = String(p.text ?? '714'), k = { prints: [], rings: [] };
  const print = (w, d, px, col) => decal(w, d, (c, W, H) => write(c, s, W / 2, H / 2 + .4, px, { align: 'center', col, face: 'code' }), { ppu: 14 });
  const ring = (w, d, lw) => { const m = decal(w, d, (c, W, H) => { c.strokeStyle = '#ffffff'; c.lineWidth = lw; c.beginPath(); c.roundRect(lw, lw, W - 2 * lw, H - 2 * lw, 5); c.stroke(); }, { lit: false, glow: 1, ppu: 12 }); m.material.color.set(P.tealGlow).multiplyScalar(1.7); m.material.opacity = 0; m.userData.dim = 0; return m; };
  // p.tone under 1: a little less white, for a close view (surfaces turned to the key light clip and bloom)
  const tone = Number(p.tone) || 1;
  const g = model(String(p.src), { ...(tone < 1 && { skin: { ceramic: () => mat('#' + new THREE.Color(P.clay).multiplyScalar(tone).getHexString(), { own: true }) } }), ready: (grp, m) => {
    grp.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(grp.matrixWorld).invert(), ray = new THREE.Raycaster(), meshes = []; m.traverse(q => { if (q.isMesh) meshes.push(q); });
    // a print laid on the body: found along a ray from outside (the group's own frame, mm), turned to read upright
    const stick = (o, from, dir, basis, lift) => {
      const a = new THREE.Vector3(...from).applyMatrix4(grp.matrixWorld), b = new THREE.Vector3(...dir).transformDirection(grp.matrixWorld);
      ray.set(a, b); const hit = ray.intersectObjects(meshes, false)[0]; if (!hit) { o.visible = false; return; }
      const pt = hit.point.clone().applyMatrix4(inv), n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld).transformDirection(inv);
      const q0 = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(...basis.map(v => new THREE.Vector3(...v)))), n0 = new THREE.Vector3(...basis[1]);
      o.quaternion.copy(new THREE.Quaternion().setFromUnitVectors(n0, n.lerp(n0, .5).normalize())).multiply(q0); o.position.copy(pt).addScaledVector(n0, lift ?? .9);
    };
    const L = [[0, 0, 1], [-1, 0, 0], [0, -1, 0]], R = [[0, 0, -1], [1, 0, 0], [0, -1, 0]], T = [[-1, 0, 0], [0, 1, 0], [0, 0, -1]];
    stick(k.prints[0], [-200, 52, -42], [1, 0, 0], L); stick(k.prints[1], [200, 52, -42], [-1, 0, 0], R); stick(k.prints[2], [0, 300, -128], [0, -1, 0], T);
    stick(k.rings[0], [-200, 50, -42], [1, 0, 0], L, 1.6); stick(k.rings[1], [-200, 50, -42], [1, 0, 0], L, 2.3);
  } });
  g.name = 'taxi';
  k.prints = [print(64, 30, 19, P.ink), print(64, 30, 19, P.ink), print(58, 26, 17, P.ink)]; k.rings = [ring(74, 50, 2.2), ring(84, 60, 2.2)];
  k.lamp = glow('#ffe9b6', 62, 0); k.lamp.position.set(0, 110, -12); k.cap = at(slab(46, 2.4, 16, glowMat('#ffedc2', 1), { r: 2, b: .8 }), 0, 110.6, -12);
  k.prints.forEach(o => g.add(o)); k.rings.forEach(o => g.add(o)); g.add(k.lamp, k.cap); g.userData.k = k;
  return g;
}
function update(g, p, ch) {
  const k = g.userData.k, l = clamp01(ch.lamp);
  k.lamp.material.opacity = .05 * l; k.cap.material.emissiveIntensity = .1 + .42 * l;
  k.rings[0].material.opacity = clamp01(ch.lock); k.rings[1].material.opacity = clamp01(ch.lock2);
  k.rings[0].scale.setScalar(1.25 - .25 * snap(clamp01(ch.lock))); k.rings[1].scale.setScalar(1.25 - .25 * snap(clamp01(ch.lock2)));
}
