// Two cores at once (chapter 6, scene 24 "two processor cores update the like count in the exact same instant"): two
// small processor cores on the paper left of chapter 2's memory, boards of the video's black PCB kit, CORE 1 and CORE 2,
// each with one register (a value on a tape in a pressed pocket), and a gold trace from each to the left end of the
// memory's $likes row (to: [x, z] from the node). Core 1 is marked orange, Core 2 blue. Both read the row (a light runs
// from the row to each core and 41 lands in both registers), both add one (42), both write back (a light runs from each
// core to the row). Left of them the result, in red: two like dots, one gone grey, TAPS 2 · LIKES +1.
// on 0 → 1 the cores slide in from the left (1 → 0 out again the same way); tint 0 → 1 each core's colour comes up;
// read, add, write 0 → 1 the three steps; lost 0 → 1 the result.
const __c2K = { ORA: '#ff7a2f', BLU: '#6f8ee0', LT: '#3f454d', /* (frosted) dark type on the white desk, a soft blue for core 2 */ GRN: '#2fbf71', RED: '#e0343f', TAPE: '#d3d7dd', PAPER: '#f4f5f7', LED: '#ff6a3d', INK: '#26282c', GREY: '#9a9ea4' };
const __c2W = 150, __c2D = 96, __c2Z = [-68, 68];
function __c2C(v) { return Math.max(0, Math.min(1, v)); }
function __c2Wn(v, a, b) { return __c2C((v - a) / (b - a)); }
function __c2E(k) { const t = __c2C(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function __c2Q(v) { return Math.round(__c2C(v) * 24) / 24; }
function __c2Mix(a, b, k) { const h = (x) => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)), A = h(a), B = h(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * __c2C(k)).toString(16).padStart(2, '0')).join(''); }
// a register's tape: the old value slides out up, the new one in from below; white while live
function __c2Tape(c, W, H, s) {
  s = s || {}; const r = Math.min(W, H) * .2, k = s.k ?? 1;
  c.save(); rr(c, 0, 0, W, H, r); c.fillStyle = s.live ? __c2K.PAPER : __c2K.TAPE; c.fill(); c.clip();
  const col = s.live ? '#1c1d20' : '#8a9098', put = (v, dy) => { if (v) txt(c, v, W / 2, H / 2 + 1 + dy, H * .58, { font: 'mono', weight: 700, col, align: 'center', base: 'middle' }); };
  if (k >= 1 || !s.prev) put(s.v, 0); else { const e = k * k * (3 - 2 * k); put(s.prev, -H * e); put(s.v, H * (1 - e)); }
  c.restore(); c.save(); rr(c, 0, 0, W, H, r); c.lineWidth = Math.max(.35, H * .03); c.strokeStyle = 'rgba(0,0,0,.45)'; c.stroke(); c.restore();
}
function __c2Top(name, col) {
  return (c, W, H, s) => { s = s || {};
    txt(c, name, 12, 16, 15, { font: 'cond', weight: 800, col: __c2K.LT, base: 'middle', track: .14 });
    if ((s.tint || 0) > .01) { c.save(); c.globalAlpha = s.tint; c.strokeStyle = col; c.lineWidth = 3.2; c.beginPath(); c.roundRect(3, 3, W - 6, H - 6, 7); c.stroke(); c.restore(); }
    txt(c, 'REGISTER', 12, H - 16, 11, { font: 'cond', weight: 700, col: '#8a9098', base: 'middle', track: .14 }); };
}
// the result: two like dots (one gone grey) and TAPS 2 · LIKES +1
function __c2Result(c, W, H, s) {
  s = s || {}; const k = s.lost || 0; if (k <= .01) return;
  c.save(); c.globalAlpha = __c2C(k * 2);
  const dot = (x, y, grey) => { c.beginPath(); c.arc(x, y, 11, 0, 7); c.fillStyle = '#f7faff'; c.fill(); c.beginPath(); c.arc(x, y, 8, 0, 7); c.fillStyle = grey > 0 ? __c2Mix(__c2K.LED, __c2K.GREY, grey) : __c2K.LED; c.fill(); };
  dot(W / 2 - 18, 22, 0); dot(W / 2 + 18, 22, __c2Wn(k, .3, .8));
  txt(c, 'TAPS 2', W / 2, 58, 17, { font: 'cond', weight: 800, col: __c2K.RED, align: 'center', base: 'middle', track: .08 });
  txt(c, 'LIKES +1', W / 2, 82, 17, { font: 'cond', weight: 800, col: __c2K.RED, align: 'center', base: 'middle', track: .08 });
  c.restore();
}
function __c2Path(g, pts) {
  return pts.slice(1).map((b, i) => { const a = pts[i], L = Math.hypot(b[0] - a[0], b[2] - a[2]); const m = new THREE.Mesh(__shared('c2tr', () => new ADD.RoundedBoxGeometry(1, .6, 3, 2, .4)), pinMat()); m.position.set((a[0] + b[0]) / 2, .5, (a[2] + b[2]) / 2); m.rotation.y = -Math.atan2(b[2] - a[2], b[0] - a[0]); m.scale.x = L + 3; m.castShadow = false; m.receiveShadow = true; g.add(m); return m; });
}
function __c2Ride(g, pts) {
  const mt = glow(__c2K.LED).clone(); mt.transparent = true; mt.depthWrite = false;
  const m = new THREE.Mesh(__shared('c2dot', () => new THREE.SphereGeometry(3.4, 12, 8)), mt); m.visible = false; m.userData.flat = true; m.castShadow = false; g.add(m);
  let L = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][2] - pts[i - 1][2]); seg.push(l); L += l; }
  return { m, pts, seg, L };
}
function __c2At(R, u) { let d = __c2C(u) * R.L; for (let i = 0; i < R.seg.length; i++) { if (d <= R.seg[i] || i === R.seg.length - 1) { const f = R.seg[i] ? Math.min(1, d / R.seg[i]) : 0, a = R.pts[i], b = R.pts[i + 1]; return [a[0] + (b[0] - a[0]) * f, 4, a[2] + (b[2] - a[2]) * f]; } d -= R.seg[i]; } return R.pts[R.pts.length - 1]; }
function build(p) {
  const g = new THREE.Group(), U = {};
  const to = (Array.isArray(p.to) && p.to.length === 2 ? p.to : [318, 0]).map(Number);
  const body = new THREE.Group(); g.add(body); U.body = body;
  U.cores = __c2Z.map((z, r) => {
    const C = new THREE.Group(); C.position.set(0, 0, z); body.add(C);
    C.add(pcbBoard(__c2W, 8, __c2D, { r: 8, tile: 160 }));
    const pockets = [{ key: 'r', x: 70, y: 30, w: 66, h: 30, r: 6 }];
    const panel = pocketBox(__c2W - 14, 8, __c2D - 14, '#232428', { r: 6, side: '#18191b', depth: 4, inset: 2, pockets }); panel.position.y = 8; C.add(panel);
    const pk = pocketInk(panel, pockets[0], __c2Tape, { gap: 3 });
    const top = ink(__c2W - 18, __c2D - 18, __c2Top(r ? 'CORE 2' : 'CORE 1', r ? __c2K.BLU : __c2K.ORA), { ppu: 8, lit: false, state: {} }); top.position.y = 16.2; top.material.depthWrite = false; C.add(top);
    return { C, pk, top };
  });
  // the traces from each core's right edge to the row's left end (two lanes that never cross)
  const xe = __c2W / 2;
  U.paths = [[[xe, .5, __c2Z[0]], [to[0] - 88, .5, __c2Z[0]], [to[0] - 88, .5, to[1] - 7], [to[0], .5, to[1] - 7]], [[xe, .5, __c2Z[1]], [to[0] - 68, .5, __c2Z[1]], [to[0] - 68, .5, to[1] + 7], [to[0], .5, to[1] + 7]]];
  U.traces = U.paths.map(P => __c2Path(body, P));
  U.rides = U.paths.map(P => __c2Ride(body, P));
  U.result = ink(110, 100, __c2Result, { ppu: 8, state: {} }); U.result.position.set(-__c2W / 2 - 80, .05, 0); U.result.material.depthWrite = false; body.add(U.result);
  g.traverse(o => { if (o.isMesh && !o.userData.flat) { o.castShadow = true; o.receiveShadow = true; } });
  U.traces.flat().forEach(m => { m.castShadow = false; }); U.result.castShadow = false;
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const U = g.userData, C = __c2C, W = __c2Wn, E = __c2E, Q = __c2Q;
  const on = E(ch.on ?? 1), tint = C(ch.tint ?? 0), read = C(ch.read ?? 0), add = C(ch.add ?? 0), write = C(ch.write ?? 0), lost = C(ch.lost ?? 0);
  g.visible = on > .002; U.body.position.x = -620 * (1 - on);
  U.cores.forEach((K, r) => {
    reink(K.top, { tint: Q(tint) });
    // the register: blank, 41 once the read lands, 42 once added
    const rd = W(read, .7, 1), ad = W(add, 0, 1);
    reink(K.pk, ad > 0 ? { v: '42', prev: '41', k: Q(ad), live: 1 } : { v: rd > 0 ? '41' : '', prev: '', k: Q(rd), live: rd > 0 ? 1 : 0 });
  });
  // the lights: the read from the row to each core, the write from each core to the row (the same moment for both)
  U.rides.forEach(R => {
    let u = -1; if (read > 0 && read < .72) u = 1 - E(read / .72); else if (write > 0 && write < .9) u = E(write / .9);
    R.m.visible = u >= 0; if (u >= 0) { const q = __c2At(R, u); R.m.position.set(q[0], q[1], q[2]); }
  });
  reink(U.result, { lost: Q(lost) });
}
