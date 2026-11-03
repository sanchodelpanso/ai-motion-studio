// HBM memory stack in isometric cutaway: warm-grey base logic die, eight white-card memory dies on rows of charcoal
// microbumps, a front notch cut away to show charcoal TSV hairlines through every layer. in drops the base die and lands
// the dies one by one; fail turns them crimson from the top down, slips one askew and tips the stack back; multiply drops
// failed copies into a slumped heap round it.
const HBM = { W: 24, D: 16, BH: 4, DH: 2.4, GAP: 0.85, NW: 6, ND: 4, N: 8, COPIES: 22 };

function build(p, x) {
  const { W, D, BH, DH, GAP, NW, ND, N } = HBM;
  const g = new THREE.Group();
  // the stack tips back about its back bottom edge
  const pivot = new THREE.Group(); pivot.position.z = -D / 2; g.add(pivot);
  const inner = new THREE.Group(); inner.position.z = D / 2; pivot.add(inner);

  const bx = (w, h, d, x0, y0, z0) => { const q = new THREE.BoxGeometry(w, h, d); q.translate(x0 || 0, (y0 || 0) + h / 2, z0 || 0); return q; };
  // a block with the front notch cut away: back slab plus two front wings
  const fw = W / 2 - NW, notched = h => [
    bx(W, h, D - ND, 0, 0, -D / 2 + (D - ND) / 2),
    bx(fw, h, ND, -(NW + fw / 2), 0, D / 2 - ND / 2),
    bx(fw, h, ND, NW + fw / 2, 0, D / 2 - ND / 2),
  ];
  const matsWhite = [mat(P.dim), mat(P.dim), mat(P.card), mat(P.card), mat(P.card), mat(P.card)];
  const matsRed = [mat(P.failDeep), mat(P.failDeep), mat(P.fail), mat(P.fail), mat(P.fail), mat(P.fail)];
  const matsBase = [mat(P.pencil), mat(P.pencil), mat(P.grey), mat(P.grey), mat(P.grey), mat(P.grey)];
  const wallZ = -D / 2 + (D - ND) + .12;
  const m4 = new THREE.Matrix4();

  // TSV hairlines across the cut face
  const tsvXs = []; for (let i = 0; i < 9; i++) tsvXs.push(-5 + i * 1.25);
  const tsvMesh = (h, y0) => {
    const q = new THREE.BoxGeometry(.22, h, .22); q.translate(0, h / 2, 0);
    const im = new THREE.InstancedMesh(q, flat(P.charcoal), tsvXs.length);
    tsvXs.forEach((tx, i) => { m4.makeTranslation(tx, y0, wallZ); im.setMatrixAt(i, m4); });
    im.instanceMatrix.needsUpdate = true; return im;
  };

  // base logic die
  const base = new THREE.Group();
  notched(BH).forEach(q => base.add(new THREE.Mesh(q, matsBase)));
  base.add(tsvMesh(BH, 0));
  inner.add(base);

  // microbump positions in each gap: along the front, the notch wall and both sides
  const bumps = [];
  for (let i = 0; i < 16; i++) { const bxp = -11.25 + i * 1.5; bumps.push([bxp, Math.abs(bxp) < NW ? wallZ - .45 : D / 2 - .4]); }
  for (let i = 0; i < 10; i++) { const bz = -7.25 + i * 1.5; bumps.push([W / 2 - .3, bz]); bumps.push([-W / 2 + .3, bz]); }
  const bumpGeo = new THREE.CylinderGeometry(.28, .28, GAP, 6); bumpGeo.translate(0, -GAP / 2, 0);
  const dieGeos = notched(DH);
  const fillGeo = bx(W - 2, GAP * .9, D - ND - 1.6, 0, -GAP * .95, -D / 2 + (D - ND) / 2 - .2);

  const dies = [];
  for (let i = 0; i < N; i++) {
    const dg = new THREE.Group();
    const parts = dieGeos.map(q => { const m = new THREE.Mesh(q, matsWhite); dg.add(m); return m; });
    dg.add(new THREE.Mesh(fillGeo, mat(P.dim)));
    const bi = new THREE.InstancedMesh(bumpGeo, flat(P.charcoal), bumps.length);
    bumps.forEach(([bxp, bz], j) => { m4.makeTranslation(bxp, 0, bz); bi.setMatrixAt(j, m4); });
    bi.instanceMatrix.needsUpdate = true; dg.add(bi);
    dg.add(tsvMesh(DH + GAP, -GAP));
    const home = BH + GAP * (i + 1) + DH * i;
    dg.position.y = home;
    inner.add(dg);
    dies.push({ g: dg, parts, home, red: false });
  }

  // multiply: failed copies, simplified, slumped into a heap
  const sBase = new THREE.BoxGeometry(W, BH, D); sBase.translate(0, BH / 2, 0);
  const sDie = new THREE.BoxGeometry(W, DH, D); sDie.translate(0, DH / 2, 0);
  const sGap = new THREE.BoxGeometry(W - 1.4, GAP, D - 1.4); sGap.translate(0, GAP / 2, 0);
  const r = rng(41), copies = [], NC = HBM.COPIES;
  for (let j = 0; j < NC; j++) {
    const c = new THREE.Group(), body = new THREE.Group();
    body.add(new THREE.Mesh(sBase, matsBase));
    const slip = Math.floor(r() * N);
    for (let i = 0; i < N; i++) {
      const y = BH + GAP * i + DH * i;
      body.add(at(new THREE.Mesh(sGap, flat(P.charcoal)), 0, y, 0));
      const d = at(new THREE.Mesh(sDie, matsRed), 0, y + GAP, 0);
      if (i === slip) { d.position.x = 2 + r() * 2; d.rotation.y = .06 + r() * .06; }
      body.add(d);
    }
    c.add(body);
    const early = j < NC / 2;
    const sx = early ? (r() - .5) * 52 : (r() < .5 ? -1 : 1) * (20 + r() * 40);
    const tz = (r() - .5) * 1.8, tx = (r() - .5) * .9;
    const lift = Math.abs(Math.sin(tz)) * 12 + Math.abs(Math.sin(tx)) * 8;
    const mound = early ? r() * 4 : Math.max(0, 22 * (1 - Math.pow(sx / 62, 2))) + r() * 5;
    c.position.set(sx, mound + lift * .5, (r() - .5) * 30 - 6);
    c.rotation.set(tx, r() * Math.PI * 2, tz);
    c.visible = false;
    g.add(c);
    copies.push({ g: c, y: c.position.y, start: j / NC * .9 });
  }

  g.userData = { pivot, base, dies, copies, matsWhite, matsRed, slip: 5 };
  return g;
}

function update(obj, p, ch, x) {
  const u = obj.userData, { N } = HBM;
  const inK = ch.in ?? 1, f = ch.fail ?? 0, mul = ch.multiply ?? 0;
  const cl = v => Math.max(0, Math.min(1, v));

  // base die drops from 40 above
  settle(u.base, cl(inK / .35), 40);

  // dies land one after another with one small hop
  const land = k => {
    if (k < .65) { const t = k / .65; return 10 * (1 - t * t); }
    const t = (k - .65) / .35; return Math.sin(t * Math.PI) * .9 * (1 - t * .3);
  };
  const askew = ease((f - .35) / .4);
  u.dies.forEach((d, i) => {
    const k = cl((inK - (.3 + i * .07)) / .18);
    d.g.visible = k > 0;
    d.g.position.y = d.home + (k > 0 ? land(k) : 0);
    const isSlip = i === u.slip;
    d.g.position.x = isSlip ? 3 * askew : 0;
    d.g.rotation.y = isSlip ? .07 * askew : 0;
    // crimson from the top down
    const red = f >= .05 + (N - 1 - i) * .07;
    if (red !== d.red) { d.red = red; const m = red ? u.matsRed : u.matsWhite; d.parts.forEach(pm => { pm.material = m; }); }
  });

  // the whole stack tips back about 4°
  u.pivot.rotation.x = -4 * Math.PI / 180 * ease((f - .55) / .45);

  // failed copies drop into a slumped heap (only while the stack itself is there)
  const inGate = cl(inK / .35);
  u.copies.forEach(c => {
    const k = cl((mul - c.start) / .1) * (inGate > 0 ? 1 : 0);
    c.g.visible = k > 0;
    c.g.position.y = c.y + (1 - ease(k)) * 40 + (1 - ease(inGate)) * 40;
  });
}
