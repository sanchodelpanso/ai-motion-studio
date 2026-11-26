// The note: a pointer, one picture kept all video (the creator's decision: "the note is a pointer"). A slip of paper lying
// on the desk, a plain flat face with the address on it large in DM Mono, POINTER in condensed capitals above it once the
// voice names it (ptr), and one thin line from its edge to the row it points at (to: [x, y, z] from the note's middle),
// ending in a small hollow ring on the row. The line is dark ink with a cream halo, so it reads on the paper and on the
// dark memory alike, and the same width on screen at any distance, as a callout's leader (about 1.4 px, its ring 4.4 px).
// on 0 → 1: the slip slides in along the paper from `from` ([x, z] from its place: outside the frame), settling with a
// small turn, then its line draws from it to the row. stale 0 → 1: the solid line hands over to dashes (the locker was
// handed back); harm 0 → 1: the line hands over to solid red, the address red past .5; kept over .5: the line green; send 0 → 1: a pulse of the like's
// light runs along the line to the row; count ≥ 0: a badge at its corner (how many notes reach the block); ring 0 → 1: a thin
// warm-grey outline round the slip, pulsing slowly (look at this note); dashed: its line is always dashes.
const __nC = new THREE.Color(), __nV = new THREE.Vector3(), __nY = new THREE.Vector3(0, 1, 0), __nS = new THREE.Vector3();
function __nPx(cam, pos) {
  if (cam.isOrthographicCamera) return 900 * cam.zoom / (cam.top - cam.bottom);
  const z = -__nV.copy(pos).applyMatrix4(cam.matrixWorldInverse).z;
  return 900 / (2 * Math.max(1e-3, z) * Math.tan(cam.fov * Math.PI / 360));
}
function __nOver(m, order) { const c = m.material.clone(); c.depthTest = false; c.depthWrite = false; c.transparent = true; m.material = c; m.renderOrder = order; m.castShadow = false; m.receiveShadow = false; return m; }
function __nSeg(r, a, b, th) { const L = a.distanceTo(b); r.position.copy(a); r.scale.set(th, Math.max(1e-4, L), th); if (L > 1e-6) r.quaternion.setFromUnitVectors(__nY, __nS.copy(b).sub(a).normalize()); r.updateMatrixWorld(); }
function build(p) {
  const addr = String(p.address || '0x408'), w = Number(p.w) || 170, d = Number(p.d) || 92;
  const draw = (c, cw, cd, s) => {
    // (v3 scene 14) the address and its name turn red as the line does, over its frames (hk 0 → 1), never in one frame
    const hk = Math.max(0, Math.min(1, typeof (s && s.harm) === 'number' ? s.harm : s && s.harm ? 1 : 0)), harm = hk > .5, pt = (s && s.ptr) || 0;
    const mixc = (a, b, k) => { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16), m = (sh) => Math.round(((A >> sh) & 255) * (1 - k) + ((B >> sh) & 255) * k); return '#' + ((1 << 24) | (m(16) << 16) | (m(8) << 8) | m(0)).toString(16).slice(1); };
    const col = mixc(P.ink, P.wrong, hk);
    // (comment 535) the label style: a thin dark rule round the warm off-white slip
    // (comment 584) standing flat to the screen, its print carries its own cream face (unlit, as every label's)
    if (Number(p.face) > 0) { c.fillStyle = P.card; c.beginPath(); c.roundRect(0, 0, cw, cd, 5); c.fill(); }
    // (frosted, the creator's picture: the Pointer card) its edge an orange line that glows; red when the pointer does harm
    if (hk > .5) { c.strokeStyle = P.wrong; c.lineWidth = 1.4; c.beginPath(); c.roundRect(1.4, 1.4, cw - 2.8, cd - 2.8, 5); c.stroke(); }
    else glowBand(c, 2.2, 2.2, cw - 4.4, cd - 4.4, 4.5, { fill: 0, line: 1.5, blur: 3.2 });
    // the address in the slip's middle, nudged down when POINTER stands above it
    const ay = cd * (.56 + .1 * pt);
    if (pt > .01) { c.save(); c.globalAlpha = Math.min(1, pt); txt(c, 'POINTER', cw / 2, cd * .27, cd * .17, { font: 'cond', weight: 700, col: mixc(P.inkSoft, P.wrong, hk), align: 'center', base: 'middle', track: .14 }); c.restore(); }
    txt(c, addr, cw / 2, ay, cd * .36, { font: 'mono', weight: 600, col, align: 'center', base: 'middle', max: cw - 16 });
    if (s && s.count >= 0) { const r = cd * .13; c.fillStyle = s.count === 0 ? P.inkSoft : P.blue; c.beginPath(); c.arc(cw - r * 1.6, r * 1.6, r, 0, 7); c.fill(); txt(c, String(s.count), cw - r * 1.6, r * 1.6 + 1, r * 1.3, { font: 'sans', weight: 800, col: P.crease, align: 'center', base: 'middle' }); }
  };
  const slip = card(w, d, draw, { col: P.card, side: P.cardSide, t: 1.6, r: 5, ppu: 10, lit: !(Number(p.face) > 0), state: { harm: false, ptr: 0, count: -1 } });
  const g = new THREE.Group(), body = new THREE.Group(); body.add(slip); g.add(body);
  // (comment 696) ring: a thin warm-grey outline a little outside the slip, lying on the paper under it and turning with it,
  // pulsing slowly: look here, the note still points at a handed-back locker
  const ring = Number(p.face) > 0 ? null : ink(w + 32, d + 32, (c, cw, cd) => { c.strokeStyle = P.ringWarm; c.lineWidth = 2; c.beginPath(); c.roundRect(1.5, 1.5, cw - 3, cd - 3, 13); c.stroke(); }, { ppu: 10, lit: false, state: 1 });
  if (ring) { ring.position.y = .25; ring.visible = false; ring.material.opacity = 0; ring.castShadow = false; ring.receiveShadow = false; body.add(ring); }
  const to = Array.isArray(p.to) ? (p.to.length === 3 ? new THREE.Vector3(...p.to.map(Number)) : new THREE.Vector3(Number(p.to[0]) || 0, 0, Number(p.to[1]) || 0)) : new THREE.Vector3(-200, 10, 0);
  const from = Array.isArray(p.from) ? p.from.map(Number) : [700, 0];
  const via = Array.isArray(p.via) && p.via.length >= 2 ? p.via.map(Number) : null;
  const halo = __nOver(rod([0, 0, 0], [0, 1, 0], .22, P.paperHi), 38);
  const core = __nOver(rod([0, 0, 0], [0, 1, 0], .22, P.ink), 39);
  const dashes = []; for (let i = 0; i < 48; i++) { const m = __nOver(rod([0, 0, 0], [0, 1, 0], .22, P.ink), 39); m.visible = false; dashes.push(m); }
  const pulse = __nOver(new THREE.Mesh(__shared('nPulse', () => new THREE.CylinderGeometry(1, 1, 1, 8).translate(0, .5, 0)), glow(P.signal)), 40); pulse.userData.flat = true;
  const end = __nOver(new THREE.Mesh(__shared('cRing', () => new THREE.RingGeometry(.62, 1, 28)), new THREE.MeshBasicMaterial({ color: P.batterySide })), 40);
  const fill = __nOver(new THREE.Mesh(__shared('cRingIn', () => new THREE.CircleGeometry(.64, 28)), new THREE.MeshBasicMaterial({ color: P.card })), 41); end.add(fill);
  // (comment 573) slot: the line ends on a small locker flat to the screen (the memory it points at); freed drains its face
  // and breaks its outline into dashes: the note now points at an empty slot (stale)
  const slotG = new THREE.Group(); slotG.visible = false;
  const sFace = __nOver(new THREE.Mesh(__shared('nSlotFace', () => new THREE.PlaneGeometry(1, 1)), new THREE.MeshBasicMaterial({ color: P.card })), 40);
  const sLine = [], sDash = []; const T = 1.6 / 26, Q2 = __shared('nSlotBar', () => new THREE.PlaneGeometry(1, 1));
  for (let k = 0; k < 4; k++) { const m = __nOver(new THREE.Mesh(Q2, new THREE.MeshBasicMaterial({ color: P.ink })), 41); const v = k < 2; m.scale.set(v ? T : 1 + T, v ? 1 + T : T, 1); m.position.set(k === 0 ? -.5 : k === 1 ? .5 : 0, k === 2 ? -.5 : k === 3 ? .5 : 0, 0); sLine.push(m); }
  for (let k = 0; k < 4; k++) for (let j = 0; j < 3; j++) { const m = __nOver(new THREE.Mesh(Q2, new THREE.MeshBasicMaterial({ color: P.card })), 41); const v = k < 2, a = -.5 + (j + .5) / 3, L = .2, W2 = T * 1.5; m.scale.set(v ? W2 : L, v ? L : W2, 1); m.position.set(v ? (k === 0 ? -.5 : .5) : a, v ? a : (k === 2 ? -.5 : .5), 0); sDash.push(m); }
  slotG.add(sFace, ...sLine, ...sDash);
  g.add(halo, core, pulse, end, slotG, ...dashes);
  // (comment 584) face: the slip stands flat to the screen, upright, its address level (a 2D drawing is always flat to the
  // screen), hovering a little over the paper with no shadow; its line leaves its edge nearest the row, as on the paper
  const face = Number(p.face) > 0;
  const U = { dw: Number(p.dashed) > 0 ? 2.4 : 1.45, dl: Number(p.dashed) > 0 ? 10 : 7, dg: Number(p.dashed) > 0 ? 6 : 5, body, ring, print: slip.userData.print, halo, core, dashes, pulse, end, fill, to, from, via, w, d, f: 0, mode: 'ink', send: 0, face, slotG, sFace, sLine, sDash, slot: Number(p.slot) > 0 };
  if (face) slip.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
  const RX = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2), QF = new THREE.Quaternion(), FR = new THREE.Vector3(), FU = new THREE.Vector3(), FD = new THREE.Vector3();
  const A = new THREE.Vector3(), E = new THREE.Vector3(), O = new THREE.Vector3(), B = new THREE.Vector3();
  const sync = (cam) => {
    g.updateWorldMatrix(true, true);
    // the line leaves the slip's edge nearest the row (a small gap), in the note's own frame, and ends on the row
    const bp = body.position;
    if (U.face) {
      QF.copy(g.getWorldQuaternion(new THREE.Quaternion())).invert().multiply(cam.quaternion);
      FR.set(1, 0, 0).applyQuaternion(QF); FU.set(0, 1, 0).applyQuaternion(QF);
      body.quaternion.copy(QF).multiply(RX); body.updateMatrixWorld(true);
      FD.copy(to).sub(bp); const vr = FD.dot(FR), vu = FD.dot(FU), k = Math.min((w / 2 + 3) / Math.max(1e-6, Math.abs(vr)), (d / 2 + 3) / Math.max(1e-6, Math.abs(vu)));
      A.copy(bp).addScaledVector(FR, vr * k).addScaledVector(FU, vu * k);
    } else {
      const dx = to.x - bp.x, dz = to.z - bp.z, k = Math.min((w / 2 + 3) / Math.max(1e-6, Math.abs(dx)), (d / 2 + 3) / Math.max(1e-6, Math.abs(dz)));
      A.set(bp.x + dx * k, 1.7, bp.z + dz * k);
    }
    E.copy(to);
    B.copy(A).lerp(E, U.f);
    const wa = g.localToWorld(O.copy(A).lerp(E, .5)), pu = __nPx(cam, wa) * (g.getWorldScale(__nV).x || 1), th = .7 / pu / .22;
    // (visibility is set in update, before the frame is drawn; here only shapes: a part hidden here would still draw once)
    __nSeg(halo, A, B, th * 3.4); __nSeg(core, A, B, U.mode === 'ink' ? th * 1.45 : th * 1.8);
    // dashed: 6 px dashes, 5 px gaps, along what has been drawn
    const L = A.distanceTo(B), dash = U.dl / pu, gap = U.dg / pu, n = Math.min(dashes.length, Math.floor(L / (dash + gap)) + 1);
    dashes.forEach((m, i) => { if (i >= n) { m.scale.setScalar(1e-5); m.updateMatrixWorld(); return; } const a0 = i * (dash + gap) / L, a1 = Math.min(1, a0 + dash / L); __nSeg(m, __nV.copy(A).lerp(B, a0), O.copy(A).lerp(B, a1), th * U.dw); });
    // the like's light along the line, a short bright stretch running to the row
    if (U.send > .001 && U.send < .999) { const h = 22 / pu / Math.max(1e-6, L), u = U.send * (1 + h); __nSeg(pulse, __nV.copy(A).lerp(E, Math.max(0, u - h)), O.copy(A).lerp(E, Math.min(1, u)), th * 2.4 * .22); }
    end.position.copy(E); end.quaternion.copy(g.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(cam.quaternion)); end.scale.setScalar(4.4 / pu); end.updateMatrixWorld();
    if (U.slot) { slotG.position.copy(E); slotG.quaternion.copy(end.quaternion); slotG.scale.setScalar(26 / pu); slotG.updateMatrixWorld(true); }
  };
  // (synced from the slip itself too, which always draws: a line hidden one frame must still come back the next)
  const slipMeshes = []; slip.traverse(o => { if (o.isMesh) slipMeshes.push(o); });
  for (const m of [...slipMeshes, halo, core, end, pulse, ...dashes, sFace, ...sLine, ...sDash]) m.onBeforeRender = (r, sc, cam) => sync(cam);
  for (const m of [halo, core, end, pulse, ...dashes, sFace, ...sLine, ...sDash]) m.frustumCulled = false;
  g.userData = U;
  return g;
}
function update(g, p, ch, x) {
  const u = g.userData, on = Math.max(0, Math.min(1, ch.on ?? 1)), kept = (ch.kept ?? 0) > .5;
  // stale and harm are progress: the solid line hands over to the dashes (stale 0 → 1) and the dashes to a solid red line
  // (harm 0 → 1) over the frames the clip gives, never a snap; 0 and 1 read as before (off, on)
  const sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const st = Number(p.dashed) > 0 ? 1 : sm(ch.stale ?? 0), hm = sm(ch.harm ?? 0), harm = hm > .5; // dashed: a note whose line is always dashes (it only reaches for something, comment 695)
  // sliding in along the paper (0 → .75), a small turn settling as it stops; then its line draws (.72 → 1)
  // a copy starting under another note (turn0 set) eases in as well as out, so it leaves from under it unseen at first
  const q = Math.min(1, on / .75), copy = !(p.turn0 === undefined || p.turn0 === null || p.turn0 === '');
  const m = copy ? q * q * q * (q * (q * 6 - 15) + 10) : ease(q);
  // along a curve when it has a waypoint (via: [x, z] from its place, the curve's control point), so it can round a board's
  // corner instead of passing under its raised edge; otherwise straight
  if (u.via) { const a = (1 - m) * (1 - m), b = 2 * (1 - m) * m; u.body.position.set(u.from[0] * a + u.via[0] * b, 0, u.from[1] * a + u.via[1] * b); }
  else u.body.position.set(u.from[0] * (1 - m), 0, u.from[1] * (1 - m));
  if (u.face) u.body.position.y = u.d / 2 + 4;
  // turn0: its turn where it starts (a copy starting exactly under the note it copies takes that note's turn, so nothing of
  // it shows until it slides out); otherwise a small extra turn settling as it stops
  const t1 = Number(p.turn ?? .05), t0 = p.turn0 === undefined || p.turn0 === null || p.turn0 === '' ? t1 + .22 : Number(p.turn0);
  u.body.rotation.y = t1 + (1 - m) * (t0 - t1);
  g.visible = on > .001;
  if (u.ring) { const rk = sm(ch.ring ?? 0); u.ring.visible = rk > .003; u.ring.material.opacity = rk * (.72 + .28 * Math.sin((x?.t ?? 0) * 3.4)); }
  u.f = Math.max(0, Math.min(1, (on - .72) / .28)); u.f = u.f * u.f * (3 - 2 * u.f);
  u.mode = harm ? 'harm' : st > .5 ? 'dash' : kept ? 'kept' : 'ink';
  const solidA = Math.max(1 - st, hm), dashA = st * (1 - hm);
  u.core.material.color.set(kept && hm < .01 ? P.right : P.ink); if (hm > 0) u.core.material.color.lerp(__nC.set(P.wrong), hm);
  u.core.material.opacity = solidA; u.halo.material.opacity = solidA;
  u.dashes.forEach(d => { d.material.color.set(Number(p.dashed) > 0 ? P.ink : P.inkSoft); d.material.opacity = dashA; });
  u.send = ch.send ?? 0;
  const show = u.f > 0;
  u.halo.visible = show && solidA > .003; u.core.visible = show && solidA > .003;
  u.dashes.forEach(d => { d.visible = show && dashA > .003; });
  u.pulse.visible = show && u.send > .001 && u.send < .999; u.end.visible = u.f > .97 && !u.slot;
  if (u.slot) {
    // the locker grows in as the line reaches it; freed: its face drains, the solid outline hands over to dashes
    const sk = Math.max(0, Math.min(1, (u.f - .85) / .15)), fr = sm(ch.freed ?? 0);
    u.slotG.visible = sk > .001;
    u.sFace.material.opacity = sk * (1 - fr); u.sFace.visible = sk * (1 - fr) > .003;
    u.sLine.forEach(m => { m.material.opacity = sk * (1 - fr); m.visible = sk * (1 - fr) > .003; });
    u.sDash.forEach(m => { m.material.color.set(P.card); m.material.opacity = sk * fr; m.visible = sk * fr > .003; }); // cream even with harm: the empty slot must read on a red block
  }
  reink(u.print, { harm: Math.round(Math.max(0, Math.min(1, (hm - .3) / .5)) * 16) / 16, ptr: Math.round(Math.max(0, Math.min(1, ch.ptr ?? 0)) * 20) / 20, count: Math.round(ch.count ?? -1) });
}
