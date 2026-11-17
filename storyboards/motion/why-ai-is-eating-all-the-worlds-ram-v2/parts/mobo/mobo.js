// The motherboard of chapter 1 (review 1, 2026-11-17: "change perspective, and make animation it inserted into
// motherboard"): a black board as a PC builder sees it: the processor under its cover in its socket, finned heat sinks,
// four memory slots with latches, a graphics slot, capacitors and small parts, faint silkscreen; the kit's two sticks
// (the look's RAM.stick, black as the kit) hang above slots 2 and 4 and press down into them. Channels: seat (0: the
// sticks hang above their slots → 1: pressed home), latch (the latches swing shut, 0 → 1).
const SLOTZ = [26, 38, 56, 68], SLOTX = 18, SLOTL = 142, SEAT = 19.7, HANG = 74;
function build(p) {
  const o = new THREE.Group(), g = DS.named(new THREE.Group(), 'mobo'); o.add(g);
  const W = 300, D = 240, T = 1.6;
  g.add(DS.named(DS.pcb(W, T, D, { role: 'boardBlack', r: 3, holes: [[-140, -110, 1.9], [140, -110, 1.9], [-140, 110, 1.9], [140, 110, 1.9], [10, -110, 1.9], [10, 110, 1.9]] }), 'mobo-board'));
  const dark = '#232427', mid = '#3b3d42', light = '#c9ccd1';
  // the processor: a socket frame, its retention plate, the silver lid, the lever
  const sock = DS.box(54, 3.2, 54, '#2b2c30', { bevel: .4 }); sock.position.set(-58, T, -48); g.add(sock);
  const plate = DS.box(60, 1, 60, '#6a6d73', { bevel: .3 }); plate.position.set(-58, T + 3.2, -48); g.add(plate);
  const lid = DS.rbox(38, 3.6, 38, 'alu', { r: 3 }); lid.position.set(-58, T + 4.2, -48); g.add(DS.named(lid, 'cpu-lid'));
  const lever = DS.cyl(.9, 50, '#8d9096', { seg: 10 }); lever.rotation.x = Math.PI / 2; lever.position.set(-24, T + 2.5, -73); g.add(lever);
  // finned heat sinks over the power stages, above and left of the socket
  const fins = (x, z, w, d, along) => {
    const base = DS.box(w, 6, d, '#4c4f55', { bevel: .5 }); base.position.set(x, T, z); g.add(base);
    const n = Math.round((along ? w : d) / 4.2);
    for (let i = 0; i < n; i++) { const f = DS.box(along ? 1.6 : w - 2, 12, along ? d - 2 : 1.6, '#5a5d63', { bevel: .2 }); f.position.set(along ? x - w / 2 + 2.1 + i * 4.2 : x, T + 6, along ? z : z - d / 2 + 2.1 + i * 4.2); g.add(f); }
  };
  fins(-48, -104, 112, 18, true); fins(-122, -36, 18, 96, false);
  // capacitors round the socket and small chokes
  for (let i = 0; i < 9; i++) { const cx = -104 + i * 11, c = DS.cyl(3.4, 8.5, '#2c2d31', { seg: 18 }); c.position.set(cx, T, -86); g.add(c); const top = DS.cyl(3.1, .5, '#a9adb3', { seg: 18 }); top.position.set(cx, T + 8.5, -86); g.add(top); }
  for (let i = 0; i < 6; i++) { const k = DS.box(7, 6, 7, '#55585e', { bevel: .6 }); k.position.set(-100, T, -66 + i * 11); g.add(k); }
  // the memory slots: black and dark grey in pairs, each with a latch at both ends
  const latches = [];
  SLOTZ.forEach((z, i) => {
    const body = DS.box(SLOTL, 8.6, 6.4, i % 2 ? mid : dark, { bevel: .5 }); body.position.set(SLOTX, T, z); g.add(DS.named(body, `slot-${i + 1}`));
    const gap = DS.box(SLOTL - 6, .4, 1.8, '#0b0b0c', { bevel: .05 }); gap.position.set(SLOTX, T + 8.62, z); g.add(gap);
    for (const s of [-1, 1]) {
      const piv = new THREE.Group(); piv.position.set(SLOTX + s * (SLOTL / 2 + .5), T + 1, z); g.add(piv);
      const l = DS.box(4.6, 12, 6.6, light, { bevel: .5 }); l.position.set(s * 2.6, 0, 0); piv.add(l);
      latches.push({ piv, s });
    }
  });
  // the graphics slot, the chipset's cooler, the power connector, an M.2 cover
  const pcie = DS.box(90, 9, 6.6, dark, { bevel: .5 }); pcie.position.set(-58, T, 104); g.add(pcie);
  const chip = DS.box(52, 9, 52, '#3a3d42', { bevel: 1.2 }); chip.position.set(98, T, 92); g.add(chip);
  const m2 = DS.box(80, 4, 24, '#45484e', { bevel: .6 }); m2.position.set(-40, T, 78); g.add(m2);
  const atx = DS.box(9, 13, 54, '#1c1d20', { bevel: .4 }); atx.position.set(140, T, 36); g.add(atx);
  for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) { const pin = DS.box(3, .4, 3, '#0a0a0b', { bevel: .05 }); pin.position.set(138.5 + j * 3.4, T + 13, 14 + i * 3.8); g.add(pin); }
  // small parts where nothing big stands
  const free = (x, z) => !(Math.abs(x + 58) < 40 && Math.abs(z + 48) < 40) && !(z > 18 && z < 76 && Math.abs(x - SLOTX) < 80) && !(z < -78);
  const parts = DS.parts(W - 30, D - 30, 1.6, 7, free, 140); parts.position.y = T; g.add(parts);
  // the silkscreen: thin pale outlines and names
  const silk = DS.print(W - 8, D - 8, (c, w, h) => {
    const X = (x) => x + w / 2, Z = (z) => z + h / 2;
    c.strokeStyle = 'rgba(220,224,230,.28)'; c.lineWidth = .5;
    c.strokeRect(X(-88), Z(-78), 60, 60);
    SLOTZ.forEach((z, i) => DS.text(c, ['DDR5_A1', 'DDR5_A2', 'DDR5_B1', 'DDR5_B2'][i], X(SLOTX + SLOTL / 2 + 8), Z(z + 1.6), 3.4, { face: 'code', col: 'rgba(220,224,230,.5)' }));
    DS.text(c, 'PCIE_1', X(-10), Z(112), 3.6, { face: 'code', col: 'rgba(220,224,230,.5)' });
    DS.text(c, 'CPU', X(-58), Z(-14), 4, { face: 'code', col: 'rgba(220,224,230,.5)', align: 'center' });
  }, { ppu: 8, y: T + .03 });
  g.add(silk);
  // the kit's two sticks, standing on edge (fingers down, chips toward +z), over slots 2 and 4
  const sticks = [1, 3].map((si, j) => {
    const st = new THREE.Group(), s = DS.named(RAM.stick(31 + j * 5, 'boardBlack'), `stick-${j + 1}`);
    s.rotation.x = Math.PI / 2; st.add(s); st.position.set(SLOTX, SEAT + HANG, SLOTZ[si] - .6); g.add(st);
    return st;
  });
  o.userData.k = { sticks, latches };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, s = DS.clamp01(ch.seat ?? 0), E = s * s * (3 - 2 * s), L = DS.clamp01(ch.latch ?? 0);
  k.sticks.forEach((st, j) => { st.position.y = SEAT + (1 - E) * HANG + (j ? 0 : (1 - E) * 10); });
  for (const q of k.latches) q.piv.rotation.z = -q.s * (1 - L) * .62;
}
