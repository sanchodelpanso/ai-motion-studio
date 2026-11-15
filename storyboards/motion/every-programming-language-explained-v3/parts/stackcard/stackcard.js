// A language's card on the stack (chapter 4 on; any language's floor can use it: C, C++, Rust, …): the callout tag's
// label (the look's tagLabel, flat to the screen whatever the camera does, the same size in every frame, swinging slowly
// on its leader as every label does) holding the language's real logo and name in condensed capitals, and under them
// what the language gives, in green with a tick, and what it costs, in red with a cross. One thin dark line leaves the
// box's edge nearest its floor and goes straight to the point it names, ending in a small ring (to: [x, y, z] from the
// card's middle). px: the name's height in frame px.
// on 0 → 1 the card switches on (the box in, then its line); gives, costs 0 → 1 each line comes in (its mark drawn, then
// its words).
const __skV = new THREE.Vector3(), __skQ = new THREE.Quaternion(), __skR = new THREE.Vector3(), __skS = new THREE.Vector3(), __skU = new THREE.Vector3(), __skY = new THREE.Vector3(0, 1, 0);
const __skGRN = '#2fbf71', __skRED = '#e0343f';
function __skPx(cam, pos) {
  if (cam.isOrthographicCamera) return 900 * cam.zoom / (cam.top - cam.bottom);
  const z = -__skV.copy(pos).applyMatrix4(cam.matrixWorldInverse).z;
  return 900 / (2 * Math.max(1e-3, z) * Math.tan(cam.fov * Math.PI / 360));
}
function __skOver(m) { const c = m.material.clone(); c.depthTest = false; c.depthWrite = false; c.transparent = true; m.material = c; m.renderOrder = 40; return m; }
function __skSeg(r, a, b, k, th) { const L = a.distanceTo(b) * k; r.position.copy(a); r.scale.set(th, Math.max(1e-4, L), th); if (L > 1e-6) r.quaternion.setFromUnitVectors(__skY, __skS.copy(b).sub(a).normalize()); r.updateMatrixWorld(); }
function build(p) {
  const g = new THREE.Group(), w = Number(p.w) || 200, d = Number(p.d) || 64, id = String(p.logo || ''), name = String(p.word || '').toUpperCase();
  const gives = String(p.gives || '').toUpperCase(), costs = String(p.costs || '').toUpperCase();
  // (chapter 5) a floor's languages as a row of their logos after the name (the managed card: Java, C#, Kotlin, Go, Swift)
  const logos = Array.isArray(p.logos) ? p.logos.map(String) : [];
  // the card's measures in its units: the name's size (TS), the lines' size, the padding
  // (comment 345) its two lines read at 400 px: nearly the name's size
  const TS = d * .2, LS = d * .165, PAD = d * .13, LH = d * .24;
  const box = { w, h: d };
  const draw = (c, cw, cd, s) => {
    s = s || {};
    // measured clear, so the box fits its widest line
    const mw = (t, z) => (t ? txt(c, t, 0, -999, z, { font: 'cond', weight: 500, col: 'rgba(0,0,0,0)', track: .02 }) : 0);
    const hasLogo = !!id, LW = LH * (Number(p.lw) || 1), LG = LH * 1.05, row1 = (hasLogo ? LW + PAD * .6 : 0) + mw(name, TS) + (logos.length ? PAD * .7 + logos.length * LG + (logos.length - 1) * PAD * .35 : 0), mark = LS * 1.4;
    const inner = Math.max(row1, mark + mw(gives, LS), mark + mw(costs, LS));
    const bw = Math.min(cw - 1, inner + 2 * PAD), bh = (gives ? 1 : .8) * (cd - 2), x0 = (cw - bw) / 2, y0 = (cd - bh) / 2;
    box.w = bw; box.h = bh;
    tagLabel(c, x0, y0, bw, bh, {});
    // the name row
    let x = x0 + PAD; const yN = y0 + bh * (gives ? .27 : .32);
    if (hasLogo) { logo(c, id, x, yN - LH / 2, LW, LH); x += LW + PAD * .6; }
    txt(c, name, x, yN + TS * .04, TS, { font: 'cond', weight: 600, col: TAG_INK, base: 'middle', track: .02 });
    if (logos.length) { let lx = x + mw(name, TS) + PAD * .7; for (const l of logos) { logo(c, l, lx, yN - LG / 2, LG, LG); lx += LG + PAD * .35; } }
    // the two lines, each its mark drawn first, then its words
    const line = (t, y, col, k, tick) => {
      if (k <= .01 || !t) return;
      const mk = Math.min(1, k / .4), wa = Math.max(0, (k - .3) / .7), mx = x0 + PAD, ms = LS * .9;
      c.save(); c.strokeStyle = col; c.lineWidth = LS * .2; c.lineCap = 'round'; c.beginPath();
      if (tick) { const a = [mx, y], b = [mx + ms * .35, y + ms * .35], e = [mx + ms, y - ms * .45]; c.moveTo(...a); if (mk < .4) c.lineTo(a[0] + (b[0] - a[0]) * mk / .4, a[1] + (b[1] - a[1]) * mk / .4); else { c.lineTo(...b); const u = (mk - .4) / .6; c.lineTo(b[0] + (e[0] - b[0]) * u, b[1] + (e[1] - b[1]) * u); } }
      else { const h = ms * .45; c.moveTo(mx, y - h); c.lineTo(mx + 2 * h * Math.min(1, mk * 2), y - h + 2 * h * Math.min(1, mk * 2)); if (mk > .5) { const u = (mk - .5) * 2; c.moveTo(mx + 2 * h, y - h); c.lineTo(mx + 2 * h - 2 * h * u, y - h + 2 * h * u); } }
      c.stroke(); c.restore();
      if (wa > 0) { c.save(); c.globalAlpha = Math.min(1, wa); txt(c, t, mx + mark, y + LS * .04, LS, { font: 'cond', weight: 600, col, base: 'middle', track: .03 }); c.restore(); }
    };
    // (one line only, when it gives nothing to say: under the name, no blank row left for the other)
    if (gives) line(gives, y0 + bh * .58, __skGRN, s.gives || 0, true);
    line(costs, y0 + bh * (gives ? .82 : .7), __skRED, s.costs || 0, false);
  };
  const body = ink(w, d, draw, { ppu: 24, lit: false, flat: false, state: {} });
  body.material.depthTest = false; body.material.depthWrite = false; body.renderOrder = 41;
  body.rotation.x = Math.PI / 2;
  const face = new THREE.Group(); face.add(body); g.add(face);
  const to = Array.isArray(p.to) && p.to.length === 3 ? new THREE.Vector3(...p.to.map(Number)) : null;
  const U = { face, body, to, f: 0, px: Number(p.px) || 26, t: 0, seed: labelSeed(`card|${name}|${id}`) };
  if (to) {
    U.l2 = __skOver(rod([0, 0, 0], [0, 1, 0], .22, P.ink));
    U.end = __skOver(new THREE.Mesh(__shared('cRing', () => new THREE.RingGeometry(.62, 1, 28)), new THREE.MeshBasicMaterial({ color: '#34363a' })));
    const fill = __skOver(new THREE.Mesh(__shared('cRingIn', () => new THREE.CircleGeometry(.64, 28)), new THREE.MeshBasicMaterial({ color: '#f6f4ee' }))); fill.renderOrder = 41; U.end.add(fill);
    g.add(U.l2, U.end);
  }
  const A = new THREE.Vector3(), O = new THREE.Vector3();
  const sync = (cam) => {
    g.updateWorldMatrix(true, false);
    g.getWorldQuaternion(__skQ).invert().multiply(cam.quaternion);
    face.quaternion.copy(__skQ);
    const ws = g.getWorldScale(O).x || 1, pu = __skPx(cam, g.getWorldPosition(O)) * ws, s = U.px / (TS * pu);
    face.scale.setScalar(s);
    __skR.set(1, 0, 0).applyQuaternion(__skQ); __skU.set(0, 1, 0).applyQuaternion(__skQ);
    { const vx = to ? -to.dot(__skR) : 0, vy = to ? -to.dot(__skU) : 0, [nx, ny] = labelSwing(vx, vy, pu, U.t, U.seed);
      face.position.copy(__skR).multiplyScalar(to ? nx - vx : nx).addScaledVector(__skU, to ? ny - vy : ny); }
    face.updateMatrixWorld(true);
    if (!to) return;
    const th = .7 / pu / .22, hw = box.w / 2 * s, hh = box.h / 2 * s, dir = __skS.copy(to).sub(face.position).normalize();
    const k = Math.min(hw / Math.max(1e-6, Math.abs(dir.dot(__skR))), hh / Math.max(1e-6, Math.abs(dir.dot(__skU))));
    A.copy(dir).multiplyScalar(k + 3 / pu).add(face.position);
    __skSeg(U.l2, A, to, U.f, th); U.l2.visible = U.f > 0;
    // (the ring grows in as the line lands: never there at once)
    const rg = Math.max(0, Math.min(1, (U.f - .6) / .4)); U.end.position.copy(to); U.end.quaternion.copy(cam.quaternion); U.end.scale.setScalar(Math.max(.001, 4.4 / pu * rg)); U.end.updateMatrixWorld(); U.end.visible = rg > .01;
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
  u.f = Math.max(0, Math.min(1, (k - .3) / .7));
  const q = (v) => Math.round(Math.max(0, Math.min(1, v)) * 24) / 24;
  reink(u.body, { gives: q(ch.gives ?? 1), costs: q(ch.costs ?? 1) });
}
