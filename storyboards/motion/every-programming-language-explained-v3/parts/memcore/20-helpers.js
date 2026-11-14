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
// a PCB's edge (comment 220): the board's layers seen from the side, dark laminate with two thin copper planes; v runs
// up the side (0 … 1 on a box, in units on an extruded plate: rep says how many units the texture spans)
function __mPcbSide(rep) {
  const tex = __shared('mpcbTex', () => { const cv = document.createElement('canvas'); cv.width = 4; cv.height = 64; const c = cv.getContext('2d');
    c.fillStyle = '#23272b'; c.fillRect(0, 0, 4, 64); c.fillStyle = '#3d4248'; c.fillRect(0, 0, 4, 5); c.fillStyle = '#9a7650'; c.fillRect(0, 20, 4, 2); c.fillRect(0, 44, 4, 2);
    c.fillStyle = '#2d3136'; c.fillRect(0, 28, 4, 8); c.fillStyle = '#171a1d'; c.fillRect(0, 60, 4, 4);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; });
  return __shared('mpcbSide' + rep, () => { const t = tex.clone(); t.needsUpdate = true; t.repeat.set(1, 1 / rep); return new THREE.MeshStandardMaterial({ map: t, roughness: .5, metalness: .1, envMapIntensity: 1 }); });
}
// gold edge fingers along a board's edge, as on a memory stick: n pads w wide, d deep, a notch gap after the first ~40%
function __mFingers(len, n, w, d) {
  const grp = new THREE.Group(), m = mat('#d4af5e'), pitch = len / n, notch = Math.round(n * .4);
  for (let i = 0; i < n; i++) { if (i === notch) continue; const f = box(w, .7, d, '#d4af5e'); f.material = m; f.position.x = -len / 2 + (i + .5) * pitch; f.castShadow = false; grp.add(f); }
  return grp;
}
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
  c.beginPath(); c.roundRect(x, z - 16, w, 32, 5); c.lineWidth = 3.5; c.strokeStyle = col || __mK.LED; c.stroke();
}
// a print facing the camera's side (+z), its top up: names on the front faces of parts
function __mFront(w, h, draw, ppu) { const m = ink(w, h, draw, { ppu: ppu || 10, lit: false, state: null }); m.rotation.x = Math.PI / 2; return m; }
function __mRod(col, r) { const m = new THREE.Mesh(__shared('mrod' + (r || 1.3), () => new THREE.CylinderGeometry(r || 1.3, r || 1.3, 1, 6).translate(0, .5, 0)), glow(col)); m.userData.flat = true; return m; }
function __mSetRod(m, A, B) {
  const L = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]) || 1e-4;
  m.position.set(A[0], A[1], A[2]); m.scale.set(1, L, 1);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3((B[0] - A[0]) / L, (B[1] - A[1]) / L, (B[2] - A[2]) / L));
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
  const T = __mArcPts(a, b, w), pool = __mPool(g, 3, __mK.INK, 1.9);
  const hd = new THREE.Mesh(__shared('mjhead', () => new THREE.ConeGeometry(4.6, 10, 12)), glow(__mK.INK)); hd.rotation.z = -Math.PI / 2; hd.position.set(__mGX - 4.5, 12.5, __mMZ(b)); hd.userData.flat = true; hd.visible = false; g.add(hd);
  return { T, S: __mSeg(T), pool, hd };
}
function __mArcSet(A, k, col) {
  const at = k > .001 ? __mFind(A.T, A.S, __mC(k) * A.S.L) : null;
  __mLight(A.pool, A.T, at); for (const m of A.pool) m.material = glow(col);
  A.hd.visible = k > .985; A.hd.material = glow(col);
  return at;
}
