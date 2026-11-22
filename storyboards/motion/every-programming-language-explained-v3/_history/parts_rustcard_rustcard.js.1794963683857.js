// The Rust card (chapter 6, scenes 25–27): a white code card on the paper left of chapter 2's memory, Rust's logo at its
// corner, its code in large mono; it shows one of several pages of code (pages: [[line, …], …]; page: which one, a
// fraction crossfading to the next). A line that is only "}" is the block's end: the brace and a thin rule across the
// card. From the card thin lines run to the memory, the same width on screen at any distance:
// own 0 → 1 an orange OWNER tag at the end of line `ownLine` and one thin orange line from it to the like's locker
// (owner: [x, z] from the node); drop 0 → 1 the tag slides down to the brace line ("the owner's job ends"), the cleanup
// step drop(like); is stamped onto that line and the owner's line lets go of the locker.
// readers 0 → 1 three thin blue lines from lines 0, 1, 2 to the $likes row (row: [x, z]); writer 0 → 1 one thick orange
// line from line 0; blocked 0 → 1 a blue line from line 1 reaches out and stops short, a red cross where it stops.
// mark: a line underlined red, SECOND WRITER beside it (-1 none); errs 0 → n the error messages (errors: [text, …])
// appear under the code in red, one by one; fixed 0 → n they turn green, one by one.
const __rcK = { CARD: '#f4efe4', SIDE: '#dcd4c4', INK: '#26282c', SOFT: '#6b6f74', ORA: '#ff6a3d', BLU: '#3d7bff', RED: '#e0343f', GRN: '#2fa266' };
const __rcW = 360, __rcD = 270, __rcL0 = 46, __rcLP = 31, __rcLX = 20, __rcLS = 17;
const __rcV = new THREE.Vector3(), __rcY = new THREE.Vector3(0, 1, 0), __rcS = new THREE.Vector3();
function __rcC(v) { return Math.max(0, Math.min(1, v)); }
function __rcWn(v, a, b) { return __rcC((v - a) / (b - a)); }
function __rcE(k) { const t = __rcC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function __rcQ(v) { return Math.round(__rcC(v) * 24) / 24; }
function __rcPx(cam, pos) { if (cam.isOrthographicCamera) return 900 * cam.zoom / (cam.top - cam.bottom); const z = -__rcV.copy(pos).applyMatrix4(cam.matrixWorldInverse).z; return 900 / (2 * Math.max(1e-3, z) * Math.tan(cam.fov * Math.PI / 360)); }
function __rcDraw(c, W, H, s) {
  s = s || {}; const pages = s.pages || [], pg = s.page || 0, k = Math.floor(pg), f = pg - k;
  logo(c, 'rust-logo', W - 40, 10, 28, 28);
  const cw = txt(c, 'MMMMMMMMMM', 0, -999, __rcLS, { font: 'mono', weight: 500, col: 'rgba(0,0,0,0)' }) / 10;
  const page = (lines, a) => { if (!lines || a <= .01) return; c.save(); c.globalAlpha = a;
    lines.forEach((ln, i) => { const y = __rcL0 + i * __rcLP;
      if (ln === '}') { txt(c, '}', __rcLX, y + 1, __rcLS, { font: 'mono', weight: 500, col: __rcK.INK, base: 'middle' }); c.fillStyle = 'rgba(38,40,44,.28)'; c.fillRect(__rcLX + cw * 1.6, y, W - __rcLX * 2 - cw * 1.6, 1.4); return; }
      txt(c, ln, __rcLX, y + 1, __rcLS, { font: 'mono', weight: 500, col: __rcK.INK, base: 'middle' });
      if (s.mark === i && (s.markA || 0) > .01) { c.save(); c.globalAlpha = a * s.markA; c.fillStyle = __rcK.RED; c.fillRect(__rcLX, y + 12, ln.length * cw, 2.4); txt(c, 'SECOND WRITER', __rcLX + ln.length * cw + 12, y + 1, 12, { font: 'cond', weight: 800, col: __rcK.RED, base: 'middle', track: .1 }); c.restore(); }
    }); c.restore(); };
  page(pages[k], 1 - f); if (f > 0) page(pages[k + 1], f);
  // the cleanup step stamped onto the brace line, after the brace
  const lines = pages[k] || [], bi = lines.indexOf('}');
  if (bi >= 0 && (s.stamp || 0) > .01) { const y = __rcL0 + bi * __rcLP, st = s.stamp, x = __rcLX + cw * 2.2, t = 'drop(like);';
    c.save(); c.globalAlpha = __rcC(st * 2) * (1 - f); c.fillStyle = __rcK.CARD; c.fillRect(x - 4, y - 13, t.length * cw + 8, 26);
    txt(c, t, x, y + 1, __rcLS, { font: 'mono', weight: 600, col: st < .7 ? __rcK.ORA : __rcK.INK, base: 'middle' });
    const b = 1 - __rcWn(st, .6, 1); if (b > .01) { c.globalAlpha *= b; c.strokeStyle = __rcK.ORA; c.lineWidth = 2; c.beginPath(); c.roundRect(x - 6, y - 15, t.length * cw + 12, 30, 5); c.stroke(); }
    c.restore(); }
  // the OWNER tag at the end of its line, sliding down to the brace line as the block ends
  if ((s.own || 0) > .01 && (s.tagA ?? 1) > .01) { const ln = lines[s.ownLine] || '', y0 = __rcL0 + s.ownLine * __rcLP, y1 = bi >= 0 ? __rcL0 + bi * __rcLP : y0, y = y0 + (y1 - y0) * (s.tagY || 0);
    const x = Math.min(W - 84, __rcLX + ln.length * cw + 12);
    c.save(); c.globalAlpha = __rcC(s.own * 2) * (s.tagA ?? 1); c.fillStyle = __rcK.ORA; rr(c, x, y - 11, 66, 22, 5); c.fill(); txt(c, 'OWNER', x + 33, y + 1, 12, { font: 'cond', weight: 800, col: '#fff', align: 'center', base: 'middle', track: .12 }); c.restore(); }
  // the error messages under the code: red as they come, green once fixed
  (s.errors || []).forEach((e, i) => { const a = __rcC((s.errs || 0) - i); if (a <= .01) return; const ok = __rcC((s.fixed || 0) - i) > .5, y = H - 66 + i * 26;
    c.save(); c.globalAlpha = a; txt(c, ok ? '✓ ' + e.replace(/^error:/, 'fixed:') : '✗ ' + e, __rcLX, y, 13, { font: 'mono', weight: 600, col: ok ? __rcK.GRN : __rcK.RED, base: 'middle' }); c.restore(); });
}
function __rcRod(col, th) { const m = new THREE.Mesh(__shared('rcRod', () => new THREE.CylinderGeometry(.5, .5, 1, 8).translate(0, .5, 0)), new THREE.MeshBasicMaterial({ color: col, depthTest: false, depthWrite: false, transparent: true })); m.renderOrder = 42; m.userData.th = th; m.visible = false; return m; }
// (placing only: whether a line shows is decided in update, before the frame is drawn, never while it is drawn)
function __rcSeg(m, a, b, k, pu) { const L = a.distanceTo(b) * Math.max(k, 1e-4); m.position.copy(a); m.scale.set(m.userData.th / pu, Math.max(1e-4, L), m.userData.th / pu); if (L > 1e-6) m.quaternion.setFromUnitVectors(__rcY, __rcS.copy(b).sub(a).normalize()); m.updateMatrixWorld(); }
function build(p) {
  const g = new THREE.Group(), U = {};
  U.pages = (Array.isArray(p.pages) && p.pages.length ? p.pages : [['fn tap() {', '  let like = Box::new(42);', '  count(&like);', '}']]).map(a => a.map(String));
  U.errors = (Array.isArray(p.errors) ? p.errors : []).map(String);
  U.owner = new THREE.Vector3(...(Array.isArray(p.owner) ? [Number(p.owner[0]), 10, Number(p.owner[1])] : [528, 10, -54]));
  U.row = new THREE.Vector3(...(Array.isArray(p.row) ? [Number(p.row[0]), 10, Number(p.row[1])] : [528, 10, -318]));
  U.ownLine = Number(p.ownLine ?? 1);
  const body = new THREE.Group(); g.add(body); U.body = body;
  const cd = card(__rcW, __rcD, __rcDraw, { t: 1.4, col: __rcK.CARD, side: __rcK.SIDE, r: 3, ppu: 8, state: {} }); body.add(cd); U.print = cd.userData.print;
  // the lines to the memory: OWNER (orange), three readers (blue), one writer (orange, thick), the blocked reader and its cross
  U.ownRod = __rcRod(__rcK.ORA, 2.2); U.rdr = [0, 1, 2].map(() => __rcRod(__rcK.BLU, 1.8)); U.wr = __rcRod(__rcK.ORA, 4.6); U.blk = __rcRod(__rcK.BLU, 1.8);
  U.x = [__rcRod(__rcK.RED, 3), __rcRod(__rcK.RED, 3)];
  [U.ownRod, ...U.rdr, U.wr, U.blk, ...U.x].forEach(m => g.add(m));
  U.ring = new THREE.Mesh(__shared('rcRing', () => new THREE.RingGeometry(.6, 1, 24)), new THREE.MeshBasicMaterial({ color: __rcK.ORA, depthTest: false, depthWrite: false, transparent: true })); U.ring.renderOrder = 43; U.ring.visible = false; g.add(U.ring);
  U.st = {}; U.t = 0;
  const lineEnd = (i) => new THREE.Vector3(-__rcW / 2 + __rcW - 14, 2, -__rcD / 2 + __rcL0 + i * __rcLP);
  const sync = (cam) => {
    const s = U.st, pu = __rcPx(cam, g.getWorldPosition(__rcV)) * (g.getWorldScale(__rcS).x || 1);
    const ownA = lineEnd(U.ownLine);
    __rcSeg(U.ownRod, ownA, U.owner, s.ownK || 0, pu);
    if ((s.ownK || 0) > .97) { U.ring.position.copy(U.owner); U.ring.quaternion.copy(cam.quaternion); U.ring.scale.setScalar(5 / pu); U.ring.updateMatrixWorld(); }
    U.rdr.forEach((m, i) => __rcSeg(m, lineEnd(i), U.row.clone().add(new THREE.Vector3(0, 0, (i - 1) * 6)), s.rd || 0, pu));
    __rcSeg(U.wr, lineEnd(0), U.row, s.wr || 0, pu);
    const bA = lineEnd(1), bB = bA.clone().lerp(U.row, .62); __rcSeg(U.blk, bA, bB, s.bl || 0, pu);
    const xs = 9 / pu * 1.6;
    U.x.forEach((m, j) => { const r = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion), u = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion), d = j ? r.clone().add(u) : r.clone().sub(u); d.normalize().multiplyScalar(xs); __rcSeg(m, bB.clone().sub(d), bB.clone().add(d), 1, pu); });
  };
  // the lines follow the camera (their width on screen): re-laid each time the card is drawn
  cd.traverse(m => { if (m.isMesh) { m.onBeforeRender = (r, sc, cam) => sync(cam); m.castShadow = true; m.receiveShadow = true; } });
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const U = g.userData, C = __rcC, W = __rcWn, E = __rcE, Q = __rcQ;
  const on = E(ch.on ?? 1); g.visible = on > .002; U.body.position.x = -620 * (1 - on);
  const own = C(ch.own ?? 0), drop = C(ch.drop ?? 0);
  U.st = { ownK: E(W(own, .35, 1)) * (1 - E(W(drop, .55, .9))) * (on > .99 ? 1 : 0), rd: E(C(ch.readers ?? 0)), wr: E(C(ch.writer ?? 0)), bl: E(C(ch.blocked ?? 0)) };
  const s = U.st, shown = g.visible && on > .99; U.ownRod.visible = shown && s.ownK > .002; U.ring.visible = shown && s.ownK > .97;
  U.rdr.forEach(m => { m.visible = shown && s.rd > .002; }); U.wr.visible = shown && s.wr > .002; U.blk.visible = shown && s.bl > .002; U.x.forEach(m => { m.visible = shown && s.bl > .97; });
  const mk = Math.round(ch.mark ?? -1), markA = mk >= 0 ? 1 : 0;
  reink(U.print, { pages: U.pages, page: Math.round(Math.max(0, ch.page ?? 0) * 24) / 24, own: Q(own), ownLine: U.ownLine, tagY: Q(E(W(drop, 0, .45))), tagA: Q(1 - W(drop, .7, 1)), stamp: Q(W(drop, .35, .85)), mark: mk, markA,
    errors: U.errors, errs: Math.round(Math.max(0, ch.errs ?? 0) * 24) / 24, fixed: Math.round(Math.max(0, ch.fixed ?? 0) * 24) / 24 });
}
