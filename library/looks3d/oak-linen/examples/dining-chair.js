// A dining chair: a curved walnut back shell and an upholstered seat pad on a slim black steel frame, the back legs
// running up to hold the shell; seat at 46 cm, 46 wide, 50 deep, 80 tall. It faces +z. params: shell ("walnut" or
// "oak"), seat (a colour; default a warm taupe). in: it settles onto the floor from a little above.
function build(p) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const seatH = 46, sw = 44, sd = 42, r = .9;
  // the frame: front legs to the seat, back legs on up to the shell, a ring under the seat
  const fx = sw / 2 - 3, fz = sd / 2 - 3;
  for (const sx of [-1, 1]) {
    body.add(rod([[sx * (fx + 1.5), 0, fz + 1], [sx * fx, seatH - 4, fz]], r, steel));
    body.add(rod([[sx * (fx + 1.5), 0, -fz - 3], [sx * fx, seatH - 4, -fz], [sx * fx, 80, -fz - 5]], r, steel));
  }
  body.add(rod([[-fx, seatH - 4, fz], [fx, seatH - 4, fz], [fx, seatH - 4, -fz], [-fx, seatH - 4, -fz], [-fx, seatH - 4, fz]], r, steel));
  // the seat pad
  const pad = rbox(sw, 6, sd, 2.6, velvet(p.seat || '#a3907e')); pad.position.set(0, seatH - 4, 1); body.add(pad);
  // the back shell: a thin rounded panel bent round the sitter (concave toward +z)
  const shell = rbox(43, 25, 1.6, .75, p.shell === 'oak' ? oak('light', true) : walnut(true)), geo = shell.geometry.clone(), R = 38;
  const pos = geo.attributes.position, nor = geo.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), a = x / R, rho = R - z, nx = nor.getX(i), nz = nor.getZ(i);
    pos.setX(i, rho * Math.sin(a)); pos.setZ(i, R - rho * Math.cos(a));
    nor.setX(i, nx * Math.cos(a) - nz * Math.sin(a)); nor.setZ(i, nx * Math.sin(a) + nz * Math.cos(a));
  }
  shell.geometry = geo; shell.position.set(0, 56, -fz - 5.5); shell.rotation.x = -.1; body.add(shell);
  g.userData.body = body;
  return g;
}
function update(g, p, ch) {
  settle(g.userData.body, ch.in ?? 1, 22);
}
