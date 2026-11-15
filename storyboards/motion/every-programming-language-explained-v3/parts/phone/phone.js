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
  const screw = (x, z, y = 1.15) => { const a = cyl(.9, .6, '#c9ccd1', 14); a.position.set(x, y, z); B.add(a); const t = box(1.1, .05, .22, '#55595f'); t.position.set(x, y + .62, z); B.add(t); const t2 = box(.22, .05, 1.1, '#55595f'); t2.position.set(x, y + .62, z); B.add(t2); };
  // the battery: a dark pouch with rounded corners, a black tape band, a small white label and its flex tab
  const BT = lay.battery;
  const bat = rbox(56, 3.6, 72, '#33363c', { r: 3, side: '#25272c' }); bat.position.set(0, 1.3, 24); BT.add(bat);
  const batT = ink(54, 70, (c, w, d) => {
    c.fillStyle = '#3a3e45'; rr(c, 0, 0, w, d, 3); c.fill();
    c.fillStyle = '#1b1d21'; c.fillRect(0, d * .12, w, 5);
    c.fillStyle = '#e9ebee'; rr(c, w * .18, d * .42, w * .64, d * .2, 1); c.fill();
    c.fillStyle = '#aab0b8'; for (let i = 0; i < 5; i++) c.fillRect(w * .22, d * .45 + i * 2.4, w * (.5 - i * .06), .7);
    c.fillStyle = '#c9ccd1'; c.fillRect(w * .22, d * .58, 6, 2.2);
  }, { ppu: 10 });
  batT.position.set(0, 4.92, 24); BT.add(batT);
  const tab = box(10, .3, 8, '#c9a95e'); tab.position.set(14, 4.95, -14); BT.add(tab);
  const tabC = rbox(6, .9, 3.4, '#1c1e22', { r: .3 }); tabC.position.set(14, 5.2, -17.5); BT.add(tabC);
  // a module: a small board with an RF shield can (stamped rim, perforated lid), parts beside it, coax sockets and their
  // thin black cables running to the frame's antenna bands; no words on it
  const mods = [];
  const module = (x, z, w, d, can, cables) => {
    const m = new THREE.Group(); m.position.set(x, 1.15, z); B.add(m); mods.push(m);
    m.add(rbox(w, .7, d, P.board, { r: .6, side: P.boardSide }));
    const cn = rbox(can[0], 1.7, can[1], '#c9cdd2', { r: .4, side: '#9ca2a9' }); cn.position.set(-w / 2 + can[0] / 2 + 1.2, .7, 0); m.add(cn);
    const lid = ink(can[0] - .6, can[1] - .6, (c, cw, cd) => {
      c.strokeStyle = 'rgba(120,126,134,.9)'; c.lineWidth = .5; rr(c, .5, .5, cw - 1, cd - 1, .6); c.stroke();
      c.fillStyle = 'rgba(80,84,91,.65)'; for (let yy = 2.2; yy < cd - 1.6; yy += 1.9) for (let xx = 2.2 + ((yy / 1.9) % 2) * .95; xx < cw - 1.6; xx += 1.9) { c.beginPath(); c.arc(xx, yy, .36, 0, Math.PI * 2); c.fill(); }
    }, { ppu: 28 });
    lid.position.set(cn.position.x, 2.42, 0); m.add(lid);
    for (const [px, pz, pw, pd] of [[w / 2 - 3, -d / 2 + 2.6, 2.6, 2], [w / 2 - 3, d / 2 - 2.6, 2.6, 2], [w / 2 - 6.4, 0, 2, 1.4]]) { const q = rbox(pw, .7, pd, '#1c1e22', { r: .2 }); q.position.set(px, .7, pz); m.add(q); }
    for (const [cx, cz, tx, tz] of cables) {
      const so = cyl(.9, .9, '#d8b25a', 14); so.position.set(cx, .7, cz); m.add(so);
      const wire = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(cx, 1.7, cz), new THREE.Vector3((cx + tx) / 2, 2.4, (cz + tz) / 2), new THREE.Vector3(tx, 1.2, tz)]), 16, .32, 6), mat('#18191c'));
      m.add(wire);
    }
    return m;
  };
  module(17, -57, 28, 20, [17, 13], [[11.5, -6, 15, -8.5], [11.5, 6, 15, 9]]);   // the 5G modem
  module(19, -33, 22, 13, [12, 9], [[8, 0, 13, -2]]);                           // Wi-Fi and Bluetooth
  // the camera module: a metal bracket holding three sensor blocks, each with a gold flex and its connector; the
  // lenses face out through the back (their rings stand out under the shell)
  const cam = new THREE.Group(); cam.position.set(-20, 1.15, -53); B.add(cam);
  cam.add(rbox(28, 1.2, 28, '#9aa0a8', { r: 3, side: '#7c828b' }));
  for (const [x, z] of [[-6.5, -6.5], [6.5, -6.5], [-6.5, 6.5]]) {
    const blk = rbox(10.5, 3.6, 10.5, '#2b2e33', { r: 1.4, side: '#1d1f23' }); blk.position.set(x, 1.2, z); cam.add(blk);
    const top = ink(10, 10, (c, w, d) => { c.fillStyle = '#34383e'; rr(c, 0, 0, w, d, 1.3); c.fill(); c.strokeStyle = 'rgba(160,166,175,.5)'; c.lineWidth = .3; for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(1.5, i * 1.6 + .5); c.lineTo(w - 1.5, i * 1.6 + .5); c.stroke(); } }, { ppu: 30 });
    top.position.set(x, 4.83, z); cam.add(top);
    const fx = box(3, .25, 6, '#c9a95e'); fx.position.set(x + 4, 4.85, z + 3); cam.add(fx);
    const lens = cyl(5.2, 4, '#26292e', 24); lens.position.set(x, -4, z); cam.add(lens);
    const lr = cyl(5.6, .5, '#a7acb3', 24); lr.position.set(x, -4.3, z); cam.add(lr);
    const gl = cyl(3.6, .3, '#14202f', 24); gl.position.set(x, -4.5, z); cam.add(gl);
  }
  const camFlex = box(4, .25, 18, '#c9a95e'); camFlex.position.set(-7, 1.2, -34); B.add(camFlex);
  // the antenna: thin gold bands inside the frame's top and upper sides (the radio's way out)
  const antMat = mat('#c9a24a'), ant = new THREE.Group(); B.add(ant);
  for (const [x, z, w, d] of [[0, -L / 2 + 3.3, W - 26, .9], [W / 2 - 3.3, -54, .9, 26], [-W / 2 + 3.3, -40, .9, 18]]) { const a2 = new THREE.Mesh(new THREE.BoxGeometry(w, .5, d).translate(0, .25, 0), antMat); a2.position.set(x, 1.15, z); ant.add(a2); }
  // USB-C: a metal port shell with its opening at the bottom wall, on a small flex; the speaker with its mesh and the
  // vibration motor (a metal box with two screws) beside it
  const usb = rbox(9.6, 3.4, 6.4, '#c4c8cd', { r: 1.6, side: '#959aa1' }); usb.position.set(0, 1.4, L / 2 - 5.6); B.add(usb);
  const usbIn = rbox(7.2, .2, 2.4, '#1c1e22', { r: 1 }); usbIn.position.set(0, 4.8, L / 2 - 4.4); B.add(usbIn);
  const usbFlex = box(14, .25, 9, '#c9a95e'); usbFlex.position.set(0, 1.2, L / 2 - 13); B.add(usbFlex);
  const spk = rbox(18, 3, 8, '#26282c', { r: 1.2, side: '#17181b' }); spk.position.set(-20, 1.3, L / 2 - 8); B.add(spk);
  const mesh = ink(16, 6, (c, w, d) => { c.fillStyle = '#3a3d43'; for (let yy = .8; yy < d; yy += 1.1) for (let xx = .8 + ((yy / 1.1) % 2) * .5; xx < w; xx += 1.1) { c.beginPath(); c.arc(xx, yy, .3, 0, Math.PI * 2); c.fill(); } }, { ppu: 30 });
  mesh.position.set(-20, 4.33, L / 2 - 8); B.add(mesh);
  const tap = rbox(16, 3, 7, '#9ea3aa', { r: 1, side: '#7d8288' }); tap.position.set(20, 1.3, L / 2 - 8); B.add(tap);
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
      const mx = sx + Math.sign(tx - sx) * Math.max(0, Math.abs(tx - sx) - Math.abs(tz + o - sz)) * .5;
      const pts = [[sx, sz], [mx, sz], [mx + Math.sign(tx - mx) * Math.abs(tz + o - sz), tz + o], [tx, tz + o]];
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
    const m = rbox(w, 1.1, d, '#1c1e22', { r: .4, side: '#111214' }); m.position.set(x, 1.15, z); brd.add(m);
    const dot = cyl(.55, .05, '#3a3d43', 12); dot.position.set(x - w / 2 + 1.4, 2.26, z - d / 2 + 1.4); brd.add(dot);
    if (!n) return m;
    const legs = new THREE.InstancedMesh(legG, pinMat(), n * 4), o = new THREE.Object3D(); let i = 0;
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
  for (const [x, z, w, d, n] of ICS) { const m = ic(x, z, w, d, n); if (x === 10) m.material = [nandMat, mat('#111214')]; }
  cage(26, 10, -4, 4); cage(10, 18, 26, -58); cage(30, 15, -10, 24);
  const conn = rbox(16, 1.8, 5, '#c4c8cd', { r: .6, side: '#8f949a' }); conn.position.set(18, 1, 34); brd.add(conn);
  const connIn = box(13, .2, 2.2, '#1c1e22'); connIn.position.set(18, 2.81, 34); brd.add(connIn);
  part(2.4, 1.3, 2.4, '#3a3d43', -28, -24); part(3, 1.5, 3, '#3a3d43', 14, -32);
  tall(-29, -30); tall(-23, -30); tall(28, -31);
  hole(-29, 43); hole(29, 43); hole(29, -70);
  // the small parts as the references draw them: capacitors tan with gold ends, resistors black with gold ends
  const ex = (x, z, w, d) => [x - BD.x0 - bw / 2, z - BD.z0 - bd / 2, w, d];
  const notchAvoid = [BD.x0 + (BD.nx - BD.x0) / 2, BD.z0 + (BD.nz - BD.z0) / 2, BD.nx - BD.x0 + 3, BD.nz - BD.z0 + 3];
  const f = field([{ size: [1.1, .6, .6], col: '#c8a477', count: 150 }, { size: [1.1, .45, .6], col: '#202226', count: 90 }, { size: [1.7, .9, .9], col: '#b89263', count: 40 }], bw - 6, bd - 6, 9,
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
  chip.add(rbox(25, .7, 25, '#20262a', { r: .5, side: '#14181b' }));
  const padG = new THREE.CylinderGeometry(.36, .36, .16, 10); padG.translate(0, .08, 0);
  const PITCH = 1.3, NG = 17, pads = [], inDie = (i, k) => Math.abs(i - (NG - 1) / 2) < 4.9 && Math.abs(k - (NG - 1) / 2) < 3.8;
  for (let i = 0; i < NG; i++) for (let k = 0; k < NG; k++) if (!inDie(i, k)) pads.push([(i - (NG - 1) / 2) * PITCH, (k - (NG - 1) / 2) * PITCH]);
  const padM = new THREE.InstancedMesh(padG, pinMat(), pads.length), po = new THREE.Object3D();
  pads.forEach(([x, z], i) => { po.position.set(x, .7, z); po.updateMatrix(); padM.setMatrixAt(i, po.matrix); });
  chip.add(padM);
  // the die: 11 × 8, the silicon part's own proportions (a take stands that part in its place for the zoom)
  const die = rbox(11, .55, 8, '#1e2124', { r: .2, side: '#16181b' }); die.position.y = .7; chip.add(die);
  const dieTop = ink(10.8, 7.8, (c, w, d) => {
    // the silicon part's floor plan at the die's size (220 × 160 → w × d): so the swap to the part is never seen
    const k = w / 220, X = (x) => (x + 110) * k, Z = (z) => (z + 80) * k;
    c.fillStyle = '#1d2023'; c.fillRect(0, 0, w, d);
    c.fillStyle = '#5d5a52'; for (let x = .3; x < w - .2; x += .21) { c.fillRect(x, .1, .11, .11); c.fillRect(x, d - .21, .11, .11); }
    c.fillStyle = '#26292d'; for (const [x, z, bw, bd] of [[-74, 37, 64, 70], [-4, 37, 64, 70], [52, 23, 32, 33], [88, 23, 32, 33], [52, 59, 32, 33], [88, 59, 32, 33], [74, -44, 64, 64]]) c.fillRect(X(x - bw / 2), Z(z - bd / 2), bw * k, bd * k);
    c.fillStyle = '#2a2e32'; c.fillRect(X(-106), Z(-7), 212 * k, 9 * k);
    c.fillStyle = '#2b2f34'; for (let i = 0; i < 36; i++) for (let j = 0; j < 16; j++) c.fillRect(X(-104 + i * 3.83), Z(-74 + j * 3.75), 2.6 * k, 2.6 * k);
  }, { ppu: 60 });
  dieTop.position.y = .57; die.add(dieTop);
  const memMat = new THREE.MeshStandardMaterial({ color: new THREE.Color('#1b1d21'), flatShading: true, roughness: .55, metalness: .1 });
  const mem = new THREE.Group(); mem.position.y = 1.5; chip.add(mem);
  const memBody = rbox(22, 1.5, 22, '#1b1d21', { r: .6, side: '#101114' }); memBody.material = [memMat, mat('#101114')]; memBody.position.y = .3; mem.add(memBody);
  const pin1 = cyl(.8, .05, '#34373d', 14); pin1.position.set(-8.6, 1.82, -8.6); mem.add(pin1);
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
  const waveGeos = Array.from({ length: 40 }, (_, i) => { const r = 6 + i * 104 / 39, t = new THREE.TorusGeometry(r, .55, 6, 48, Math.PI * .55); t.rotateZ(-Math.PI * .275); t.rotateX(Math.PI / 2); return t; });
  const waves = [0, 1, 2].map(() => { const m = new THREE.Mesh(waveGeos[0], new THREE.MeshBasicMaterial({ color: new THREE.Color(P.signal), transparent: true, fog: false, depthWrite: false })); m.position.set(17, 3.2, -57); m.visible = false; m.castShadow = false; m.userData.flat = true; B.add(m); return m; });
  // ── the display: the panel and its cover in one, drawing this video's page ──
  const D = lay.display;
  const disp = rbox(W - 5, 1, L - 5, P.screenSide, { r: R - 2, side: P.screenSide }); disp.position.y = BASE.display; D.add(disp);
  // the page lies just above the bezel's top, overlapping its inner edge a hair: no sliver of the bezel's inner wall shows
  const page = ink(W - 6, L - 6, (c, w, d, s) => { if (s.dead >= 1) __phoneDead(c, w, d, 1, s); else { if (s.scroll > 0) __phoneFeed(c, w, d, s); else videoPage(c, w, d, __phonePage(s)); if (s.dead > 0) __phoneDead(c, w, d, s.dead, s); } }, { ppu: 14, lit: false, state: pageState(p, {}) });
  page.position.y = BASE.display + 1.03; D.add(page);
  // the bezel fills out to the frame's inner wall (W - 4): no gap between them to see down into
  const rim = plateRing(W - 4, L - 4, R - 2, 1.8, 1.55, P.bezel); rim.position.y = BASE.display + .05;   // a clear step over the screen: one even ink line, never a broken one D.add(rim);
  const flex = rbox(14, .3, 12, '#c9a95e', { r: .8, side: '#9e8445' }); flex.position.set(-12, BASE.display - .3, L / 2 - 14); D.add(flex);
  g.userData = { wrap, stand, lay, nandMat, chip, mem, die, memMat, cols, colPads, po, page, antMat, ant, mods, pulses, balls, bpulses, waves, waveGeos };
  return g;
}
function pageState(p, ch) {
  return { title: p.title || '', channel: p.channel || '', count: Math.round(ch.count ?? 41), liked: (ch.liked ?? 0) > .5 ? 1 : 0, tone: (ch.tone ?? 0) > 1.5 ? 'right' : (ch.tone ?? 0) > .5 ? 'wrong' : '', next: Math.round((ch.next ?? 0) * 10) / 10, ripple: Math.round(Math.max(0, Math.min(1, ch.ripple ?? 0)) * 20) / 20,
    other: (ch.other ?? 0) > .5 ? 1 : 0, dead: Math.round(Math.max(0, Math.min(1, ch.dead ?? 0)) * 25) / 25, scroll: Math.round(Math.max(0, ch.scroll ?? 0) * 240) / 240 };
}
// (chapter 5, scene 22) scroll ≥ 0: the feed scrolling up, a screenful per unit: this page, then the next video's page
// below it, and so on (the like's page and another in turn)
function __phoneFeed(c, w, d, s) {
  const k = Math.floor(s.scroll), off = (s.scroll - k) * d;
  c.save(); c.beginPath(); c.rect(0, 0, w, d); c.clip();
  for (let i = 0; i < 2; i++) { c.save(); c.translate(0, i * d - off); videoPage(c, w, d, __phonePage({ ...s, other: (k + i) % 2 ? 1 : s.other })); c.restore(); }
  c.restore();
}
// other: the like landed on a different video (its title, the count red), as the inset drew it (scene 6, comment 287)
function __phonePage(s) { return s.other ? { ...s, title: 'Ten Cats Who Learned', title2: 'To Use a Toaster', tone: 'wrong' } : s; }
// dead 0 → 1, the phone crashing (comment 287: "make crash look more aesthetic"): to .45 the frozen page tears, bands of it
// sliding sideways with a red and a cyan fringe; to .75 the picture folds into one bright line across the middle and goes
// out; then black glass with its faint sheen, and a thin red alert ring with its "!" fading in at the middle.
function __phoneDead(c, w, h, k, s) {
  const ppu = Math.abs(c.getTransform().a) || 14, r = .12 * w;
  const shot = () => { const o = document.createElement('canvas'); o.width = Math.ceil(w * ppu); o.height = Math.ceil(h * ppu); const oc = o.getContext('2d'); oc.scale(ppu, ppu); videoPage(oc, w, h, __phonePage(s)); return o; };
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
    m.material.opacity = Math.min(1, k * 6) * (1 - k);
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
  reink(u.page, pageState(p, ch));
}
