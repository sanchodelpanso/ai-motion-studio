// The phone: one model in THREE layers, one per kind of code on it (creator, 2026-11-12, the Switch page's horizontal
// explode): the display (the panel and its cover in one: Swift draws what is on it), the logic board (green, the SoC
// with its CPU, GPU and memory, the parts round it: C and C++), and the bottom layer (the case: its aluminium frame and
// back, the battery, and the modules near the hardware, camera, 5G modem with its antenna, Wi-Fi, USB-C, speaker: where
// assembly drives the hardware). Built lying screen up, its middle at its origin, its top toward -z.
// stand 0 → 1: it stands upright on its bottom edge, its screen toward +z, and lifts to hover just above the paper
// (HOVER), so each layer has its own close shadow under it. open 0 → 1: it comes apart along its own depth as the
// Switch page draws it: the display stays in front, the board slides back one spread, the bottom layer two; seen from
// the front three-quarter the layers stand in a diagonal row, each face showing. (Lying, the same opening lays them out
// toward the back of the paper.) chip 0 → 1: the SoC's top package lifts straight off it along the board's normal,
// faint gold columns showing where its balls meet the pads, the die bare among the pads. dieOut / memOut hide the die /
// the top package (drawn out as parts of their own). No part is ever filled with the accent colour: lit / modem mark
// the SoC / the modules as what a focus keeps (accent), focus dims the rest toward the paper.
// liked, count, tone, next, ripple (the press: two orange rings from the thumb): the page (videoPage). Units: mm.
const W = 72, L = 150, R = 10;
const LAYERS = ['bottom', 'board', 'display'];
const BASE = { bottom: 0, board: 6.2, display: 10 }, BACK = { bottom: 2, board: 1, display: 0 };
const LEAN = Math.PI / 2, HOVER = 10;
const CHIP = [10, -48];
function build(p) {
  const g = new THREE.Group(), wrap = {}, stand = {}, lay = {};
  for (const k of LAYERS) {
    wrap[k] = new THREE.Group(); stand[k] = new THREE.Group(); lay[k] = new THREE.Group();
    stand[k].position.set(0, 0, L / 2); lay[k].position.set(0, 0, -L / 2);
    g.add(wrap[k]); wrap[k].add(stand[k]); stand[k].add(lay[k]);
  }
  // ── the bottom layer: back, frame, battery and the modules near the hardware ──
  const B = lay.bottom;
  const back = slab(rounded(W, L, R, 6), 1.1, P.alu, P.aluSide, [[-26.5, -59.5, 6.2], [-13.5, -59.5, 6.2], [-26.5, -46.5, 6.2]]);
  B.add(back);
  const inside = ink(W - 6, L - 6, (c, w, d) => {
    c.fillStyle = '#dfe2e6'; rr(c, 0, 0, w, d, 7); c.fill();
    c.strokeStyle = '#b7a48c'; c.lineWidth = .55;
    for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(w / 2, d * .58, 8 + i * 1.25, 0, Math.PI * 2); c.stroke(); }
  }, { ppu: 10 });
  inside.position.y = 1.13; B.add(inside);
  const ring = plateRing(W, L, R, 2, 10.2, P.alu); ring.position.y = 1.1; B.add(ring);
  for (const [x, z, w, d] of [[-W / 2 + 1, -48, 2.2, 1.4], [W / 2 - 1, -48, 2.2, 1.4], [-W / 2 + 1, 52, 2.2, 1.4], [W / 2 - 1, 52, 2.2, 1.4], [18, -L / 2 + 1, 1.4, 2.2], [-18, L / 2 - 1, 1.4, 2.2]]) {
    const b = box(w + .1, 10.22, d, '#5d6168'); b.position.set(x, 1.1, z); B.add(b);
  }
  for (const [z, len, side] of [[-34, 12, 1], [-18, 8, -1], [-6, 8, -1]]) { const b = rbox(1.2, 2.4, len, P.aluDark, { r: .5 }); b.position.set(side * (W / 2 + .4), 5, z); B.add(b); }
  // the battery, lower down, its label on its face
  const bat = rbox(56, 3.6, 72, P.battery, { r: 3, side: P.batterySide }); bat.position.set(0, 1.3, 24); B.add(bat);
  const batT = printed(40, 24, 'Li-ion · 4,383 mAh', { color: P.batteryInk, size: 4.4, weight: 700, font: FONT }); batT.position.set(0, 4.95, 22); B.add(batT);
  // a module: a small board with a silver shielding can, its name on the can's lid (a label on its face)
  const modMat = {}, module = (name, x, z, w, d, can) => {
    const m = new THREE.Group(); m.position.set(x, 1.15, z); B.add(m);
    m.add(rbox(w, .8, d, '#2f6b48', { r: .8, side: '#1f4a31' }));
    const c = rbox(can[0], 1.8, can[1], '#c9cdd2', { r: .5, side: '#9ca2a9' }); c.position.y = .8; m.add(c);
    const t = printed(can[0] - 1.5, Math.min(can[1] - 1.5, 6), name, { color: '#2c3440', size: Math.min(4.2, (can[1] - 1.5) * .62), weight: 800, font: FONT }); t.position.y = 2.64; m.add(t);
    modMat[name] = c; return m;
  };
  // the camera module: a dark block with its lenses facing out of the back (down through the shell's holes)
  const cam = new THREE.Group(); cam.position.set(-20, 1.15, -53); B.add(cam);
  cam.add(rbox(26, 4.6, 26, '#3a3d43', { r: 3, side: '#2a2c31' }));
  for (const [x, z] of [[-6.5, -6.5], [6.5, -6.5], [-6.5, 6.5]]) { const l = cyl(5.2, 5, '#2a2c31', 20); l.position.set(x, -5, z); cam.add(l); const gl = cyl(3.4, .3, '#1a2433', 20); gl.position.set(x, -5.3, z); cam.add(gl); }
  const camT = printed(20, 5, 'CAMERA', { color: '#c9ccd1', size: 3.8, weight: 800, font: FONT }); camT.position.set(0, 4.65, 8.5); cam.add(camT);
  module('5G MODEM', 16, -56, 28, 22, [22, 14]);
  module('WI-FI', 19, -33, 22, 14, [16, 9]);
  // the antenna: thin gold bands along the frame's top and its upper sides (the radio's way out)
  const antMat = mat('#c9a24a'), ant = new THREE.Group(); B.add(ant);
  for (const [x, z, w, d] of [[0, -L / 2 + 3.3, W - 26, .9], [W / 2 - 3.3, -54, .9, 26], [-W / 2 + 3.3, -40, .9, 18]]) { const a = new THREE.Mesh(new THREE.BoxGeometry(w, .5, d).translate(0, .25, 0), antMat); a.position.set(x, 1.15, z); ant.add(a); }
  // USB-C at the bottom wall, the speaker and the vibration motor beside it, flex cables to the modules
  const usb = rbox(10, 3.4, 7, '#c4c8cd', { r: 1.4, side: '#959aa1' }); usb.position.set(0, 1.4, L / 2 - 6); B.add(usb);
  const usbT = printed(10, 3.4, 'USB-C', { color: '#2c3440', size: 2.6, weight: 800, font: FONT }); usbT.position.set(0, 4.83, L / 2 - 6.4); B.add(usbT);
  const spk = rbox(18, 3, 8, '#3a3d43', { r: 1.2, side: P.partSide }); spk.position.set(-20, 1.3, L / 2 - 8); B.add(spk);
  const tap = rbox(16, 3, 7, '#7d8188', { r: 1.2 }); tap.position.set(20, 1.3, L / 2 - 8); B.add(tap);
  for (const [x, z, w, d] of [[8, -8, 3.2, 92], [16, -44, 3.2, 6]]) { const f = box(w, .25, d, '#c9a95e'); f.position.set(x, 1.15, z); B.add(f); }
  // ── the logic board: one L-shaped green board across the top, the camera's corner cut away ──
  const BD = { x0: -W / 2 + 3, x1: W / 2 - 3, z0: -L / 2 + 4, z1: 46, nx: -2, nz: -36 };
  const outline = [[BD.nx, BD.z0], [BD.x1 - 3, BD.z0], [BD.x1, BD.z0 + 3], [BD.x1, BD.z1 - 3], [BD.x1 - 3, BD.z1], [BD.x0 + 3, BD.z1], [BD.x0, BD.z1 - 3], [BD.x0, BD.nz + 3], [BD.x0 + 3, BD.nz], [BD.nx - 3, BD.nz], [BD.nx, BD.nz - 3]];
  const brd = new THREE.Group(); brd.position.y = BASE.board; lay.board.add(brd);
  brd.add(slab(outline, 1, P.board, P.boardSide));
  const bw = BD.x1 - BD.x0, bd = BD.z1 - BD.z0, chipAt = [CHIP[0] - BD.x0, CHIP[1] - BD.z0];
  // the parts' places (board units, x across, z along): each one has a white silkscreen outline and traces to the SoC
  const ICS = [[-18, -21, 15, 12, 6], [20, -16, 11, 10, 5], [6, -24, 8, 7, 0], [20, 14, 9, 8, 0], [-24, 38, 8, 7, 0], [4, 40, 11, 7, 0]];
  const pr = ink(bw, bd, (c, w, d) => {
    c.save(); c.beginPath(); outline.forEach(([x, z], i) => (i ? c.lineTo : c.moveTo).call(c, x - BD.x0, z - BD.z0)); c.closePath(); c.clip();
    const X = (x) => x - BD.x0, Z = (z) => z - BD.z0, r = rng(41);
    // traces: bundles of 45° runs fanning out from the SoC to its neighbours, lighter green than the mask, thin
    c.strokeStyle = P.trace; c.lineWidth = .3;
    for (const [tx, tz, n] of [[-18, -21, 7], [20, -16, 6], [-10, 24, 6], [18, 34, 5], [28, -66, 4], [-4, -5, 6], [4, 40, 5], [-24, 38, 4], [20, 14, 5]]) {
      for (let k = 0; k < n; k++) {
        const o = (k - n / 2) * .85, sx = CHIP[0] + Math.sign(tx - CHIP[0]) * 13.5, sz = CHIP[1] + o;
        const mx = sx + Math.sign(tx - sx) * Math.max(0, Math.abs(tx - sx) - Math.abs(tz + o - sz)) * .5;
        c.beginPath(); c.moveTo(X(sx), Z(sz)); c.lineTo(X(mx), Z(sz)); c.lineTo(X(mx + Math.sign(tx - mx) * Math.abs(tz + o - sz)), Z(tz + o)); c.lineTo(X(tx), Z(tz + o)); c.stroke();
      }
    }
    // a few long runs along the board's edges, and vias
    c.lineWidth = .45; for (const zz of [-68, -66.8, -65.6]) { c.beginPath(); c.moveTo(X(-2), Z(zz)); c.lineTo(X(30), Z(zz)); c.stroke(); }
    for (const xx of [-31, -29.8]) { c.beginPath(); c.moveTo(X(xx), Z(-32)); c.lineTo(X(xx), Z(44)); c.stroke(); }
    c.fillStyle = P.via; for (let i = 0; i < 160; i++) { c.beginPath(); c.arc(r() * w, r() * d, .3, 0, Math.PI * 2); c.fill(); }
    // silkscreen: thin white outlines round the parts and the SoC's footprint, a few reference marks
    c.strokeStyle = 'rgba(232,240,234,.85)'; c.lineWidth = .22;
    for (const [x, z, pw, pd] of ICS) c.strokeRect(X(x - pw / 2 - 1.6), Z(z - pd / 2 - 1.6), pw + 3.2, pd + 3.2);
    c.strokeRect(X(CHIP[0] - 14.5), Z(CHIP[1] - 14.5), 29, 29);
    c.beginPath(); c.moveTo(X(CHIP[0] - 14.5), Z(CHIP[1] - 11)); c.lineTo(X(CHIP[0] - 11), Z(CHIP[1] - 14.5)); c.stroke();
    c.fillStyle = 'rgba(232,240,234,.8)'; for (const [x, z] of [[-27, -20], [27, -9], [-6, 31], [26, 22]]) { c.fillRect(X(x), Z(z), 1.6, .25); c.fillRect(X(x), Z(z) + .7, 1, .25); }
    c.restore();
  }, { ppu: 18 });
  pr.position.set(BD.x0 + bw / 2, 1.02, BD.z0 + bd / 2); brd.add(pr);
  const part = (w, h, d, col, x, z, side) => { const m = rbox(w, h, d, col, { r: .5, side: side || P.partSide }); m.position.set(x, 1, z); brd.add(m); return m; };
  // an IC as the references draw it: a black body with a pin-1 dot, silver gull-wing legs along its sides (n a side)
  const legG = new THREE.BoxGeometry(.38, .3, 1.5); legG.translate(0, .15, 0);
  const ic = (x, z, w, d, n) => {
    const m = rbox(w, 1.1, d, '#1c1e22', { r: .4, side: '#111214' }); m.position.set(x, 1.15, z); brd.add(m);
    const dot = cyl(.55, .05, '#3a3d43', 12); dot.position.set(x - w / 2 + 1.4, 2.26, z - d / 2 + 1.4); brd.add(dot);
    if (!n) return m;
    const legs = new THREE.InstancedMesh(legG, mat('#c9ccd0'), n * 4), o = new THREE.Object3D(); let i = 0;
    for (let k = 0; k < n; k++) {
      const tx = -w / 2 + w * (k + .5) / n, tz = -d / 2 + d * (k + .5) / n;
      for (const [px, pz, ry] of [[tx, -d / 2 - .55, 0], [tx, d / 2 + .55, 0], [-w / 2 - .55, tz, Math.PI / 2], [w / 2 + .55, tz, Math.PI / 2]]) { o.position.set(x + px, 1, z + pz); o.rotation.set(0, ry, 0); o.updateMatrix(); legs.setMatrixAt(i++, o.matrix); }
    }
    brd.add(legs); return m;
  };
  const cage = (w, d, x, z) => {
    const m = rbox(w, 1.9, d, '#c6cacf', { r: .5, side: '#9ca2a9' }); m.position.set(x, 1, z); brd.add(m);
    const t = ink(w - .8, d - .8, (c, cw, cd) => {
      c.strokeStyle = 'rgba(150,155,162,.9)'; c.lineWidth = .9; rr(c, .7, .7, cw - 1.4, cd - 1.4, .8); c.stroke();
      c.fillStyle = 'rgba(70,74,81,.7)';
      for (let j = 0, yy = 2.6; yy < cd - 2; j++, yy += 2.3) for (let xx = 2.6 + (j % 2) * 1.15; xx < cw - 2; xx += 2.3) { c.beginPath(); c.arc(xx, yy, .5, 0, Math.PI * 2); c.fill(); }
    }, { ppu: 24 });
    t.position.set(x, 2.93, z); brd.add(t); return m;
  };
  const hole = (x, z) => { const a = cyl(2.7, .14, '#c9a24a', 20); a.position.set(x, 1, z); brd.add(a); const b = cyl(1.4, .16, '#18201b', 16); b.position.set(x, 1, z); brd.add(b); };
  const tall = (x, z) => { const a = cyl(1.9, 2.8, '#2b2e33', 16); a.position.set(x, 1, z); brd.add(a); const b = cyl(1.6, .12, '#b9bdc2', 16); b.position.set(x, 3.8, z); brd.add(b); };
  const nandMat = new THREE.MeshStandardMaterial({ color: new THREE.Color('#1c1e22'), flatShading: true, roughness: TUNE.roughness, metalness: TUNE.metalness });
  for (const [x, z, w, d, n] of ICS) { const m = ic(x, z, w, d, n); if (x === -18) m.material = [nandMat, mat('#111214')]; }
  cage(26, 10, -4, -5); cage(10, 18, 26, -58); cage(30, 15, -10, 24);
  const conn = rbox(16, 1.8, 5, '#c4c8cd', { r: .6, side: '#8f949a' }); conn.position.set(18, 1, 34); brd.add(conn);
  const connIn = box(13, .2, 2.2, '#1c1e22'); connIn.position.set(18, 2.81, 34); brd.add(connIn);
  part(2.4, 1.3, 2.4, '#3a3d43', -28, -6); part(2.4, 1.3, 2.4, '#3a3d43', 28, -4); part(3, 1.5, 3, '#3a3d43', 14, -32);
  tall(-29, -30); tall(-23, -30); tall(28, -31);
  hole(-29, 43); hole(29, 43); hole(29, -70);
  // the small parts as the references draw them: capacitors tan with silver ends, resistors black with silver ends
  const ex = (x, z, w, d) => [x - BD.x0 - bw / 2, z - BD.z0 - bd / 2, w, d];
  const notchAvoid = [BD.x0 + (BD.nx - BD.x0) / 2, BD.z0 + (BD.nz - BD.z0) / 2, BD.nx - BD.x0 + 3, BD.nz - BD.z0 + 3];
  const f = field([{ size: [1.1, .6, .6], col: '#c8a477', count: 150 }, { size: [1.1, .45, .6], col: '#202226', count: 90 }, { size: [1.7, .9, .9], col: '#b89263', count: 40 }], bw - 6, bd - 6, 9,
    [ex(...notchAvoid), ex(CHIP[0], CHIP[1], 32, 32), ...ICS.map(([x, z, w, d, n]) => ex(x, z, w + (n ? 4 : 1.5), d + (n ? 4 : 1.5))), ex(-4, -5, 28, 12), ex(26, -58, 12, 20), ex(-10, 24, 32, 17), ex(18, 34, 18, 7), ex(-28, -6, 4, 4), ex(28, -4, 4, 4), ex(14, -32, 5, 5), ex(-26, -30, 12, 6), ex(28, -31, 6, 6), ex(-29, 43, 6, 6), ex(29, 43, 6, 6), ex(29, -70, 6, 6)]);
  f.group.position.set(BD.x0 + bw / 2, 1, BD.z0 + bd / 2); brd.add(f.group);
  { const endG = new THREE.BoxGeometry(.26, 1, 1); endG.translate(0, .5, 0); const o = new THREE.Object3D(), M = new THREE.Matrix4();
    for (const { mesh, places } of f.parts) {
      const sz = mesh.geometry.parameters ? [mesh.geometry.parameters.width, mesh.geometry.parameters.height, mesh.geometry.parameters.depth] : [1.1, .6, .6];
      const ends = new THREE.InstancedMesh(endG, mat('#d7dade'), places.length * 2); let i = 0;
      for (const q of places) for (const sgn of [-1, 1]) { const off = new THREE.Vector3(sgn * (sz[0] / 2 - .1), 0, 0).applyQuaternion(q); o.position.set(q.x + off.x, -.01, q.z + off.z); o.quaternion.copy(q); o.scale.set(1, sz[1] + .03, sz[2] + .03); o.updateMatrix(); ends.setMatrixAt(i++, o.matrix); }
      ends.count = i; ends.position.copy(f.group.position); brd.add(ends); void M;
    } }
  // the SoC, package on package as the references draw it: a dark substrate on the board, a field of gold ball pads with
  // the die bare among them, and the black top package over it with its own balls under it; opening, the package lifts
  // straight off along the board's normal and faint gold columns stand where its balls meet the pads
  const chip = new THREE.Group(); chip.position.set(CHIP[0], BASE.board + 1, CHIP[1]); lay.board.add(chip);
  chip.add(rbox(25, .7, 25, '#20262a', { r: .5, side: '#14181b' }));
  const padG = new THREE.CylinderGeometry(.36, .36, .16, 10); padG.translate(0, .08, 0);
  const PITCH = 1.3, NG = 17, pads = [], inDie = (i, k) => Math.abs(i - (NG - 1) / 2) < 4.6 && Math.abs(k - (NG - 1) / 2) < 4.6;
  for (let i = 0; i < NG; i++) for (let k = 0; k < NG; k++) if (!inDie(i, k)) pads.push([(i - (NG - 1) / 2) * PITCH, (k - (NG - 1) / 2) * PITCH]);
  const padM = new THREE.InstancedMesh(padG, mat('#d8b25a'), pads.length), po = new THREE.Object3D();
  pads.forEach(([x, z], i) => { po.position.set(x, .7, z); po.updateMatrix(); padM.setMatrixAt(i, po.matrix); });
  chip.add(padM);
  const die = rbox(10.4, .55, 10.4, '#5a606a', { r: .2, side: '#3e434b' }); die.position.y = .7; chip.add(die);
  const dieTop = ink(10.2, 10.2, (c, w, d) => {
    c.fillStyle = '#4b5059'; c.fillRect(0, 0, w, d); c.strokeStyle = '#8d949e'; c.lineWidth = .35; c.strokeRect(.4, .4, w - .8, d - .8);
    c.fillStyle = '#6d7480'; for (let i = 0; i < 6; i++) c.fillRect(1 + (i % 3) * 2.2, 1 + Math.floor(i / 3) * 2.6, 1.8, 2.2);
    c.fillStyle = '#5f6672'; c.fillRect(1, 6.6, 6.2, 1.2); c.fillStyle = '#7a818c'; c.fillRect(7.7, 1, 1.6, 6.8); c.fillStyle = '#666d78'; c.fillRect(1, 8.2, 8.3, 1);
  }, { ppu: 40 });
  dieTop.position.y = .57; die.add(dieTop);
  const memMat = new THREE.MeshStandardMaterial({ color: new THREE.Color('#1b1d21'), flatShading: true, roughness: .55, metalness: .1 });
  const mem = new THREE.Group(); mem.position.y = 1.5; chip.add(mem);
  const memBody = rbox(22, 1.5, 22, '#1b1d21', { r: .6, side: '#101114' }); memBody.material = [memMat, mat('#101114')]; memBody.position.y = .3; mem.add(memBody);
  const pin1 = cyl(.8, .05, '#34373d', 14); pin1.position.set(-8.6, 1.82, -8.6); mem.add(pin1);
  const ballG = new THREE.SphereGeometry(.34, 8, 6), balls = new THREE.InstancedMesh(ballG, mat('#d8b25a'), pads.length);
  pads.forEach(([x, z], i) => { po.position.set(x * 22 / 23, .1, z * 22 / 23); po.updateMatrix(); balls.setMatrixAt(i, po.matrix); });
  mem.add(balls);
  // the columns: every fourth pad, a faint gold shaft from its pad up to the package's ball (scaled to the lift)
  const colG = new THREE.CylinderGeometry(.22, .22, 1, 6); colG.translate(0, .5, 0);
  const colPads = pads.filter((_, i) => i % 4 === 0), cols = new THREE.InstancedMesh(colG, new THREE.MeshBasicMaterial({ color: new THREE.Color('#f2cf86'), transparent: true, opacity: .3, depthWrite: false, fog: false }), colPads.length);
  cols.userData.flat = true; chip.add(cols);
  // ── the display: the panel and its cover in one, drawing this video's page ──
  const D = lay.display;
  const disp = rbox(W - 5, 1, L - 5, P.screenSide, { r: R - 2, side: P.screenSide }); disp.position.y = BASE.display; D.add(disp);
  const page = ink(W - 6, L - 6, (c, w, d, s) => videoPage(c, w, d, s), { ppu: 14, lit: false, state: pageState(p, {}) });
  page.position.y = BASE.display + 1.03; D.add(page);
  const rim = plateRing(W - 5, L - 5, R - 2, 1.3, 1.1, P.bezel); rim.position.y = BASE.display + .05; D.add(rim);
  const flex = rbox(14, .3, 12, '#c9a95e', { r: .8, side: '#9e8445' }); flex.position.set(-12, BASE.display - .3, L / 2 - 14); D.add(flex);
  g.userData = { wrap, stand, lay, nandMat, chip, mem, die, memMat, cols, colPads, po, page, modMat, antMat, ant, mods: [modMat['5G MODEM'], modMat['WI-FI']] };
  return g;
}
function pageState(p, ch) {
  return { title: p.title || '', channel: p.channel || '', count: Math.round(ch.count ?? 41), liked: (ch.liked ?? 0) > .5 ? 1 : 0, tone: (ch.tone ?? 0) > 1.5 ? 'right' : (ch.tone ?? 0) > .5 ? 'wrong' : '', next: Math.round((ch.next ?? 0) * 10) / 10, ripple: Math.round(Math.max(0, Math.min(1, ch.ripple ?? 0)) * 20) / 20 };
}
// where one layer is for open (scripts/v3-desk.mjs mirrors this in phonePoint)
function layerPose(k, open, spread) {
  const e = eio(Math.max(0, Math.min(1, open)));
  return { z: -BACK[k] * spread * e };
}
function update(g, p, ch) {
  const u = g.userData, st = eio(Math.max(0, Math.min(1, ch.stand ?? 0))), a = LEAN * st, open = Math.max(0, Math.min(1, ch.open ?? 0));
  const spread = Number(p.spread) || 100;
  for (const k of LAYERS) { const q = layerPose(k, open, spread); u.wrap[k].position.set(0, HOVER * st, q.z); u.stand[k].rotation.x = a; }
  // the SoC opens: the top package lifts straight off along the board's normal (horizontal when standing), the gold
  // columns standing between its balls and the pads while it is off
  const c = Math.max(0, Math.min(1, ch.chip ?? 0)), lift = eio(c) * 18;
  u.mem.position.set(0, 1.5 + lift, 0);
  u.cols.visible = lift > .6 && (ch.memOut ?? 0) < .5;
  if (u.cols.visible && u.colLift !== lift) { u.colLift = lift; u.colPads.forEach(([x, z], i) => { u.po.position.set(x, .86, z); u.po.scale.set(1, Math.max(.01, lift + .45), 1); u.po.updateMatrix(); u.cols.setMatrixAt(i, u.po.matrix); }); u.cols.instanceMatrix.needsUpdate = true; }
  u.die.visible = (ch.dieOut ?? 0) < .5;
  u.mem.visible = (ch.memOut ?? 0) < .5;
  // no part is filled with the accent colour (creator, 2026-11-12): lit / modem only mark what a focus keeps
  const lit = Math.max(0, Math.min(1, ch.lit ?? 0)), modem = Math.max(0, Math.min(1, ch.modem ?? 0));
  accent(u.chip, lit > .5);
  for (const m of u.mods) accent(m.parent, modem > .5); accent(u.ant, modem > .5);
  if ((ch.focus ?? 0) > 0) dimRest(ch.focus);
  reink(u.page, pageState(p, ch));
}
