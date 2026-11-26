function __mBlock(w, h, d, top, side, far, near) {
  const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h / 2, 0);
  const idx = Array.from(g.index.array), keep = [];
  g.clearGroups();
  for (let f = 0; f < 6; f++) {
    if ((f === 4 && !near) || (f === 5 && !far)) continue;
    g.addGroup(keep.length, 6, f === 2 || f === 3 ? 1 : 0); keep.push(...idx.slice(f * 6, f * 6 + 6));
  }
  g.setIndex(keep);
  return new THREE.Mesh(g, [mat(side || top), mat(top)]);
}
// a plated mounting hole on a board made of blocks (they cannot be cut): a gold ring and the paper showing through
function __mHole(r) {
  // above the board's print (it lies at 0.2: under it the two fought and flickered, comment 247)
  const g = new THREE.Group(), ring = new THREE.Mesh(new THREE.RingGeometry(r, r * 1.45, 28), pinMat()); ring.rotation.x = -Math.PI / 2; ring.position.y = .5; g.add(ring);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(r, 28), mat(P.paper)); disc.rotation.x = -Math.PI / 2; disc.position.y = .45; g.add(disc);
  return g;
}
// (comment 658) the run-on list's growth, tail 0 → 1: the first 80% of it brings the rows that can be seen (0x10 on, about 16 of them)
// in at an even pace, the last 20% runs the rest out of the frame
function __mTailK(t) { t = Math.max(0, Math.min(1, t)); return t < .8 ? (t / .8) * (16 / 82) : 16 / 82 + (66 / 82) * ((t - .8) / .2); }
function __mC(v) { return Math.max(0, Math.min(1, v)); }
function __mW(v, a, b) { return __mC((v - a) / (b - a)); }
function __mE(k) { const t = __mC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function __mLerp(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
function __mPoly(pts) { let L = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); seg.push([L, l, a, b]); L += l; } return (k) => { const u = __mC(k) * L; for (const [s0, l, a, b] of seg) if (u <= s0 + l + 1e-6) return __mLerp(a, b, l ? (u - s0) / l : 1); return pts[pts.length - 1].slice(); }; }
// a ride along a path T: its segment lengths, the point at a distance along it (with its segment and fraction), and the
// trail R (the wire under it, corner for corner) lit up to the matching point
function __mSeg(T) { const lens = []; let L = 0; for (let i = 1; i < T.length; i++) { const a = T[i - 1], b = T[i], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); lens.push(l); L += l; } return { lens, L }; }
function __mFind(T, S, u) {
  u = Math.max(0, Math.min(S.L, u)); let i = 0;
  while (i < S.lens.length - 1 && u > S.lens[i]) { u -= S.lens[i]; i++; }
  const f = S.lens[i] > 1e-6 ? __mC(u / S.lens[i]) : 1;
  return { p: __mLerp(T[i], T[i + 1], f), i, f };
}
function __mLight(pool, R, at) {
  pool.forEach((m, j) => {
    if (!at || j > at.i || j >= R.length - 1) { m.visible = false; return; }
    const A = R[j], B = j < at.i ? R[j + 1] : __mLerp(R[j], R[j + 1], at.f);
    const d = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]); m.visible = d > .5; if (m.visible) __mSetRod(m, A, B);
  });
}
function __mCell() { return __shared('mcell', () => rbox(22, 5, 22, __mK.OFF, { r: 2, bevel: .6 }).geometry); }
// a row being read or written: a frame round its address and cells, clear of the cells and of the rail
function __mRowRing(c, x, z, w, col) {
  // the highlight (no colour given) a thin light outline (zoneRing); a state's colour (right, wrong) a ring of its own
  // (frosted, the creator's memory picture) the lit row lies in a soft orange band that glows
  if (!col || col === __mK.RING) { glowBand(c, x, z - 15, w, 30, 8, { fill: .2 }); return; }
  c.beginPath(); c.roundRect(x, z - 16, w, 32, 5); c.lineWidth = 3; c.strokeStyle = col; c.stroke();
}
// a print facing the camera's side (+z), its top up: names on the front faces of parts
function __mFront(w, h, draw, ppu) { const m = ink(w, h, draw, { ppu: ppu || 10, lit: false, state: null }); m.rotation.x = Math.PI / 2; return m; }
function __mRod(col, r) { const m = new THREE.Mesh(__shared('mrod' + (r || 1.3), () => new THREE.CylinderGeometry(r || 1.3, r || 1.3, 1, 6).translate(0, .5, 0)), glow(col)); m.userData.flat = true; return m; }
function __mSetRod(m, A, B) {
  const L = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]) || 1e-4;
  m.position.set(A[0], A[1], A[2]); m.scale.set(1, L, 1);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3((B[0] - A[0]) / L, (B[1] - A[1]) / L, (B[2] - A[2]) / L));
}
// a trace as a PCB has it (comment 229, 2026-11-14): flat metallic gold strips with rounded ends, so its corners and ends
// are round, lying on what it runs over; mt overrides the gold (a flex ribbon's lit traces)
function __mStrip(g, pts, w, mt, th) {
  const out = [], t = th ?? .7, X = new THREE.Vector3(1, 0, 0);
  for (let i = 1; i < pts.length; i++) {
    const A = new THREE.Vector3(...pts[i - 1]), B = new THREE.Vector3(...pts[i]), L = A.distanceTo(B); if (L < 1e-3) continue;
    const m = new THREE.Mesh(__shared(`mstrip${w}_${t}`, () => new ADD.RoundedBoxGeometry(1, t, w, 2, Math.min(w, t) * .45)), mt || pinMat());
    m.position.copy(A).add(B).multiplyScalar(.5); m.quaternion.setFromUnitVectors(X, B.clone().sub(A).normalize()); m.scale.set(L + w, 1, 1);
    m.castShadow = false; m.receiveShadow = true; g.add(m); out.push(m);
  }
  return out;
}
// a trace that follows what it runs over (comment 235): flat on a top, flat against a face where it climbs or drops (its
// thickness along the run it came from), each segment a flat strip with rounded ends
function __mPath(g, pts, w, mt, th) {
  const out = [], t = th ?? .6, Y = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4();
  let flat = new THREE.Vector3(0, 0, 1);
  for (let i = 1; i < pts.length; i++) {
    const A = new THREE.Vector3(...pts[i - 1]), B = new THREE.Vector3(...pts[i]), L = A.distanceTo(B); if (L < 1e-3) continue;
    const d = B.clone().sub(A).normalize(), vertical = Math.abs(d.y) > .7;
    if (!vertical) flat = new THREE.Vector3(d.x, 0, d.z).normalize();
    const up = vertical ? flat.clone() : Y.clone(), side = new THREE.Vector3().crossVectors(d, up).normalize(); up.crossVectors(side, d).normalize();
    const m = new THREE.Mesh(__shared(`mpath${w}_${t}`, () => new ADD.RoundedBoxGeometry(1, t, w, 2, Math.min(w, t) * .45)), mt || pinMat());
    M.makeBasis(d, up, side); m.quaternion.setFromRotationMatrix(M); m.position.copy(A).add(B).multiplyScalar(.5); m.scale.set(L + w, 1, 1);
    m.castShadow = false; m.receiveShadow = true; g.add(m); out.push(m);
  }
  return out;
}
function __mLine(g, pts, col, r) { const rods = []; for (let i = 1; i < pts.length; i++) { const m = __mRod(col, r); __mSetRod(m, pts[i - 1], pts[i]); g.add(m); rods.push(m); } return rods; }
function __mPool(g, n, col, r) { const p = []; for (let i = 0; i < n; i++) { const m = __mRod(col, r); m.visible = false; g.add(m); p.push(m); } return p; }
function __mDots(g, rOn, rOff) {
  const out = [];
  for (let j = 0; j < 8; j++) {
    const on = new THREE.Mesh(__shared('mdotOn' + rOn, () => new THREE.SphereGeometry(rOn, 16, 10)), glow(__mK.LED)), off = new THREE.Mesh(__shared('mdotOff' + rOff, () => new THREE.SphereGeometry(rOff, 16, 10)), mat(__mK.OFF));
    on.userData.flat = off.userData.flat = true; on.visible = off.visible = false; g.add(on, off); out.push({ on, off });
  }
  return out;
}
// eight cells riding a wire as a train of dots, gap units apart, the first leading; each one sinks into where it goes
function __mTrain(pool, bits, T, k, gap) {
  const S = __mSeg(T), head = __mE(k) * (S.L + 7 * gap);
  pool.forEach((d, j) => {
    d.on.visible = d.off.visible = false;
    const u = head - j * gap; if (k <= 0 || u <= 0 || u >= S.L) return;
    const p = __mFind(T, S, u).p, m = bits[j] === '1' ? d.on : d.off; m.visible = true; m.position.set(p[0], p[1], p[2]);
  });
  return __mFind(T, S, Math.min(S.L, head));
}
// a jump arrow in the gutter between the addresses and the cells, as a disassembler draws one: out of row a, along,
// back into row b, its head at the cells' left edge
function __mArcPts(a, b, w) { const za = __mMZ(a), zb = __mMZ(b), y = 12.5; return [[__mGX - 2, y, za], [__mGX - w, y, za], [__mGX - w, y, zb], [__mGX - 9, y, zb]]; }
function __mArc(g, a, b, w) {
  const T = __mArcPts(a, b, w), pool = __mPool(g, 3, __mK.LT, 1.9);
  const hd = new THREE.Mesh(__shared('mjhead', () => new THREE.ConeGeometry(4.6, 10, 12)), glow(__mK.LT)); hd.rotation.z = -Math.PI / 2; hd.position.set(__mGX - 4.5, 12.5, __mMZ(b)); hd.userData.flat = true; hd.visible = false; g.add(hd);
  return { T, S: __mSeg(T), pool, hd };
}
function __mArcSet(A, k, col) {
  const at = k > .001 ? __mFind(A.T, A.S, __mC(k) * A.S.L) : null;
  __mLight(A.pool, A.T, at); for (const m of A.pool) m.material = glow(col);
  A.hd.visible = k > .985; A.hd.material = glow(col);
  return at;
}

// two hex colours mixed, k 0 → 1 (a colour turning, never switching in one frame)
function __mMix(a, b, k) { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16), m = (s) => Math.round(((A >> s) & 255) * (1 - k) + ((B >> s) & 255) * k); return '#' + ((1 << 24) | (m(16) << 16) | (m(8) << 8) | m(0)).toString(16).slice(1); }
// a jump arrow faded as one shape (its rods and head on see-through copies of their glow)
function __mArcFade(A, a) {
  if (a >= .999) return; A.fc = A.fc || {};
  for (const m of [...A.pool, A.hd]) { const b = m.material; if (b.userData && b.userData.fadeOf) continue; let f = A.fc[b.uuid]; if (!f) { f = b.clone(); f.transparent = true; f.depthWrite = false; f.userData = { fadeOf: b.uuid }; A.fc[b.uuid] = f; } f.opacity = Math.max(0, a); m.material = f; }
}

// (creator 2026-11-25) a group fades toward the paper, k 0 → 1 (at 1 about 70% of the way): each lit material is swapped for
// a darkened copy glowing faintly in the paper's colour, each print (unlit) for a thinner copy; glows are left alone. Every
// copy knows its original in one page-wide map (globalThis), so the way back never depends on this part's own state: a
// long-lived page that reloads the part's code, or skips frames, always gets its materials back at k 0.
function __DIMG(g, k, key) {
  const O = globalThis.__dimOrig || (globalThis.__dimOrig = new WeakMap()), C = globalThis.__dimCopy || (globalThis.__dimCopy = new WeakMap());
  k = Math.max(0, Math.min(1, k || 0)); const back = (m) => O.get(m) || m;
  if (k < .002) { g.traverse(o => { if (!o.isMesh || !o.material) return; const cur = o.material;
    if (Array.isArray(cur)) { if (cur.some(m => O.has(m))) o.material = cur.map(back); } else if (O.has(cur)) o.material = back(cur); }); return; }
  const e = k * k * (3 - 2 * k), a = .7 * e, paper = new THREE.Color(P.paper).multiplyScalar(a * .8);
  const one = (m0) => { const m = back(m0); if (m.isMeshBasicMaterial && !m.map) return m;
    let byKey = C.get(m); if (!byKey) C.set(m, byKey = {}); let c = byKey[key];
    if (!c) { const ud = m.userData; m.userData = {}; c = m.clone(); m.userData = ud; byKey[key] = c; O.set(c, m); }
    c.map = m.map; c.visible = m.visible; c.side = m.side;
    if (c.isMeshBasicMaterial || !c.emissive) { c.transparent = true; c.opacity = (m.opacity ?? 1) * (1 - a); if (c.color && m.color) c.color.copy(m.color); }
    else { c.transparent = m.transparent; c.opacity = m.opacity; c.color.copy(m.color).multiplyScalar(1 - a); c.emissive.copy(m.emissive).multiplyScalar(1 - a).add(paper); }
    return c; };
  g.traverse(o => { if (!o.isMesh || !o.material || o.userData.wfLine) return; const cur = o.material; o.material = Array.isArray(cur) ? cur.map(one) : one(cur); });
}
function __mDim(g, k, key) { __DIMG(g, k, key); }
