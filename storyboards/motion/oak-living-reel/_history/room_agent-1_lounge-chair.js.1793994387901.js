// A low rounded lounge chair: a plump chocolate-brown bouclé seat and a curved oval back pad held between two
// sculpted dark-walnut side panels, each a thick bent paddle: a tall rounded front blade that kicks back into a low
// foot along the floor and rises again behind to carry the back. About 76 wide × 72 high × 80 deep, seat at 40. Faces +z.
// in: it sinks into place from 20 cm above; hidden at 0.
function build(p) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const wood = cached('loungeWalnutDark', () => new THREE.MeshStandardMaterial({ color: '#3f2c21', roughness: .5, metalness: 0 }));
  const wool = boucle('#6b5547');

  // the side paddle, profile in (z forward, y up), extruded 8 cm thick with a deep rounded bevel
  const panelGeo = keep('loungePaddle4', () => {
    const s = new THREE.Shape();
    s.moveTo(21, 0);                                  // narrow front toe on the floor
    s.bezierCurveTo(24, 12, 34, 28, 32, 44);         // front edge swelling forward as it rises
    s.bezierCurveTo(31, 57, 14, 63, 4, 55);          // the rounded lobe at arm height, rolling back
    s.bezierCurveTo(-1, 49, 6, 36, 10, 27);          // inner edge narrowing to the neck
    s.bezierCurveTo(12, 21, 6, 15, -4, 14);          // the neck bending back under the seat
    s.bezierCurveTo(-14, 13, -22, 15, -25, 22);      // the low belly
    s.bezierCurveTo(-27, 27, -28, 31, -30, 34);      // rising behind under the back
    s.quadraticCurveTo(-33, 39, -37, 34);            // its small rounded top
    s.bezierCurveTo(-39, 26, -38, 12, -36, 4);       // rear edge down
    s.quadraticCurveTo(-35, 0, -28, 0);              // rear foot
    s.lineTo(17, 0);
    s.quadraticCurveTo(20, 0, 21, 0);
    const geo = new THREE.ExtrudeGeometry(s, { depth: 5, bevelEnabled: true, bevelThickness: 2.6, bevelSize: 2.6, bevelSegments: 6, curveSegments: 28 });
    geo.translate(0, 0, -2.5);
    geo.rotateY(-Math.PI / 2);
    geo.computeVertexNormals();
    return geo;
  });
  for (const sx of [-1, 1]) {
    const m = new THREE.Mesh(panelGeo, wood);
    m.position.set(sx * 34, 0, 0);
    body.add(m);
  }

  // the seat: a deep, pillowy bouclé cushion between the paddles, its top at 40
  const seat = rbox(62, 25, 64, 12, wool); seat.position.set(0, 13, 4); body.add(seat);

  // the back pad: a soft oval pad bent round the sitter, leaning back a little
  const geo = new THREE.SphereGeometry(1, 56, 36), R = 60;
  { const ps = geo.attributes.position, sp = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
    for (let i = 0; i < ps.count; i++) ps.setXYZ(i, sp(ps.getX(i), .55) * 29, sp(ps.getY(i), .6) * 25, sp(ps.getZ(i), .8) * 9);
    geo.computeVertexNormals(); cmUV(geo, 180, 160); geo.translate(0, 25, 9); }
  const back = new THREE.Mesh(geo, wool); back.castShadow = back.receiveShadow = true;
  const pos = geo.attributes.position, nor = geo.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), a = x / R, rho = R - z, nx = nor.getX(i), nz = nor.getZ(i);
    pos.setX(i, rho * Math.sin(a)); pos.setZ(i, R - rho * Math.cos(a));
    nor.setX(i, nx * Math.cos(a) - nz * Math.sin(a)); nor.setZ(i, nx * Math.sin(a) + nz * Math.cos(a));
  }
  pos.needsUpdate = true; nor.needsUpdate = true;
  back.position.set(0, 27, -28); back.rotation.x = -.3; body.add(back);

  g.userData.body = body;
  return g;
}
function update(g, p, ch) {
  settle(g.userData.body, ch.in ?? 0, 20);
}
