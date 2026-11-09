// A sculpted lounge chair: a thick rounded cocoa bouclé seat and a curved back pad carried on a walnut frame of two
// flowing side runners that sweep down into a low sledge foot. 75 wide × 70 high × 80 deep, seat at 38. It faces +z.
// in: it sinks onto its frame from 20 cm above; hidden at 0.
function build(p) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const wood = walnut(true), wool = boucle(P.cocoa);

  // the side runner: one flowing walnut piece, sledge foot on the floor, curling up at the front under the seat and
  // rising behind to carry the back pad; an open sweep cut through its middle
  const runnerGeo = keep('loungeRunner', () => {
    const s = new THREE.Shape();
    s.moveTo(32, 0);
    s.lineTo(-34, 0);
    s.quadraticCurveTo(-39, 0, -38, 8);
    s.bezierCurveTo(-37, 30, -38, 50, -33, 62);
    s.quadraticCurveTo(-30, 67, -25, 63);
    s.bezierCurveTo(-21, 52, -21, 38, -17, 31);
    s.quadraticCurveTo(-15, 28, -10, 28);
    s.lineTo(22, 28);
    s.bezierCurveTo(32, 28, 37, 18, 36, 8);
    s.quadraticCurveTo(36, 0, 32, 0);
    const h = new THREE.Path();
    h.moveTo(-10, 10);
    h.lineTo(18, 10);
    h.quadraticCurveTo(24, 10, 24, 15.5);
    h.quadraticCurveTo(24, 21, 18, 21);
    h.lineTo(-10, 21);
    h.quadraticCurveTo(-16, 21, -16, 15.5);
    h.quadraticCurveTo(-16, 10, -10, 10);
    s.holes.push(h);
    const geo = new THREE.ExtrudeGeometry(s, { depth: 4, bevelEnabled: true, bevelThickness: 1.2, bevelSize: 1.2, bevelSegments: 3, curveSegments: 18 });
    geo.translate(0, 0, -2);
    geo.rotateY(-Math.PI / 2);   // the profile's x runs along the world's z, its thickness along x
    geo.computeVertexNormals();
    return geo;
  });
  for (const sx of [-1, 1]) {
    const r = new THREE.Mesh(runnerGeo, wood);
    r.position.set(sx * 33.5, 1.2, 0);
    body.add(r);
  }

  // stretchers between the runners: one low at the back of the sledge, one under the seat
  const backRail = box(64, 4, 5, wood); backRail.position.set(0, 1.5, -30); body.add(backRail);
  const frontRail = box(64, 5, 6, wood); frontRail.position.set(0, 22, 22); body.add(frontRail);
  // the seat board the cushion rests on
  const board = rbox(64, 3.5, 54, 1.4, wood); board.position.set(0, 23, 2); body.add(board);

  // the seat: a thick rounded bouclé cushion, its top at 38
  const seat = rbox(62, 14, 62, 7, wool); seat.position.set(0, 24, 6); body.add(seat);

  // the curved back pad: a soft bouclé panel bent round the sitter (concave toward +z), leaning back
  const back = rbox(62, 37, 16, 7, wool), geo = back.geometry.clone(), R = 72;
  const pos = geo.attributes.position, nor = geo.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), a = x / R, rho = R - z, nx = nor.getX(i), nz = nor.getZ(i);
    pos.setX(i, rho * Math.sin(a)); pos.setZ(i, R - rho * Math.cos(a));
    nor.setX(i, nx * Math.cos(a) - nz * Math.sin(a)); nor.setZ(i, nx * Math.sin(a) + nz * Math.cos(a));
  }
  pos.needsUpdate = true; nor.needsUpdate = true;
  back.geometry = geo; back.position.set(0, 32, -25); back.rotation.x = -.22; body.add(back);

  // the soft fold where seat meets back
  const fold = rbox(60, 10, 18, 5, wool); fold.position.set(0, 30, -19); body.add(fold);

  g.userData.body = body;
  return g;
}
function update(g, p, ch) {
  settle(g.userData.body, ch.in ?? 0, 20);
}
