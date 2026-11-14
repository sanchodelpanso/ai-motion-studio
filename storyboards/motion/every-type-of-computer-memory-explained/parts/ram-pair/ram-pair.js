// Two RAM sticks standing in their slots on a piece of motherboard (160 × 76 mm): DDR5 DIMMs (133 × 31 mm, cobalt
// boards, eight black memory chips a side with the power chip between them, a row of tiny resistors), each pushed into a
// black slot with white latches at its ends. Parts named for the Blender round trip; pale turns it to an unlit model.
const BW = 160, BD = 76, DIMM_W = 133.35, DIMM_H = 31.25, DIMM_T = 1.2, SLOT_H = 7.5, SLOTS = [-12, 12];

/** One stick, built lying (chips up, contacts toward +z) and stood up so its chips face +z (and -z behind). */
function stick(seed) {
  const lying = new THREE.Group();
  lying.add(at(pcb(DIMM_W, DIMM_H, { t: DIMM_T, col: P.board, seed, ink: 'rgba(170,195,255,.2)', ppu: 8 }), 0, -DIMM_T / 2, 0));
  // the back's own traces
  const back = print(DIMM_W - 1.5, DIMM_H - 1.5, (x, W, D) => traces(x, W, D, seed + 7, 'rgba(170,195,255,.2)'), { ppu: 8, rough: .3 });
  back.rotation.x = Math.PI / 2; back.position.y = -DIMM_T / 2 - .015; lying.add(back);
  const chipsUp = named(new THREE.Group(), 'chips'), chipsDown = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    const x = (i < 4 ? -60.5 + i * 13.2 : 21 + (i - 4) * 13.2) + 6;
    chipsUp.add(at(chip(10.4, 11.6, 1.0, { mark: ['D5', '16Gb'], ppu: 10 }), x, DIMM_T / 2, -4.5));
    const c = at(chip(10.4, 11.6, 1.0, { ppu: 10 }), x, -DIMM_T / 2, -4.5); c.rotation.x = Math.PI; chipsDown.add(c);
  }
  chipsUp.add(at(chip(6, 6, .9, { mark: false }), 0, DIMM_T / 2, -6));   // the power chip
  chipsUp.add(at(chip(3, 2.4, .7, { mark: false }), 0, DIMM_T / 2, 4));  // its settings chip
  lying.add(chipsUp, chipsDown);
  lying.add(passives(26, -62, 4, 62, 7, seed + 3, DIMM_T / 2, .9));
  // the gold contacts (they show just above the slot's lips)
  const pins = [];
  for (let i = 0; i < 144; i++) { const x = -64 + i * (128 / 143); if (Math.abs(x - 2.6) < 1) continue; for (const y of [DIMM_T / 2, -DIMM_T / 2 - .05]) pins.push([x, y, DIMM_H / 2 - 2.4, .55, .05, 4.2]); }
  lying.add(named(boxes(pins, GOLD()), 'contacts'));
  lying.rotation.x = Math.PI / 2;   // its far edge (-z) up, its chips facing +z
  const s = new THREE.Group(); lying.position.y = DIMM_H / 2; s.add(lying);
  return s;
}

function build(p) {
  const o = new THREE.Group(), root = named(new THREE.Group(), 'ram'); o.add(root);
  root.add(named(pcb(BW, BD, { col: P.char, seed: 21 }), 'board'));
  root.add(named(passives(30, -76, 26, 76, 35, 22, 1.6, 1.1), 'board-parts'));
  SLOTS.forEach((z, k) => {
    const slot = named(new THREE.Group(), `slot-${k + 1}`); slot.position.z = z; root.add(slot);
    // the slot: a black body with a slit, its lips and white latches standing at its ends
    slot.add(at(rbox(141, SLOT_H, 7.2, mat('#1b1d21', { rough: .7 }), { r: .6 }), 0, 1.6, 0));
    slot.add(at(rbox(134, .4, 1.6, mat('#0c0d0f', { rough: .9 }), { r: .1 }), 0, 1.6 + SLOT_H - .3, 0));
    for (const sx of [-1, 1]) {
      const latch = at(rbox(4.4, 13.5, 7.6, mat(P.white, { rough: .5 }), { r: .9 }), sx * 70.5, 1.6, 0);
      latch.rotation.z = -sx * .07; slot.add(latch);
    }
    const st = named(stick(31 + k * 5), `stick-${k + 1}`); st.position.y = 1.6 + SLOT_H - 3.4; slot.add(st);
  });
  return o;
}

function update(o, p, ch) { paleTo(o, ch.pale || 0); }
