// A motherboard at real size (ATX, 305 × 244 mm), the processor socket at the origin (the processor is its own node:
// a cpu at .375 sitting in the socket, 45 mm square). To the socket's right four DIMM slots run along z with two DDR5
// sticks standing in slots 2 and 4 (113 and 131 mm from the core: past the 9 cm light travels in one step, a hand away); above and left of it the VRM: chokes under two
// brushed heatsinks, polymer capacitors; below it a steel-armoured PCIe slot and the M.2 socket (the SSD its own node,
// an m2-ssd at .667, 118 mm from the core); the chipset heatsink, the 24- and 8-pin power connectors, mounting holes,
// small chips and passives. Channels: pale (all of it), fade (all but the socket: what lies outside one step's reach).
const X0 = -125, X1 = 180, Z0 = -100, Z1 = 144, T = 1.6;
const DIMM_X = [104, 113, 122, 131], DIMM_IN = [1, 3], SLOT_L = 141, DIMM_W = 133.35, DIMM_H = 31.25, DIMM_T = 1.2, SLOT_H = 7.5;

/** One DDR5 stick standing in its slot, its length along z, its chips facing ±x. */
function stick(seed) {
  const lying = new THREE.Group();
  lying.add(at(pcb(DIMM_W, DIMM_H, { t: DIMM_T, col: P.board, seed, ink: 'rgba(170,195,255,.2)', ppu: 8 }), 0, -DIMM_T / 2, 0));
  for (let i = 0; i < 8; i++) {
    const x = (i < 4 ? -60.5 + i * 13.2 : 21 + (i - 4) * 13.2) + 6;
    lying.add(at(chip(10.4, 11.6, 1.0, { mark: ['D5', '16Gb'], ppu: 10 }), x, DIMM_T / 2, -4.5));
    const c = at(chip(10.4, 11.6, 1.0, { mark: false }), x, -DIMM_T / 2, -4.5); c.rotation.x = Math.PI; lying.add(c);
  }
  lying.add(at(chip(6, 6, .9, { mark: false }), 0, DIMM_T / 2, -6));
  lying.add(passives(20, -62, 4, 62, 7, seed + 3, DIMM_T / 2, .9));
  const pins = [];
  for (let i = 0; i < 144; i++) { const x = -64 + i * (128 / 143); if (Math.abs(x - 2.6) < 1) continue; pins.push([x, DIMM_T / 2, DIMM_H / 2 - 2.4, .55, .05, 4.2]); }
  lying.add(named(boxes(pins, GOLD()), 'contacts'));
  lying.rotation.x = Math.PI / 2;
  const s = new THREE.Group(); lying.position.y = DIMM_H / 2; s.add(lying);
  s.rotation.y = Math.PI / 2;   // its length along z
  return s;
}

/** A brushed aluminium heatsink w × d, h high, its fins cut across x (or z). */
function heatsink(w, d, h, finsAlongX) {
  const g = new THREE.Group(), alu = metal('#c3c7cc', .38), dark = mat('#2a2d32', { rough: .6 });
  g.add(rbox(w, h * .45, d, alu, { r: 1.2 }));
  const fins = [], n = Math.floor((finsAlongX ? d : w) / 3.2);
  for (let i = 0; i < n; i++) {
    const u = -((finsAlongX ? d : w) / 2) + 1.6 + i * 3.2;
    fins.push(finsAlongX ? [0, h * .45, u, w - 2, h * .55, 1.6] : [u, h * .45, 0, 1.6, h * .55, d - 2]);
  }
  g.add(boxes(fins, alu));
  g.add(at(rbox(w * .96, .6, d * .96, dark, { r: .3 }), 0, -.3, 0));   // the thermal pad's edge under it
  return g;
}

function build(p) {
  const o = new THREE.Group(), all = named(new THREE.Group(), 'motherboard'), socket = named(new THREE.Group(), 'socket'), rest = named(new THREE.Group(), 'board-rest');
  o.add(all); all.add(socket, rest);
  o.userData.k = { socket, rest };
  const cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2;
  rest.add(at(named(pcb(X1 - X0, Z1 - Z0, { col: P.char, seed: 41, ink: 'rgba(255,255,255,.07)', ppu: 4, r: 2 }), 'board'), cx, 0, cz));
  // the board's own markings: a model line and the outline of each zone, faint white silkscreen
  rest.add(at(print(X1 - X0 - 6, Z1 - Z0 - 6, (x, W, D) => {
    x.strokeStyle = 'rgba(240,236,226,.18)'; x.lineWidth = .35;
    const R = (a, b, c, d) => { x.strokeRect(a - X0 - 3, b - Z0 - 3, c, d); };
    R(-30, -38, 60, 76); R(98, -74, 40, 148); R(-122, 74, 96, 16); R(-46, 108, 96, 22);
    x.fillStyle = 'rgba(240,236,226,.32)';
    drawText(x, 'MEMORY · DDR5', 103 - X0, -80 - Z0, 3.4, 'bold', { track: .5 });
    drawText(x, 'PCIE 5.0 x16', -120 - X0, 70 - Z0, 3.4, 'bold', { track: .5 });
    drawText(x, 'M.2_1', -44 - X0, 104 - Z0, 3.4, 'bold', { track: .5 });
    drawText(x, 'CPU', -26 - X0, -42 - Z0, 3.4, 'bold', { track: .5 });
  }, { ppu: 5, y: T + .03, rough: .5 }), cx, undefined, cz));

  // ── the socket: the steel load plate round the processor, its lever, the socket body under it ──
  socket.add(at(rbox(58, 3.2, 72, mat('#1b1d21', { rough: .7 }), { r: .8 }), 0, T, 0));
  const steel = metal('#a7adb4', .3);
  for (const [x, z, w, d] of [[0, -27, 54, 5], [0, 27, 54, 5], [-25.5, 0, 3, 50], [25.5, 0, 3, 50]]) socket.add(at(rbox(w, 1.4, d, steel, { r: .4 }), x, T + 3.2, z));
  socket.add(at(rbox(6, 1.2, 8, steel, { r: .6 }), 0, T + 3.2, -33));
  const lever = new THREE.Mesh(new THREE.CylinderGeometry(.9, .9, 74, 12), steel); lever.rotation.x = Math.PI / 2; lever.position.set(33, T + 3.4, -2); lever.castShadow = true; socket.add(lever);
  socket.add(at(rbox(3.6, 2.4, 3.6, steel, { r: .8 }), 33, T + 2.4, 34));

  // ── the VRM: chokes in an L round the socket, under heatsinks; polymer capacitors beside them ──
  const chokes = [];
  for (let i = 0; i < 9; i++) chokes.push([-36 + i * 9.4, T, -52, 8, 6.5, 8]);
  for (let i = 0; i < 7; i++) chokes.push([-50, T, -40 + i * 9.4, 8, 6.5, 8]);
  rest.add(named(boxes(chokes, mat('#3b3f45', { rough: .45, env: .7 })), 'chokes'));
  rest.add(named(at(heatsink(96, 20, 15, false), 1, T + 7, -63), 'vrm-heatsink-top'));
  rest.add(named(at(heatsink(20, 86, 15, true), -63, T + 7, -10), 'vrm-heatsink-left'));
  const capTop = metal('#d0d3d7', .35), capBody = mat('#2a2c30', { rough: .45 });
  for (const [x, z] of [[-40, -40], [-40, 36], [-28, 44], [-16, 44], [40, -44], [40, 44], [-90, -78], [-80, -78], [150, -20], [150, -8], [-60, 60], [150, 60]]) {
    rest.add(at(cyl(3.8, 8.5, capBody, { seg: 24 }), x, T, z));
    rest.add(at(cyl(3.6, .6, capTop, { seg: 24 }), x, T + 8.5, z));
  }

  // ── memory: four slots, two sticks ──
  DIMM_X.forEach((x, k) => {
    const slot = named(new THREE.Group(), `dimm-slot-${k + 1}`); slot.position.x = x; rest.add(slot);
    slot.add(at(rbox(6.4, SLOT_H, SLOT_L, mat(k % 2 ? '#2b2e33' : '#1b1d21', { rough: .7 }), { r: .6 }), 0, T, 0));
    slot.add(at(rbox(1.4, .4, SLOT_L - 7, mat('#0c0d0f', { rough: .9 }), { r: .1 }), 0, T + SLOT_H - .3, 0));
    for (const sz of [-1, 1]) { const latch = at(rbox(6.8, 12, 4.2, mat(P.white, { rough: .5 }), { r: .9 }), 0, T, sz * 70.8); latch.rotation.x = sz * .07; slot.add(latch); }
    if (DIMM_IN.includes(k)) { const st = named(stick(31 + k * 5), `stick-${k + 1}`); st.position.y = T + SLOT_H - 3.4; slot.add(st); }
  });

  // ── expansion: the armoured PCIe x16 slot, the M.2 socket and its standoff ──
  const pcie = named(new THREE.Group(), 'pcie'); pcie.position.set(-76, 0, 82); rest.add(pcie);
  pcie.add(at(rbox(90, 11, 7.6, mat('#1b1d21', { rough: .65 }), { r: .6 }), 0, T, 0));
  for (const sz of [-1, 1]) pcie.add(at(rbox(91.5, 11.6, .6, metal('#b9bec4', .28), { r: .25 }), 0, T - .1, sz * 4.1));   // its steel armour
  pcie.add(at(rbox(88, .4, 1.6, mat('#0a0a0b', { rough: .9 }), { r: .1 }), 0, T + 11.2, 0));
  pcie.add(at(rbox(4.4, 9, 9.6, mat(P.white, { rough: .5 }), { r: .8 }), 49, T, 0));
  rest.add(named(at(rbox(6, 4.6, 22, mat('#1b1d21', { rough: .65 }), { r: .5 }), 46, T, 118), 'm2-socket'));
  rest.add(named(at(cyl(2.4, 3.4, metal('#c9a64e', .3), { seg: 16 }), -40, T, 118), 'm2-standoff'));

  // ── the chipset under its heatsink, power connectors, a few chips, mounting holes ──
  const cs = named(new THREE.Group(), 'chipset'); cs.position.set(108, T, 104); rest.add(cs);
  cs.add(rbox(40, 9, 40, metal('#c3c7cc', .36), { r: 2 }));
  cs.add(at(print(30, 30, (x, w, d) => { x.strokeStyle = 'rgba(40,44,50,.45)'; x.lineWidth = .5; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(3, 4 + i * 4.6); x.lineTo(w - 3, 4 + i * 4.6); x.stroke(); } }, { ppu: 10, y: 9.03, rough: .35 }), 0, undefined, 0));
  const conn = mat('#1d1f23', { rough: .6 });
  rest.add(named(at(rbox(14, 12, 52, conn, { r: .8 }), 168, T, 30), 'power-24'));
  rest.add(named(at(print(10, 48, (x, w, d) => { x.fillStyle = '#0a0a0b'; for (let r = 0; r < 12; r++) for (let c = 0; c < 2; c++) x.fillRect(1.6 + c * 4, 1.4 + r * 3.9, 2.6, 2.6); }, { ppu: 12, y: T + 12.03 }), 168, undefined, 30), 'power-24-pins'));
  rest.add(named(at(rbox(18, 12, 9, conn, { r: .8 }), -104, T, -88), 'power-8'));
  rest.add(at(chip(14, 14, 1.6, { mark: ['SIO'], ppu: 12 }), 90, T, 60));
  rest.add(at(chip(9, 9, 1.4, { mark: false }), -100, T, 30));
  rest.add(at(chip(6, 6, 1.2, { mark: false }), 152, T, -60));
  rest.add(named(passives(160, X0 + 8, Z0 + 8, X1 - 8, Z1 - 8, 52, T, 1.2), 'board-parts'));
  const holes = [];
  for (const [x, z] of [[X0 + 6, Z0 + 6], [X0 + 6, Z1 - 6], [X1 - 6, Z0 + 6], [X1 - 6, Z1 - 6], [X0 + 6, 40], [120, Z0 + 6]]) holes.push([x, T, z]);
  holes.forEach(([x, y, z]) => rest.add(at(new THREE.Mesh(new THREE.TorusGeometry(3.2, .7, 8, 24).rotateX(Math.PI / 2), metal('#c9ccd0', .35)), x, y + .3, z)));
  return o;
}

function update(o, p, ch) {
  const { socket, rest } = o.userData.k, pale = ch.pale || 0, fade = ch.fade || 0;
  paleTo(socket, pale);
  paleTo(rest, Math.max(pale, fade));
}
