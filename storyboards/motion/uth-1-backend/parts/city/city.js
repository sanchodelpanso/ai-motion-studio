// The city round the corner (scene 3): blocks of ceramic on a street grid (a Blender model drawn many times, p.src;
// p.cols × p.rows cells p.pitch apart, each p.block wide; the cell at the node's place is left for the corner itself,
// the cells in p.skip "i,j|i,j" stay empty, and so do the cells in front of the line p.front: open paper toward the viewer), cars running along the streets and riders standing on the pavements.
// in (0 → 1): the blocks rise in a wave outward from the corner, the cars and riders with them; run (mm): how far the
// cars have driven (a constant speed); fade (0 → 1): everyone but the one rider (p.mark "x,z", lit teal by mark 0 → 1)
// and the one car (p.pick "x,z") steps back.
function build(p) {
  const C = Number(p.cols) || 9, R = Number(p.rows) || 9, PT = Number(p.pitch) || 1820, BW = Number(p.block) || 1200, r = rng((Number(p.seed) || 4) * 71);
  const FRONT = p.front === undefined || p.front === '' ? 99 : Number(p.front), skip = new Set(String(p.skip || '').split('|').filter(Boolean)); skip.add('0,0');
  const i0 = -Math.floor(C / 2), j0 = -Math.floor(R / 2), cells = [];
  for (let i = i0; i < i0 + C; i++) for (let j = j0; j < j0 + R; j++) if (!skip.has(`${i},${j}`) && i * .64 + j * .77 <= FRONT) cells.push({ x: -BW / 2 + i * PT, z: -BW / 2 + j * PT, h: 240 + r() * 260, d: Math.hypot(i, j) });
  const dmax = Math.max(...cells.map(c => c.d)) || 1; cells.forEach(c => c.d /= dmax);
  const k = { cells, q: new THREE.Object3D(), BW, PT, front: FRONT };
  const g = instanced(String(p.src), cells.length, im => { k.blocks = im; }); g.name = 'city';
  // cars: small ceramic boxes on the streets' centre lines
  const nc = Number(p.cars) || 160, X0 = i0 * PT - BW, X1 = (i0 + C) * PT - PT, Z0 = j0 * PT - BW, Z1 = (j0 + R) * PT - PT, GAP = PT - BW;
  k.ext = [X0, X1, Z0, Z1];
  k.cars = Array.from({ length: nc }, () => { const along = r() < .5, lane = (r() < .5 ? -1 : 1), s = along ? Math.floor(r() * R) + j0 : Math.floor(r() * C) + i0; return { along, lane, c: s * PT + GAP / 2 + lane * GAP * .17, u: r(), v: .7 + r() * .6, d: r() }; });
  const box = shared('citycar', () => new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0)), inst = (m, n, cast) => { const im = new THREE.InstancedMesh(box, m, n); im.castShadow = cast; im.receiveShadow = true; im.frustumCulled = false; g.add(im); return im; };
  k.cim = inst(mat(P.clay, { rough: .6, env: .4 }), nc + 1, true); k.cab = inst(mat(P.steel, { rough: .5, env: .4 }), nc + 1, false);
  k.pav = inst(mat(P.clay, { rough: .7, env: .3 }), cells.length, false);
  // riders: ink dots on the pavements round the blocks
  const nr = Number(p.riders) || 620, pv = Number(p.pave) || 135; k.pv = pv;
  k.riders = Array.from({ length: nr }, (_, i) => { const c = cells[i % cells.length], side = Math.floor(r() * 4), t = (r() - .5) * (BW - 40), o = BW / 2 - pv * (.14 + r() * .7); return { x: c.x + (side === 0 ? t : side === 1 ? t : side === 2 ? o : -o), z: c.z + (side === 0 ? o : side === 1 ? -o : t), d: c.d, s: .7 + r() * .6, q: r() }; });
  k.rim = new THREE.InstancedMesh(shared('cityrider', () => new THREE.CylinderGeometry(1, 1, 1, 14).translate(0, .5, 0)), mat(P.ink, { rough: .7, env: .2 }), nr); k.rim.castShadow = true; k.rim.frustumCulled = false; g.add(k.rim);
  const mk = String(p.mark || '-198,-62').split(',').map(Number); k.mark = disc(Number(p.mr) || 130, 34, glowMat(P.teal, 0), { b: 6 }); k.mark.position.set(mk[0], Number(p.my) || 0, mk[1]); g.add(k.mark);
  k.halo = pool(P.tealGlow, (Number(p.mr) || 130) * 9, 0); k.halo.position.set(mk[0], (Number(p.my) || 0) + 1.2, mk[1]); g.add(k.halo);
  k.pick = String(p.pick || '').split(',').map(Number);
  g.userData.k = k; return g;
}
function update(g, p, ch) {
  const k = g.userData.k, q = k.q, IN = clamp01(ch.in), fade = clamp01(ch.fade), run = ch.run || 0, cs = Number(p.car) || 300, size = Number(p.dot) || 34;
  const grow = (d) => snap(clamp01(IN * 1.7 - d * .7));
  if (k.blocks) {
    k.cells.forEach((c, i) => { const s = grow(c.d); q.position.set(c.x, 0, c.z); q.rotation.set(0, 0, 0); const w = k.BW - 2 * k.pv; q.scale.set(w / 360, Math.max(1e-4, s * c.h / 300), w / 300); q.updateMatrix(); k.blocks.setMatrixAt(i, q.matrix); });
    k.blocks.instanceMatrix.needsUpdate = true; k.blocks.visible = IN > .002;
  }
  k.cells.forEach((c, i) => { const s = grow(c.d); q.position.set(c.x, 0, c.z); q.rotation.set(0, 0, 0); q.scale.set(Math.max(1e-4, k.BW * s), 10, Math.max(1e-4, k.BW * s)); q.updateMatrix(); k.pav.setMatrixAt(i, q.matrix); }); k.pav.instanceMatrix.needsUpdate = true; k.pav.visible = IN > .002;
  const [X0, X1, Z0, Z1] = k.ext, keep = 1 - fade, cabin = (i) => { q.position.y = q.scale.y * .92; q.scale.set(q.scale.x * .44, q.scale.y * .6, q.scale.z * .8); q.updateMatrix(); k.cab.setMatrixAt(i, q.matrix); };
  k.cars.forEach((c, i) => {
    const len = c.along ? X1 - X0 : Z1 - Z0, a = ((c.u + c.lane * run * c.v / len) % 1 + 1) % 1, pos = (c.along ? X0 : Z0) + a * len, cx = c.along ? pos : c.c, cz = c.along ? c.c : pos;
    const inCity = (cx * .64 + cz * .77) / k.PT <= k.front * .5 ? 1 : 0, s = (c.d < IN ? 1 : 0) * keep * IN * inCity;
    q.position.set(c.along ? pos : c.c, 0, c.along ? c.c : pos); q.rotation.set(0, c.along ? 0 : Math.PI / 2, 0); q.scale.set(Math.max(1e-4, cs * s), Math.max(1e-4, cs * .3 * s), Math.max(1e-4, cs * .46 * s)); q.updateMatrix(); k.cim.setMatrixAt(i, q.matrix); cabin(i);
  });
  // the one car: parked where p.pick says, it stays
  const ps = k.pick.length === 2 && !Number.isNaN(k.pick[0]) ? IN : 0; q.position.set(k.pick[0] || 0, 0, k.pick[1] || 0); q.rotation.set(0, 0, 0); q.rotation.set(0, Math.PI / 2, 0); q.scale.set(Math.max(1e-4, cs * 1.15 * ps), Math.max(1e-4, cs * .34 * ps), Math.max(1e-4, cs * .52 * ps)); q.updateMatrix(); k.cim.setMatrixAt(k.cars.length, q.matrix); cabin(k.cars.length);
  k.cim.instanceMatrix.needsUpdate = true; k.cim.visible = IN > .002; k.cab.instanceMatrix.needsUpdate = true; k.cab.visible = IN > .002;
  k.riders.forEach((d, i) => { const s = (d.q < IN ? 1 : 0) * grow(d.d) * (1 - fade * .82); q.position.set(d.x, 0, d.z); q.rotation.set(0, 0, 0); q.scale.set(Math.max(1e-4, size * d.s * s), Math.max(1e-4, 26 * s), Math.max(1e-4, size * d.s * s)); q.updateMatrix(); k.rim.setMatrixAt(i, q.matrix); });
  k.rim.instanceMatrix.needsUpdate = true; k.rim.visible = IN > .002;
  const m = clamp01(ch.mark); k.mark.visible = m > .01; k.mark.scale.setScalar(Math.max(.001, snap(m))); k.mark.material.emissiveIntensity = .9 * m; k.halo.visible = m > .01; k.halo.material.opacity = .5 * m;
}
