// A fiddle-leaf fig about 230 cm tall in a 45 cm matte clay cylinder pot. A slim brown trunk rises from the soil and
// branches in its upper half into a loose open crown of about 40 large leaves, each turned its own way. Its leaves
// breathe on the ambient clock. Footprint about 90 × 90, centred on the origin, standing on y = 0.
// in: the pot settles, then the tree grows up out of it, narrow at first, its leaves opening from the bottom up as it
// reaches full height (0 hidden, 1 whole).
function build(p, x) {
  const g = new THREE.Group(), r = rng(1731);
  const stemMat = cached('figStem', () => new THREE.MeshStandardMaterial({ color: P.stem, roughness: .82 }));
  const soilMat = cached('figSoil', () => new THREE.MeshStandardMaterial({ color: P.walnutDeep, roughness: 1 }));

  // the pot: a matte clay cylinder with a soft lip, soil a little below the rim
  const potH = 44, potR = 22.5;
  const pot = new THREE.Group(); g.add(pot);
  pot.add(cyl(potR, potH, ceramic(P.clay), 40, potR + .4));
  const lip = cyl(potR + .6, 1.6, ceramic(P.clay), 40); lip.position.y = potH - 1.6; pot.add(lip);
  const soil = cyl(potR - 1.6, 1, soilMat, 32); soil.position.y = potH - 4; pot.add(soil);
  const soilTop = potH - 3;

  // the plant grows from the soil: its origin is where the trunk leaves the ground
  const plant = new THREE.Group(); plant.position.y = soilTop; g.add(plant);

  // the trunk: slim, a gentle lean and a kink or two
  const trunkPts = [[0, -2, 0], [1.5, 35, .8], [-1, 72, 2], [1.2, 108, -.5], [3, 138, -2.5], [2, 165, -3]];
  plant.add(rod(trunkPts, 2.1, stemMat, true));
  const trunkCurve = new THREE.CatmullRomCurve3(trunkPts.map(q => new THREE.Vector3(...q)), false, 'centripetal');

  // branches from the upper half of the trunk, each its own way round, reaching out into a loose open crown
  const branches = [];
  const bHeights = [.46, .54, .62, .7, .78, .86];
  const az0 = r() * 6.283;
  bHeights.forEach((t, i) => {
    const a = az0 + i * 2.4 + (r() - .5) * .5, start = trunkCurve.getPoint(t);
    const reach = 22 + r() * 10 - i * 1.2, up = 26 + r() * 22;
    const ox = Math.sin(a), oz = Math.cos(a);
    const pts = [
      [start.x, start.y, start.z],
      [start.x + ox * reach * .55, start.y + up * .35, start.z + oz * reach * .55],
      [start.x + ox * reach, start.y + up, start.z + oz * reach],
    ];
    plant.add(rod(pts, 1.3 - i * .08, stemMat, true));
    branches.push({ curve: new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(...q))), a });
  });

  // the leaves: along each branch, up the trunk's top and its upper half, each its own size and turn
  const leaves = [];
  const place = (pos, az, tilt, len) => {
    const holder = new THREE.Group(); holder.rotation.order = 'YXZ';
    holder.position.set(pos.x - Math.sin(az) * 1.5, pos.y, pos.z - Math.cos(az) * 1.5);
    holder.rotation.set(-tilt, az, (r() - .5) * .7);
    const opener = new THREE.Group(); holder.add(opener);
    const sway = new THREE.Group(); opener.add(sway);
    const leaf = figLeaf(Math.round(len)); sway.add(leaf);
    plant.add(holder);
    leaves.push({ opener, sway, tilt, h: 0, y: pos.y, seed: r() * 10 });
  };
  for (const b of branches) {
    for (let k = 0; k < 5; k++) {
      const t = .35 + k / 4 * .65, pos = b.curve.getPoint(t);
      // outward, the branch's way give or take; the tip leaves stand more upright
      const out = b.a + Math.PI + (r() - .5) * 2.4;
      const tilt = k === 4 ? .2 + r() * .3 : .6 + r() * .8;
      place(pos, out, tilt, 25 + r() * 15);
    }
  }
  // the full crown: many more large leaves packed in a lush ellipsoid round the trunk's top, as wide as it is tall
  for (let k = 0; k < 95; k++) {
    const u = r(), az = r() * 6.283, rr = Math.sqrt(r());
    const cy = 150 + (u - .5) * 105, ry = 1 - Math.pow((cy - 150) / 58, 2);
    const rad = 50 * rr * Math.sqrt(Math.max(.05, ry));
    const pos = new THREE.Vector3(2 + Math.sin(az) * rad, cy, -2 + Math.cos(az) * rad * .85);
    place(pos, az + Math.PI + (r() - .5) * 1.2, .35 + r() * .9, 30 + r() * 14);
  }
  // leaves straight off the trunk's upper half and a tuft at its top
  for (let k = 0; k < 6; k++) {
    const pos = trunkCurve.getPoint(.5 + k * .07);
    place(pos, az0 + 1.2 + k * 2.1 + r() * .6, .7 + r() * .7, 26 + r() * 12);
  }
  for (let k = 0; k < 4; k++) {
    const pos = trunkCurve.getPoint(.94 + k * .02);
    place(pos, az0 + k * 1.6 + r() * .6, k === 3 ? .1 : .3 + r() * .4, 25 + r() * 12);
  }
  // order of opening: lower leaves first
  const ys = leaves.map(l => l.y), y0 = Math.min(...ys), y1 = Math.max(...ys);
  for (const l of leaves) l.h = (l.y - y0) / Math.max(1, y1 - y0);

  g.userData = { pot, plant, leaves };
  return g;
}

function update(obj, p, ch, x) {
  const u = obj.userData, k = clamp01(ch.in ?? 0), t = (x && x.t) || 0;
  // the pot settles first, softly
  settle(u.pot, k / .25, 10);
  // the tree grows up out of the soil, narrow at first
  rise(u.plant, (k - .12) / .88);
  leafSway(u.plant, t, .22, 3.1);
  // the leaves unfold from the bottom up as it reaches full height, then breathe
  for (const l of u.leaves) {
    const lk = clamp01((k - .5 - l.h * .25) / .25), e = ease(lk);
    l.opener.visible = lk > .001;
    l.opener.scale.setScalar(Math.max(.001, e));
    l.opener.rotation.x = l.tilt * (1 - e) * .85;
    leafSway(l.sway, t, 1.1, l.seed);
  }
}
