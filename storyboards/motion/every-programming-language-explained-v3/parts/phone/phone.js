// The phone: one model in FIVE layers (creator, 2026-11-13, the anatomy page: "tear the phone down to more layers"):
// the display (the panel and its cover in one: Swift draws what is on it), the frame (the slate band with its buttons),
// the logic board (slate-teal, the SoC with its CPU, GPU and memory, gold pads, the parts round it: C), the battery, and
// the bottom layer (the back and the modules near the hardware, camera, 5G modem with its antenna, Wi-Fi, USB-C,
// speaker: where assembly drives the hardware). Built lying screen up, its middle at its origin, its top toward -z.
// The SoC sits where the like button, the SoC and the modem fall on one straight line once the phone stands apart (the
// like's line pierces straight through, creator 2026-11-13); scripts/v3-desk.mjs solves CHIP for it.
// stand 0 → 1: it stands upright on its bottom edge, its screen toward +z, and lifts to hover just above the paper
// (HOVER), so each layer has its own close shadow under it. open 0 → 1: it comes apart along its own depth as the
// Switch page draws it: the display stays in front, each layer behind one spread further back; seen from
// the front three-quarter the layers stand in a diagonal row, each face showing. (Lying, the same opening lays them out
// toward the back of the paper.) chip 0 → 1: the SoC's top package lifts straight off it along the board's normal,
// the die bare among the pads (no columns: creator, 2026-11-13). pulse 0 → 1: orange pulses run out from the SoC along
// the board's traces (the tap reaching the board, their animation). dieOut / memOut hide the die /
// the top package (drawn out as parts of their own). No part is ever filled with the accent colour: lit / modem mark
// the SoC / the modules as what a focus keeps (accent), focus dims the rest toward the paper.
// liked, count, tone, next, ripple (the press: two orange rings from the thumb): the page (videoPage). Units: mm.
const W = 72, L = 150, R = 10;
const LAYERS = ['bottom', 'battery', 'board', 'frame', 'display'];
const BASE = { bottom: 0, battery: 0, board: 6.2, frame: 0, display: 10 }, BACK = { bottom: 4, battery: 3, board: 2, frame: 1, display: 0 };
const LEAN = Math.PI / 2, HOVER = 10;
const CHIP = [-3.75, -22.1];
const LIKE = { x: -23.2, z: 6.1 };   // the like button's thumb on the page: mm from the screen's middle (x across, z down the length)
function build(p) {
  const g = new THREE.Group(), wrap = {}, stand = {}, lay = {};
  for (const k of LAYERS) {
    wrap[k] = new THREE.Group(); stand[k] = new THREE.Group(); lay[k] = new THREE.Group();
    stand[k].position.set(0, 0, L / 2); lay[k].position.set(0, 0, -L / 2);
    g.add(wrap[k]); wrap[k].add(stand[k]); stand[k].add(lay[k]);
  }
  // ── the bottom layer: back, frame, battery and the modules near the hardware, drawn as the real parts are ──
  const B = lay.bottom;
  const TI = P.case || '#69757b', TIS = P.caseSide || '#535e64';           // the slate case (the creator's animation)
  const back = slab(rounded(W, L, R, 6), 1.1, P.case || '#69757b', P.caseSide || '#535e64', [[-26.5, -59.5, 6.2], [-13.5, -59.5, 6.2], [-26.5, -46.5, 6.2]]);
  B.add(back);
  const inside = ink(W - 6, L - 6, (c, w, d) => {
    c.fillStyle = P.case || '#69757b'; rr(c, 0, 0, w, d, 7); c.fill();
    // the inside of the back glass: a fine matte, the charging coil's copper rings, a few adhesive outlines
    c.strokeStyle = '#b2875a'; c.lineWidth = .45;
    for (let i = 0; i < 12; i++) { c.beginPath(); c.arc(w / 2, d * .6, 6 + i * 1.05, 0, Math.PI * 2); c.stroke(); }
    c.strokeStyle = 'rgba(30,34,38,.35)'; c.lineWidth = .3; rr(c, 4, d * .27, w - 8, d * .66, 4); c.stroke();
  }, { ppu: 12 });
  inside.position.y = 1.13; B.add(inside);
  const FR = lay.frame;
  const ring = plateRing(W, L, R, 2, 10.2, TI); ring.position.y = 1.1; FR.add(ring);
  // antenna breaks in the frame (plastic bands), the buttons: action and volume left, side button and camera control right
  for (const [x, z, w, d] of [[-W / 2 + 1, -48, 2.2, 1.2], [W / 2 - 1, -48, 2.2, 1.2], [-W / 2 + 1, 52, 2.2, 1.2], [W / 2 - 1, 52, 2.2, 1.2], [18, -L / 2 + 1, 1.2, 2.2], [-18, L / 2 - 1, 1.2, 2.2]]) {
    const b2 = box(w + .1, 10.22, d, '#4a4e55'); b2.position.set(x, 1.1, z); FR.add(b2);
  }
  for (const [z, len, side] of [[-40, 6, -1], [-28, 9, -1], [-16, 9, -1], [-30, 14, 1], [12, 9, 1]]) { const b2 = rbox(1.1, 2.6, len, TIS, { r: .5 }); b2.position.set(side * (W / 2 + .35), 5, z); FR.add(b2); }
  // screws holding the shields (silver, a dark cross)
  const screw = (x, z, y = 1.15) => { const a = cyl(.9, .6, P.core, 14); a.position.set(x, y, z); B.add(a); const t = box(1.1, .05, .22, '#55595f'); t.position.set(x, y + .62, z); B.add(t); const t2 = box(.22, .05, 1.1, '#55595f'); t2.position.set(x, y + .62, z); B.add(t2); };
  // the battery: a dark pouch with rounded corners, a black tape band, a small white label and its flex tab
  const BT = lay.battery;
  const bat = rbox(56, 3.6, 72, P.batterySide, { r: 3, side: P.ink }); bat.position.set(0, 1.3, 24); BT.add(bat);
  const batT = ink(54, 70, (c, w, d) => {
    c.fillStyle = P.trace; rr(c, 0, 0, w, d, 3); c.fill();
    c.fillStyle = P.board; c.fillRect(0, d * .12, w, 5);
    c.fillStyle = P.memoryInk; rr(c, w * .18, d * .42, w * .64, d * .2, 1); c.fill();
    c.fillStyle = '#aab0b8'; for (let i = 0; i < 5; i++) c.fillRect(w * .22, d * .45 + i * 2.4, w * (.5 - i * .06), .7);
    c.fillStyle = P.core; c.fillRect(w * .22, d * .58, 6, 2.2);
  }, { ppu: 10 });
  batT.position.set(0, 4.92, 24); BT.add(batT);
  const tab = box(10, .3, 8, '#c9a95e'); tab.position.set(14, 4.95, -14); BT.add(tab);
  const tabC = rbox(6, .9, 3.4, P.board, { r: .3 }); tabC.position.set(14, 5.2, -17.5); BT.add(tabC);
  // a module: a small board with an RF shield can (stamped rim, perforated lid), parts beside it, coax sockets and their
  // thin black cables running to the frame's antenna bands; no words on it
  const mods = [];
  const module = (x, z, w, d, can, cables) => {
    const m = new THREE.Group(); m.position.set(x, 1.15, z); B.add(m); mods.push(m);
    m.add(rbox(w, .7, d, P.board, { r: .6, side: P.boardSide }));
    const cn = rbox(can[0], 1.7, can[1], P.core, { r: .4, side: P.memorySide }); cn.position.set(-w / 2 + can[0] / 2 + 1.2, .7, 0); m.add(cn);
    const lid = ink(can[0] - .6, can[1] - .6, (c, cw, cd) => {
      c.strokeStyle = 'rgba(120,126,134,.9)'; c.lineWidth = .5; rr(c, .5, .5, cw - 1, cd - 1, .6); c.stroke();
      c.fillStyle = 'rgba(80,84,91,.65)'; for (let yy = 2.2; yy < cd - 1.6; yy += 1.9) for (let xx = 2.2 + ((yy / 1.9) % 2) * .95; xx < cw - 1.6; xx += 1.9) { c.beginPath(); c.arc(xx, yy, .36, 0, Math.PI * 2); c.fill(); }
    }, { ppu: 28 });
    lid.position.set(cn.position.x, 2.42, 0); m.add(lid);
    for (const [px, pz, pw, pd] of [[w / 2 - 3, -d / 2 + 2.6, 2.6, 2], [w / 2 - 3, d / 2 - 2.6, 2.6, 2], [w / 2 - 6.4, 0, 2, 1.4]]) { const q = rbox(pw, .7, pd, P.board, { r: .2 }); q.position.set(px, .7, pz); m.add(q); }
    for (const [cx, cz, tx, tz] of cables) {
      const so = cyl(.9, .9, P.pad, 14); so.position.set(cx, .7, cz); m.add(so);
      const wire = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(cx, 1.7, cz), new THREE.Vector3((cx + tx) / 2, 2.4, (cz + tz) / 2), new THREE.Vector3(tx, 1.2, tz)]), 16, .32, 6), mat(P.boardSide));
      m.add(wire);
    }
    return m;
  };
  module(17, -57, 28, 20, [17, 13], [[11.5, -6, 15, -8.5], [11.5, 6, 15, 9]]);   // the 5G modem
  module(19, -33, 22, 13, [12, 9], [[8, 0, 13, -2]]);                           // Wi-Fi and Bluetooth
  // the camera module: a metal bracket holding three sensor blocks, each with a gold flex and its connector; the
  // lenses face out through the back (their rings stand out under the shell)
  const cam = new THREE.Group(); cam.position.set(-20, 1.15, -53); B.add(cam);
  cam.add(rbox(28, 1.2, 28, P.memorySide, { r: 3, side: '#7c828b' }));
  for (const [x, z] of [[-6.5, -6.5], [6.5, -6.5], [-6.5, 6.5]]) {
    const blk = rbox(10.5, 3.6, 10.5, P.ink, { r: 1.4, side: P.board }); blk.position.set(x, 1.2, z); cam.add(blk);
    const top = ink(10, 10, (c, w, d) => { c.fillStyle = P.trace; rr(c, 0, 0, w, d, 1.3); c.fill(); c.strokeStyle = 'rgba(160,166,175,.5)'; c.lineWidth = .3; for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(1.5, i * 1.6 + .5); c.lineTo(w - 1.5, i * 1.6 + .5); c.stroke(); } }, { ppu: 30 });
    top.position.set(x, 4.83, z); cam.add(top);
    const fx = box(3, .25, 6, '#c9a95e'); fx.position.set(x + 4, 4.85, z + 3); cam.add(fx);
    const lens = cyl(5.2, 4, P.ink, 24); lens.position.set(x, -4, z); cam.add(lens);
    const lr = cyl(5.6, .5, '#a7acb3', 24); lr.position.set(x, -4.3, z); cam.add(lr);
    const gl = cyl(3.6, .3, '#14202f', 24); gl.position.set(x, -4.5, z); cam.add(gl);
  }
  const camFlex = box(4, .25, 18, '#c9a95e'); camFlex.position.set(-7, 1.2, -34); B.add(camFlex);
  // the antenna: thin gold bands inside the frame's top and upper sides (the radio's way out)
  const antMat = mat(P.pad), ant = new THREE.Group(); B.add(ant);
  for (const [x, z, w, d] of [[0, -L / 2 + 3.3, W - 26, .9], [W / 2 - 3.3, -54, .9, 26], [-W / 2 + 3.3, -40, .9, 18]]) { const a2 = new THREE.Mesh(new THREE.BoxGeometry(w, .5, d).translate(0, .25, 0), antMat); a2.position.set(x, 1.15, z); ant.add(a2); }
  // USB-C: a metal port shell with its opening at the bottom wall, on a small flex; the speaker with its mesh and the
  // vibration motor (a metal box with two screws) beside it
  const usb = rbox(9.6, 3.4, 6.4, '#c4c8cd', { r: 1.6, side: P.memorySide }); usb.position.set(0, 1.4, L / 2 - 5.6); B.add(usb);
  const usbIn = rbox(7.2, .2, 2.4, P.board, { r: 1 }); usbIn.position.set(0, 4.8, L / 2 - 4.4); B.add(usbIn);
  const usbFlex = box(14, .25, 9, '#c9a95e'); usbFlex.position.set(0, 1.2, L / 2 - 13); B.add(usbFlex);
  const spk = rbox(18, 3, 8, P.ink, { r: 1.2, side: P.boardSide }); spk.position.set(-20, 1.3, L / 2 - 8); B.add(spk);
  const mesh = ink(16, 6, (c, w, d) => { c.fillStyle = P.trace; for (let yy = .8; yy < d; yy += 1.1) for (let xx = .8 + ((yy / 1.1) % 2) * .5; xx < w; xx += 1.1) { c.beginPath(); c.arc(xx, yy, .3, 0, Math.PI * 2); c.fill(); } }, { ppu: 30 });
  mesh.position.set(-20, 4.33, L / 2 - 8); B.add(mesh);
  const tap = rbox(16, 3, 7, P.memorySide, { r: 1, side: P.aluDark }); tap.position.set(20, 1.3, L / 2 - 8); B.add(tap);
  screw(13.5, L / 2 - 8, 4.3); screw(26.5, L / 2 - 8, 4.3); screw(30, -45); screw(30, -68); screw(-31, -66); screw(6, -66);
  // ── the logic board: one L-shaped green board across the top, the camera's corner cut away ──
  const BD = { x0: -W / 2 + 3, x1: W / 2 - 3, z0: -L / 2 + 4, z1: 46, nx: -2, nz: -36 };
  const outline = [[BD.nx, BD.z0], [BD.x1 - 3, BD.z0], [BD.x1, BD.z0 + 3], [BD.x1, BD.z1 - 3], [BD.x1 - 3, BD.z1], [BD.x0 + 3, BD.z1], [BD.x0, BD.z1 - 3], [BD.x0, BD.nz + 3], [BD.x0 + 3, BD.nz], [BD.nx - 3, BD.nz], [BD.nx, BD.nz - 3]];
  const brd = new THREE.Group(); brd.position.y = BASE.board; lay.board.add(brd);
  // the look's black PCB, the same board as every scene's (2026-11-14)
  { const sb = slab(outline, 1, P.board, P.boardSide); sb.material = [pcbTop(24), pcbSide(1)]; brd.add(sb); }
  const bw = BD.x1 - BD.x0, bd = BD.z1 - BD.z0, chipAt = [CHIP[0] - BD.x0, CHIP[1] - BD.z0];
  // the traces' runs (board units), shared by the print and the pulses: from the SoC's edge, a straight run, a 45° run,
  // then on to the part
  const TRACES = [], PULSE = [];
  [[10, -56, 7], [22, -22, 6], [-10, 24, 6], [18, 34, 5], [28, -66, 4], [-26, -14, 4], [4, 40, 5], [-24, 38, 4], [20, 14, 5], [-4, 4, 6], [-25, 6, 3], [23, -40, 4]].forEach(([tx, tz, n], b) => {
    for (let k = 0; k < n; k++) {
      const o = (k - n / 2) * .85, sx = CHIP[0] + Math.sign(tx - CHIP[0]) * 13.5, sz = CHIP[1] + o;
      // (comment 357) the 45° run never longer than the way across: where the trace runs mostly along the board it goes
      // 45° first, then straight along, so no run overshoots the part and leaves the board's face
      const dx = tx - sx, dz = tz + o - sz, ax = Math.abs(dx), az = Math.abs(dz);
      const mx = sx + Math.sign(dx) * Math.max(0, ax - az) * .5;
      const pts = ax >= az ? [[sx, sz], [mx, sz], [mx + Math.sign(dx) * az, tz + o], [tx, tz + o]] : [[sx, sz], [sx, sz], [tx, sz + Math.sign(dz) * ax], [tx, tz + o]];
      TRACES.push(pts); if (k === 1 || k === n - 2) PULSE.push({ pts, delay: (b % 4) * .07 + (k === 1 ? 0 : .05) });
    }
  });
  // the parts' places (board units, x across, z along): each one has a white silkscreen outline and traces to the SoC
  const ICS = [[10, -56, 15, 12, 6], [22, -22, 11, 10, 5], [-26, -14, 7, 7, 0], [20, 14, 9, 8, 0], [-24, 38, 8, 7, 0], [4, 40, 11, 7, 0], [-25, 6, 7, 6, 0], [23, -40, 8, 6, 0]];
  const pr = ink(bw, bd, (c, w, d) => {
    c.save(); c.beginPath(); outline.forEach(([x, z], i) => (i ? c.lineTo : c.moveTo).call(c, x - BD.x0, z - BD.z0)); c.closePath(); c.clip();
    const X = (x) => x - BD.x0, Z = (z) => z - BD.z0, r = rng(41);
    // traces: bundles of 45° runs fanning out from the SoC to its neighbours, a little lighter than the mask, fine
    c.strokeStyle = P.trace; c.lineWidth = .32;
    for (const pts of TRACES) { c.beginPath(); pts.forEach(([x, z], i) => (i ? c.lineTo : c.moveTo).call(c, X(x), Z(z))); c.stroke(); }
    // gold: large test pads and a contact block, as the reference board shows them
    c.fillStyle = P.pad;
    for (const [x, z, pw, pd] of [[-27, 22, 6, 6], [27, 28, 5, 7], [-14, 43, 7, 4], [14, -68, 9, 3.4], [27, 0, 4, 4]]) { rr(c, X(x - pw / 2), Z(z - pd / 2), pw, pd, .5); c.fill(); }
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { rr(c, X(-29 + i * 2.2), Z(-5 + j * 2.6), 1.6, 2, .3); c.fill(); }
    // a few long runs along the board's edges, and vias
    c.lineWidth = .7; for (const zz of [-68, -66.8, -65.6]) { c.beginPath(); c.moveTo(X(-2), Z(zz)); c.lineTo(X(30), Z(zz)); c.stroke(); }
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
  // an IC as the references draw it: a black body with a pin-1 dot, gold gull-wing legs along its sides (n a side)
  const legG = new THREE.BoxGeometry(.38, .3, 1.5); legG.translate(0, .15, 0);
  const ic = (x, z, w, d, n) => {
    const m = rbox(w, 1.1, d, P.board, { r: .4, side: P.boardSide }); m.position.set(x, 1.15, z); brd.add(m);
    const dot = cyl(.55, .05, P.trace, 12); dot.position.set(x - w / 2 + 1.4, 2.26, z - d / 2 + 1.4); brd.add(dot);
    if (!n) return m;
    const legs = new THREE.InstancedMesh(legG, pinMat(), n * 4), o = new THREE.Object3D(); let i = 0;
    for (let k = 0; k < n; k++) {
      const tx = -w / 2 + w * (k + .5) / n, tz = -d / 2 + d * (k + .5) / n;
      for (const [px, pz, ry] of [[tx, -d / 2 - .55, 0], [tx, d / 2 + .55, 0], [-w / 2 - .55, tz, Math.PI / 2], [w / 2 + .55, tz, Math.PI / 2]]) { o.position.set(x + px, 1, z + pz); o.rotation.set(0, ry, 0); o.updateMatrix(); legs.setMatrixAt(i++, o.matrix); }
    }
    brd.add(legs); return m;
  };
  const cage = (w, d, x, z) => {
    const m = rbox(w, 1.9, d, P.core, { r: .5, side: P.memorySide }); m.position.set(x, 1, z); brd.add(m);
    const t = ink(w - .8, d - .8, (c, cw, cd) => {
      c.strokeStyle = 'rgba(150,155,162,.9)'; c.lineWidth = .9; rr(c, .7, .7, cw - 1.4, cd - 1.4, .8); c.stroke();
      c.fillStyle = 'rgba(70,74,81,.7)';
      for (let j = 0, yy = 2.6; yy < cd - 2; j++, yy += 2.3) for (let xx = 2.6 + (j % 2) * 1.15; xx < cw - 2; xx += 2.3) { c.beginPath(); c.arc(xx, yy, .5, 0, Math.PI * 2); c.fill(); }
    }, { ppu: 24 });
    t.position.set(x, 2.93, z); brd.add(t); return m;
  };
  const hole = (x, z) => { const a = cyl(2.7, .14, P.pad, 20); a.position.set(x, 1, z); brd.add(a); const b = cyl(1.4, .16, '#18201b', 16); b.position.set(x, 1, z); brd.add(b); };
  const tall = (x, z) => { const a = cyl(1.9, 2.8, P.ink, 16); a.position.set(x, 1, z); brd.add(a); const b = cyl(1.6, .12, '#b9bdc2', 16); b.position.set(x, 3.8, z); brd.add(b); };
  const nandMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(P.board), flatShading: true, roughness: TUNE.roughness, metalness: TUNE.metalness });
  for (const [x, z, w, d, n] of ICS) { const m = ic(x, z, w, d, n); if (x === 10) m.material = [nandMat, mat(P.boardSide)]; }
  cage(26, 10, -4, 4); cage(10, 18, 26, -58); cage(30, 15, -10, 24);
  const conn = rbox(16, 1.8, 5, '#c4c8cd', { r: .6, side: '#8f949a' }); conn.position.set(18, 1, 34); brd.add(conn);
  const connIn = box(13, .2, 2.2, P.board); connIn.position.set(18, 2.81, 34); brd.add(connIn);
  part(2.4, 1.3, 2.4, P.trace, -28, -24); part(3, 1.5, 3, P.trace, 14, -32);
  tall(-29, -30); tall(-23, -30); tall(28, -31);
  hole(-29, 43); hole(29, 43); hole(29, -70);
  // the small parts as the references draw them: capacitors tan with gold ends, resistors black with gold ends
  const ex = (x, z, w, d) => [x - BD.x0 - bw / 2, z - BD.z0 - bd / 2, w, d];
  const notchAvoid = [BD.x0 + (BD.nx - BD.x0) / 2, BD.z0 + (BD.nz - BD.z0) / 2, BD.nx - BD.x0 + 3, BD.nz - BD.z0 + 3];
  const f = field([{ size: [1.1, .6, .6], col: '#c8a477', count: 150 }, { size: [1.1, .45, .6], col: P.board, count: 90 }, { size: [1.7, .9, .9], col: '#b89263', count: 40 }], bw - 6, bd - 6, 9,
    [ex(...notchAvoid), ex(CHIP[0], CHIP[1], 32, 32), ...ICS.map(([x, z, w, d, n]) => ex(x, z, w + (n ? 4 : 1.5), d + (n ? 4 : 1.5))), ex(-4, 4, 28, 12), ex(26, -58, 12, 20), ex(-10, 24, 32, 17), ex(18, 34, 18, 7), ex(-28, -24, 4, 4), ex(14, -32, 5, 5), ex(-27, 22, 7, 7), ex(27, 28, 6, 8), ex(-14, 43, 8, 5), ex(14, -68, 10, 4), ex(27, 0, 5, 5), ex(-27, -4, 8, 6), ex(-26, -30, 12, 6), ex(28, -31, 6, 6), ex(-29, 43, 6, 6), ex(29, 43, 6, 6), ex(29, -70, 6, 6)]);
  f.group.position.set(BD.x0 + bw / 2, 1, BD.z0 + bd / 2); brd.add(f.group);
  { const endG = new THREE.BoxGeometry(.26, 1, 1); endG.translate(0, .5, 0); const o = new THREE.Object3D(), M = new THREE.Matrix4();
    for (const { mesh, places } of f.parts) {
      const sz = mesh.geometry.parameters ? [mesh.geometry.parameters.width, mesh.geometry.parameters.height, mesh.geometry.parameters.depth] : [1.1, .6, .6];
      const ends = new THREE.InstancedMesh(endG, pinMat(), places.length * 2); let i = 0;
      for (const q of places) for (const sgn of [-1, 1]) { const off = new THREE.Vector3(sgn * (sz[0] / 2 - .1), 0, 0).applyQuaternion(q); o.position.set(q.x + off.x, -.01, q.z + off.z); o.quaternion.copy(q); o.scale.set(1, sz[1] + .03, sz[2] + .03); o.updateMatrix(); ends.setMatrixAt(i++, o.matrix); }
      ends.count = i; ends.position.copy(f.group.position); brd.add(ends); void M;
    } }
  // the SoC, package on package as the references draw it: a dark substrate on the board, a field of gold ball pads with
  // the die bare among them, and the black top package over it with its own balls under it; opening, the package lifts
  // straight off along the board's normal and faint gold columns stand where its balls meet the pads
  const chip = new THREE.Group(); chip.position.set(CHIP[0], BASE.board + 1, CHIP[1]); lay.board.add(chip);
  chip.add(rbox(25, .7, 25, P.ink, { r: .5, side: P.boardSide }));
  const padG = new THREE.CylinderGeometry(.36, .36, .16, 10); padG.translate(0, .08, 0);
  const PITCH = 1.3, NG = 17, pads = [], inDie = (i, k) => Math.abs(i - (NG - 1) / 2) < 4.9 && Math.abs(k - (NG - 1) / 2) < 3.8;
  for (let i = 0; i < NG; i++) for (let k = 0; k < NG; k++) if (!inDie(i, k)) pads.push([(i - (NG - 1) / 2) * PITCH, (k - (NG - 1) / 2) * PITCH]);
  const padM = new THREE.InstancedMesh(padG, pinMat(), pads.length), po = new THREE.Object3D();
  pads.forEach(([x, z], i) => { po.position.set(x, .7, z); po.updateMatrix(); padM.setMatrixAt(i, po.matrix); });
  chip.add(padM);
  // the die: 11 × 8, the silicon part's own proportions (a take stands that part in its place for the zoom)
  const die = rbox(11, .55, 8, P.board, { r: .2, side: P.boardSide }); die.position.y = .7; chip.add(die);
  const dieTop = ink(10.8, 7.8, (c, w, d) => {
    // the silicon part's floor plan at the die's size (220 × 160 → w × d): so the swap to the part is never seen
    const k = w / 220, X = (x) => (x + 110) * k, Z = (z) => (z + 80) * k;
    c.fillStyle = P.board; c.fillRect(0, 0, w, d);
    c.fillStyle = '#5d5a52'; for (let x = .3; x < w - .2; x += .21) { c.fillRect(x, .1, .11, .11); c.fillRect(x, d - .21, .11, .11); }
    c.fillStyle = P.ink; for (const [x, z, bw, bd] of [[-74, 37, 64, 70], [-4, 37, 64, 70], [52, 23, 32, 33], [88, 23, 32, 33], [52, 59, 32, 33], [88, 59, 32, 33], [74, -44, 64, 64]]) c.fillRect(X(x - bw / 2), Z(z - bd / 2), bw * k, bd * k);
    c.fillStyle = P.ink; c.fillRect(X(-106), Z(-7), 212 * k, 9 * k);
    c.fillStyle = P.xline; for (let i = 0; i < 36; i++) for (let j = 0; j < 16; j++) c.fillRect(X(-104 + i * 3.83), Z(-74 + j * 3.75), 2.6 * k, 2.6 * k);
  }, { ppu: 60 });
  dieTop.position.y = .57; die.add(dieTop);
  const memMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(P.board), flatShading: true, roughness: .55, metalness: .1 });
  const mem = new THREE.Group(); mem.position.y = 1.5; chip.add(mem);
  const memBody = rbox(22, 1.5, 22, P.board, { r: .6, side: P.boardSide }); memBody.material = [memMat, mat(P.boardSide)]; memBody.position.y = .3; mem.add(memBody);
  const pin1 = cyl(.8, .05, P.trace, 14); pin1.position.set(-8.6, 1.82, -8.6); mem.add(pin1);
  const ballG = new THREE.SphereGeometry(.34, 8, 6), balls = new THREE.InstancedMesh(ballG, pinMat(), pads.length);
  pads.forEach(([x, z], i) => { po.position.set(x * 22 / 23, .1, z * 22 / 23); po.updateMatrix(); balls.setMatrixAt(i, po.matrix); });
  mem.add(balls);
  // the columns: every fourth pad, a faint gold shaft from its pad up to the package's ball (scaled to the lift)
  const colG = new THREE.CylinderGeometry(.22, .22, 1, 6); colG.translate(0, .5, 0);
  const colPads = pads.filter((_, i) => i % 4 === 0), cols = new THREE.InstancedMesh(colG, new THREE.MeshBasicMaterial({ color: new THREE.Color('#f2cf86'), transparent: true, opacity: .3, depthWrite: false, fog: false }), colPads.length);
  cols.userData.flat = true; cols.visible = false; chip.add(cols);
  // the pulses: a short bright run along a trace for each pulse path, drawn from the SoC outward (pulse channel)
  const pulseG = new THREE.BoxGeometry(1, .3, .8); pulseG.translate(.5, .15, 0);
  const pulses = PULSE.map(({ pts, delay }) => {
    const segs = []; let len = 0;
    for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], l = Math.hypot(bx - ax, bz - az); if (l < 1e-3) continue; const ang = Math.atan2(bz - az, bx - ax), m = new THREE.Mesh(pulseG, glow(P.signal)); m.rotation.y = -ang; m.visible = false; m.castShadow = false; brd.add(m); segs.push({ m, from: len, l, ax, az, ang }); len += l; }
    return { segs, len, delay };
  });
  // the back's pulses (creator, comment 190: "such signal animation on the assembler layer as well"): the same short
  // bright runs, out from the 5G modem along the back to the camera, the Wi-Fi, the antenna bands and down to USB-C
  // (pulseBack channel)
  const bpulses = [[[3, -55], [-6, -55]], [[3, -61], [-4, -68], [-33, -68]], [[17, -47], [17, -40]], [[31, -61], [33, -64], [33, -72]], [[31, -50], [33, -46], [33, 58], [20, 70], [4, 70]], [[24, -47], [26, -40], [26, -20]], [[9, -47], [9, -30], [-2, -18], [-2, 6]]].map((pts, b) => {
    const segs = []; let len = 0;
    for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], l = Math.hypot(bx - ax, bz - az); if (l < 1e-3) continue; const ang = Math.atan2(bz - az, bx - ax), m = new THREE.Mesh(pulseG, glow(P.signal)); m.rotation.y = -ang; m.visible = false; m.castShadow = false; B.add(m); segs.push({ m, from: len, l, ax, az, ang }); len += l; }
    return { segs, len, delay: (b % 4) * .06 };
  });
  // radio waves (creator, comment 191: "like radio waves, the same colour as the signal lines"): three orange arcs open
  // out from the modem in the back's own plane, toward the data centre (+x), and fade as they grow (radio channel); the
  // arcs are built once at 40 radii from 6 to 110 mm, so the stroke stays about 1.1 mm at every size
  // radioAim (degrees below the horizontal the fan points, toward the data centre) and radioReach (mm, the last radius):
  // with the reach to the paper, the lowest end of the last arc lands on it (comment 358: the teal line starts there)
  const rAim = (Number(p.radioAim) || 0) * Math.PI / 180, rReach = Number(p.radioReach) || 110, rSpan = Number(p.radioSpan) || .55;
  const waveGeos = Array.from({ length: 40 }, (_, i) => { const r = 6 + i * (rReach - 6) / 39, t = new THREE.TorusGeometry(r, .55, 6, 64, Math.PI * rSpan); t.rotateZ(-Math.PI * rSpan / 2 + rAim); t.rotateX(Math.PI / 2); return t; });
  const waves = [0, 1, 2].map(() => { const m = new THREE.Mesh(waveGeos[0], new THREE.MeshBasicMaterial({ color: new THREE.Color(P.signal), transparent: true, fog: false, depthWrite: false })); m.position.set(17, 3.2, -57); m.visible = false; m.castShadow = false; m.userData.flat = true; B.add(m); return m; });
  // ── the display: the panel and its cover in one, drawing this video's page ──
  const D = lay.display;
  const disp = rbox(W - 5, 1, L - 5, P.screenSide, { r: R - 2, side: P.screenSide }); disp.position.y = BASE.display; D.add(disp);
  // the page lies just above the bezel's top, overlapping its inner edge a hair: no sliver of the bezel's inner wall shows
  const page = ink(W - 6, L - 6, (c, w, d, s) => { if (s.dead >= 1) __phoneDead(c, w, d, 1, s); else { if (s.scroll > 0) __phoneFeed(c, w, d, s); else __phoneShow(c, w, d, s); if (s.dead > 0) __phoneDead(c, w, d, s.dead, s); } if (s.alarm > .01) { c.save(); c.fillStyle = `rgba(224,52,63,${.7 * Math.min(1, s.alarm)})`; c.fillRect(0, 0, w, d); c.restore(); } if (s.card > 0) __phoneCard(c, w, d, s.card); }, { ppu: 14, lit: false, state: { ...pageState(p, {}), card: 0 } });
  page.material.alphaTest = .5;
  page.position.y = BASE.display + 1.03; D.add(page);
  // the like's dot (reviewer, comments 647, 648): the like is one bright coral dot, lit on the like button under the glass
  // when the tap lands, pulsing once on the word that names the button, and the line's head leaves from exactly here
  // (dot 0 → 1 lit, 0 off; dotPulse 0 → 1 one soft swell). LIKE: the thumb's place on the page, mm from the screen's middle.
  const likeDot = new THREE.Group();
  const ldCore = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(P.signalHot).lerp(new THREE.Color(P.signalSoft), .4), fog: false }));
  const ldHalo = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(P.signal), fog: false, transparent: true, opacity: .3, depthWrite: false }));
  ldHalo.userData.flat = true; ldCore.castShadow = false; ldHalo.castShadow = false;
  // (creator, comment 941: "make this as light emitter and a bit higher above like button"): in the x-ray it rises above the
  // button and lights what is round it in the signal coral
  // (lifted, the look's bloom made the whole core a flat pale disc with an edge: comment "why is there that circle around?")
  // so while lifted the core leaves the bloom (a map keeps the look from counting it as a lit glow) and a soft sprite glows
  // round it instead, falling off to nothing
  const glowCv = document.createElement('canvas'); glowCv.width = glowCv.height = 128;
  { const gc = glowCv.getContext('2d'), gg = gc.createRadialGradient(64, 64, 0, 64, 64, 64);
    gg.addColorStop(0, 'rgba(255,255,255,1)'); gg.addColorStop(.18, 'rgba(255,255,255,.55)'); gg.addColorStop(.45, 'rgba(255,255,255,.16)'); gg.addColorStop(1, 'rgba(255,255,255,0)');
    gc.fillStyle = gg; gc.fillRect(0, 0, 128, 128); }
  const ldGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(glowCv), color: new THREE.Color(P.signal), transparent: true, depthWrite: false, fog: false, opacity: 0 }));
  ldGlow.scale.setScalar(15); ldGlow.visible = false; likeDot.add(ldGlow);
  // (the player's draw order buries the halo sphere under the screen: a Blender render leaves it out, or it stands as a hard disc
  // on top of the screen; the glow sprite is the light the dot gives once the phone is lifted into the x-ray, and stays)
  ldHalo.userData.webglOnly = true;
  const ldPlain = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); ldPlain.needsUpdate = true;
  likeDot.add(ldCore, ldHalo); likeDot.position.set(LIKE.x, BASE.display + 1.6, LIKE.z); likeDot.visible = false; accent(likeDot, true); D.add(likeDot);
  // the bezel fills out to the frame's inner wall (W - 4): no gap between them to see down into
  const rim = plateRing(W - 4, L - 4, R - 2, 1.8, 1.55, P.bezel); rim.position.y = BASE.display + .05;   // a clear step over the screen: one even ink line, never a broken one D.add(rim);
  const flex = rbox(14, .3, 12, '#c9a95e', { r: .8, side: '#9e8445' }); flex.position.set(-12, BASE.display - .3, L / 2 - 14); D.add(flex);
  // ── the touch layer (creator, comment 553, scene 11: "decompose the phone and show the touch screen as this grid"):
  // the sensor glass over the display, a sixth layer that only exists while touch > 0 and the phone is apart, one step
  // IN FRONT of the display. Clear glass with the sensor's fine rows and columns; touchTap: rings spread from the
  // thumb, its row and column light coral; touchNums: the chip's reading, the column's number above the glass, the row's
  // left of it (ink dimension figures). touchCol / touchRow (0 → 1 across and down), touchX / touchY the numbers.
  {
    wrap.touch = new THREE.Group(); stand.touch = new THREE.Group(); lay.touch = new THREE.Group();
    stand.touch.position.set(0, 0, L / 2); lay.touch.position.set(0, 0, -L / 2);
    g.add(wrap.touch); wrap.touch.add(stand.touch); stand.touch.add(lay.touch); wrap.touch.visible = false;
    const glass = rbox(W - 1, .7, L - 1, '#dfe7ea', { r: R - 1, side: '#c9d3d7' }); glass.position.y = BASE.display + 1.2;
    glass.material = (Array.isArray(glass.material) ? glass.material : [glass.material]).map(m => { const q = m.clone(); q.transparent = true; q.opacity = .22; q.depthWrite = false; return q; });
    if (glass.material.length === 1) glass.material = glass.material[0];
    glass.castShadow = false; lay.touch.add(glass);
    const fc = Number(p.touchCol ?? .18), fr = Number(p.touchRow ?? .54), NX = 8, NZ = 16, MX = 44, MT = 30, gm = 6;
    const sheet = ink(W + 2 * MX, L + MT + 8, (c, w, d, s) => {
      const gx = i => MX + gm + (W - 2 * gm) * i / (NX - 1), gz = j => MT + gm + (L - 2 * gm) * j / (NZ - 1);
      const ci = Math.round(fc * (NX - 1)), rj = Math.round(fr * (NZ - 1)), k = s.tap || 0, nk = s.nums || 0, lit = Math.min(1, Math.max(0, (k - .3) * 3));
      c.strokeStyle = P.ink; c.globalAlpha = .55; c.lineWidth = .45; rr(c, MX, MT, W, L, R); c.stroke();
      c.lineWidth = .5; c.strokeStyle = '#b8995a'; c.globalAlpha = .85;
      for (let i = 0; i < NX; i++) { c.beginPath(); c.moveTo(gx(i), MT + 2.5); c.lineTo(gx(i), MT + L - 2.5); c.stroke(); }
      for (let j = 0; j < NZ; j++) { c.beginPath(); c.moveTo(MX + 2.5, gz(j)); c.lineTo(MX + W - 2.5, gz(j)); c.stroke(); }
      c.fillStyle = '#b8995a';
      for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) { if ((i === ci || j === rj) && lit > .5) continue; const x = gx(i), y = gz(j); c.beginPath(); c.moveTo(x, y - 1.1); c.lineTo(x + 1.1, y); c.lineTo(x, y + 1.1); c.lineTo(x - 1.1, y); c.closePath(); c.fill(); }
      if (lit > .01) { c.globalAlpha = lit; c.strokeStyle = P.signal; c.lineWidth = 1.1;
        c.beginPath(); c.moveTo(gx(ci), MT + 2.5); c.lineTo(gx(ci), MT + L - 2.5); c.stroke(); c.beginPath(); c.moveTo(MX + 2.5, gz(rj)); c.lineTo(MX + W - 2.5, gz(rj)); c.stroke(); }
      if (k > .01) { const x = gx(ci), y = gz(rj);
        for (let r = 0; r < 2; r++) { const q = Math.min(1, Math.max(0, k * 1.4 - r * .25)); if (q <= 0 || q >= 1) continue; c.globalAlpha = 1 - q; c.strokeStyle = P.signal; c.lineWidth = 1.1; c.beginPath(); c.arc(x, y, 2.5 + q * 17, 0, 7); c.stroke(); }
        c.globalAlpha = Math.min(1, k * 3); c.fillStyle = P.signal; c.beginPath(); c.arc(x, y, 2.2, 0, 7); c.fill(); }
      if (nk > .01) { c.globalAlpha = nk; c.strokeStyle = P.ink; c.lineWidth = .5;
        const x = gx(ci), y = gz(rj);
        txt(c, String(p.touchX ?? '212'), x, MT - 17, 10, { font: 'mono', weight: 500, col: P.ink, align: 'center', base: 'middle' });
        c.beginPath(); c.moveTo(x, MT - 10); c.lineTo(x, MT - 1); c.stroke(); c.beginPath(); c.moveTo(x - 2.5, MT - 10); c.lineTo(x + 2.5, MT - 10); c.stroke();
        txt(c, String(p.touchY ?? '640'), MX - 23, y + .5, 10, { font: 'mono', weight: 500, col: P.ink, align: 'center', base: 'middle' });
        c.beginPath(); c.moveTo(MX - 10, y); c.lineTo(MX - 1, y); c.stroke(); c.beginPath(); c.moveTo(MX - 10, y - 2.5); c.lineTo(MX - 10, y + 2.5); c.stroke(); }
      c.globalAlpha = 1;
    }, { ppu: 10, lit: false, state: { tap: 0, nums: 0 } });
    sheet.position.set(0, BASE.display + 1.7, -(MT - 8) / 2); sheet.material.transparent = true; sheet.material.depthWrite = false; sheet.castShadow = false; lay.touch.add(sheet);
    var touchSheet = sheet, touchGlass = glass;
  }
  g.userData = { wrap, stand, lay, nandMat, chip, mem, die, memMat, cols, colPads, po, page, antMat, ant, mods, pulses, balls, bpulses, waves, waveGeos, likeDot, ldCore, ldHalo, ldGlow, ldPlain, touchSheet, touchGlass };
  return g;
}
function pageState(p, ch) {
  return { title: p.title || '', channel: p.channel || '', bare: Number(p.bare) ? 1 : 0, count: Math.round((ch.count ?? 41) * 24) / 24, liked: (ch.liked ?? 0) > .5 ? 1 : 0, tone: (ch.tone ?? 0) > 1.5 ? 'right' : (ch.tone ?? 0) > .5 ? 'wrong' : '', next: Math.round((ch.next ?? 0) * 10) / 10, ripple: Math.round(Math.max(0, Math.min(1, ch.ripple ?? 0)) * 20) / 20,
    other: (ch.other ?? 0) > .5 ? 1 : 0, oLike: Math.round(Math.max(0, Math.min(1, ch.otherLike ?? 0)) * 20) / 20, dead: Math.round(Math.max(0, Math.min(1, ch.dead ?? 0)) * 25) / 25, scroll: Math.round(Math.max(0, ch.scroll ?? 0) * 240) / 240, plainFeed: (ch.plainFeed ?? 0) > .5 ? 1 : 0 };
}
// (chapter 5, scene 22) scroll ≥ 0: the feed scrolling up, a video per unit: this page, then the next video below it,
// and so on (the like's page and another in turn). (creator, 2026-11-20 "don't repeat the CPU video after the cats") the
// other video is one block of the feed, its player, title, channel and pills, never the page's own next videos under it, so
// the next video follows it straight away; the status bar stays put and the videos slide under it.
const __feedTops = new Map();
function __feedTop(w, d, q) {
  const key = `${w}|${d}|${q.title || ''}|${q.title2 || ''}`;
  if (!__feedTops.has(key)) { const cv = document.createElement('canvas'); cv.width = cv.height = 2; const st = { ...q }; videoPage(cv.getContext('2d'), w, d, st); __feedTops.set(key, Number.isFinite(st.feedTop) ? st.feedTop : d); }
  return __feedTops.get(key);
}
function __phoneFeed(c, w, d, s) {
  const k = Math.floor(s.scroll), f = s.scroll - k, top = 8.9 * (w / 66);
  const at = i => ({ ...s, other: (k + i) % 2 ? (s.plainFeed ? 2 : 1) : s.other });
  const first = at(0), cut = !s.bare && first.other;   // the other video: just its block
  const h0 = cut ? __feedTop(w, d, __phonePage(first)) - top : d - (s.bare ? 0 : top), off = f * h0;
  c.save(); c.beginPath(); c.rect(0, s.bare ? 0 : top, w, d); c.clip();
  c.save(); c.translate(0, -off); if (cut) { c.beginPath(); c.rect(0, top, w, h0); c.clip(); } __phoneShow(c, w, d, first); c.restore();
  if (off > 0 || cut) { c.save(); c.translate(0, h0 - off); if (!s.bare) { c.beginPath(); c.rect(0, top, w, d); c.clip(); } __phoneShow(c, w, d, at(1)); c.restore(); }   // its status bar is the one at the top
  c.restore();
  if (!s.bare) { c.save(); c.beginPath(); c.rect(0, 0, w, top); c.clip(); __phoneShow(c, w, d, first); c.restore(); }
}
// other: the like landed on a different video (its title, the count red), as the inset drew it (scene 6, comment 287)
// (comment 664) a different video the whole way: its own picture, channel, views and its own count (7), which ticks to 8 as its thumb
// turns on (otherLike 0 → 1: rings from the thumb, the thumb filled, the count a step on); the count stays red: it is the wrong video
function __phonePage(s) {
  if (!s.other) return s;
  const k = s.oLike || 0;
  // (creator, 2026-11-19 "why red 7?") plainFeed: in a feed scrolling by (other 2) the next video is just another video, its count in plain white
  return { ...s, title: 'Ten Cats Who Learned', title2: 'To Use a Toaster', channel: 'PawsAndPlay', tone: s.other === 2 ? '' : 'wrong', count: 7 + (k >= .5 ? 1 : 0), liked: k >= .3 ? 1 : 0, ripple: k > 0 && k < 1 ? k : 0, otherArt: 1 };
}
// the other video's player picture and views line, laid over the page's (the same muted screen tones as the opening's picture):
// two cats' heads up out of a toaster's slots on a warm counter, as a thumbnail reads at a glance
function __phoneOtherArt(c, w, d, s, bare) {
  const u = w / 66, py = 8.9 * u, ph = w * 9 / 16;
  c.save(); c.beginPath(); c.rect(0, py, w, ph - .6 * u); c.clip();
  const g = c.createLinearGradient(0, py, 0, py + ph); g.addColorStop(0, P.screenSky); g.addColorStop(.62, P.screenSkyLow); g.addColorStop(.62, P.screenGround); g.addColorStop(1, P.screenHill);
  c.fillStyle = g; c.fillRect(0, py, w, ph);
  const cx = w * .5, by = py + ph * .86;
  // the toaster: a rounded body in pale steel, two slots, a lever
  c.fillStyle = 'rgba(0,0,0,.22)'; rr(c, cx - 19 * u, by - 10.5 * u, 40 * u, 12 * u, 4 * u); c.fill();
  c.fillStyle = '#c9ced4'; rr(c, cx - 20 * u, by - 12.5 * u, 40 * u, 12.5 * u, 4.2 * u); c.fill();
  c.fillStyle = '#aab0b8'; rr(c, cx - 20 * u, by - 3.4 * u, 40 * u, 3.4 * u, 1.6 * u); c.fill();
  c.fillStyle = '#26282c'; rr(c, cx - 14 * u, by - 12.8 * u, 11 * u, 2.4 * u, 1.2 * u); c.fill(); rr(c, cx + 3 * u, by - 12.8 * u, 11 * u, 2.4 * u, 1.2 * u); c.fill();
  c.fillStyle = '#7d848c'; rr(c, cx + 21 * u, by - 9 * u, 2.4 * u, 6 * u, 1.2 * u); c.fill();
  // two cats rising out of the slots: dark heads, pointed ears, pale eyes
  for (const [ox, tilt] of [[-8.5, -.1], [8.5, .12]]) {
    c.save(); c.translate(cx + ox * u, by - 11.6 * u); c.rotate(tilt);
    c.fillStyle = '#2a2c30';
    c.beginPath(); c.arc(0, -6.4 * u, 6.6 * u, 0, Math.PI * 2); c.fill();
    for (const sg of [-1, 1]) { c.beginPath(); c.moveTo(sg * 6.6 * u, -8.4 * u); c.lineTo(sg * 5.7 * u, -16 * u); c.lineTo(sg * 1.6 * u, -11.8 * u); c.closePath(); c.fill(); }
    c.fillStyle = '#f1f1f1';
    for (const sg of [-1, 1]) { c.beginPath(); c.ellipse(sg * 2.7 * u, -6.9 * u, 1.15 * u, 1.5 * u, 0, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = '#26282c';
    for (const sg of [-1, 1]) { c.beginPath(); c.ellipse(sg * 2.7 * u, -6.9 * u, .42 * u, 1.2 * u, 0, 0, Math.PI * 2); c.fill(); }
    c.restore();
  }
  // a slice of toast beside them
  c.fillStyle = '#d6b48a'; rr(c, cx - 33 * u, by - 9 * u, 8 * u, 8.6 * u, 2.2 * u); c.fill();
  c.restore();
  if (bare) return;
  // its own views line over "1.2M views · 2d ago ...more"
  const y = py + ph + 5.6 * u + 8.6 * u;
  c.fillStyle = '#0f0f0f'; c.fillRect(3.2 * u, y - 3.1 * u, w - 6.4 * u, 4.2 * u);
  c.save(); c.font = `500 ${2.35 * u}px "DM Sans Variable", "DM Sans", sans-serif`; c.fillStyle = '#a9a9a9'; c.textBaseline = 'alphabetic'; c.fillText('8.9K views  ·  3d ago', 3.6 * u, y); c.restore();
}
// one page of the feed or of the phone: the video's page, with the other video's own picture over it when it is that one
function __phoneVideo(c, w, d, s) { const q = __phonePage(s); videoPage(c, w, d, q); if (q.otherArt) __phoneOtherArt(c, w, d, q); }
// bare (param): the page of a phone seen small, far from the camera (scene 5's phone at the frame's corner, comment 658, gate): no fine
// print a phone-sized frame cannot read, the words are bars; the like pill is the one thing set large: the thumb (coral when liked)
// and the count at 11.6 mm, cap height ~16 px with the phone at that distance; the other pills are their icons alone.
function __phoneShow(c, w, d, s) { if (s.bare) { const q = __phonePage(s); __phoneBare(c, w, d, q); if (q.otherArt) __phoneOtherArt(c, w, d, q, true); } else __phoneVideo(c, w, d, s); }
function __phoneBare(c, w, h, s) {
  const u = w / 66, white = '#f1f1f1', bar = 'rgba(241,241,241,.24)';
  const F = size => `700 ${size * u}px "DM Sans Variable", "DM Sans", sans-serif`;
  c.save(); rr(c, 0, 0, w, h, .12 * w); c.clip();
  c.fillStyle = '#0f0f0f'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#000'; rr(c, w / 2 - 10.2 * u, 1.55 * u, 20.4 * u, 6 * u, 3 * u); c.fill();
  // the player: the opening's shot, a phone lying on the cream paper, inked, as the page draws it
  const py = 8.9 * u, ph = w * 9 / 16;
  c.fillStyle = P.paper; c.fillRect(0, py, w, ph);
  c.save(); c.beginPath(); c.rect(0, py, w, ph); c.clip();
  c.translate(w * .5, py + ph * .52); c.rotate(-.62);
  c.fillStyle = 'rgba(74,67,52,.22)'; rr(c, -6.2 * u, -11.2 * u, 14 * u, 26 * u, 3.2 * u); c.fill();
  c.fillStyle = P.case || '#69757b'; rr(c, -7.4 * u, -13 * u, 14 * u, 26 * u, 3.2 * u); c.fill(); c.strokeStyle = P.ink; c.lineWidth = .35 * u; c.stroke();
  c.fillStyle = '#111214'; rr(c, -6.7 * u, -12.3 * u, 12.6 * u, 24.6 * u, 2.6 * u); c.fill();
  c.fillStyle = '#000'; rr(c, -2.4 * u, -11.6 * u, 4.6 * u, 1.3 * u, .65 * u); c.fill();
  c.fillStyle = P.paper; c.fillRect(-6.7 * u, -9.6 * u, 12.6 * u, 7 * u);
  c.fillStyle = P.signal; c.beginPath(); c.arc(-4.4 * u, 5.6 * u, .9 * u, 0, Math.PI * 2); c.fill();
  c.restore();
  c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(0, py + ph - .55 * u, w, .55 * u);
  c.fillStyle = '#ff0033'; c.fillRect(0, py + ph - .55 * u, w * .38, .55 * u);
  c.beginPath(); c.arc(w * .38, py + ph - .28 * u, 1.05 * u, 0, Math.PI * 2); c.fill();
  // the title and the channel row, as bars
  let y = py + ph + 5.6 * u;
  c.fillStyle = bar; rr(c, 3.6 * u, y - 2.7 * u, 54 * u, 2.6 * u, 1.3 * u); c.fill(); rr(c, 3.6 * u, y + 1.8 * u, 36 * u, 2.6 * u, 1.3 * u); c.fill();
  y += 8.6 * u; rr(c, 3.6 * u, y - 1.9 * u, 28 * u, 1.8 * u, .9 * u); c.fill();
  y += 4.2 * u;
  { const ax = 6.6 * u, ay = y + 3 * u, g = c.createLinearGradient(ax - 3 * u, ay - 3 * u, ax + 3 * u, ay + 3 * u); g.addColorStop(0, '#5b8cff'); g.addColorStop(1, '#2f55c9'); c.fillStyle = g; c.beginPath(); c.arc(ax, ay, 3 * u, 0, Math.PI * 2); c.fill(); }
  c.fillStyle = bar; rr(c, 11.4 * u, y + 2.2 * u, 20 * u, 2 * u, 1 * u); c.fill();
  c.fillStyle = white; rr(c, w - 21 * u, y + .1 * u, 17.6 * u, 5.8 * u, 2.9 * u); c.fill();
  y += 9.4 * u;
  // the like pill, the one big thing: the thumb and the count
  const ah = 14 * u, liked = Math.max(0, Math.min(1, s.liked ?? 0)), lx = 3.6 * u, lw = 41 * u, tcy = y + ah / 2;
  c.fillStyle = '#272727'; rr(c, lx, y, lw, ah, ah / 2); c.fill();
  const tone = s.tone === 'wrong' ? P.wrong : s.tone === 'right' ? P.right : white;
  // the press, no finger: two rings spreading from the thumb as it fills (the like button pulsing)
  { const rp = Math.max(0, Math.min(1, s.ripple ?? 0)); if (rp > 0 && rp < 1) for (const [k, a] of [[1, 1], [.62, .7]]) { c.save(); c.globalAlpha = (1 - rp) * a; c.strokeStyle = P.signal; c.lineWidth = 1.9 * u; c.beginPath(); c.arc(lx + 7.4 * u, tcy, (5 + rp * 21 * k) * u, 0, Math.PI * 2); c.stroke(); c.restore(); } }
  thumbIcon(c, lx + 3.4 * u, tcy - 4 * u, 8 * u, liked > .5, liked > .5 ? P.signal : white);
  // (comment 1118) a count driven over time rolls like an odometer: the digits that change slide up and out as the next
  // ones slide in from below (down and back when it falls); a whole number draws as it always did
  { const v = s.count ?? 41, a = Math.floor(v + 1e-6), f = v - a, x0 = lx + 12.8 * u, yb = tcy + 4.1 * u;
    c.save(); c.font = F(11.6); c.fillStyle = tone; c.textBaseline = 'alphabetic';
    if (f < .02 || f > .98) c.fillText(String(f > .98 ? a + 1 : a), x0, yb);
    else {
      const sa = String(a), sb = String(a + 1); let k = 0;
      while (k < sa.length && k < sb.length && sa[k] === sb[k]) k++;
      const pre = sa.slice(0, k), px = x0 + c.measureText(pre).width, lh = 11.3 * u;
      const wd = Math.max(c.measureText(sa.slice(k)).width, c.measureText(sb.slice(k)).width) + 2 * u;
      if (pre) c.fillText(pre, x0, yb);
      /* the window is one digit cell: mid-roll the old digit's lower half over the new one's upper half */
      c.beginPath(); c.rect(px - 1 * u, yb - 9.5 * u, wd, 11 * u); c.clip();
      c.fillText(sa.slice(k), px, yb - f * lh);
      c.fillText(sb.slice(k), px, yb + (1 - f) * lh);
    }
    c.restore(); }
  c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(lx + lw * .74, y + 3 * u, .3 * u, ah - 6 * u);
  c.save(); c.translate(lx + lw * .74 + 5.4 * u, tcy + .3 * u); c.scale(1, -1); thumbIcon(c, -3 * u, -3.1 * u, 6 * u, false, white); c.restore();
  // the other pills, icons alone, the row running on past the screen's edge
  let px = lx + lw + 1.8 * u;
  for (const icon of ['share', 'remix', 'download']) {
    c.fillStyle = '#272727'; rr(c, px, y, 14 * u, ah, ah / 2); c.fill();
    c.save(); c.translate(px + 7 * u, tcy); c.scale(1.3, 1.3); c.strokeStyle = white; c.lineWidth = .55 * u; c.lineCap = 'round'; c.lineJoin = 'round';
    if (icon === 'share') { c.beginPath(); c.moveTo(-1.8 * u, 1.8 * u); c.quadraticCurveTo(-1.6 * u, -1 * u, 1 * u, -.9 * u); c.stroke(); c.beginPath(); c.moveTo(.2 * u, -2.4 * u); c.lineTo(2 * u, -.9 * u); c.lineTo(.2 * u, .6 * u); c.stroke(); }
    else if (icon === 'remix') { for (const sg of [-1, 1]) { c.beginPath(); c.moveTo(-2 * u, sg * 1.1 * u); c.lineTo(1.6 * u, sg * 1.1 * u); c.stroke(); c.beginPath(); c.moveTo(.7 * u, sg * 1.1 * u - .9 * u); c.lineTo(1.7 * u, sg * 1.1 * u); c.lineTo(.7 * u, sg * 1.1 * u + .9 * u); c.stroke(); } }
    else { c.beginPath(); c.moveTo(0, -2.2 * u); c.lineTo(0, .9 * u); c.stroke(); c.beginPath(); c.moveTo(-1.3 * u, -.4 * u); c.lineTo(0, .9 * u); c.lineTo(1.3 * u, -.4 * u); c.stroke(); c.beginPath(); c.moveTo(-2 * u, 2.2 * u); c.lineTo(2 * u, 2.2 * u); c.stroke(); }
    c.restore();
    px += 14 * u + 1.8 * u; if (px > w) break;
  }
  y += ah + 5.2 * u;
  // the next video: its thumbnail and two bars
  const th = w * 9 / 16, g = c.createLinearGradient(0, y, w, y + th); g.addColorStop(0, '#2b3f66'); g.addColorStop(1, '#1a2236'); c.fillStyle = g; c.fillRect(0, y, w, th);
  c.globalAlpha = .55; c.fillStyle = '#4a7457'; rr(c, w * .18, y + th * .2, w * .64, th * .6, 1.6 * u); c.fill(); c.fillStyle = '#1b1d21'; rr(c, w * .38, y + th * .32, w * .24, th * .36, 1 * u); c.fill(); c.globalAlpha = 1;
  y += th + 2.6 * u;
  c.fillStyle = '#5b8cff'; c.beginPath(); c.arc(6.6 * u, y + 2.6 * u, 2.6 * u, 0, Math.PI * 2); c.fill();
  c.fillStyle = bar; rr(c, 11.4 * u, y + 1 * u, 40 * u, 2.2 * u, 1.1 * u); c.fill(); rr(c, 11.4 * u, y + 4.6 * u, 26 * u, 1.8 * u, .9 * u); c.fill();
  c.fillStyle = 'rgba(241,241,241,.85)'; rr(c, w / 2 - 13 * u, h - 2.6 * u, 26 * u, .9 * u, .45 * u); c.fill();
  c.restore();
}
// dead 0 → 1, the phone crashing (comment 287: "make crash look more aesthetic"): to .45 the frozen page tears, bands of it
// sliding sideways with a red and a cyan fringe; to .75 the picture folds into one bright line across the middle and goes
// out; then black glass with its faint sheen, and a thin red alert ring with its "!" fading in at the middle.
function __phoneDead(c, w, h, k, s) {
  const ppu = Math.abs(c.getTransform().a) || 14, r = .12 * w;
  const shot = () => { const o = document.createElement('canvas'); o.width = Math.ceil(w * ppu); o.height = Math.ceil(h * ppu); const oc = o.getContext('2d'); oc.scale(ppu, ppu); if (s.scroll > 0) __phoneFeed(oc, w, h, s); else __phoneShow(oc, w, h, s); return o; };   // the page as it stood (the big-count page, the other video's picture, a feed mid-swipe), never a different print
  c.save(); rr(c, 0, 0, w, h, r); c.clip();
  if (k < .45) {
    const g = k / .45, src = shot(), rnd = rng(1 + Math.round(k * 25) * 7), amp = Math.sin(Math.PI * Math.min(1, g * 1.4)) * w * .22;
    for (let i = 0; i < 9; i++) {
      const y = rnd() * h, bh = (2 + rnd() * 9) * (1 + g), dx = (rnd() - .5) * 2 * amp;
      c.drawImage(src, 0, y * ppu, w * ppu, bh * ppu, dx, y, w, bh);
      c.fillStyle = 'rgba(255,70,50,.55)'; c.fillRect(dx - .6, y, w, .5);
      c.fillStyle = 'rgba(70,210,255,.45)'; c.fillRect(dx + .6, y + bh - .5, w, .5);
    }
    c.fillStyle = `rgba(0,0,0,${(g * .55).toFixed(2)})`; c.fillRect(0, 0, w, h);
  } else {
    c.fillStyle = '#050506'; c.fillRect(0, 0, w, h);
    if (k < .75) {
      const q = (k - .45) / .3, src = shot(), sy = Math.max(.004, (1 - q) * (1 - q)), lh = h * sy, lw = w * (q < .7 ? 1 : 1 - (q - .7) / .3 * .9);
      c.globalAlpha = 1 - q * .6; c.drawImage(src, (w - lw) / 2, h / 2 - lh / 2, lw, lh);
      c.globalAlpha = Math.min(1, q * 1.6); c.fillStyle = '#f4f6ff'; c.fillRect((w - lw) / 2, h / 2 - Math.max(.35, lh * .5) / 2, lw, Math.max(.35, lh * .5)); c.globalAlpha = 1;
    } else {
      const a = Math.min(1, (k - .75) / .2), cx = w / 2, cy = h * .46, rad = w * .11;
      const sheen = c.createLinearGradient(0, 0, w, h); sheen.addColorStop(0, 'rgba(255,255,255,.07)'); sheen.addColorStop(.45, 'rgba(255,255,255,0)'); c.fillStyle = sheen; c.fillRect(0, 0, w, h);
      c.globalAlpha = a; c.strokeStyle = P.wrong; c.lineWidth = w * .018; c.beginPath(); c.arc(cx, cy, rad, 0, Math.PI * 2); c.stroke();
      c.fillStyle = P.wrong; rr(c, cx - w * .011, cy - rad * .52, w * .022, rad * .66, w * .011); c.fill();
      c.beginPath(); c.arc(cx, cy + rad * .42, w * .014, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
    }
  }
  c.restore();
}
// where one layer is for open (scripts/v3-desk.mjs mirrors this in phonePoint)
// mat 0 → 1 (the open, creator 2026-11-20 "phone appears from a wireframe, like a materialisation"): at 0 nothing on the
// paper; to .5 every part's edges (inside ones too, thin ink) draw in from the phone's bottom edge to its top; from .3 to .8
// each part's surface fills in behind the same sweep and its lines go; from .75 the screen wakes. 1 (the default): the
// phone as it always is, its own materials back.
function __phoneMat(g, u, k) {
  k = Math.max(0, Math.min(1, k));
  if (k >= .999) { if (u.mat?.on) { for (const e of u.mat.items) { e.o.material = e.orig; e.o.castShadow = e.cast; if (e.line) e.line.visible = false; } u.mat.on = false; } return; }
  if (!u.mat) {
    g.updateWorldMatrix(true, true);
    const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), rel = new THREE.Matrix4(), v = new THREE.Vector3(), w = new THREE.Vector3(), items = [];
    const shown = o => { for (let q = o; q && q !== g; q = q.parent) if (!q.visible) return false; return true; };
    const lines = typeof LINES !== 'undefined', inkCol = new THREE.Color(P.ink || '#26282c');
    g.traverse(o => {
      if (!o.isMesh || !o.material || o.isLineSegments2 || o.userData.matLine || !shown(o)) return;
      for (let q = o; q && q !== g; q = q.parent) if (q.userData.noMat || q === u.likeDot) return;
      rel.multiplyMatrices(inv, o.matrixWorld);
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      o.geometry.boundingBox.getCenter(v).applyMatrix4(rel);
      // its reach along the phone (a big part, the glass or the band, fills in across the whole sweep, a small one at once)
      let k0 = Infinity, k1 = -Infinity; const bb = o.geometry.boundingBox;
      let x0 = Infinity, x1 = -Infinity;
      for (let c = 0; c < 8; c++) { w.set(c & 1 ? bb.max.x : bb.min.x, c & 2 ? bb.max.y : bb.min.y, c & 4 ? bb.max.z : bb.min.z).applyMatrix4(rel); k0 = Math.min(k0, L / 2 - w.z); k1 = Math.max(k1, L / 2 - w.z); x0 = Math.min(x0, w.x); x1 = Math.max(x1, w.x); }
      // the inside (board, battery, the bottom layer) and the small parts stay lines only: the shell closes over them
      let layer = ''; for (let q = o; q && q !== g; q = q.parent) { const n = Object.keys(u.lay).find(n => u.lay[n] === q); if (n) { layer = n; break; } }
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      const e = { o, key: L / 2 - v.z, k0, k1, inside: !['display', 'frame'].includes(layer) || k1 - k0 < 40, orig: o.material, clone: mats.map(m => { const q = m.clone(); q.transparent = true; q.depthWrite = false; return q; }), base: mats.map(m => m.opacity ?? 1), cast: o.castShadow, line: null, keys: null, screen: o === u.page };
      if (lines && !o.isInstancedMesh && !e.screen) {
        const eg = new THREE.EdgesGeometry(o.geometry, 24), p = eg.attributes.position.array, n = p.length / 6, segs = [];
        for (let i = 0; i < n; i++) { v.fromArray(p, i * 6).applyMatrix4(rel); w.fromArray(p, i * 6 + 3).applyMatrix4(rel); segs.push([L / 2 - (v.z + w.z) / 2, i]); }
        segs.sort((a, b) => a[0] - b[0]);
        if (n) {
          const out = new Float32Array(n * 6); segs.forEach(([, i], j) => { for (let c = 0; c < 6; c++) out[j * 6 + c] = p[i * 6 + c]; });
          const lg = new LINES.LineSegmentsGeometry(); lg.setPositions(out);
          const lm = new LINES.LineMaterial({ color: inkCol, linewidth: .2, worldUnits: true, transparent: true, opacity: .8, depthWrite: false });
          const line = new LINES.LineSegments2(lg, lm); line.frustumCulled = false; line.castShadow = false; line.renderOrder = 3; line.userData.matLine = true; o.add(line);
          e.line = line; e.keys = segs.map(q => q[0]); e.n = n;
        }
        eg.dispose();
      }
      e.cx = (x0 + x1) / 2; e.cz = L / 2 - (k0 + k1) / 2; e.rad = Math.hypot((x1 - x0) / 2, (k1 - k0) / 2);
      items.push(e);
    });
    u.mat = { items, on: false };
  }
  u.mat.on = true;
  const clamp = t => Math.max(0, Math.min(1, t)), band = 24;
  const wire = (1 - Math.pow(1 - clamp(k / .5), 2)) * (L + 6) - 3, fill = clamp((k - .3) / .5) * (L + band), screen = eio(clamp((k - .75) / .25));
  const shell = clamp((k - .3) / .5);
  for (const e of u.mat.items) {
    const f = e.screen ? screen : e.inside ? 0 : clamp((fill - e.k0) / (e.k1 - e.k0 + band));
    if (e.line) {
      let lo = 0, hi = e.n; while (lo < hi) { const m = (lo + hi) >> 1; if (e.keys[m] < wire) lo = m + 1; else hi = m; }
      const op = e.inside ? .8 * (1 - .75 * shell * shell) : .8 * (1 - f);
      e.line.visible = lo > 0 && op > .01; e.line.geometry.instanceCount = lo; e.line.material.opacity = op;
    }
    if (f >= 1) { e.o.material = e.orig; e.o.castShadow = e.cast; continue; }
    e.o.material = Array.isArray(e.orig) ? e.clone : e.clone[0];
    e.clone.forEach((m, i) => { m.opacity = e.base[i] * f; });
    e.o.castShadow = e.cast && f > .6;
  }
}
// xray 0 → 1: an iris closes on the like. Its radius (mm round the like) shrinks from past the phone's far corner to the
// pill; each part's surface goes see-through as the iris passes it (a big part across its reach) and its ink edges (the
// opening's wireframe lines) come in as it goes; the page cuts itself pixel by pixel to the iris, soft-edged, down to the pill.
// Uses the opening's items (__phoneMat), built once if need be.
// (creator, 2026-11-22: "make this card chip and highlight like tap, rest of phone wireframe, without circle squeeze effect")
// xray 0 → 1: the opening's sweep run backwards. A line runs along the phone from its foot to its top; behind it every part
// goes see-through to its ink edges and the page is cut away, soft-edged; the like card (thumb, count, dislike) stays, lit
// round its edge in the signal coral as the press was. sweepAt(x): where the line is, mm along the phone from its top.
const SWEEP_BAND = 14;
const sweepAt = x => (L + SWEEP_BAND) * (1 - x) - SWEEP_BAND / 2;
// the like card on the page (mm from its top left; the page is W - 6 by L - 6 and starts 3 mm down the phone)
// (the look's videoPage: the like pill is at x 3.6u, 31u wide, 8.6u high, its row at y 73.825u; u = 1 mm on this page)
const CARD = { x: 3.6, y: 73.825, w: 31, h: 8.6 };
let cardMask = null;
function __phoneCard(c, w, d, k) {
  const cw = c.canvas.width, chh = c.canvas.height, T = c.getTransform(), x = k / 1000;
  if (!cardMask || cardMask.width !== cw || cardMask.height !== chh) cardMask = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(cw, chh) : Object.assign(document.createElement('canvas'), { width: cw, height: chh });
  const m = cardMask.getContext('2d');
  m.setTransform(1, 0, 0, 1, 0, 0); m.clearRect(0, 0, cw, chh); m.setTransform(T);
  // the page above the line stays (the line in page mm), soft-edged; the card always
  const yl = sweepAt(x) - 3, gr = m.createLinearGradient(0, yl - SWEEP_BAND / 2, 0, yl + SWEEP_BAND / 2);
  gr.addColorStop(0, '#000'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  m.fillStyle = gr; m.fillRect(0, 0, w, d);
  m.fillStyle = '#000'; rr(m, CARD.x, CARD.y, CARD.w, CARD.h, CARD.h / 2); m.fill();
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'destination-in'; c.drawImage(cardMask, 0, 0); c.restore();
  // the card lit as the press was: a coral rim and a soft one outside it
  const lit = Math.min(1, x * 2.2);
  c.save(); c.strokeStyle = P.signal;
  c.globalAlpha = lit; c.lineWidth = .6; rr(c, CARD.x + .3, CARD.y + .3, CARD.w - .6, CARD.h - .6, CARD.h / 2 - .3); c.stroke();
  c.restore();
}
function __phoneXray(g, u, x, p, ch) {
  x = Math.max(0, Math.min(1, x));
  const on = x > .002 && (ch.mat ?? 1) >= .999;
  const at = sweepAt(x);
  if (u.likeDot && u.dotShadowOff !== on) { u.dotShadowOff = on; u.likeDot.traverse(o => { if (!o.isMesh) return; if (o.userData.cast0 === undefined) o.userData.cast0 = o.castShadow; o.castShadow = on ? false : o.userData.cast0; }); }
  { const lk = on ? eio(Math.min(1, x * 1.6)) : 0;
    u.likeDot.position.y = BASE.display + 1.6 + .6 * lk;   /* (comment 1118 review) 4.5 mm up sat on the pill's top edge from the opening's camera */
  }
  if (!on) { if (u.xrayOn) { __phoneMat(g, u, 1); u.xrayOn = false; } return; }
  if (!u.mat || u.mat.items[0]?.rad === undefined) { u.mat = null; __phoneMat(g, u, .5); __phoneMat(g, u, 1); }
  u.mat.on = true; u.xrayOn = true;
  for (const e of u.mat.items) {
    if (e.screen) continue;   // the page cuts itself (__phoneCard)
    // a part is solid while the line is still past its foot, gone once the line is past its top (a long part across its length)
    const f = Math.max(0, Math.min(1, (at - e.k0) / (e.k1 - e.k0 + SWEEP_BAND)));
    if (e.line) { const lo = (1 - f) * Math.min(1, x * 4); e.line.visible = lo > .01; e.line.geometry.instanceCount = e.n; e.line.material.opacity = .8 * lo; }
    if (f >= .999) { e.o.material = e.orig; e.o.castShadow = e.cast; continue; }
    e.o.material = Array.isArray(e.orig) ? e.clone : e.clone[0];
    e.clone.forEach((m, i) => { m.opacity = e.base[i] * f; });
    e.o.castShadow = e.cast && f > .6;
  }
}
function layerPose(k, open, spread) {
  const e = eio(Math.max(0, Math.min(1, open)));
  return { z: -BACK[k] * spread * e };
}
function update(g, p, ch, x) {
  const u = g.userData, st = eio(Math.max(0, Math.min(1, ch.stand ?? 0))), a = LEAN * st, open = Math.max(0, Math.min(1, ch.open ?? 0));
  const spread = Number(p.spread) || 100;
  for (const k of LAYERS) { const q = layerPose(k, open, spread); u.wrap[k].position.set(0, HOVER * st, q.z); u.stand[k].rotation.x = a; }
  // the touch layer (comment 553): one step in front of the display as the phone opens, there only while touch > 0
  if (u.wrap.touch) { const tk = Math.max(0, Math.min(1, ch.touch ?? 0)), oe = eio(open);
    u.wrap.touch.visible = tk > .002 && oe > .02;
    if (u.wrap.touch.visible) {
      u.wrap.touch.position.set(0, HOVER * st, spread * oe); u.stand.touch.rotation.x = a;
      const f = tk * Math.min(1, oe * 1.5);
      u.touchSheet.material.opacity = f; (Array.isArray(u.touchGlass.material) ? u.touchGlass.material : [u.touchGlass.material]).forEach(m => { m.opacity = .22 * f; });
      reink(u.touchSheet, { tap: Math.round(Math.max(0, Math.min(1, ch.touchTap ?? 0)) * 30) / 30, nums: Math.round(Math.max(0, Math.min(1, ch.touchNums ?? 0)) * 20) / 20 });
    } }
  // the SoC opens: the top package lifts straight off along the board's normal (horizontal when standing), the gold
  // columns standing between its balls and the pads while it is off
  // three layers, as a decomposed package: the pads and substrate stay on the board, the die rises to the middle, the
  // top package (the memory) furthest; the die rises a beat after the package has cleared it
  const c = Math.max(0, Math.min(1, ch.chip ?? 0)), lift = eio(c) * 22;
  u.mem.position.set(0, 1.5 + lift, 0);
  u.die.position.y = .7 + eio(Math.max(0, Math.min(1, (c - .25) / .75))) * 10;
  u.cols.visible = false;
  if (u.cols.visible && u.colLift !== lift) { u.colLift = lift; u.colPads.forEach(([x, z], i) => { u.po.position.set(x, .86, z); u.po.scale.set(1, Math.max(.01, lift + .45), 1); u.po.updateMatrix(); u.cols.setMatrixAt(i, u.po.matrix); }); u.cols.instanceMatrix.needsUpdate = true; }
  u.die.visible = (ch.dieOut ?? 0) < .5;
  u.mem.visible = (ch.memOut ?? 0) < .5;
  // the pulses: each a 9 mm bright run travelling out along its trace, a little staggered, gone once past its end
  const pk = Math.max(0, Math.min(1, ch.pulse ?? 0));
  for (const q of u.pulses) {
    const head = (pk - q.delay) / (1 - .3) * (q.len + 14), tail = head - 14;
    for (const sg of q.segs) {
      const a0 = Math.max(tail, sg.from), a1 = Math.min(head, sg.from + sg.l), on = pk > 0 && pk < 1 && a1 > a0 + .05;
      sg.m.visible = on; sg.m.castShadow = false;
      if (on) { const t = a0 - sg.from; sg.m.scale.x = a1 - a0; sg.m.position.set(sg.ax + Math.cos(sg.ang) * t, 1.08, sg.az + Math.sin(sg.ang) * t); }
    }
  }
  // the back's pulses, as the board's
  const bk = Math.max(0, Math.min(1, ch.pulseBack ?? 0));
  for (const q of u.bpulses || []) {
    const head = (bk - q.delay) / (1 - .3) * (q.len + 14), tail = head - 14;
    for (const sg of q.segs) {
      const a0 = Math.max(tail, sg.from), a1 = Math.min(head, sg.from + sg.l), on = bk > 0 && bk < 1 && a1 > a0 + .05;
      sg.m.visible = on; sg.m.castShadow = false;
      if (on) { const t = a0 - sg.from; sg.m.scale.x = a1 - a0; sg.m.position.set(sg.ax + Math.cos(sg.ang) * t, 1.3, sg.az + Math.sin(sg.ang) * t); }
    }
  }
  // the radio waves: each arc opens from 6 to 110 mm, staggered, fading as it grows
  const rk = Math.max(0, Math.min(1, ch.radio ?? 0));
  (u.waves || []).forEach((m, i) => {
    const k = (rk - i * .2) / .6, on = rk > 0 && rk < 1 && k > 0 && k < 1;
    m.visible = on; if (!on) return;
    m.geometry = u.waveGeos[Math.min(39, Math.round(eio(k) * 39))];
    m.material.opacity = Math.min(1, k * 6) * (Number(p.radioReach) ? 1 - Math.pow(k, 4) : 1 - k);   // a set reach: each arc reads until it lands
  });
  // no part is filled with the accent colour (creator, 2026-11-12): lit / modem only mark what a focus keeps
  const lit = Math.max(0, Math.min(1, ch.lit ?? 0)), modem = Math.max(0, Math.min(1, ch.modem ?? 0));
  accent(u.chip, lit > .5);
  for (const m of u.mods) accent(m, modem > .5); accent(u.ant, modem > .5);
  if ((ch.focus ?? 0) > 0) dimRest(ch.focus);
  // ghost: the display and the bottom layer turn see-through (their own clones of the materials, the shared ones untouched)
  const gk = Math.max(0, Math.min(1, ch.ghost ?? 0));
  if (gk > .001 || u.ghosted) {
    for (const k of ['display', 'frame', 'battery', 'bottom']) u.lay[k].traverse(o => {
      if (!o.isMesh || !o.material) return;
      const ud = o.userData;
      if (!ud.ghost) { ud.orig = o.material; ud.ghost = Array.isArray(o.material) ? o.material.map(m => { const q = m.clone(); q.transparent = true; q.depthWrite = false; return q; }) : (() => { const q = o.material.clone(); q.transparent = true; q.depthWrite = false; return q; })(); ud.base = (Array.isArray(ud.orig) ? ud.orig : [ud.orig]).map(m => m.opacity ?? 1); }
      if (gk <= .001) { o.material = ud.orig; return; }
      o.material = ud.ghost; (Array.isArray(ud.ghost) ? ud.ghost : [ud.ghost]).forEach((m, i) => { m.opacity = ud.base[i] * (1 - .88 * gk); });
      o.castShadow = gk < .5;
    });
    u.ghosted = gk > .001;
  }
  // ghostBoard (comment 359): the logic board turns see-through too, all but the SoC, so the one chip that did the work
  // is the only solid thing left of the phone (its own clones of the materials, as ghost)
  const bgk = Math.max(0, Math.min(1, ch.ghostBoard ?? 0));
  if (bgk > .001 || u.bghosted) {
    for (const top of u.lay.board.children) { if (top === u.chip) continue; top.traverse(o => {
      if (!o.isMesh || !o.material) return;
      const ud = o.userData;
      if (!ud.bghost) { ud.borig = o.material; ud.bghost = (Array.isArray(o.material) ? o.material : [o.material]).map(m => { const q = m.clone(); q.transparent = true; q.depthWrite = false; return q; }); ud.bbase = (Array.isArray(ud.borig) ? ud.borig : [ud.borig]).map(m => m.opacity ?? 1); }
      if (bgk <= .001) { o.material = ud.borig; return; }
      ud.bghost.forEach((m, i) => { m.opacity = ud.bbase[i] * (1 - .84 * bgk); }); o.material = Array.isArray(ud.borig) ? ud.bghost : ud.bghost[0];
      o.castShadow = bgk < .5;
    }); }
    u.bghosted = bgk > .001;
  }
  // (review 458) once the rest of the phone is see-through and casts nothing, the lone SoC's shadow would lie alone on the
  // paper as a stain: it goes with its layers' shadows
  if (u.chip) { const cs = bgk < .5 && gk < .5; if (u.chipCast !== cs) { u.chipCast = cs; u.chip.traverse(o => { if (o.isMesh) { if (o.userData.cast0 === undefined) o.userData.cast0 = o.castShadow; o.castShadow = cs && o.userData.cast0; } }); } }
  // veil: the lifted top package turns see-through, so a camera zooming in on the die looks past it
  const vk = Math.max(0, Math.min(1, ch.veil ?? 0));
  if (vk > .001 || u.veiled) {
    u.mem.traverse(o => {
      if (!o.isMesh || !o.material) return;
      const ud = o.userData;
      if (!ud.vmat) { ud.vorig = o.material; ud.vmat = (Array.isArray(o.material) ? o.material : [o.material]).map(m => { const q = m.clone(); q.transparent = true; q.depthWrite = false; return q; }); }
      if (vk <= .001) { o.material = ud.vorig; return; }
      ud.vmat.forEach(m => { m.opacity = 1 - .9 * vk; }); o.material = Array.isArray(ud.vorig) ? ud.vmat : ud.vmat[0];
    });
    u.cols.material.opacity = .3 * (1 - vk);
    // its balls go first: seen through, they would float as big gold blobs in front of the die
    u.balls.visible = vk < .35;
    u.veiled = vk > .001;
  }
  // (scene 18, comment 390) alarm 0 → 1: the screen washes red and blinks slowly (the app on top brought down by one stale note)
  // the like's dot: grows in under the glass, one soft swell on its word, and shrinks away as the line's head takes over
  { const dk = Math.max(0, Math.min(1, ch.dot ?? 0)), sw = Math.sin(Math.PI * Math.max(0, Math.min(1, ch.dotPulse ?? 0)));
    u.likeDot.visible = dk > .004;
    if (u.likeDot.visible) {
      const r = 1.7 * eio(dk) * (1 + .9 * sw); u.ldCore.scale.setScalar(Math.max(.01, r)); u.ldHalo.scale.setScalar(Math.max(.01, r * 2.2)); u.ldHalo.material.opacity = (.3 + .1 * sw) * Math.min(1, dk * 2);
      // lifted in the x-ray (hx), the halo and the core's bloom would show whole as a flat disc ("why is there that circle
      // around?"): the halo goes, the core leaves the bloom, and the soft sprite glows round it instead
      const xv = Math.max(0, Math.min(1, ch.xray ?? 0)), hx = xv > .002 && (ch.mat ?? 1) >= .999 ? eio(Math.min(1, xv * 1.6)) : 0;
      if (hx > 0) u.ldHalo.material.opacity *= 1 - hx;
      if (u.ldGlow) { u.ldGlow.visible = hx > .01; u.ldGlow.material.opacity = .7 * hx * Math.min(1, dk * 2);
        const want = hx > .01 ? u.ldPlain : null; if (u.ldCore.material.map !== want) { u.ldCore.material.map = want; u.ldCore.material.needsUpdate = true; } }
    } }
  const al = Math.max(0, Math.min(1, ch.alarm ?? 0)), alT = Number(x?.t ?? 0);
  const xr = Math.max(0, Math.min(1, ch.xray ?? 0)), xOn = xr > .002 && (ch.mat ?? 1) >= .999;
  reink(u.page, { ...pageState(p, ch), alarm: Math.round(al * (.6 + .4 * Math.cos(alT * Math.PI * 2 / 1.4)) * 20) / 20, card: xOn ? Math.max(1, Math.round(xr * 1000)) : 0 });
  // (review 460) lifted high (lying on the tower), the phone casts no shadow: from up there it fell far off on the paper
  // as a separate dark slab that took the frame from the tower
  { g.updateWorldMatrix(true, false); const wy = new THREE.Vector3().setFromMatrixPosition(g.matrixWorld).y, lifted = wy > 40;
    if (lifted || u.wasLifted) { g.traverse(o => { if (!o.isMesh) return; if (lifted) { if (o.userData.liftCast === undefined) o.userData.liftCast = o.castShadow; o.castShadow = false; } else if (o.userData.liftCast !== undefined) { o.castShadow = o.userData.liftCast; o.userData.liftCast = undefined; } }); u.wasLifted = lifted; } }
  // (creator, 2026-11-20) mat 0 → 1: the music-only open, the phone materialising out of empty paper
  __phoneMat(g, u, ch.mat ?? 1);
  __phoneXray(g, u, ch.xray ?? 0, p, ch);
}
