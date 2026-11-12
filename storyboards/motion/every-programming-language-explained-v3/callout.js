// A callout tag, lettered as the creator's dissection letters its parts (ref-motherboard-dissection): flat to the screen
// whatever the camera does, never laid in the world's planes, and the same size in every frame: a real logo in its colours
// and one word in condensed capitals, no card under them; a thin ink leader that leaves the word's end level for a short
// run, then goes straight to the point it names (to: [x, y, z] from the tag's middle; none when left out), ending in a
// small dot. Drawn over the parts, as print over a picture. px: the word's height in frame px (34). on 0 → 1 it switches
// on (the type in, then its line); grey 0 → 1 turns its logo and word grey (soft ink).
const __cV = new THREE.Vector3(), __cQ = new THREE.Quaternion(), __cR = new THREE.Vector3(), __cS = new THREE.Vector3(), __cU = new THREE.Vector3(), __cY = new THREE.Vector3(0, 1, 0);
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
  // a logo alone (no word, creator 2026-11-12: "logo is enough"): the logo fills the tag, its leader leaves its edge
  const only = !word && !!id;
  const draw = (c, cw, cd, s) => {
    const grey = s && s.grey, col = grey ? P.inkFaint : P.ink;
    if (only && id === 'asm-logo') {
      // assembly has no logo of its own: a chip badge drawn here (pins round a light body, ASM in mono)
      const S = Math.min(cw, cd) * .92, x0 = (cw - S) / 2, y0 = (cd - S) / 2, u = S / 120, body = grey ? '#b9c6d8' : '#f2f5fa', ink2 = grey ? '#7f8ea6' : '#1c2638';
      c.fillStyle = grey ? '#a9b6c9' : '#dfe5ee';
      for (const t of [30, 48, 66, 84]) { c.fillRect(x0 + t * u, y0 + 4 * u, 6 * u, 14 * u); c.fillRect(x0 + t * u, y0 + 102 * u, 6 * u, 14 * u); c.fillRect(x0 + 4 * u, y0 + t * u, 14 * u, 6 * u); c.fillRect(x0 + 102 * u, y0 + t * u, 14 * u, 6 * u); }
      c.fillStyle = body; rr(c, x0 + 16 * u, y0 + 16 * u, 88 * u, 88 * u, 12 * u); c.fill();
      c.strokeStyle = grey ? '#9aa8bd' : '#c3cdda'; c.lineWidth = 2 * u; rr(c, x0 + 22 * u, y0 + 22 * u, 76 * u, 76 * u, 8 * u); c.stroke();
      c.fillStyle = '#9aa8bd'; c.beginPath(); c.arc(x0 + 30 * u, y0 + 30 * u, 3.2 * u, 0, Math.PI * 2); c.fill();
      txt(c, 'ASM', x0 + 60 * u, y0 + 71 * u, 30 * u, { font: 'mono', weight: 500, col: ink2, align: 'center', track: .03 });
      return;
    }
    if (only) { logo(c, id, cd * .04, cd * .04, cw - cd * .08, cd * .92, grey ? '#9fb2cf' : undefined); return; }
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
  const cw = only ? w : Math.min(w, (id ? d * .13 + lwU + d * .3 : d * .13) + Math.max(word.length, String(p.word2 || '').length) * d * .5 * .58 + d * .12);
  const to = Array.isArray(p.to) && p.to.length === 3 ? new THREE.Vector3(...p.to.map(Number)) : null;
  const U = { face, body, to, f: 0, px: Number(p.px) || (only ? 30 : 34) };
  if (to) {
    U.l1 = __cOver(rod([0, 0, 0], [0, 1, 0], .22, P.ink)); U.l2 = __cOver(rod([0, 0, 0], [0, 1, 0], .22, P.ink));
    // the end: a small ring on the part (a hollow circle facing the screen), not a blob
    U.end = __cOver(new THREE.Mesh(new THREE.RingGeometry(.62, 1, 24), glow(P.ink)));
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
    const side = to.dot(__cR) >= 0 ? 1 : -1, th = .6 / pu / .22;
    if (only) {
      // one straight thin line from the logo's edge nearest the part (a gap of 6 px), ring at the end
      __cU.set(0, 1, 0).applyQuaternion(__cQ);
      const half = w / 2 * s, dir = __cS.copy(to).normalize(), k = Math.min(half / Math.max(1e-6, Math.abs(dir.dot(__cR))), half / Math.max(1e-6, Math.abs(dir.dot(__cU))));
      A.copy(dir).multiplyScalar(k + 6 / pu); E.copy(to).addScaledVector(dir, -4 / pu);
      U.l1.visible = false; __cSeg(U.l2, A, E, U.f, th); U.l2.visible = U.f > 0;
    } else {
      A.copy(__cR).multiplyScalar((side > 0 ? -w / 2 + cw : -w / 2 - d * .1) * s);
      E.copy(A).addScaledVector(__cR, side * 16 / pu);
      const f1 = Math.min(1, U.f * 3), f2 = Math.max(0, (U.f - .33) / .67);
      __cSeg(U.l1, A, E, f1, th); U.l1.visible = f1 > 0;
      __cSeg(U.l2, E, to, f2, th); U.l2.visible = f2 > 0;
    }
    U.end.position.copy(to); U.end.quaternion.copy(cam.quaternion); U.end.scale.setScalar(4 / pu); U.end.updateMatrixWorld(); U.end.visible = U.f > .97;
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
