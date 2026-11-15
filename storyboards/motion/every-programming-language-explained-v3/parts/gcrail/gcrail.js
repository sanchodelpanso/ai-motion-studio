// The runtime beside chapter 2's memory (chapter 5, scenes 20–22): the same runtime as scene 19's boards, now as a second
// rail docked along the memory's LEFT edge, outside its addresses, the length of the LOCKERS rows (the bus rail on the
// right stays the CPU's). A strip of the video's black PCB kit, its head board at the near end reading RUNTIME, and on
// the rail a small inspector, the garbage collector (GC on its top, a coral lens facing the rows). The inspector walks
// the rail and stops beside a locker; its verdict lies on the paper left of the rail, beside that locker: a green tick
// (kept: a note still reaches it) or a red cross (swept).
// The node sits on the rail's line at the lockers' far edge (DATA's near edge): z runs along the lockers as the memory's
// own rows do (row 0x10 at 17, 0x408 at 179, 0x40C at 315).
// dock 0 → 1 the rail slides in from the left, beyond the frame; walk 0 → 3 the inspector's place: 0 at the head, 1 beside
// the like's locker (0x408–0x40B), 2 beside 0x406–0x407, 3 beside 0x10–0x11 (between them it slides); ok 0 → 1 the green
// tick beside the like's locker; xa, xb 0 → 1 the red cross beside 0x406–0x407, 0x10–0x11.
// (scene 22) wait 0 → 1 a grey WAIT bar comes down and lies over the memory's PROGRAM rows (your program paused while the
// collector walks); 1 → 2 it lifts off and goes (prog: [x, z, w, d] of the PROGRAM rows from the node).
const __gcK = { LT: '#e6e8ec', LTS: '#8a9098', GRN: '#2fbf71', RED: '#e0343f', LED: '#ff6a3d', CAR: '#2b2d31', CARS: '#1b1c1f' };
const __gcLEN = 346, __gcZ0 = -4, __gcSTOP = [372 - 30, 230, 128, 34];
function __gcC(v) { return Math.max(0, Math.min(1, v)); }
function __gcE(k) { const t = __gcC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function __gcQ(v) { return Math.round(__gcC(v) * 24) / 24; }
// the verdicts on the paper (origin: the print's top-left, x -100 … -20 from the rail, z -20 … 360): a tick, two crosses
function __gcMarks(c, W, H, s) {
  s = s || {}; const X = (x) => x + 100, Z = (z) => z + 20, L = 34;
  const tick = (cx, cz, k) => { if (k <= .01) return; const a = [cx - L * .5, cz], b = [cx - L * .12, cz + L * .4], e = [cx + L * .55, cz - L * .5], l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(e[0] - b[0], e[1] - b[1]);
    let v = k * (l1 + l2); c.save(); c.strokeStyle = __gcK.GRN; c.lineWidth = 6; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(...a);
    if (v <= l1) c.lineTo(a[0] + (b[0] - a[0]) * v / l1, a[1] + (b[1] - a[1]) * v / l1); else { c.lineTo(...b); v -= l1; c.lineTo(b[0] + (e[0] - b[0]) * v / l2, b[1] + (e[1] - b[1]) * v / l2); }
    c.stroke(); c.restore(); };
  const cross = (cx, cz, k) => { if (k <= .01) return; const h = L * .42, u1 = __gcC(k * 2), u2 = __gcC(k * 2 - 1);
    c.save(); c.strokeStyle = __gcK.RED; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(cx - h, cz - h); c.lineTo(cx - h + 2 * h * u1, cz - h + 2 * h * u1);
    if (u2 > 0) { c.moveTo(cx + h, cz - h); c.lineTo(cx + h - 2 * h * u2, cz - h + 2 * h * u2); } c.stroke(); c.restore(); };
  tick(X(-52), Z(__gcSTOP[1]), s.ok || 0); cross(X(-52), Z(__gcSTOP[2]), s.xa || 0); cross(X(-52), Z(__gcSTOP[3]), s.xb || 0);
}
function __gcHead(c, W, H) {
  txt(c, 'RUNTIME', W / 2, H / 2 + 1, 15, { font: 'cond', weight: 800, col: __gcK.LT, align: 'center', base: 'middle', track: .16 });
}
function build(p) {
  const g = new THREE.Group(), U = {};
  const body = new THREE.Group(); g.add(body); U.body = body;
  // the rail: a black PCB strip the length of the lockers, a gold trace down its middle the inspector rides
  const rail = pcbBoard(30, 6, __gcLEN, { r: 5, tile: 120 }); rail.position.z = __gcZ0 + __gcLEN / 2; body.add(rail);
  const track = new THREE.Mesh(__shared('gctrack', () => new ADD.RoundedBoxGeometry(5, 1.2, __gcLEN - 14, 2, .5)), pinMat()); track.position.set(0, 6.4, __gcZ0 + __gcLEN / 2); body.add(track);
  // the head board at the near end, beside the rail's foot (clear of the memory's plate): RUNTIME
  const head = pcbBoard(112, 8, 50, { r: 7, tile: 120 }); head.position.set(-34, 0, __gcZ0 + __gcLEN + 32); body.add(head);
  const ht = ink(104, 42, __gcHead, { ppu: 10, lit: false, state: 1 }); ht.position.set(-34, 8.3, __gcZ0 + __gcLEN + 32); ht.material.depthWrite = false; body.add(ht);
  // the inspector: a small graphite carriage on the rail, GC on its top, a coral lens on its side facing the rows
  const car = new THREE.Group(); body.add(car); U.car = car;
  car.add(rbox(56, 16, 52, __gcK.CAR, { r: 5, side: __gcK.CARS }));
  const ct = ink(48, 44, (c, W, H) => txt(c, 'GC', W / 2, H / 2 + 1, 19, { font: 'cond', weight: 800, col: __gcK.LT, align: 'center', base: 'middle', track: .1 }), { ppu: 12, lit: false, state: 1 });
  ct.position.y = 16.3; ct.material.depthWrite = false; car.add(ct);
  const lm = glow(__gcK.LED).clone(); lm.transparent = true; U.lensMat = lm;
  const lens = new THREE.Mesh(__shared('gclens', () => new THREE.CylinderGeometry(6, 6, 2, 20).rotateZ(Math.PI / 2)), lm); lens.position.set(29, 8, 0); lens.userData.flat = true; car.add(lens);
  U.lamp = new THREE.PointLight(__gcK.LED, 0, 70, 2); U.lamp.castShadow = false; U.lamp.position.set(40, 16, 0); car.add(U.lamp);
  // the verdicts' print on the paper left of the rail
  U.marks = ink(80, 380, __gcMarks, { ppu: 8, state: {} }); U.marks.position.set(-60, .05, 170); U.marks.material.depthWrite = false; body.add(U.marks);
  // (scene 22) the WAIT bar over the PROGRAM rows: a grey slab, WAIT on it in white
  { const [px, pz, pw, pd] = (Array.isArray(p.prog) && p.prog.length === 4 ? p.prog : [298, -476, 520, 136]).map(Number);
    const w = new THREE.Group(); w.position.set(px, 0, pz); g.add(w); U.wait = w; U.waitY = 13;
    const slab = rbox(pw + 8, 5, pd + 8, '#8d9299', { r: 6, side: '#757a81' }); slab.material = Array.isArray(slab.material) ? slab.material.map(m => { const c = m.clone(); c.transparent = true; return c; }) : (() => { const c = slab.material.clone(); c.transparent = true; return c; })(); w.add(slab); U.waitSlab = slab;
    const wt = ink(pw, pd, (c, W, H) => txt(c, 'WAIT', W / 2, H / 2 + 2, 46, { font: 'cond', weight: 800, col: '#f4f5f6', align: 'center', base: 'middle', track: .3 }), { ppu: 6, lit: false, state: 1 });
    wt.position.y = 5.3; wt.material.depthWrite = false; wt.material.transparent = true; w.add(wt); U.waitText = wt; w.visible = false; }
  g.traverse(o => { if (o.isMesh && !o.userData.flat) { o.castShadow = true; o.receiveShadow = true; } });
  U.marks.castShadow = false; ht.castShadow = false; ct.castShadow = false;
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const U = g.userData, C = __gcC, E = __gcE;
  const dock = E(ch.dock ?? 1), walk = Math.max(0, Math.min(3, ch.walk ?? 0));
  g.visible = dock > .001;
  U.body.position.x = -560 * (1 - dock);
  // between two stops it slides (the clip's ease shapes the move); at a stop the lens burns bright, walking it glows low
  const i = Math.min(2, Math.floor(walk)), f = walk - i, z = __gcSTOP[i] + (__gcSTOP[i + 1] - __gcSTOP[i]) * f;
  U.car.position.set(0, 6, z);
  const near = walk < .02 ? 0 : C(1 - Math.min(f, 1 - f) * 8), lit = Math.round((.35 + .65 * near) * 20) / 20;
  U.lensMat.opacity = .55 + .45 * lit; U.lamp.intensity = (TUNE.lampIm ?? 1300) * .25 * lit * dock;
  reink(U.marks, { ok: __gcQ(ch.ok ?? 0), xa: __gcQ(ch.xa ?? 0), xb: __gcQ(ch.xb ?? 0) });
  // the WAIT bar: down from above, fading in as it comes; then up and away, fading
  const wv = Math.max(0, Math.min(2, ch.wait ?? 0)), din = E(C(wv)), dout = E(C(wv - 1)), wa = din * (1 - dout);
  U.wait.visible = wa > .01; U.wait.position.y = U.waitY + 70 * (1 - din) + 70 * dout;
  const op = Math.round(wa * .86 * 30) / 30; (Array.isArray(U.waitSlab.material) ? U.waitSlab.material : [U.waitSlab.material]).forEach(m => { m.opacity = op; }); U.waitText.material.opacity = Math.round(wa * 30) / 30;
}
