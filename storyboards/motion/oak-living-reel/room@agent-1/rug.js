// The flecked cream woven wool rug: 300 × 220 cm, 1.5 cm thick, softly rounded corners and a slightly raised, denser
// bound edge. Lies flat on the parquet, centred on its origin, its long side along x.
// in: it unrolls along +z from its far edge (z = −110, under the sofa) toward the camera; a roll of rug travels
// forward and shrinks as it lays the rug down. Hidden at 0, whole and flat at 1.
const RUG_W = 300, RUG_D = 220, RUG_T = 1.5, RUG_R = 9, RUG_BIND = 5;

function __rugRoundRect(path, w, d, r) {
  const x0 = -w / 2, x1 = w / 2, y0 = -d / 2, y1 = d / 2;
  path.moveTo(x0 + r, y0);
  path.lineTo(x1 - r, y0); path.quadraticCurveTo(x1, y0, x1, y0 + r);
  path.lineTo(x1, y1 - r); path.quadraticCurveTo(x1, y1, x1 - r, y1);
  path.lineTo(x0 + r, y1); path.quadraticCurveTo(x0, y1, x0, y1 - r);
  path.lineTo(x0, y0 + r); path.quadraticCurveTo(x0, y0, x0 + r, y0);
  return path;
}

function __rugSlab(key, w, d, r, h, hole) {
  return keep(key, () => {
    const s = __rugRoundRect(new THREE.Shape(), w, d, r);
    if (hole) s.holes.push(__rugRoundRect(new THREE.Path(), hole[0], hole[1], hole[2]));
    const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 6 });
    g.rotateX(-Math.PI / 2);   // shape lies in x / −z, extrusion runs up y from 0 to h
    g.computeVertexNormals();
    return g;
  });
}

function build(p, x) {
  const g = new THREE.Group();
  const field = rugMat();
  // the bound edge: the same weave, a touch deeper in tone and tighter, so it reads as a binding
  const edge = cached('rugBinding', () => {
    const base = rugMat();
    return new THREE.MeshStandardMaterial({ map: base.map, color: new THREE.Color(P.rug).lerp(new THREE.Color(P.oat), .55), roughness: 1, bumpMap: base.bumpMap, bumpScale: .6 });
  });

  // the flat part that is laid down; scaled along z as it unrolls
  const flat = new THREE.Group(); g.add(flat);
  const body = new THREE.Mesh(__rugSlab('rugBody', RUG_W - 1.2, RUG_D - 1.2, RUG_R - .6, RUG_T), field);
  flat.add(body);
  const bind = new THREE.Mesh(__rugSlab('rugBind', RUG_W, RUG_D, RUG_R, RUG_T + .35,
    [RUG_W - 2 * RUG_BIND, RUG_D - 2 * RUG_BIND, Math.max(1, RUG_R - RUG_BIND)]), edge);
  flat.add(bind);

  // the roll still to come: a unit-radius log along x, scaled to the rug left on it
  const roll = new THREE.Group(); g.add(roll);
  const log = cyl(1, RUG_W - 2, field, 28);
  log.rotation.z = -Math.PI / 2; log.position.x = -(RUG_W - 2) / 2; roll.add(log);
  const capL = cyl(1.02, RUG_BIND * .6, edge, 28); capL.rotation.z = -Math.PI / 2; capL.position.x = -RUG_W / 2; roll.add(capL);
  const capR = cyl(1.02, RUG_BIND * .6, edge, 28); capR.rotation.z = -Math.PI / 2; capR.position.x = RUG_W / 2 - RUG_BIND * .6; roll.add(capR);

  g.userData.flat = flat; g.userData.roll = roll;
  return g;
}

function update(obj, p, ch, x) {
  const { flat, roll } = obj.userData;
  const k = clamp01(ch.in ?? 0), e = eio(k);
  const shown = k > .001;
  // laid part: from the far edge (z = −D/2) to the leading edge
  flat.visible = shown && e > .002;
  flat.scale.set(1, 1, Math.max(.001, e));
  flat.position.set(0, 0, -(1 - e) * RUG_D / 2);
  // the roll at the leading edge, its radius from the length still wound on it
  const rem = (1 - e) * RUG_D, r = Math.sqrt(2.2 * 2.2 + rem * RUG_T * 1.15 / Math.PI);
  roll.visible = shown && e < .995;
  roll.scale.set(1, r, r);
  roll.position.set(0, r, -RUG_D / 2 + e * RUG_D);
}
