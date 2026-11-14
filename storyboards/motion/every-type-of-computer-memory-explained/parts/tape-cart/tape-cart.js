// A tape cartridge lying flat (102 × 105 × 21.5 mm, the LTO shape): a charcoal shell of two halves with its seam, one
// corner cut away for the leader-pin door, a cobalt write-protect tab, a recessed grip and a white barcode label on its
// front edge. Parts named for the Blender round trip; pale turns it to an unlit model.
const W = 102, D = 105, H = 21.5, CUT = 16;

function shell(h, y, col) {
  const S = new THREE.Shape(), x0 = -W / 2, x1 = W / 2, z0 = -D / 2, z1 = D / 2, r = 3;
  S.moveTo(x0 + r, -z1); S.lineTo(x1 - CUT, -z1); S.lineTo(x1, -z1 + CUT); S.lineTo(x1, -z0 - r); S.quadraticCurveTo(x1, -z0, x1 - r, -z0);
  S.lineTo(x0 + r, -z0); S.quadraticCurveTo(x0, -z0, x0, -z0 - r); S.lineTo(x0, -z1 + r); S.quadraticCurveTo(x0, -z1, x0 + r, -z1);
  return at(extrude(S, h, mat(col, { rough: .45, env: .6 }), .9), 0, y, 0);
}

function build(p) {
  const o = new THREE.Group(), root = named(new THREE.Group(), 'tape'); o.add(root);
  root.add(named(shell(H * .48, 0, '#2a2e34'), 'shell-lower'));
  root.add(named(shell(H * .5, H * .5, '#30343a'), 'shell-upper'));
  // the door over the leader pin, on the cut corner
  const door = named(rbox(CUT * 1.3, H * .8, 1.4, mat('#3c4148', { rough: .4, metal: .2 }), { r: .4 }), 'door');
  door.position.set(W / 2 - CUT / 2 - .2, H * .1, D / 2 - CUT / 2 - .2); door.rotation.y = Math.PI / 4; root.add(door);
  // the write-protect tab and the grip
  root.add(named(at(rbox(9, 2.2, 5, mat(P.blue, { rough: .4 }), { r: .6 }), -W / 2 + 12, H - .2, -D / 2 + 6), 'tab'));
  root.add(named(print(40, 12, (x, w, d) => { x.fillStyle = 'rgba(0,0,0,.2)'; for (let i = 0; i < 9; i++) x.fillRect(2 + i * 4.2, 1, 1.6, d - 2); }, { ppu: 16, y: H + .02, rough: .7 }), 'grip'));
  root.children.at(-1).position.z = D / 2 - 14;
  // the label on its front edge (+z face, beside the door): white, a barcode and its number
  const label = named(printFront(78, 15, (x, w, h) => {
    x.fillStyle = '#f7f4ec'; x.fillRect(0, 0, w, h);
    const R = rng(9); let px = 6; x.fillStyle = P.ink;
    while (px < w - 6) { const bw = .5 + R() * 1.4; x.fillRect(px, 2, bw, h - 7.5); px += bw + .5 + R() * 1.2; }
    font(x, 700, 3.4, 'semi-condensed', .6); x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillText('000042', w / 2, h - 1.6);
  }, { ppu: 24, rough: .8 }), 'label');
  label.position.set(-W / 2 + 4 + 39, H / 2, D / 2 + .05); root.add(label);
  return o;
}

function update(o, p, ch) { paleTo(o, ch.pale || 0); }
