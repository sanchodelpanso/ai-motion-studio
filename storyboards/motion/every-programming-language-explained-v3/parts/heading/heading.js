// ref: the creator's dissection (ref-motherboard-dissection) and Switch teardown: a numbered heading set flat to the
// screen, never laid in the world's planes, and the same size in every frame: a black number disc, a condensed heading in
// capitals, a couple of lines of copy, an optional large figure; one thin ink leader to the part it names, the same disc
// there. Drawn over the parts, as print over a picture. The node is the block's top-left corner on the screen; to:
// [x, y, z] from it, where the leader ends and the disc stands. px: the heading's type size in frame px (30).
const __hV = new THREE.Vector3(), __hQ = new THREE.Quaternion(), __hR = new THREE.Vector3(), __hU = new THREE.Vector3(), __hS = new THREE.Vector3(), __hY = new THREE.Vector3(0, 1, 0);
function __hPx(cam, pos) {
  if (cam.isOrthographicCamera) return 900 * cam.zoom / (cam.top - cam.bottom);
  const z = -__hV.copy(pos).applyMatrix4(cam.matrixWorldInverse).z;
  return 900 / (2 * Math.max(1e-3, z) * Math.tan(cam.fov * Math.PI / 360));
}
function build(p) {
  const w = Number(p.w) || 100, size = Number(p.size) || 8, num = p.num ?? 1;
  const lines = Array.isArray(p.lines) ? p.lines.map(String) : (p.lines ? [String(p.lines)] : []);
  const o = { num, head: p.head, lines, size, w, fig: p.fig, tone: p.tone === 'signal' ? P.signal : p.tone === 'right' ? P.right : undefined };
  // the block's depth, estimated from its type (the print is drawn from the top; the rest stays clear)
  const R = size * .7, max = w - 2 * R - size * .45, cs = size * .62;
  const nh = Math.max(1, Math.ceil(String(p.head || '').length * size * .5 / max)), nc = lines.reduce((n, l) => n + Math.max(1, Math.ceil(l.length * cs * .5 / max)), 0);
  const d = Math.ceil(Math.max(2 * R, nh * size * 1.08 + size * .3) + nc * cs * 1.34 + (p.fig ? size * 2.9 : 0) + size * 1.2) + 2, W = w + 2;
  const m = ink(W, d, (c) => { pageHead(c, 1, 1, o); }, { ppu: Math.min(24, 4096 / Math.max(W, d)), state: {}, lit: false, flat: false });
  m.rotation.x = Math.PI / 2; m.position.set(W / 2, -d / 2, 0);
  m.material.depthTest = false; m.material.depthWrite = false; m.renderOrder = 41;
  const face = new THREE.Group(); face.add(m);
  const g = new THREE.Group(); g.add(face);
  const to = Array.isArray(p.to) && p.to.length === 3 ? new THREE.Vector3(...p.to.map(Number)) : null;
  const U = { m, face, to, f: 0, px: Number(p.px) || 30 };
  if (to) {
    U.lead = rod([0, 0, 0], [0, 1, 0], .22, P.ink);
    const lm = U.lead.material.clone(); lm.depthTest = false; lm.depthWrite = false; lm.transparent = true; U.lead.material = lm; U.lead.renderOrder = 40;
    U.disc = ink(2 * R + 1, 2 * R + 1, (c, cw, cd) => pageDisc(c, cw / 2, cd / 2, R, num), { ppu: 24, state: {}, lit: false, flat: false });
    U.disc.rotation.x = Math.PI / 2; U.disc.material.depthTest = false; U.disc.material.depthWrite = false; U.disc.renderOrder = 42;
    U.dface = new THREE.Group(); U.dface.add(U.disc); U.dface.visible = false; g.add(U.lead, U.dface);
  }
  const O = new THREE.Vector3(), A = new THREE.Vector3();
  const sync = (cam) => {
    g.updateWorldMatrix(true, false);
    g.getWorldQuaternion(__hQ).invert().multiply(cam.quaternion);
    face.quaternion.copy(__hQ);
    const ws = g.getWorldScale(O).x || 1, pu = __hPx(cam, g.getWorldPosition(O)) * ws, s = U.px / (size * pu);
    face.scale.setScalar(s); face.updateMatrixWorld(true);
    if (!to) return;
    __hR.set(1, 0, 0).applyQuaternion(__hQ); __hU.set(0, 1, 0).applyQuaternion(__hQ);
    // the leader leaves the block's edge on the way to the part, and never crosses its own type
    const tx = to.dot(__hR) / s, ty = to.dot(__hU) / s, cx = W / 2, cy = -d / 2, dx = tx - cx, dy = ty - cy;
    const t = Math.min(1, Math.abs(dx) > 1e-3 ? (W / 2) / Math.abs(dx) : 1e9, Math.abs(dy) > 1e-3 ? (d / 2) / Math.abs(dy) : 1e9);
    A.copy(__hR).multiplyScalar((cx + dx * t) * s).addScaledVector(__hU, (cy + dy * t) * s);
    const L = A.distanceTo(to) * U.f, th = .8 / pu / .22;
    U.lead.position.copy(A); U.lead.scale.set(th, Math.max(1e-4, L), th);
    if (L > 1e-6) U.lead.quaternion.setFromUnitVectors(__hY, __hS.copy(to).sub(A).normalize());
    U.lead.updateMatrixWorld(); U.lead.visible = U.f > 0;
    U.dface.position.copy(to); U.dface.quaternion.copy(__hQ); U.dface.scale.setScalar(s); U.dface.updateMatrixWorld(true); U.dface.visible = U.f > .96;
  };
  for (const x of [m, U.lead, U.disc]) if (x) x.onBeforeRender = (r, sc, cam) => sync(cam);
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const k = ease(ch.on ?? 1), u = g.userData;
  if (!u.quiet) { u.quiet = true; g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } }); }
  g.visible = k > .01;
  u.m.material.opacity = Math.max(0, Math.min(1, k * 1.8));
  u.f = Math.max(0, Math.min(1, (k - .45) / .5));
}
