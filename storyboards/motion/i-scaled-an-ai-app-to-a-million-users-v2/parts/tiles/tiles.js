// The roadmap's tiles (the roadmap picture): hundreds of porcelain keycaps in rings round an empty middle, a line icon
// on each (cloud, gear, database, container, shield, lock, bolt, key, network…), mostly grey ink, some coral, some
// teal; thin lines run in from the inner rings to the middle (where the one thing you meant to build lies). p.rings,
// p.inner (mm, the empty middle's radius), p.seed, p.turn (0 → 1: how far each cap turns to follow its ring). in (0 → 1) the rings land from the outside in; pull (0 → 1) the
// lines run in to the middle; fade (0 → 1) the tiles sink away.
const TILE_ICONS = ['cloud', 'gear', 'db', 'crate', 'shield', 'lock', 'bolt', 'key', 'nodes', 'server', 'chart', 'branch', 'cube', 'globe', 'layers', 'clock', 'code', 'terminal', 'mail', 'eye', 'bell', 'plug', 'upload', 'queue', 'search', 'gauge'];
function atlas() {
  return shared('tileAtlas', () => {
    const cols = TILE_ICONS.length, cv = document.createElement('canvas'), S = 96; cv.width = cols * S; cv.height = 3 * S; const c = cv.getContext('2d');
    [P.line, P.coral, P.teal].forEach((ink, r) => TILE_ICONS.forEach((n, i) => { c.save(); c.translate(i * S, r * S); c.scale(S / 24, S / 24); c.translate(2.5, 2.5); c.scale(19 / 24, 19 / 24); icon(c, n, 0, 0, 24, { col: r === 0 ? '#4d4842' : ink, w: 2 }); c.restore(); }));
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { t, cols };
  });
}
function build(p) {
  const rings = Number(p.rings) || 7, inner = Number(p.inner) || 150, ts = 44, gap = 10, turn = p.turn ?? .45, rnd = rng(Number(p.seed) || 11), o = new THREE.Group();
  const A = atlas(), geo = shared('tileGeo2', () => sweepGeo(rrectPts(ts, ts, 7, 6), __profile(13, 3.4, 1.6, 4), { edges: false }));
  const ringsOut = [], lines = [];
  for (let r = 0; r < rings; r++) {
    const rad = inner + ts * .7 + r * (ts + gap), n = Math.floor(2 * Math.PI * rad / (ts + gap)), grp = new THREE.Group(); grp.name = `tiles-ring-${r + 1}`;
    const im = new THREE.InstancedMesh(geo, mat(P.clay), n); const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S1 = new THREE.Vector3(1, 1, 1);
    const pos = [], uv = [], idx = [], segs = [];
    for (let i = 0; i < n; i++) {
      const a = (i + (r % 2) * .5) / n * Math.PI * 2, x = Math.cos(a) * rad, z = Math.sin(a) * rad, tang = ((-a + Math.PI / 2) % (Math.PI / 2) + Math.PI / 2) % (Math.PI / 2), ry = (tang > Math.PI / 4 ? tang - Math.PI / 2 : tang) * Number(turn);
      Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry); M.compose(new THREE.Vector3(x, 0, z), Q, S1); im.setMatrixAt(i, M);
      const ic = Math.floor(rnd() * A.cols), tint = rnd() < .14 ? 1 : rnd() < .1 ? 2 : 0;
      const hs = ts * .38, cs = Math.cos(ry), sn = Math.sin(ry), base = pos.length / 3;
      for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const lx = u * hs, lz = v * hs; pos.push(x + lx * cs + lz * sn, 13.2, z - lx * sn + lz * cs); uv.push((ic + (u + 1) / 2) / A.cols, 1 - (tint + (v + 1) / 2) / 3); }
      idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
      // the drawn edge round its top
      const ring2 = rrectPts(ts - 4.4, ts - 4.4, 5, 3); for (let j = 0; j < ring2.length; j++) { const [ax, az] = ring2[j], [bx, bz] = ring2[(j + 1) % ring2.length]; segs.push(x + ax * cs + az * sn, 12.6, z - ax * sn + az * cs, x + bx * cs + bz * sn, 12.6, z - bx * sn + bz * cs); }
      if (r < 2 && rnd() < .8) lines.push({ x, z, a, coral: rnd() < .3 });
    }
    im.castShadow = true; im.receiveShadow = true; grp.add(im);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const icons = new THREE.Mesh(g, shared('tileIconMat', () => new THREE.MeshStandardMaterial({ map: A.t, transparent: true, roughness: .9, metalness: 0, envMapIntensity: .3, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false })));
    icons.userData.flat = true; icons.userData.noInk = true; icons.renderOrder = 1; grp.add(icons);
    grp.add(edgeLines(segs, { w: 1.1 }));
    o.add(grp); ringsOut.push(grp);
  }
  // the lines in to the middle
  const pulls = lines.map(L => { const g = new LINES.LineSegmentsGeometry(); g.setPositions([0, 0, 0, 1, 1, 1]); const m = new LINES.LineMaterial({ color: L.coral ? P.coral : P.inkSoft, linewidth: 1.3, worldUnits: false }); m.userData.px = 1.3; const l = new LINES.LineSegments2(g, m); l.isLine2 = true; l.userData.noInk = true; l.userData.noAO = true; o.add(l); return { l, L }; });
  o.userData.k = { rings: ringsOut, pulls, inner }; return o;
}
function update(o, p, ch) {
  const k = o.userData.k, n = k.rings.length, inn = clamp01(ch.in ?? 1), pull = clamp01(ch.pull ?? 1), fd = clamp01(ch.fade ?? 0);
  k.rings.forEach((g, r) => {
    // the outer ring lands first, the inner last
    const t = clamp01(inn * (n + 1.5) - (n - 1 - r)), e = t <= 0 ? 0 : 1 - Math.pow(1 - t, 3), s = 1 + (1 - e) * .35;
    g.visible = e > .01 && fd < .99; g.scale.set(s, 1, s); g.position.y = -fd * 12;
  });
  k.pulls.forEach(({ l, L }, i) => {
    const u = clamp01(pull * 1.4 - (i / Math.max(1, k.pulls.length)) * .4), r0 = Math.hypot(L.x, L.z), dx = -L.x / r0, dz = -L.z / r0, start = [L.x + dx * 26, 6, L.z + dz * 26], end = [dx * -k.inner * .45 + 0, 6, dz * -k.inner * .45];
    l.visible = u > .01 && fd < .5; l.geometry.setPositions([...start, start[0] + (end[0] - start[0]) * u, 6, start[2] + (end[2] - start[2]) * u]);
  });
}
