// The motherboard of chapter 1 (review 1, 2026-11-17: "change perspective, and make animation it inserted into
// motherboard"): a black board as a PC builder sees it: the processor under its cover in its socket, finned heat sinks,
// four memory slots with latches, a graphics slot, capacitors and small parts, faint silkscreen; the kit's two sticks
// (the look's RAM.stick, black as the kit) hang above slots 2 and 4 and press down into them. Channels: seat (0: the
// sticks hang above their slots → 1: pressed home), latch (the latches swing shut, 0 → 1).
const SLOTZ = [26, 38, 56, 68], SLOTX = 18, SLOTL = 142, SEAT = 19.7, HANG = 74;
function build(p) {
  const o = new THREE.Group(), g = DS.named(new THREE.Group(), 'mobo'); o.add(g);
  const W = 300, D = 240, T = 1.6;
  const pcb = DS.named(DS.pcb(W, T, D, { role: 'boardBlack', r: 3, holes: [[-140, -110, 1.9], [140, -110, 1.9], [-140, 110, 1.9], [140, 110, 1.9], [10, -110, 1.9], [10, 110, 1.9]] }), 'mobo-board'); g.add(pcb);
  // (review 3) the traces' relief softened: at small size the coarse normal map read as crumpled noise, not matte PCB
  pcb.traverse(m => { if (m.isMesh && m.material) for (const x of [].concat(m.material)) { if (x.normalScale) x.normalScale.multiplyScalar(.2); if (x.bumpScale) x.bumpScale *= .2; } });
  const dark = '#232427', mid = '#3b3d42', light = '#c9ccd1';
  // the processor: a socket frame, its retention plate, the silver lid, the lever
  const sock = DS.box(54, 3.2, 54, '#2b2c30', { bevel: .4 }); sock.position.set(-58, T, -48); g.add(sock);
  const plate = DS.box(60, 1, 60, '#6a6d73', { bevel: .3 }); plate.position.set(-58, T + 3.2, -48); g.add(plate);
  // (review 3) a matte grey lid: the polished 'alu' caught the light and blew out to white as the board moved
  const lid = DS.rbox(38, 3.6, 38, '#9fa2a8', { r: 3 }); lid.position.set(-58, T + 4.2, -48); g.add(DS.named(lid, 'cpu-lid'));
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
  const pcie = DS.box(90, 9, 6.6, dark, { bevel: .5 }); pcie.position.set(-58, T, 112); // (review 7) moved toward the board's edge with the M.2 cover, so the kit's ring keeps a strip of board below it g.add(pcie);
  const chip = DS.box(36, 9, 36, '#3a3d42', { bevel: 1.2 }); chip.position.set(110, T, 100); // (review 4) clear of the kit's ring g.add(chip);
  const m2 = DS.box(80, 4, 12, '#45484e', { bevel: .6 }); m2.position.set(-40, T, 97); g.add(m2);
  const atx = DS.box(9, 13, 54, '#1c1d20', { bevel: .4 }); atx.position.set(140, T, 36); g.add(atx);
  for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) { const pin = DS.box(3, .4, 3, '#0a0a0b', { bevel: .05 }); pin.position.set(138.5 + j * 3.4, T + 13, 14 + i * 3.8); g.add(pin); }
  // small parts where nothing big stands
  const free = (x, z) => !(Math.abs(x + 58) < 40 && Math.abs(z + 48) < 40) && !(z > 18 && z < 76 && Math.abs(x - SLOTX) < 80) && !(z < -78) && !(z > -24 && z < 6 && x > 0 && x < 80) && !(z > 74 && z < 120 && x > 86);
  const parts = DS.parts(W - 30, D - 30, 1.6, 7, free, 140); parts.position.y = T; g.add(parts);
  // the silkscreen: thin pale outlines and names
  const silk = DS.print(W - 8, D - 8, (c, w, h) => {
    const X = (x) => x + w / 2, Z = (z) => z + h / 2;
    c.strokeStyle = 'rgba(220,224,230,.28)'; c.lineWidth = .5;
    c.strokeRect(X(-88), Z(-78), 60, 60);
    // (review 4) the slot, PCIE and CPU names taken away: too small to read, nothing the story needs
  }, { ppu: 8, y: T + .03 });
  g.add(silk);
  // the kit's two sticks, standing on edge (fingers down, chips toward +z), over slots 2 and 4
  const sticks = [1, 3].map((si, j) => {
    const st = new THREE.Group(), s = DS.named(RAM.stick(31 + j * 5, 'boardBlack'), `stick-${j + 1}`);
    s.rotation.x = Math.PI / 2; st.add(s); st.position.set(SLOTX, SEAT + HANG, SLOTZ[si] - .6); g.add(st);
    return st;
  });
  // the kit marked (review: keep the price tied to the kit): its sticks' own materials, to tint them with a highlighter
  // glow (channel glow), and a small chalk caption "32 GB KIT" written on the board just behind them (channel mark)
  // (review 3) the sticks keep their one black material: the highlight is a soft red marker outline round the kit on the board (review 4: a closed chalk ring, below)
  // (review 4) one closed, even chalk outline round the kit (the colour of its caption: "this kit, the same"), its weight
  // the tag's underline (2.4 mm × the board's 2.3 ≈ 5.5); drawn over the slots and latches so nothing cuts it
  // (review 6) a ring round the kit, not a line through it: seen from the camera the sticks, the rear slot wall and the
  // latch tops lean toward the frame top, so the far run lies well behind them (RING: x0, x1, z0, z1 of the stroke, mm)
  const RING = [-68, 104, -1, 81];
  const ring = DS.print(RING[1] - RING[0] + 8, RING[3] - RING[2] + 8, (c, w, h) => { COL.inkStroke(c, COL.rrect(4, 4, w - 8, h - 8, 10), { col: COL.chalk, w: 2.4, alpha: .95 }); }, { ppu: 8, y: T + .1 });
  ring.position.set((RING[0] + RING[1]) / 2, T + .1, (RING[2] + RING[3]) / 2); ring.material.opacity = 0; ring.material.depthTest = false; ring.renderOrder = 6; g.add(DS.named(ring, 'kit-ring'));
  const tint = [ring];
  const cap = String(p.caption ?? '32 GB KIT'), cpx = Number(p.capPx) || 9;
  const mark = DS.print(100, 22, (c, w, h, s) => { const k = s?.k ?? 0; if (k <= 0) return; // (review 3) a plain capital face: in Caveat at this size the T of KIT read as a 7
    // (review 5) written a whole letter at a time, never a half letter: the caption grows by characters, not by a wipe
    const n = Math.round(k * cap.length); if (n <= 0) return; DS.text(c, cap.slice(0, n), 4, cpx + 4, cpx, { face: 'strong', col: COL.chalk }); }, { ppu: 10, y: T + .08, state: { k: 0 } });
  mark.position.x = 58; mark.position.z = Number(p.capZ ?? -12); mark.renderOrder = 3; // (review 4) above the slots, right of the CPU
  g.add(DS.named(mark, 'kit-caption'));
  o.userData.k = { sticks, latches, tint, mark };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, s = DS.clamp01(ch.seat ?? 0), E = s * s * (3 - 2 * s), L = DS.clamp01(ch.latch ?? 0);
  k.sticks.forEach((st, j) => { st.position.y = SEAT + (1 - E) * HANG + (j ? 0 : (1 - E) * 10); });
  for (const q of k.latches) q.piv.rotation.z = -q.s * (1 - L) * .62;
  const G = DS.clamp01(ch.glow ?? 0);
  for (const m of k.tint) { m.material.opacity = G * G * (3 - 2 * G); m.visible = G > .002; }
  DS.reprint(k.mark, { k: Math.round(DS.clamp01(ch.mark ?? 0) * 18) / 18 });
}
