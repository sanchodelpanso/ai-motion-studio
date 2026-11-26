// Another chip family's processor (scene 9; the creator's storyboards, 2026-11-15: "chip family A / chip family B", "wire
// their switches differently"): built as the phone's CPU is in memcore (the same black board, the same control unit with
// pockets cut into it, the same registers), so the two read as the same kind of thing, but wired differently: its
// opcode table pairs the same four words with other cells (LOAD ○●, ADD ●○, STORE ○○, JUMP ●●); no crossed traces
// (comment 288). Its ALU is a plain chip. Fed by a long gold bus from the memory's rail (path: the ride, from the rail at the
// row read; its first two points lie on the memory's own rail, the rest is this part's bus), so the phone's row 0x01
// can ride to it. rise 0 → 1 it grows up in place; hi 0 → 1 its opcode table outlined (comment 284: its JUMP row rings red when decode lands); feed 0 → 1
// the row's cells ride the bus and fill its register left to right; decode 0 → 1 its decoder reads the same cells as JUMP R1 1 (red)
// (from .48), in red. alarm 0 → n (comment 286, the creator: no red outline, the cells' white turned
// red and blinking, like an alert): the noise fields and the JUMP row read wrong are filled red, white words on them,
// blinking once per whole step of alarm (bright at each whole number).
// Chapter 3 (scene 10): link 0 → 1 a gold trace draws out from its far edge (where the compiler's X86 exit ends) across
// the board and up onto the control unit, beside the instruction register; good 0 → 1 the compiler's row for this family
// (ADD R1 1 in its own cells, ●○ 01 0001) rides in along it, each register cell is written again (the one that differs
// turns over), the decoder's red tapes slide out below as green ones slide in from above (ADD, R1, 1: right), the JUMP
// row's red eases off and its ADD row (●○) is outlined.
// (comment 1055, the creator: "make this 2 cpu identical, plus we have arm label on x86 chip") one design with the phone's
// CPU in memcore: the same names in the same places (PROGRAM COUNTER, INSTRUCTION, DECODER, R0–R3, ALU, CPU), the same
// pockets, wires, small parts and the same gate-cascade ALU (the part gates, built here at rest); only its opcode table
// pairs the words with other cells. The ARM / X86 plate is gone.
// (comment 677, superseded by 1055) a small plate above the register says whose bits it holds: ARM's (the phone's) while it holds the pattern fed from the
// memory, crossfading to X86 as the compiler's own row is written in; the cell that differs is ringed by a thin light outline as it turns over.
const __xK = { ON: P.blue, OFF: '#bfc5cc', OFFP: '#b4bac2', LT: P.memoryInk /* (frosted try) light boxes, dark names */, LTS: '#8a9098', DIM: '#b9bec6', RED: P.wrong, LED: P.signal, GOLD: P.pad, IRW: P.caseSide, CREAMS: '#8a9098' };
const __xOPC = [['01', 'LOAD'], ['10', 'ADD'], ['00', 'STORE'], ['11', 'JUMP']];
const __xBITS = '11010001', __xGOOD = '10010001', __xGRN = P.right, __xENTRY = -144, __xPERM = [3, 6, 0, 5, 1, 7, 2, 4];
const __xFIELD = [[0, 2, P.signal], [2, 4, P.pad], [4, 8, P.blue]];
// the control unit's panel: 580 × 200 at (10, -135); its print units from its far-left corner (+2 inset)
const __xCU = { x: 10, z: -135, w: 580, d: 200 }, __xRG = { x: -160, z: 115, w: 240, d: 240 };
const __xPX = (u) => __xCU.x - __xCU.w / 2 + 2 + u, __xPZ = (v) => __xCU.z - __xCU.d / 2 + 2 + v;
const __xIRU = (j) => 165 + j * 32;
function __xC(v) { return Math.max(0, Math.min(1, v)); }
function __xW(v, a, b) { return __xC((v - a) / (b - a)); }
function __xE(k) { const t = __xC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function __xMix(a, b, k) { const h = (x) => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)), A = h(a), B = h(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * __xC(k)).toString(16).padStart(2, '0')).join(''); }
// the alert's red at blink b (1 bright, 0 its deep low)
function __xAlarm(b) { return __xMix('#5a1a12', __xK.RED, .25 + .75 * b); }
function __xLerp(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
function __xCUPockets() {
  return [{ key: 'pc', x: 15, y: 48, w: 115, h: 62, r: 10 },
    ...__xFIELD.map(([a, b], k) => { const x0 = 165 + a * 32 - 13, x1 = 165 + (b - 1) * 32 + 13, wl = k === 0 ? 26 : 0; return { key: 'f' + k, x: x0 + 1 - wl, y: 141, w: x1 - x0 - 2 + wl, h: 46, r: 8 }; }),
    { key: 'op', x: 436, y: 48, w: 132, h: 142, r: 8 }];
}
function __xRGPockets() { return [0, 1, 2, 3].map(i => ({ key: 'r' + i, x: 62, y: 31 + i * 50, w: 162, h: 38, r: 7 })); }
function __xCUDraw(c, W, H, s) {
  s = s || {}; const P2 = Object.fromEntries(__xCUPockets().map(p => [p.key, p]));
  // (comment 1055) memcore's names, sizes and places: PROGRAM COUNTER over its box in two lines, a thin divider, INSTRUCTION
  // over its cells, DECODER left of its fields
  txt(c, 'PROGRAM', 15, 12, 20, { font: 'cond', weight: 800, col: __xK.LT, base: 'middle', track: .05 });
  txt(c, 'COUNTER', 15, 32, 20, { font: 'cond', weight: 800, col: __xK.LT, base: 'middle', track: .05 });
  c.fillStyle = 'rgba(38,40,44,.16)'; c.fillRect(137.5, 6, 2, 104);
  txt(c, 'INSTRUCTION', 148, 21, 24, { font: 'cond', weight: 800, col: __xK.LT, base: 'middle', track: .02 });
  txt(c, 'DECODER', 15, 164, 24, { font: 'cond', weight: 800, col: __xK.LT, base: 'middle', track: .05 });
  // (comment 469) the fields' brackets and underlines as the phone's decoder has them: one neutral light ink (no coral,
  // amber or cobalt meanings), underlines included (review 475)
  __xFIELD.forEach(([a, b], k) => { const x0 = 165 + a * 32 - 13, x1 = 165 + (b - 1) * 32 + 13, ink = 'rgba(38,40,44,.5)'; void P2['f' + k];
    c.strokeStyle = ink; c.lineWidth = 3; c.beginPath(); c.moveTo(x0, 114); c.lineTo(x0, 119); c.lineTo(x1, 119); c.lineTo(x1, 114); c.stroke();
    c.fillStyle = ink; c.beginPath(); c.roundRect(x0 + 8, 134.5, x1 - x0 - 16, 2.8, 1.4); c.fill(); });
  if (s.hi > .01) { const q = P2.op; c.save(); c.globalAlpha = Math.min(1, s.hi); zoneRing(c, q.x, q.y, q.w, q.h, q.r, 3); c.restore(); }
  if (s.pc > .01) { const q = P2.pc; c.save(); c.globalAlpha = Math.min(1, s.pc); zoneRing(c, q.x, q.y, q.w, q.h, q.r, 3); c.restore(); }
}
function __xOpDraw(c, W, H, s) {
  s = s || {};
  __xOPC.forEach(([b, w], i) => {
    const y = 18 + i * 34, on = s.op === i, on2 = s.op2 === i && s.a2 > .01;
    // (comment 372) its JUMP row ringed: the same cells (●●) as the phone's ADD, until the red read lands on it
    if (i === 3 && (s.hj || 0) > .01) { c.save(); c.globalAlpha = Math.min(1, s.hj); zoneRing(c, 5, y - 14, W - 10, 28, 5); c.restore(); }
    if (on2) { c.save(); c.globalAlpha = Math.min(1, s.a2); zoneRing(c, 5, y - 14, W - 10, 28, 5); c.restore(); }
    // (comment 284) a row read wrong is marked red: the phone's ADD cells (●●) are this family's JUMP; (comment 286) filled
    // red and blinking, never outlined
    if (on && s.a > .01) { c.save(); c.globalAlpha = Math.min(1, s.a); if (s.red) { c.beginPath(); c.roundRect(5, y - 14, W - 10, 28, 5); c.fillStyle = __xAlarm(s.bl ?? 1); c.fill(); } else zoneRing(c, 5, y - 14, W - 10, 28, 5); c.restore(); }
    // (comment 289, the creator: "blue on red is not matching") on the red fill the cells are white (a 1) or hollow (a 0)
    const onRed = on && s.red && s.a > .5;
    for (let j = 0; j < 2; j++) { c.beginPath(); c.roundRect(12 + j * 18, y - 7, 14, 14, 3); c.fillStyle = onRed ? (b[j] === '1' ? '#ffffff' : 'rgba(255,255,255,.18)') : b[j] === '1' ? __xK.ON : __xK.OFFP; c.fill(); c.lineWidth = 1; c.strokeStyle = onRed ? 'rgba(255,255,255,.7)' : 'rgba(255,255,255,.28)'; c.stroke(); }
    txt(c, w, 54, y + 1, 19, { font: 'cond', weight: 800, col: on && s.a > .5 ? (s.red ? '#ffffff' : __xK.LT) : on2 && s.a2 > .5 ? __xK.LT : __xK.DIM, base: 'middle', track: .06 });
  });
}
// a tape that changes face with its value (good): the old value on its face slides out below, the new on its own face
// in from above, a translate (the look's tapeDraw, two faces)
function __xTape2(c, W, H, s) {
  s = s || {}; const r = Math.min(W, H) * .2, k = s.k || 0, e = k * k * (3 - 2 * k);
  c.save(); rr(c, 0, 0, W, H, r); c.clip();
  const put = (v, face, col, dy) => { c.fillStyle = face; c.fillRect(0, dy, W, H); if (v) txt(c, v, W / 2, H / 2 + 1 + dy, s.size ?? H * .55, { font: 'cond', weight: 800, col, align: 'center', base: 'middle', max: W - 10 }); };
  put(s.prev, s.faceP, P.crease, H * e); put(s.v, s.face, P.crease, H * e - H);
  c.restore();
  c.save(); rr(c, 0, 0, W, H, r); c.lineWidth = Math.max(.35, H * .03); c.strokeStyle = 'rgba(0,0,0,.45)'; c.stroke(); c.restore();
}
function __xRegDraw(c) {
  __xRGPockets().forEach((q, i) => txt(c, 'R' + i, 30, q.y + q.h / 2 + 1, 24, { font: 'cond', weight: 800, col: __xK.LT, align: 'center', base: 'middle' }));
}
// a trace lying on what it crosses (memcore's __mPath)
function __xPath(g, pts, w, mt) {
  const Y = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4(); let flat = new THREE.Vector3(1, 0, 0); const out = [];
  for (let i = 1; i < pts.length; i++) {
    const A = new THREE.Vector3(...pts[i - 1]), B = new THREE.Vector3(...pts[i]), L = A.distanceTo(B); if (L < 1e-3) continue;
    const d = B.clone().sub(A).normalize(), vertical = Math.abs(d.y) > .7;
    if (!vertical) flat = new THREE.Vector3(d.x, 0, d.z).normalize();
    const up = vertical ? flat.clone() : Y.clone(), side = new THREE.Vector3().crossVectors(d, up).normalize(); up.crossVectors(side, d).normalize();
    const m = new THREE.Mesh(__shared(`xpath${w}`, () => new ADD.RoundedBoxGeometry(1, .6, w, 2, Math.min(w, .6) * .45)), mt || pinMat());
    M.makeBasis(d, up, side); m.quaternion.setFromRotationMatrix(M); m.position.copy(A).add(B).multiplyScalar(.5); m.scale.set(L + w, 1, 1);
    m.castShadow = false; m.receiveShadow = true; m.userData.seg = { A, d, L, w }; g.add(m); out.push(m);
  }
  return out;
}
// a trace drawn out to k (0 → 1 of its length) from its first point: each run laid as far as the trace has got
function __xDraw(segs, k) {
  const T = segs.reduce((a, m) => a + m.userData.seg.L, 0); let u = __xC(k) * T;
  for (const m of segs) {
    const { A, d, L, w } = m.userData.seg, f = __xC(u / L); u -= L;
    m.visible = f > .002; if (!m.visible) continue;
    m.scale.x = f * L + w; m.position.copy(A).addScaledVector(d, f * L / 2);
  }
}
// a lit ride: glowing rods along a path, lit from its start to how far the ride has got, fading as it lands
function __xRide(g, pts, r) {
  const lens = []; let L = 0; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); lens.push(l); L += l; }
  const mt = glow(__xK.LED).clone(); mt.transparent = true; mt.depthWrite = false;
  const rods = pts.slice(1).map(() => { const m = new THREE.Mesh(__shared('xrod' + (r || 2), () => new THREE.CylinderGeometry(r || 2, r || 2, 1, 6).translate(0, .5, 0)), mt); m.visible = false; m.userData.flat = true; m.castShadow = false; g.add(m); return m; });
  return { pts: pts.map(p => [p[0], p[1] + .7, p[2]]), lens, L, rods, mt };
}
function __xLight(R, k, fade) {
  let u = __xC(k) * R.L, at = null; R.mt.opacity = __xC(fade);
  R.rods.forEach((m, i) => {
    const A = R.pts[i], B0 = R.pts[i + 1], l = R.lens[i];
    if (k <= 0 || fade <= .002 || u <= 0) { m.visible = false; return; }
    const f = Math.min(1, u / Math.max(1e-6, l)), B = __xLerp(A, B0, f); u -= l;
    const d = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]); m.visible = d > .4;
    if (m.visible) { m.position.set(A[0], A[1], A[2]); m.scale.set(1, d, 1); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3((B[0] - A[0]) / d, (B[1] - A[1]) / d, (B[2] - A[2]) / d)); }
    at = f < 1 ? (at || B) : B0;
  });
  return at;
}
// a polyline of straight runs at right angles moved sideways by o (the left of its direction), corners mitred
function __xOffset(pts, o) {
  return pts.map((p, i) => {
    const n = (a, b) => { const dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz) || 1; return [dz / L, -dx / L]; };
    const n1 = i > 0 ? n(pts[i - 1], p) : null, n2 = i < pts.length - 1 ? n(p, pts[i + 1]) : null;
    const v = n1 && n2 ? [n1[0] + n2[0], n1[1] + n2[1]] : (n1 || n2);
    return [p[0] + v[0] * o, p[1], p[2] + v[1] * o];
  });
}
const __xPATH = [[-1144, 1.6, -231], [-1144, 1.6, 282], [-1144, 1, 322], [-352, 1, 322], [-352, 1, -20], [-300, 1, -20]];
function build(p) {
  const g = new THREE.Group(), U = {}, body = new THREE.Group(); g.add(body); U.body = body;
  const path = Array.isArray(p.path) && p.path.length > 2 ? p.path : __xPATH;
  // the board: the kit's black PCB with natural edges and gold fingers along its near edge, as the phone's CPU
  // (comment 1055) memcore's board: its notch and fingers where the phone's CPU has them, CPU and ALU printed as there
  const plate = pcbBoard(600, 12, 510, { r: 12, tile: 220, notches: [[130, 1, 8]] }); body.add(plate);
  const cf = pcbFingers(600 * .62, 34, 12, .7); cf.position.set(-600 * .17, 12, 255 - 9); body.add(cf);
  const ctop = ink(596, 506, (c, W, H) => {
    txt(c, 'CPU', W - 18, H - 18, 22, { font: 'cond', weight: 800, col: __xK.CREAMS, align: 'right', base: 'middle', track: .25 });
    txt(c, 'ALU', 334, 268, 24, { font: 'cond', weight: 800, col: __xK.CREAMS, align: 'center', base: 'middle', track: .25 });
  }, { ppu: 6, lit: false, state: 1 }); ctop.position.y = 12.2; ctop.material.depthWrite = false; body.add(ctop);
  // (comment 1055) memcore's cluster of small parts below the opcode table (memcore x, z → here x - 300, z + 35)
  if (TUNE.smd) { const U0 = TUNE.smdUnit ?? 7, pl = (k, u, x, z, rot) => { const sp = smdPart(k, u); if (rot) sp.rotation.y = Math.PI / 2; sp.position.set(x - 300, 12, z + 35); body.add(sp); };
    for (const z of [-50, -41]) pl('res', U0 * .7, 474, z, false);
    for (const z of [-50, -41]) pl('res', U0 * .8, 490, z, false);
    for (const z of [-54, -45, -36]) pl('cap', U0 * .85, 509, z, false);
    pl('ind', U0 * 1.15, 530, -45, true); pl('ind', U0 * 1.15, 547, -45, true);
    pl('cap', U0 * .7, 566, -49, true); pl('res', U0 * .7, 576, -49, true); }
  // the control unit, its pockets, its register's dark pane and eight cells, its print
  const cuG = new THREE.Group(); cuG.position.set(__xCU.x, 12, __xCU.z); body.add(cuG);
  const cuBox = pocketBox(__xCU.w, 14, __xCU.d, '#eceef1', { r: 6, side: '#cfd4da', floor: '#dde1e6', depth: 5, inset: 2, pockets: __xCUPockets() }); cuG.add(cuBox);
  U.pk = {};
  for (const q of __xCUPockets()) U.pk[q.key] = q.key === 'op' ? pocketInk(cuBox, q, __xOpDraw, { gap: 0 }) : pocketInk(cuBox, q, (c, W, H, st) => (st && st.two ? __xTape2 : tapeDraw)(c, W, H, st), { gap: 3 });
  const irw = rbox(266, 4, 62, __xK.IRW, { r: 5, bevel: .6 }); irw.position.set(148 + 133 + 2 - __xCU.w / 2, 14, 48 + 31 + 2 - __xCU.d / 2); cuG.add(irw);
  U.cutop = ink(__xCU.w - 4, __xCU.d - 4, __xCUDraw, { ppu: 8, lit: false, state: null }); U.cutop.position.y = 14.2; U.cutop.material.depthWrite = false; cuG.add(U.cutop);
  const cellG = __shared('xcell', () => rbox(22, 5, 22, '#060607', { r: 2, bevel: .6 }).geometry);
  U.ir = []; for (let j = 0; j < 8; j++) { const m = glassify(new THREE.Mesh(cellG, mat(__xK.OFF))); m.position.set(__xPX(__xIRU(j)) - __xCU.x, 18, __xPZ(80) - __xCU.z); m.visible = false; cuG.add(m); U.ir.push(m); }
  // (comment 677) a thin light outline round the register's second cell, the one that differs: it rings as that cell turns over
  { const rm = new THREE.MeshBasicMaterial({ color: new THREE.Color(P.memoryInk), transparent: true, opacity: 0, depthWrite: false }), geo = __shared('xringg', () => new THREE.BoxGeometry(1, 1, 1)), ring = new THREE.Group(), S = 15, T = 1.6;
    [[0, -S, 2 * S + T, T], [0, S, 2 * S + T, T], [-S, 0, T, 2 * S + T], [S, 0, T, 2 * S + T]].forEach(([x, z, w, d]) => { const m = new THREE.Mesh(geo, rm); m.position.set(x, 0, z); m.scale.set(w, 1.2, d); m.userData.flat = true; m.castShadow = false; ring.add(m); });
    ring.position.set(__xPX(__xIRU(1)) - __xCU.x, 18.3, __xPZ(80) - __xCU.z); ring.visible = false; cuG.add(ring); U.cring = ring; U.cringM = rm; }
  // (comment 288, the creator: "not informative, remove it") no crossed traces between the register and the decoder:
  // the opcode table carries the different wiring (the phone's ADD cells ●● are this family's JUMP)
  // the registers, idle
  const rgG = new THREE.Group(); rgG.position.set(__xRG.x, 12, __xRG.z); body.add(rgG);
  const rgBox = pocketBox(__xRG.w, 14, __xRG.d, '#eceef1', { r: 6, side: '#cfd4da', floor: '#dde1e6', depth: 5, inset: 2, pockets: __xRGPockets() }); rgG.add(rgBox);
  for (const q of __xRGPockets()) reink(pocketInk(rgBox, q, tapeDraw, { gap: 3 }), { v: '0', size: 22, face: __xK.OFFP, col: '#9ba0a8' });
  const rtop = ink(__xRG.w - 4, __xRG.d - 4, __xRegDraw, { ppu: 8, lit: false, state: 1 }); rtop.position.y = 14.2; rtop.material.depthWrite = false; rgG.add(rtop);
  // (comment 1055) its ALU: the phone's gate cascade (the part gates, built here and held at rest), not a plain chip; its
  // travelling lights are dropped (it never computes here)
  const GT = typeof __components !== 'undefined' ? __components.gates : null;
  if (GT && GT.build) { U.alu = GT.build({ feedback: false }); U.alu.position.set(130, 12, 110); body.add(U.alu);
    for (const l of (U.alu.userData.lamps || [])) if (l.parent) l.parent.remove(l); }
  else { const alu = qfp(150, 100, 9, 20, 'ALU'); alu.position.set(130, 12, 110); body.add(alu); }
  // the wires on the board, gold, as the phone's CPU has them (memcore's __mWD … __mWR, x - 300, z + 35): the internal data
  // bus with its branch into the registers, R1 → the ALU's input A, the decoder's number → input B, RESULT → back into R1
  const Y = 12.6, on = (pts) => pts.map(([x, y, z]) => [x - 300, y, z + 35]);
  __xPath(body, [[-299, 12.6, -20], [111, 12.6, -20]], 3);
  for (const w of [[[150, Y, -55], [150, Y, -40]], [[260, Y, 52], [288, Y, 52], [288, Y, 152], [374, Y, 152], [374, Y, 140]], [[430, Y, -70], [430, Y, 10]],
    [[562, Y, 75], [588, Y, 75], [588, Y, 186], [268, Y, 186], [268, Y, 70], [260, Y, 70]]]) __xPath(body, on(w), 3);
  // the opcode lines (memcore's comment 659): from under the register's first two cells over the panel's top margin, down
  // the gutter beside the table, a stub into each row
  { const yT = 26.5, op = (L) => -270 + 66 + L * 34; __xPath(body, on([[201, yT, -220], [201, yT, -228], [446, yT, -228], [446, yT, op(3)]]), 2.4);
    for (let i = 0; i < 4; i++) __xPath(body, on([[446, yT, op(i)], [456.5, yT, op(i)]]), 2.4); }
  // the decoder's register field to R1 (memcore's comments 229–250): three gold traces down the control unit's front, under
  // the data bus through two vias, up the registers' face and into R1
  { const yT = 26.4, yP = 12.4, zCU = -69.6;
    for (const o of [-3, 0, 3]) {
      const x = 277 + o, zt = 37 + o;
      __xPath(body, on([[x, yT, -78], [x, yT, zCU], [x, yP, zCU], [x, yP, -61]]), 1.5);
      __xPath(body, on([[x, yP, -49], [x, yP, zt], [260.6, yP, zt], [260.6, yT, zt], [237 + o, yT, zt], [237 + o, yT, 42]]), 1.5);
      for (const z of [-61, -49]) { const v = cyl(1.9, .5, __xK.GOLD, 16); v.material = pinMat(); v.position.set(x - 300, yP - .1, z + 35); body.add(v); }
    } }
  // the bus from the memory's rail: three gold traces on the paper (the rail itself is the memory's)
  // (comment 318) on the paper, not on the board: drawn out from the rail as the board comes, never scaled with it
  U.bus = [-8, 0, 8].map(o => __xPath(g, __xOffset(path.slice(1).map(q => [q[0], 1, q[2]]), o), 3.4));
  // the ride: from the rail at the row read, along the bus, onto the board, up into the register
  const ridePts = [...path.map(q => [q[0], 1.6, q[2]]), [-299, 12.6, -20], [111, 12.6, -20], [111, 12.6, -36], [111, 26.6, -36], [111, 26.6, -118]];
  U.ride = __xRide(body, ridePts, 2.2);
  // (chapter 3) the entry from the compiler's X86 exit: from the far edge along the board, up the control unit's back
  // face and onto it, in the gap between the program counter's pocket and the register's pane (drawn out by link)
  const ex = Number.isFinite(Number(p.entry)) ? Number(p.entry) : __xENTRY;
  const ePts = [[ex, 12.6, -255], [ex, 12.6, -235.4], [ex, 26.6, -235.4], [ex, 26.6, -154]];
  U.entry = __xPath(body, ePts, 3); U.entry.forEach(m => { m.visible = false; });
  U.eRide = __xRide(body, ePts, 3.4);
  U.lamp = new THREE.PointLight(__xK.LED, 0, 95, 2); U.lamp.castShadow = false; body.add(U.lamp);
  body.traverse(o => { if (o.isMesh && !o.userData.flat) { o.castShadow = true; o.receiveShadow = true; } });
  g.userData = U;
  return g;
}
function update(g, p, ch, x) {
  const U = g.userData, rise = __xC(ch.rise ?? 1), hi = __xC(ch.hi ?? 0), feed = __xC(ch.feed ?? 0), dec = __xC(ch.decode ?? 0);
  // (comment 318: it popped in whole, its print flat at 45% size on the first frame) the bus draws out from the memory's
  // rail over the first half of rise, then the board grows up from nothing where it stands, its top printed as it grows
  { const e = __xE(__xW(rise, .38, 1)); U.body.scale.setScalar(Math.max(.001, e)); U.body.visible = e > .004; g.visible = rise > .002;
    U.bus.forEach(t => __xDraw(t, __xE(__xW(rise, 0, .55)))); }
  const link = __xC(ch.link ?? 0), good = __xC(ch.good ?? 0);
  __xDraw(U.entry, __xE(link));
  const at0 = __xLight(U.ride, __xE(__xW(feed, 0, .78)), 1 - __xW(feed, .8, 1));
  const at1 = __xLight(U.eRide, __xE(__xW(good, 0, .4)), 1 - __xW(good, .44, .6));
  const at = feed > 0 && feed < .8 ? at0 : good > 0 && good < .44 ? at1 : null;
  U.lamp.intensity = at ? (TUNE.lampIm ?? 1300) : 0; if (at) U.lamp.position.set(at[0], at[1] + 10, at[2]);
  // the register's cells fill left to right as the ride reaches it
  U.ir.forEach((m, j) => { const k = __xE(__xW(feed, .74 + j * .03, .8 + j * .03)); m.visible = k > .002; if (m.visible) { m.material = mat(__xBITS[j] === '1' ? __xK.ON : __xK.OFF); m.scale.y = Math.max(.001, k); } });
  // (good) each cell written again in turn, left to right: a small rise as it takes the new value (the one that differs
  // turns over at the top), never emptied
  if (good > .38) U.ir.forEach((m, j) => { const k = __xW(good, .38 + j * .025, .46 + j * .025), b = k >= .5 ? __xGOOD : __xBITS; m.visible = true; m.material = mat(b[j] === '1' ? __xK.ON : __xK.OFF); m.scale.y = 1 + .7 * Math.sin(Math.PI * k); });
  { const ca = __xW(good, .3, .42) * (1 - __xW(good, .56, .74)); U.cring.visible = ca > .01; U.cringM.opacity = ca; }
  // the decoder reads noise
  const noise = dec > .48, nk = __xW(dec, .48, .62);
  // (comment 673) the same eight cells read through this family's table: its op field ●● is JUMP, so the decoder reads
  // JUMP R1 1 (a different instruction, not noise), in red
  const vals = noise ? ['JUMP', 'R1', '1'] : ['', '', ''];
  const bl = Math.round((.5 + .5 * Math.cos(2 * Math.PI * (ch.alarm ?? 0))) * 10) / 10;
  // (good) the noise slides out below, the right fields slide in from above, green
  const gv = ['ADD', 'R1', '1'], gk = [0, 1, 2].map(i => Math.round(__xW(good, .5 + i * .1, .64 + i * .1) * 20) / 20);
  for (let k = 0; k < 3; k++) {
    // (2026-11-25) chapter 3 starts with the decoder cleared (decode 0): the right fields slide in from above all the same
    if (good > .5 && !noise) { reink(U.pk['f' + k], gk[k] >= 1 ? { v: gv[k], face: __xGRN, size: 20, col: P.crease } : { two: 1, prev: '', v: gv[k], k: gk[k], faceP: 'rgba(0,0,0,0)', face: __xGRN, size: 20 }); continue; }
    if (good > .5 && noise) { reink(U.pk['f' + k], gk[k] >= 1 ? { v: gv[k], face: __xGRN, size: 20, col: P.crease } : { two: 1, prev: vals[k], v: gv[k], k: gk[k], faceP: __xAlarm(bl), face: __xGRN, size: 20 }); continue; }
    reink(U.pk['f' + k], { v: vals[k], prev: '', k: nk < 1 ? Math.round(nk * 20) / 20 : 0, face: noise ? __xAlarm(bl) : null, size: 20, col: noise ? '#ffffff' : null });
  }
  reink(U.pk.pc, { v: feed > .02 ? '0x01' : '', paper: feed > .02, size: 27 });
  // (comment 1055) the ALU at rest, as the phone's is between its laps: set in the CPU, dark, no tags, no result
  if (U.alu && typeof __components !== 'undefined' && __components.gates.update) __components.gates.update(U.alu, { feedback: false }, { build: 1, path: 0, a: -1, b: -1, res: -1, op: 0, pat: 0, flip: 0, rattle: 0, cpu: 1, lit: 0, tags: 0, tagA: 1, tagB: 1, resk: 1, fb: 0, hand: 0, ghost: 0, dim: 0 }, x);
  // (comment 284) no row of this table is marked until the decoder reads noise: then its JUMP row (●●, the cells the phone
  // reads as ADD) rings red, as the decoder reads noise
  { const jr = __xW(dec, .6, .75) * (1 - __xW(good, .45, .72)), a2 = __xW(good, .6, .82); reink(U.pk.op, { hj: Math.round(__xC(ch.hij ?? 0) * (1 - Math.min(1, jr * 2)) * (1 - __xW(good, .45, .72)) * 10) / 10, op: jr > .01 ? 3 : -1, a: Math.round(jr * 10) / 10, red: jr > .01, bl, op2: a2 > .01 ? 1 : -1, a2: Math.round(a2 * 10) / 10 }); }
  reink(U.cutop, { hi: Math.round(hi * 10) / 10, red: Math.round(__xW(dec, .6, .75) * (1 - __xW(good, .45, .75)) * 10) / 10, pc: feed > .02 && feed < .3 ? 1 : 0 });
}
