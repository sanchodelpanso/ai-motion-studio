// Firmware, as a shape on the road: a piece of motherboard (104 × 80 mm) with its firmware chip, an eight-legged chip
// (drawn four times its real size) under a white paper sticker, and the coin battery in its holder beside it. Parts
// named for the Blender round trip; pale turns it to an unlit model.
const BW = 104, BD = 80, T = 1.6;

function soic(name) {
  const c = named(new THREE.Group(), name), bw = 20, bd = 16, bh = 6;
  c.add(at(rbox(bw, bh, bd, mat(P.epoxy, { rough: .5, env: .4 }), { r: .8 }), 0, 1.4, 0));
  c.add(print(13, 10, (x, w, d) => {
    x.fillStyle = '#f7f4ec'; x.fillRect(0, 0, w, d);
    x.strokeStyle = 'rgba(34,37,42,.25)'; x.lineWidth = .15; x.strokeRect(.3, .3, w - .6, d - .6);
    x.fillStyle = P.ink; font(x, 700, 3.2, 'semi-condensed', .2); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('BIOS', w / 2, d * .42);
    x.fillStyle = P.inkSoft; font(x, 600, 1.6, 'semi-condensed', .1); x.fillText('v1.07', w / 2, d * .74);
  }, { ppu: 40, y: 7.42, rough: .8 }));
  {
    const legs = [];
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
      const x = -7.6 + i * 5.08, z0 = s * (bd / 2);
      legs.push([x, 3.6, z0 + s * .9, 1.6, .8, 1.8]);
      legs.push([x, 1.0, z0 + s * 1.8, 1.6, 3.4, .8]);
      legs.push([x, 0, z0 + s * 2.6, 1.6, .9, 2.4]);
    }
    c.add(named(boxes(legs, metal('#cfd2d6', .25)), `${name}-legs`));
  }
  c.add(at(cyl(.9, .05, mat('#6a6e75', { rough: .6 }), { seg: 16 }), -7.5, 7.41, -5));
  return c;
}

function build(p) {
  const o = new THREE.Group(), root = named(new THREE.Group(), 'firmware'); o.add(root);
  root.add(named(pcb(BW, BD, { col: P.char, seed: 71, t: T }), 'board'));
  root.add(named(passives(36, -48, 18, 48, 36, 72, T, 1.1), 'board-parts'));
  root.add(at(soic('chip'), -18, T, -6));
  // the coin battery in its black holder
  const bat = named(new THREE.Group(), 'battery'); bat.position.set(26, T, -4); root.add(bat);
  bat.add(cyl(13, 2.4, mat('#17191c', { rough: .65 }), { seg: 64 }));
  bat.add(at(cyl(10.2, 3.2, metal('#d5d8dc', .16), { seg: 64 }), 0, 2.4, 0));
  bat.add(print(14, 14, (x, w, d) => { x.strokeStyle = 'rgba(40,42,46,.35)'; x.lineWidth = .35; x.beginPath(); x.moveTo(w / 2 - 2, d / 2); x.lineTo(w / 2 + 2, d / 2); x.moveTo(w / 2, d / 2 - 2); x.lineTo(w / 2, d / 2 + 2); x.stroke(); }, { ppu: 30, y: 5.62, metal: .8, rough: .3 }));
  bat.add(at(rbox(4, 4.6, 8, metal('#c9ccd0', .3), { r: .4 }), 12.5, 0, 0));
  return o;
}

function update(o, p, ch) { paleTo(o, ch.pale || 0); }
