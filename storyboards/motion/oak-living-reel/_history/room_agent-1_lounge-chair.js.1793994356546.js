// A low rounded lounge chair: a plump chocolate-brown bouclé seat and a curved oval back pad held between two
// sculpted dark-walnut side panels, each a thick bent paddle: a tall rounded front blade that kicks back into a low
// foot along the floor and rises again behind to carry the back. About 76 wide × 72 high × 80 deep, seat at 40. Faces +z.
// in: it sinks into place from 20 cm above; hidden at 0.
function build(p) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const wood = cached('loungeWalnutDark', () => new THREE.MeshStandardMaterial({ color: '#3f2c21', roughness: .5, metalness: 0 }));
  const wool = boucle('#6b5547');

  // the side paddle, profile in (z forward, y up), extruded 8 cm thick with a deep rounded bevel
  const panelGeo = keep('loungePaddle2', () => {
    const s = new THREE.Shape();
    s.moveTo(30, 2);
    s.bezierCurveTo(33, 20, 30, 45, 26, 58);       // front edge of the tall blade
    s.quadraticCurveTo(22, 67, 15, 62);              // its rounded top
    s.bezierCurveTo(11, 50, 13, 34, 8, 24);          // inner edge down
    s.bezierCurveTo(2, 14, -12, 14, -20, 20);        // the bent belly, low under the seat
    s.bezierCurveTo(-24, 32, -24, 46, -27, 54);      // rising behind
    s.quadraticCurveTo(-31, 60, -36, 55);            // the rear top, rounded
    s.bezierCurveTo(-38, 40, -37, 18, -34, 6);       // rear edge down
    s.quadraticCurveTo(-32, 0, -24, 0);              // rear foot
    s.lineTo(24, 0);
    s.quadraticCurveTo(29, 0, 30, 2);
    const geo = new THREE.ExtrudeGeometry(s, { depth: 5, bevelEnabled: true, bevelThickness: 2.2, bevelSize: 2.2, bevelSegments: 5, curveSegments: 24 });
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
  const seat = rbox(60, 22, 62, 10, wool); seat.position.set(0, 18, 3); body.add(seat);

  // the back pad: a soft oval pad bent round the sitter, leaning back a little
  const back = rbox(58, 44, 15, 7.5, wool), geo = back.geometry.clone(), R = 70;
  const pos = geo.attributes.position, nor = geo.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), a = x / R, rho = R - z, nx = nor.getX(i), nz = nor.getZ(i);
    pos.setX(i, rho * Math.sin(a)); pos.setZ(i, R - rho * Math.cos(a));
    nor.setX(i, nx * Math.cos(a) - nz * Math.sin(a)); nor.setZ(i, nx * Math.sin(a) + nz * Math.cos(a));
  }
  pos.needsUpdate = true; nor.needsUpdate = true;
  back.geometry = geo; back.position.set(0, 30, -26); back.rotation.x = -.16; body.add(back);

  g.userData.body = body;
  return g;
}
function update(g, p, ch) {
  settle(g.userData.body, ch.in ?? 0, 20);
}
