// A callout tag, lettered as the creator's dissection letters its parts (ref-motherboard-dissection): flat to the screen
// whatever the camera does, never laid in the world's planes, and the same size in every frame: a real logo in its colours
// and one word in condensed capitals, no card under them; a thin ink leader that leaves the word's end level for a short
// run, then goes straight to the point it names (to: [x, y, z] from the tag's middle; none when left out), ending in a
// small dot. Drawn over the parts, as print over a picture. px: the word's height in frame px (34). on 0 → 1 it switches
// on (the type in, then its line); grey 0 → 1 turns its logo and word grey (soft ink).
const __cV = new THREE.Vector3(), __cQ = new THREE.Quaternion(), __cR = new THREE.Vector3(), __cS = new THREE.Vector3(), __cY = new THREE.Vector3(0, 1, 0);
function __cPx(cam, pos) {
  if (cam.isOrthographicCamera) return 900 * cam.zoom / (cam.top - cam.bottom);
  const z = -__cV.copy(pos).applyMatrix4(cam.matrixWorldInverse).z;
  return 900 / (2 * Math.max(1e-3, z) * Math.tan(cam.fov * Math.PI / 360));
}
function __cOver(m) { const c = m.material.clone(); c.depthTest = false; c.depthWrite = false; c.transparent = true; m.material = c; m.renderOrder = 40; return m; }
function __cSeg(r, a, b, k, th) { const L = a.distanceTo(b) * k; r.position.copy(a); r.scale.set(th, Math.max(1e-4, L), th); if (L > 1e-6) r.quaternion.setFromUnitVectors(__cY, __cS.copy(b).sub(a).normalize()); r.updateMatrixWorld(); }
function build(p) {
  const g = new THREE.Group(), w = Number(p.w) || 60, d = Number(p.d) || 24, word = String(p.word || ''), id = String(p.logo || '');
  const lwU = id ? d * .74 * (Number(p.lw) || 1) : 0;
  const draw = (c, cw, cd, s) => {
    const grey = s && s.grey, col = grey ? P.inkFaint : P.ink;
    const lh = cd * .74, lw = id ? lh * (Number(p.lw) || 1) : 0;
    if (id) logo(c, id, cd * .13, cd * .13, lw, lh, grey ? P.inkFaint : undefined);
    const wd = s && s.alt && p.word2 ? String(p.word2) : word;
    if (wd) txt(c, wd.toUpperCase(), (id ? lw + cd * .3 : cd * .13), cd * .5, cd * .5, { font: 'cond', weight: 800, col, base: 'middle', track: .04, max: cw - lw - cd * .45 });
  };
  const body = ink(w, d, draw, { ppu: 24, lit: false, flat: false, state: { grey: false, alt: false } });
  body.material.depthTest = false; body.material.depthWrite = false; body.renderOrder = 41;
  body.rotation.x = Math.PI / 2;
  const face = new THREE.Group(); face.add(body); g.add(face);
  // where the type ends: the leader leaves there when its point is to the right
  const cw = Math.min(w, (id ? d * .13 + lwU + d * .3 : d * .13) + Math.max(word.length, String(p.word2 || '').length) * d * .5 * .58 + d * .12);
  const to = Array.isArray(p.to) && p.to.length === 3 ? new THREE.Vector3(...p.to.map(Number)) : null;
  const U = { face, body, to, f: 0, px: Number(p.px) || 34 };
  if (to) {
    U.l1 = __cOver(rod([0, 0, 0], [0, 1, 0], .22, P.ink)); U.l2 = __cOver(rod([0, 0, 0], [0, 1, 0], .22, P.ink));
    U.end = __cOver(new THREE.Mesh(new THREE.SphereGeometry(.9, 12, 8), glow(P.ink)));
    g.add(U.l1, U.l2, U.end);
  }
  const A = new THREE.Vector3(), E = new THREE.Vector3(), O = new THREE.Vector3();
  const sync = (cam) => {
    g.updateWorldMatrix(true, false);
    g.getWorldQuaternion(__cQ).invert().multiply(cam.quaternion);
    face.quaternion.copy(__cQ);
    const ws = g.getWorldScale(O).x || 1, pu = __cPx(cam, g.getWorldPosition(O)) * ws, s = U.px / (d * .5 * pu);
    face.scale.setScalar(s); face.updateMatrixWorld(true);
    if (!to) return;
    __cR.set(1, 0, 0).applyQuaternion(__cQ);
    const side = to.dot(__cR) >= 0 ? 1 : -1, th = .7 / pu / .22;
    A.copy(__cR).multiplyScalar((side > 0 ? -w / 2 + cw : -w / 2 - d * .1) * s);
    E.copy(A).addScaledVector(__cR, side * 16 / pu);
    const f1 = Math.min(1, U.f * 3), f2 = Math.max(0, (U.f - .33) / .67);
    __cSeg(U.l1, A, E, f1, th); U.l1.visible = f1 > 0;
    __cSeg(U.l2, E, to, f2, th); U.l2.visible = f2 > 0;
    U.end.position.copy(to); U.end.scale.setScalar(2.6 / pu / .9); U.end.updateMatrixWorld(); U.end.visible = U.f > .97;
  };
  for (const m of [body, U.l1, U.l2, U.end]) if (m) m.onBeforeRender = (r, sc, cam) => sync(cam);
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const k = ease(ch.on ?? 1), u = g.userData;
  if (!u.quiet) { u.quiet = true; g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } }); }
  g.visible = k > .01;
  u.body.material.opacity = Math.max(0, Math.min(1, k * 1.6));
  u.f = Math.max(0, Math.min(1, (k - .35) / .6));
  reink(u.body, { grey: (ch.grey ?? 0) > .5, alt: (ch.alt ?? 0) > .5 });
}
