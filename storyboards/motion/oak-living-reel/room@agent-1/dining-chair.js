// A dining chair after the reference: a curved walnut back shell held on two black steel uprights, a padded taupe
// bouclé seat at 46 cm, a slim frame of 2 cm steel rods with four straight, slightly splayed legs and a ring under
// the seat. 50 wide × 80 high × 52 deep, centred on its origin, standing on y = 0, facing +z.
// in (rests at 0): it settles onto the floor from 15 cm above with a tiny squash; hidden at 0.
function build(p, x) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const r = 1, ringY = 40, padH = 6;

  // the frame: front legs straight down from the seat ring, back legs carrying on up as the shell's uprights
  for (const sx of [-1, 1]) {
    body.add(rod([[sx * 22.5, 0, 24], [sx * 21, ringY, 21]], r, steel));
    body.add(rod([[sx * 22.5, 0, -24.5], [sx * 21, ringY, -21], [sx * 20, 80, -24.2]], r, steel));
    // a small glide under each foot
    for (const z of [24, -24.5]) { const f = cyl(1.15, .6, steel, 12); f.position.set(sx * 22.5, 0, z); body.add(f); }
    // short brackets where the shell meets each upright
    body.add(rod([[sx * 20, 58, -22.1], [sx * 19.2, 58, -21.0]], .7, steel));
    body.add(rod([[sx * 20, 73, -23.3], [sx * 19.2, 73, -22.4]], .7, steel));
  }
  // the ring under the seat and a cross bar that carries the pad
  body.add(rod([[-21, ringY, 21], [21, ringY, 21], [21, ringY, -21], [-21, ringY, -21], [-21, ringY, 21]], r, steel));
  body.add(rod([[-21, ringY, 0], [21, ringY, 0]], .8, steel));

  // the padded seat: soft-edged bouclé in a warm taupe, its top at 46
  const pad = rbox(47, padH, 46, 2.8, boucle(P.sand)); pad.position.set(0, ringY + r * .2, .5); body.add(pad);
  // a thin board under the pad, so it reads as an upholstered seat on a base
  const board = box(44, 1, 43, walnut(true)); board.position.set(0, ringY - .2, .5); body.add(board);

  // the back shell: a thin walnut panel, 42 wide × 26 high, bent round the sitter (concave toward +z),
  // its fine grain running up the face so it reads as one smooth veneered shell, not slats
  const shell = rbox(42, 26, 1.6, .75, walnut(false)), geo = shell.geometry.clone(), R = 38;
  const pos = geo.attributes.position, nor = geo.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i), pz = pos.getZ(i), a = px / R, rho = R - pz, nx = nor.getX(i), nz = nor.getZ(i);
    pos.setX(i, rho * Math.sin(a)); pos.setZ(i, R - rho * Math.cos(a));
    nor.setX(i, nx * Math.cos(a) - nz * Math.sin(a)); nor.setZ(i, nx * Math.sin(a) + nz * Math.cos(a));
  }
  pos.needsUpdate = true; nor.needsUpdate = true;
  shell.geometry = geo; shell.position.set(0, 54, -24.5); shell.rotation.x = -.1; body.add(shell);

  g.userData.body = body;
  return g;
}
function update(obj, p, ch, x) {
  settle(obj.userData.body, ch.in ?? 0, 15);
}
