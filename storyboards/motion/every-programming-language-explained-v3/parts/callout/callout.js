// A callout tag (creator, 2026-11-13, their second picture: "text labels with lines like C++, Swift"; since 2026-11-14 the
// look's tagLabel) holding a real logo in its colours and the name in condensed capitals, flat to the screen whatever
// the camera does and the same size in every frame, drawn over the parts; one thin dark line leaves the box's edge
// nearest the part and goes straight to the point it names (to: [x, y, z] from the tag's middle; none when left out),
// ending in a small solid dot. A word with no logo (Assembly) is the box and the name alone. px: the name's height in
// frame px (26). on 0 → 1 it switches on (the box in, then its line); grey 0 → 1 turns it quiet (faint rule and type,
// the logo washed); alt over 0.5 shows word2.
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
  // the box's measures in the tag's units: its height, the name's size, the logo's height, the padding and the gap
  const BH = d * .8, TS = d * .4, LH = d * .44, PAD = d * .24, GAP = d * .16, LW = LH * (Number(p.lw) || 1);
  const box = { w: BH, h: BH };
  const draw = (c, cw, cd, s) => {
    const grey = s && s.grey, ink2 = grey ? P.inkFaint : P.ink;
    // (2026-11-16, param code) a line of code: its own case, in mono
    const code = !!p.code, F = code ? 'mono' : 'cond', WT = code ? 600 : 500;
    const wd0 = (s && s.alt && p.word2 ? String(p.word2) : word), wd = code ? wd0 : wd0.toUpperCase(), sub = p.sub ? (code ? String(p.sub) : String(p.sub).toUpperCase()) : '';
    const hasLogo = !!id && id !== 'asm-logo';
    // measured first (drawn clear), so the box fits its contents and sits in the tag's middle
    // a second line (sub, in smaller capitals) makes the box taller and both lines smaller, as the creator's label does
    const H2 = sub ? Math.min(cd - 1, BH * 1.18) : BH, T1 = sub ? TS * .78 : TS, T2 = TS * .56;
    const tw = Math.max(wd ? txt(c, wd, 0, -999, T1, { font: F, weight: WT, col: 'rgba(0,0,0,0)', track: code ? 0 : .02 }) : 0, sub ? txt(c, sub, 0, -999, T2, { font: F, weight: WT, col: 'rgba(0,0,0,0)', track: code ? 0 : .02 }) : 0);
    const inner = (hasLogo ? LW : 0) + (hasLogo && wd ? GAP : 0) + tw;
    const bw = Math.min(cw - 1, Math.max(H2, inner + 2 * PAD)), x0 = (cw - bw) / 2, y0 = (cd - H2) / 2;
    box.w = bw; box.h = H2;
    // a text label as the creator's picture draws it (2026-11-14): the look's tagLabel
    tagLabel(c, x0, y0, bw, H2, { grey });
    let x = x0 + (bw - inner) / 2;
    if (hasLogo) { logo(c, id, x, (cd - LH) / 2, LW, LH, grey ? P.inkFaint : undefined); x += LW + GAP; }
    const ink2b = grey ? P.inkFaint : TAG_INK;
    if (wd) txt(c, wd, x, sub ? y0 + H2 * .36 : cd / 2 + T1 * .04, T1, { font: F, weight: WT, col: ink2b, base: 'middle', track: code ? 0 : .02, max: cw - 2 * PAD });
    if (sub) txt(c, sub, x, y0 + H2 * .72, T2, { font: F, weight: WT, col: ink2b, base: 'middle', track: code ? 0 : .02, max: cw - 2 * PAD });
  };
  const body = ink(w, d, draw, { ppu: 24, lit: false, flat: false, state: { grey: false, alt: false } });
  body.material.depthTest = false; body.material.depthWrite = false; body.renderOrder = 41;
  body.rotation.x = Math.PI / 2;
  const face = new THREE.Group(); face.add(body); g.add(face);
  const to = Array.isArray(p.to) && p.to.length === 3 ? new THREE.Vector3(...p.to.map(Number)) : null;
  const U = { face, body, to, f: 0, px: Number(p.px) || 26, t: 0, seed: labelSeed(`${word}|${id}|${p.w}`) };
  if (to) {
    U.l2 = __cOver(rod([0, 0, 0], [0, 1, 0], .22, P.ink));
    // the end: a small hollow ring on the part, facing the screen (the creator's label picture)
    U.end = __cOver(new THREE.Mesh(__shared('cRing', () => new THREE.RingGeometry(.62, 1, 28)), new THREE.MeshBasicMaterial({ color: '#34363a' })));
    const fill = __cOver(new THREE.Mesh(__shared('cRingIn', () => new THREE.CircleGeometry(.64, 28)), new THREE.MeshBasicMaterial({ color: '#f6f4ee' }))); fill.renderOrder = 41; U.end.add(fill);
    g.add(U.l2, U.end);
  }
  const A = new THREE.Vector3(), E = new THREE.Vector3(), O = new THREE.Vector3();
  const sync = (cam) => {
    g.updateWorldMatrix(true, false);
    g.getWorldQuaternion(__cQ).invert().multiply(cam.quaternion);
    face.quaternion.copy(__cQ);
    // the name's height is px frame px: the tag's scale follows the camera's distance
    const ws = g.getWorldScale(O).x || 1, pu = __cPx(cam, g.getWorldPosition(O)) * ws, s = U.px / (TS * pu);
    face.scale.setScalar(s);
    // the slow swing (the look's labelSwing): the box turns on a circular arc round the point its leader touches (a
    // label with no leader circles where it stands); the ring stays on the part
    __cR.set(1, 0, 0).applyQuaternion(__cQ); __cU.set(0, 1, 0).applyQuaternion(__cQ);
    { const vx = to ? -to.dot(__cR) : 0, vy = to ? -to.dot(__cU) : 0, [nx, ny] = labelSwing(vx, vy, pu, U.t, U.seed);
      face.position.copy(__cR).multiplyScalar(to ? nx - vx : nx).addScaledVector(__cU, to ? ny - vy : ny); }
    face.updateMatrixWorld(true);
    if (!to) return;
    const th = .7 / pu / .22;
    // one straight line from the box's edge nearest the part (a gap of 3 px) to the dot
    const hw = box.w / 2 * s, hh = box.h / 2 * s, dir = __cS.copy(to).sub(face.position).normalize();
    const k = Math.min(hw / Math.max(1e-6, Math.abs(dir.dot(__cR))), hh / Math.max(1e-6, Math.abs(dir.dot(__cU))));
    A.copy(dir).multiplyScalar(k + 3 / pu).add(face.position); E.copy(to);
    __cSeg(U.l2, A, E, U.f, th); U.l2.visible = U.f > 0;
    U.end.position.copy(to); U.end.quaternion.copy(cam.quaternion); U.end.scale.setScalar(4.4 / pu); U.end.updateMatrixWorld(); U.end.visible = U.f > .97;
  };
  for (const m of [body, U.l2, U.end]) if (m) m.onBeforeRender = (r, sc, cam) => sync(cam);
  g.userData = U;
  return g;
}
function update(g, p, ch, x) {
  const k = ease(ch.on ?? 1), u = g.userData; u.t = x?.t ?? 0;
  if (!u.quiet) { u.quiet = true; g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } }); }
  g.visible = k > .01;
  u.body.material.opacity = Math.max(0, Math.min(1, k * 1.6));
  u.f = Math.max(0, Math.min(1, (k - .35) / .6));
  const q = (ch.grey ?? 0) > .5;
  if (u.l2) { u.l2.material.opacity = q ? .45 : 1; u.end.material.opacity = q ? .45 : 1; u.end.children[0].material.opacity = q ? .45 : 1; }
  reink(u.body, { grey: q, alt: (ch.alt ?? 0) > .5 });
}
