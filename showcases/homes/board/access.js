// ==== 03 MOVE: the site access simulator (2026-11-29, in place of the route map). How a Fieldhouse reaches four kinds of
// land, drawn as the sheet draws everything (axonometric, ink, paper): an open lot (the highway straight to the pad), a
// wooded lane (an S-curve between pines, a dashed clearance envelope round the load), a steep site (the low-bed stops at
// a paved pullout, the module crosses onto a tracked crawler that walks it up a 12 % grade), a low bridge (a truss over
// the road, a gauge on its abutment, the load passing under with its clearance). Each loops on the clock: the escort and
// the low-bed with the client's wrapped module (one load a module, in set order; a gable roof rides hinged flat).
// In cm; the drawing lies at LAYOUT.move on the sheet.
// Every road runs on past where the truck stops: the escort stays on it ahead of the truck, draws in to the side as they
// stop, steered as a car is (its front axle leads, its rear follows, its wheels turn), never slid across the paper.
// Words are lettered along their road, off its edge (roadWords); figures in the sheet's units.
// Channels: site (0 → 1 over four kinds of site), preset, clad, roof (the client's home), units (0 imperial, 1 metric), clock.
// Anchors: truck, load, escort, crawler, gauge, pad.
const O = LAYOUT.panels.move;
// the truck: where its wheels stand (cm, from showcases/homes/blender/kit.py's TRUCK)
const TD = { steer: { x: 375, z: 102, r: 52 }, drive: { x: [30, -105], z: 92, r: 52 }, trail: { x: [-1220, -1350, -1480], z: 98, r: 40 }, cabPivot: [505, 110], bogie: -1350, deck: 116, load: -975 };
const SITES = ['open', 'wooded', 'steep', 'bridge'];
// each scene's road (sheet cm across and down from the drawing's middle), where the truck stops on it (a fraction), the
// loop's length (s), where the pad lies [across, down, w, d] (sheet cm)
const SCENE = {
  open: { road: [[-3400, -650], [-2300, -480], [-1200, -250], [0, 60], [700, 330], [1500, 540], [2400, 620], [3400, 560], [4300, 420]], stopAt: [1250, 490], loop: 15, pad: [980, -320, 1500, 700] },
  wooded: { road: [[-3400, -300], [-2500, -700], [-1600, -350], [-900, 300], [-100, 470], [700, 430], [1500, 520], [2300, 660], [3100, 640], [4100, 480]], stopAt: [1350, 500], loop: 15, pad: [1850, -250, 1200, 600] },
  steep: { road: [[-3400, 1560], [-2300, 1420], [-1300, 1280], [-450, 1200], [500, 1160], [1500, 1200], [2400, 1300], [3600, 1420]], stopAt: [-450, 1200], loop: 24, pad: [1150, -720, 1300, 600], climb: [[-330, 1090], [110, 680], [520, 260], [860, -180], [1020, -520]] },
  bridge: { road: [[-3300, 800], [-2000, 550], [-700, 300], [600, 50], [1900, -200], [3200, -450], [4300, -660]], stopAt: [1500, -120], loop: 15, pad: null },
};
const RISE = 380;   // the steep site's pad above the pullout (a 12 % grade over the climb)

function build(p) {
  const root = new THREE.Group(), g = new THREE.Group(), A = {}, S = { scenes: {}, key: '', at: -1, t0: 0 };
  root.userData.anchors = A; root.userData.state = S; g.position.set(O[0], 0, O[1]); root.add(g); S.g = g; stageOf(g, O[0], O[1]);
  const W = (sx, sy) => onSheet(sx, sy);
  for (const id of SITES) {
    const sc = SCENE[id], G = new THREE.Group(); G.visible = false; g.add(G);
    const pts = sc.road.map(([a, b]) => { const [x, z] = W(a, b); return new THREE.Vector3(x, 0, z); });
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', .5), len = curve.getLength();
    const st = S.scenes[id] = { G, curve, len, stopS: len * .5, words: [] };
    // (what drives keeps to its own lane: the right-hand one on the two-lane roads)
    const laneOf = id === 'wooded' ? 0 : 190, wayPts = []; for (let i = 0; i <= 90; i++) { const q = curve.getPointAt(i / 90), d = curve.getTangentAt(i / 90); wayPts.push(new THREE.Vector3(q.x - d.z * laneOf, 0, q.z + d.x * laneOf)); }
    st.way = new THREE.CatmullRomCurve3(wayPts, false, 'centripetal', .5); st.len = st.way.getLength(); st.lane = laneOf;
    // (a stop given as a point of the sheet: the road's nearest point to it)
    if (sc.stopAt) { const [ax, az] = W(...sc.stopAt); let best = 0, bd = 1e12; for (let i = 0; i <= 600; i++) { const q = st.way.getPointAt(i / 600), d = Math.hypot(q.x - ax, q.z - az); if (d < bd) { bd = d; best = i / 600; } } st.stopS = best * st.len - 120; }
    // the ground: contours and the pad cut out of them (the steep site draws its own hill)
    const padW = sc.pad ? (() => { const [cx, cz] = W(sc.pad[0], sc.pad[1]); return [cx, cz]; })() : null;
    G.add(groundOf({ pads: padW ? [[padW[0], padW[1], sc.pad[2] * 1.1, sc.pad[3] * 1.6, 5]] : [], hills: [[-2600, -2400, 2200, 4], [2600, 2600, 2400, 4], [2800, -2600, 1600, 3]], step: .22 }));
    // the road: a pale band with its edge lines (a lane's width: 7 m, the wooded lane 4.6 m)
    const half = id === 'wooded' ? 260 : id === 'bridge' || id === 'open' ? 420 : 380;
    // (close, the roads run off the picture; on the whole sheet they end at their panel's edge)
    const endAt = (() => { for (let i = 300; i > 0; i--) { const q = curve.getPointAt(i / 300); if ((q.x - q.z) * Math.SQRT1_2 < 3250) return i / 300; } return 1; })(), road2 = () => { G.add(lod(roadOf(curve, half, 0), 6500)); G.add(lod(roadOf(curve, half, 0, null, endAt), 1e9, 6500)); };
    if (id !== 'steep') road2();
    st.half = half;
    if (padW) { const pad = sitePad(id === 'open' ? 3 : 2); pad.position.set(padW[0], id === 'steep' ? RISE : 0, padW[1]); G.add(pad); st.pad = [padW[0], id === 'steep' ? RISE : 0, padW[1]]; }
    if (id === 'open') {
      treesAt(G, [[-1485, 2334, 600, 'round', 3], [2600, -1600, 560, 'round', 6], [-200, -2700, 640, 'bare', 2], [3100, 1600, 520, 'round', 9]]);
      peopleAt(G, [['worker_d', st.pad[0] - 240, st.pad[2] + 660, -.9], ['worker_a', st.pad[0] + 640, st.pad[2] + 200, 2.2]]);
      roadWords(st, 'HIGHWAY → PAD · NO TRANSFER', 'HIGHWAY → PAD · NO TRANSFER', curve, W(-1250, 0), half);
    }
    if (id === 'wooded') {
      // pines along both sides of the lane, their canopies meeting over it at 14 ft; the clearance envelope rides on the load
      const r = rng(17), list = [];
      // (the camera's side of the lane, +x +z, keeps a wider corridor, so no pine stands in front of the rig; none over the caption)
      for (let u = .02; u < .99; u += .045) { const q = curve.getPointAt(u), d = curve.getTangentAt(u), n = [-d.z, d.x]; for (const side of [-1, 1]) { if (r() < .2) continue; const front = (n[0] + n[1]) * side > 0, off = half + (front ? 900 : 260) + r() * 520; list.push([q.x + n[0] * off * side, q.z + n[1] * off * side, 600 + r() * 260, 'pine', Math.round(r() * 99)]); if (r() < .35) { const o2 = off + 520 + r() * 700; list.push([q.x + n[0] * o2 * side, q.z + n[1] * o2 * side, 560 + r() * 300, 'pine', Math.round(r() * 99)]); } } }
      const [pdx, pdz] = W(sc.pad[0], sc.pad[1]);
      const sheetOf = (x, z) => [(x - z) * Math.SQRT1_2, (x + z) * Math.SQRT1_2 / 2];
      // (nor on the words along the lane, under the next stage's mark, or where the road runs out past the pad)
      // (none where it would stand in front of the rig: nearer the camera than the lane, within a tree's height of it)
      const way = []; for (let i = 0; i <= 120; i++) { const q = curve.getPointAt(i / 120); way.push(sheetOf(q.x, q.z)); }
      // (and a belt of them placed by hand: in front of the lane far enough down, and beyond the pad)
      for (const [a, b, h] of [[-1750, 1290, 720], [-950, 1380, 800], [-380, 1480, 690], [260, 1570, 780], [820, 1490, 720], [1180, 1620, 640], [2980, -260, 760], [3260, 20, 680], [3120, -620, 820], [700, -1230, 740], [1150, -1330, 800], [1560, -1240, 700], [-420, -1150, 780], [160, -1180, 720]]) list.push([...onSheet(a, b), h, 'pine', Math.round(a + b)]);
      const hides = (sx, sy) => way.some(([a, b]) => Math.abs(a - sx) < 330 && sy > b - 60 && sy - b < 900);
      treesAt(G, list.filter(([x, z]) => { const [sx, sy] = sheetOf(x, z); return !hides(sx, sy) && !(sx > 850 && sx < 2900 && sy > -450) && !(sx > -300 && sx < 1900 && sy > 560) && sx < 2500 && (Math.abs(x - pdx) > 1100 || Math.abs(z - pdz) > 950) && !(sx < -1100 && sy < 100) && sy > -1700; }));
      st.env = dotted([[0, 0, 0], [0, 1, 0]], { col: P.terra, w: 1.6, dash: 22, gap: 16, opacity: 1 }); G.add(st.env);
      roadWords(st, 'TIGHT LANE · 14′-0″ CANOPY · NO TREES CLEARED', 'TIGHT LANE · 4.27 M CANOPY · NO TREES CLEARED', curve, W(560, 440), half + 70);
    }
    if (id === 'steep') {
      // the hill as a drafting model: a slope from the highway's pullout up to the pad, contour lines every 2 ft, the road
      // up it a band at a 12 % grade, the highway along its foot
      const cp = sc.climb.map(([a, b]) => { const [x, z] = W(a, b); return new THREE.Vector3(x, 0, z); });
      const climb = st.climb = new THREE.CatmullRomCurve3(cp, false, 'centripetal', .5); st.climbLen = climb.getLength();
      const a0 = climb.getPointAt(0), a1 = climb.getPointAt(1), dir = new THREE.Vector2(a1.x - a0.x, a1.z - a0.z), dl = dir.length(); dir.normalize();
      // the land rises from the highway to a plateau under the pad: a mound (its edge fading into the paper), a 12 % grade
      // up the climb, its contour rings a little uneven, as land is
      const [pcx, pcz] = W(sc.pad[0], sc.pad[1]), R0 = 1050, R1 = 4100;
      // (level along the highway: the hill begins past its edge)
      const flat = []; for (let i = 0; i <= 80; i++) flat.push(curve.getPointAt(i / 80));
      st.hAt = (x, z) => { const dx = x - pcx, dz = z - pcz, a = Math.atan2(dz, dx), d = Math.hypot(dx, dz) + 160 * Math.sin(a * 3 + .8) + 90 * Math.sin(a * 5 - .4); const k = Math.max(0, Math.min(1, (d - R0) / (R1 - R0))); let near = 1e9; for (const q of flat) near = Math.min(near, Math.hypot(x - q.x, z - q.z)); const f = Math.max(0, Math.min(1, (near - 520) / 900)); return RISE * (1 - k * k * (3 - 2 * k)) * f * f * (3 - 2 * f); };
      G.add(hillOf(st.hAt, [pcx, pcz], R1 + 500));
      road2();
      // (from the highway's edge to the pad's: it neither hovers over the one nor runs under the other)
      G.add(roadOf(climb, 300, 0, st.hAt, .86));
      // (the two up the hill stand clear of the route bar over the sheet's top left)
      for (const [sx, sy, h, sd] of [[-2900, 450, 640, 4], [-2300, 650, 720, 8], [-700, -820, 600, 11], [2250, 260, 600, 3], [-2600, 150, 560, 6], [-240, -715, 660, 9]]) treesAt(G, [[...W(sx, sy), h, 'pine', sd]], null, st.hAt);
      { const q = climb.getPointAt(.42); roadWords(st, '12% GRADE · TRACKED TRANSPORTER', '12% GRADE · TRACKED TRANSPORTER', climb, [q.x, q.z], 300, st.hAt); }
      roadWords(st, 'PAVED PULLOUT · TRANSFER', 'PAVED PULLOUT · TRANSFER', curve, W(-2640, 1470), 380);
    }
    if (id === 'bridge') {
      // a steel truss over the road on two abutments, a clearance gauge on the near one, the posted height on the girder
      roadWords(st, 'POSTED CLEARANCE 13′-6″', 'POSTED CLEARANCE 4.11 M', curve, W(1650, -160), half);
      const u = .52, q = curve.getPointAt(u), d = curve.getTangentAt(u), n = new THREE.Vector3(-d.z, 0, d.x), yaw = Math.atan2(-n.z, n.x);
      // (its gauge on the abutment nearer the camera: the one whose end lies further toward +x +z)
      const near = (Math.cos(yaw) - Math.sin(yaw)) >= 0 ? 1 : -1;
      const br = trussOf(1900, 560, near); br.position.set(q.x, 0, q.z); br.rotation.y = yaw; G.add(br);
      st.bridge = { at: [q.x, q.z], n: [n.x, n.z], d: [d.x, d.z], u, near };
      treesAt(G, [[...W(-2900, -400), 600, 'round', 2], [...W(2500, 1200), 560, 'round', 5], [...W(-500, -1500), 640, 'bare', 6]].map(x => x));
      st.okWord = null; st.gaugeLine = solidLines([[0, 0, 0], [0, 1, 0]], { col: P.terra, w: 1.4, opacity: 1 }); st.gaugeLine.renderOrder = 30; st.gaugeLine.material.depthTest = false; G.add(st.gaugeLine);
    }
    // the escort, the truck, the load (laid when the kit lands and when the home changes)
  }
  withKit(() => {
    for (const id of SITES) {
      const st = S.scenes[id];
      st.rig = truckRig(); if (st.rig) st.G.add(st.rig.root);
      st.escort = kitPiece('escort') ? new THREE.Group() : null; if (st.escort) { st.escort.add(kitPiece('escort')); st.wheels = [[175, 86], [175, -86], [-175, 86], [-175, -86]].map(([x, z]) => { const hold = new THREE.Group(), spin = kitPiece('wheel_escort'); hold.position.set(x, 38, z); if (spin) hold.add(spin); st.escort.add(hold); return { hold, spin, front: x > 0 }; }); st.escort.traverse(m => { if (m.isMesh && m.userData.kitName === 'beacon') (st.beacons ??= []).push(m); }); st.G.add(st.escort); const b = decalFront(190, 42, (c, w, h) => { c.fillStyle = '#2f2b27'; c.font = `700 22px ${FONT}`; c.textAlign = 'center'; c.fillText('OVERSIZE LOAD', w / 2, 29); }, { ppu: 2, lit: false }); b.rotation.y = -Math.PI / 2; b.position.set(-33.5, 199, 0); st.escort.add(b); }
      if (id === 'steep') { st.crawler = kitPiece('crawler'); if (st.crawler) { st.crawlerHold = new THREE.Group(); st.crawlerTilt = new THREE.Group(); st.crawlerHold.add(st.crawlerTilt); st.crawlerTilt.add(st.crawler); st.G.add(st.crawlerHold); } }
    }
    S.key = '';
  });
  return root;
}

// ---- a road: a pale band along a curve with its two edge lines (h: its height along the way, else flat)
function roadOf(curve, half, y, h, to = 1) {
  const n = 160, pos = [], idx = [], edge = [[], []];
  for (let i = 0; i <= n; i++) {
    const q = curve.getPointAt(i / n * to), d = curve.getTangentAt(i / n * to), nx = -d.z, nz = d.x;
    for (const s of [-1, 1]) { const x = q.x + nx * half * s, z = q.z + nz * half * s, yy = (h ? h(x, z) + 4 + 26 * Math.min(1, i / n * 5) : 0) + y + 5; pos.push(x, yy, z); edge[s < 0 ? 0 : 1].push([x, yy + .5, z]); }
    if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, FH.roadMat ??= new THREE.MeshStandardMaterial({ color: '#e3ded3', roughness: 1, side: THREE.DoubleSide })); m.receiveShadow = true; m.userData.noInk = true; m.userData.flat = true; m.userData.aoKeep = true;
  const G = new THREE.Group(); G.add(m);
  for (const e of edge) G.add(solidLines(segs(e), { col: P.line, w: 1, opacity: .7 }));
  // the centre line, dashed
  const c = []; for (let i = 0; i < n; i++) { const a = curve.getPointAt(i / n * to), b = curve.getPointAt((i + 1) / n * to); const up = h ? 4 + 26 * Math.min(1, i / n * 5) : 0; c.push([a.x, (h ? h(a.x, a.z) + up : 0) + y + 6, a.z], [b.x, (h ? h(b.x, b.z) + up : 0) + y + 6, b.z]); }
  G.add(dotted(c, { col: P.line, w: .9, dash: 40, gap: 40, opacity: .45 }));
  return G;
}

/**
 * Words along a road, off its edge on the camera's side: at the road's nearest point to p, turned along it there. Both
 * systems' words, the one in use shown. h: the road's height along the way (a hill); side -1: the far side.
 */
function roadWords(st, imperial, metric, curve, p, half, h, side = 1) {
  let best = 0, bd = 1e12; for (let i = 0; i <= 400; i++) { const q = curve.getPointAt(i / 400), d = Math.hypot(q.x - p[0], q.z - p[1]); if (d < bd) { bd = d; best = i / 400; } }
  const q = curve.getPointAt(best), d = curve.getTangentAt(best), sg = (d.x - d.z) >= 0 ? 1 : -1, n = [-d.z * sg * side, d.x * sg * side], off = half + 250, x = q.x + n[0] * off, z = q.z + n[1] * off;
  const make = (text) => { const l = lettering([{ text, px: 12, weight: 700, col: P.terra, track: .18 }], { scale: 4.4, align: 'center', base: 'middle', turn: wayAngle(d.x, d.z) }); l.position.set(x, (h ? h(x, z) + 30 : 0) + 4, z); const hold = lod(new THREE.Group(), 7000), tog = new THREE.Group(); tog.add(l); hold.add(tog); st.G.add(hold); return tog; };
  const imp = make(imperial), met = imperial === metric ? imp : make(metric);
  if (met !== imp) { met.visible = false; st.words.push({ imp, met }); }
}

// ---- the pad at the road's end: gravel cut into the ground, rows of helical piers with their steel saddles, crane mats
function sitePad(rows) {
  const G = new THREE.Group(), r = rng(9);
  const gravel = texBox(1500, 6, 1100, 'concrete'); gravel.material = FH.gravelMat ??= mat(P.gravel); G.add(gravel);
  const pier = FH.pierMat ??= mat('#8f8b84'), sad = FH.saddleMat ??= mat('#5d5a56');
  for (let i = 0; i < rows; i++) for (let k = 0; k < 5; k++) { const x = -560 + k * 280, z = -300 + i * 300; const pc = rod([x, 0, z], [x, 60, z], 7, pier); G.add(pc); const s = pbox(40, 8, 40, sad); s.position.set(x, 60, z); G.add(s); }
  for (let i = 0; i < 3; i++) { const m = pbox(240, 10, 120, FH.matMat ??= mat('#b8a58a')); m.position.set(-900 + r() * 20, 0, 420 - i * 130); G.add(m); }
  return G;
}

// ---- the steep site's hill: a mound about c (its reach r) raised by h, paper-coloured and lit so its slope shows, its
// edge fading into the paper where it meets it; contour lines every foot
function hillOf(h, c, r) {
  const G = new THREE.Group(); G.name = 'hill';
  const N = 84, pos = [], col = [], idx = [], H = [], step = 2 * r / N;
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = c[0] - r + i * step, z = c[1] - r + j * step, y = h(x, z); pos.push(x, y + 1.5, z); H.push(y); col.push(1, 1, 1, Math.min(1, y / 45)); }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, q = [a, a + 1, a + N + 1, a + N + 2]; if (q.every(k => H[k] < .5)) continue; idx.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, FH.hillMat2 ??= new THREE.MeshStandardMaterial({ color: '#f6f2e9', roughness: 1, vertexColors: true, transparent: true })); m.receiveShadow = true; m.castShadow = true; m.userData.noInk = true; m.userData.aoKeep = true; m.renderOrder = -1; G.add(m);
  // the contours: marching squares on the grid at each foot of rise
  const seg = [], P3 = (i, j) => { const k = (j * (N + 1) + i) * 3; return [pos[k], pos[k + 2]]; };
  for (let lv = 30.5; lv < RISE - 2; lv += 30.5) {
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const cc = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], hs = cc.map(([a, b]) => H[b * (N + 1) + a]), cut = [];
      for (let e = 0; e < 4; e++) { const h0 = hs[e], h1 = hs[(e + 1) % 4]; if ((h0 < lv) !== (h1 < lv)) { const t = (lv - h0) / (h1 - h0), p0 = P3(...cc[e]), p1 = P3(...cc[(e + 1) % 4]); cut.push([p0[0] + (p1[0] - p0[0]) * t, lv + 3, p0[1] + (p1[1] - p0[1]) * t]); } }
      if (cut.length >= 2) seg.push(cut[0], cut[1]);
    }
  }
  G.add(solidLines(seg, { col: '#8f897e', w: .9, opacity: .6 }));
  return G;
}

// ---- a steel Warren truss over the road (its span across x, centred), on two concrete abutments; a gauge on the near one
function trussOf(span, clear, near) {
  const G = new THREE.Group(), steel = FH.trussMat ??= mat('#c9c4ba'), conc = FH.abutMat ??= mat(P.concrete), h = 320, d = 560;
  for (const sx of [-1, 1]) { const ab = texBox(220, clear, d + 120, 'concrete'); ab.position.set(sx * (span / 2 + 110), 0, 0); G.add(ab); }
  const bars = (a, b, r) => G.add(rod(a, b, r, steel));
  for (const z of [-d / 2, d / 2]) {
    bars([-span / 2, clear, z], [span / 2, clear, z], 9); bars([-span / 2 + 160, clear + h, z], [span / 2 - 160, clear + h, z], 9);
    const n = 8; for (let i = 0; i <= n; i++) { const x = -span / 2 + 160 + i * (span - 320) / n, x0 = -span / 2 + i * span / (n + 1) * 0; void x0; }
    for (let i = 0; i < 9; i++) { const x0 = -span / 2 + i * span / 9, x1 = -span / 2 + (i + 1) * span / 9, top = (x) => Math.max(-span / 2 + 160, Math.min(span / 2 - 160, x)); bars([x0, clear, z], [top((x0 + x1) / 2), clear + h, z], 6); bars([top((x0 + x1) / 2), clear + h, z], [x1, clear, z], 6); }
  }
  for (let i = 0; i <= 9; i++) { const x = -span / 2 + i * span / 9; bars([x, clear, -d / 2], [x, clear, d / 2], 5); }
  const deck = pbox(span, 14, d, FH.trussDeck ??= mat('#d8d3c9')); deck.position.y = clear + 10; G.add(deck);
  void conc;
  const out = mergeStatic(G);
  // the clearance gauge on the far abutment's face to the road (the face the camera sees under the girder): a scale every
  // foot; the posted height lettered on the paper beside the near abutment, clear of the truss's lines
  const seg = [];
  for (const sx of [-1, 1]) { const gx = sx * (span / 2 + 3), gz = 0; seg.push([gx, 0, gz], [gx, clear, gz]); for (let f = 1; f * 30.48 < clear; f++) { const y = f * 30.48, w = f % 5 ? 16 : 34; seg.push([gx, y, gz], [gx - sx * w, y, gz]); } }
  const gl = solidLines(seg, { col: P.terra, w: 1.6, opacity: 1 }); out.add(gl);
  return out;
}

// ---- the truck: tractor and trailer coupled at the kingpin, every wheel its own, the sprung bodies apart from the axles
function truckRig() {
  if (!FH.kit?.truck_chassis) return null;
  const root = new THREE.Group(); root.name = 'truck';
  const tractor = new THREE.Group(), body = new THREE.Group(), cab = new THREE.Group(), trailer = new THREE.Group(), tbody = new THREE.Group(), wheels = [], beacons = [];
  const piece = (name) => { const o = kitPiece(name); o.traverse(m => { if (m.isMesh && m.userData.kitName === 'beacon') beacons.push(m); }); return o; };
  const wheel = (parent, name, x, track, r, steer) => { for (const sz of [1, -1]) { const hold = new THREE.Group(), spin = piece(name); hold.position.set(x, r, sz * track); hold.rotation.y = sz > 0 ? 0 : Math.PI; hold.add(spin); parent.add(hold); wheels.push({ hold, spin, r, sz, steer: !!steer }); } };
  body.add(piece('truck_chassis'));
  const cp = new THREE.Group(); cp.position.set(TD.cabPivot[0], TD.cabPivot[1], 0); cab.position.set(-TD.cabPivot[0], -TD.cabPivot[1], 0); cab.add(piece('truck_cab')); cp.add(cab); body.add(cp);
  tractor.add(body); wheel(tractor, 'wheel_steer', TD.steer.x, TD.steer.z, TD.steer.r, true); for (const x of TD.drive.x) wheel(tractor, 'wheel_drive', x, TD.drive.z, TD.drive.r);
  const bp = new THREE.Group(); bp.position.set(TD.bogie, 0, 0); tbody.position.set(-TD.bogie, 0, 0); tbody.add(piece('truck_trailer'));
  bp.add(tbody); trailer.add(bp); for (const x of TD.trail.x) wheel(trailer, 'wheel_trailer', x, TD.trail.z, TD.trail.r);
  root.add(tractor, trailer);
  return { root, tractor, body, cp, trailer, bp, wheels, beacons };
}
/** The rig with its kingpin at s along a curve, going v cm/s: the tractor's nose on the way ahead, the trailer behind on its bogie's point. */
function rigAt(R, curve, len, s, v, t) {
  const at = (d) => curve.getPointAt(Math.max(0, Math.min(1, (s + d) / len))), k = at(0), ahead = at(TD.steer.x), tail = at(TD.bogie);
  const head = Math.atan2(-(ahead.z - k.z), ahead.x - k.x), tHead = Math.atan2(-(k.z - tail.z), k.x - tail.x);
  R.tractor.position.set(k.x, 0, k.z); R.tractor.rotation.y = head; R.trailer.position.set(k.x, 0, k.z); R.trailer.rotation.y = tHead;
  const far = at(TD.steer.x * 2), steer = Math.atan2(-(far.z - ahead.z), far.x - ahead.x) - head;
  for (const w of R.wheels) { w.spin.rotation.z = -w.sz * s / w.r; if (w.steer) w.hold.rotation.y = (w.sz > 0 ? 0 : Math.PI) + Math.max(-.6, Math.min(.6, steer)); }
  R.cp.position.y = TD.cabPivot[1] + (v < 1 ? .1 * Math.sin(t * 58) : 0);
  for (const b of R.beacons) b.material = v > 5 && Math.sin(t * 9) > 0 ? (FH.beaconOn ??= glowMat('#f2a23a', 1.6)) : (FH.beaconOff ??= mat('#d9a658'));
  const c = Math.cos(tHead), sn = Math.sin(tHead);
  return { deck: [k.x + TD.load * c, TD.deck, k.z - TD.load * sn], yaw: tHead, cab: [k.x + 350 * Math.cos(head), 470, k.z - 350 * Math.sin(head)] };
}
/** A module as it travels: wrapped in film, strapped, its maker's name on its side; a gable roof hinged flat on top. */
function loadOf(m, gable) {
  const G = new THREE.Group(), [L, , W] = m.size;
  const body = moduleOf({ id: 'load', size: [L, H0, W], clad: m.clad, front: 'solid', back: 'solid', left: 'solid', right: 'solid', roof: 'flat' }, { bare: true }); G.add(body);
  let top = H0 + 20;
  if (gable) {
    // the gable's two cassettes folded flat on their ridge hinge, one on the other, wrapped with the module
    for (let i = 0; i < 2; i++) { const c = pbox(L + 20, 16, W * .55, FH.gableFold ??= mat(P.charcoalDeep)); c.position.set(0, H0 + 20 + i * 18, (i ? 1 : -1) * W * .2); G.add(c); }
    const hinge = rod([-L / 2 - 10, H0 + 46, 0], [L / 2 + 10, H0 + 46, 0], 4, FH.rimMat ??= mat(P.charcoal)); G.add(hinge); top = H0 + 56;
  }
  const film = texBox(L + 24, top + 14, W + 24, 'film'); film.position.y = -6; film.material = FH.filmLoad ??= new THREE.MeshStandardMaterial({ color: '#ffffff', map: tex('film'), roughness: .5, transparent: true, opacity: .62, depthWrite: true }); film.castShadow = false; film.userData.noInk = true; G.add(film);
  const mark = decalFront(380, 54, (c) => { c.fillStyle = 'rgba(47,43,39,.85)'; c.font = `600 33px ${FONT}`; let x = 8; for (const ch of 'FIELDHOUSE') { c.fillText(ch, x, 40); x += c.measureText(ch).width + 9; } }, { ppu: 2.6, lit: false }); mark.scale.setScalar(Math.min(1, L / 1150)); mark.position.set(-L * .18, 165, W / 2 + 14); mark.renderOrder = 6; G.add(mark);
  const st = new THREE.Group(); for (const f of [-.36, 0, .36]) { const b = pbox(6, top + 20, W + 30, FH.strap ??= mat(P.terra)); b.position.set(L * f, -4, 0); st.add(b); } mergeStatic(st); G.add(st);
  G.userData.top = top + 8; G.userData.size = [L, top, W];
  return G;
}

/** The loads again for a home: each scene's, its module by turn (set from the clock). */
function lay(S, ch) {
  const pi = Math.round(stopOf(ch.preset, 4)), ci = Math.round(stopOf(ch.clad, 4)), ri = Math.round(stopOf(ch.roof, 2)), key = `${pi}|${ci}|${ri}|${S.scenes.open.rig ? 1 : 0}`;
  if (key === S.key) return;
  S.key = key;
  const spec = homeSpec(pi, ci, ri); S.mods = spec.modules; S.gable = ri > 0;
  for (const id of SITES) {
    const st = S.scenes[id];
    for (const l of st.loads ?? []) l.parent?.remove(l);
    st.loads = S.mods.map(m => { const l = loadOf(m, S.gable); l.visible = false; st.G.add(l); return l; });
  }
}

function update(root, p, ch) {
  const S = root.userData.state, A = root.userData.anchors; if (!S) return;
  lay(S, ch);
  const g = S.g, W = (x, y, z) => [g.position.x + x, y, g.position.z + z];
 const metric = (ch.units ?? 0) > .5;
  if (S.metric !== metric) { S.metric = metric; for (const id of SITES) for (const w of S.scenes[id].words) { w.imp.visible = !metric; w.met.visible = metric; } }
  const at = Math.round(stopOf(ch.site ?? 0, 4)), t = unsmooth(ch.clock ?? 0) * 600;
  if (at !== S.at) { S.at = at; S.t0 = t; for (const [i, id] of SITES.entries()) S.scenes[id].G.visible = i === at; }
  const id = SITES[at], sc = SCENE[id], st = S.scenes[id], R = st.rig;
  // the loop: drive in (eased to its stop), stand, [the steep site: cross onto the crawler and climb], then begin again
  const span = sc.loop, lt = ((t - S.t0) % span + span) % span, n = Math.max(1, S.mods?.length ?? 1), load = Math.floor((t - S.t0) / span) % n;
  st.loads?.forEach((l, i) => { l.visible = i === load; });
  const L = st.loads?.[load], drive = id === 'steep' ? 9 : 10, ease = (k) => k < 1 ? 1 - Math.pow(1 - k, 2.2) : 1;
  let sTr = st.stopS * ease(Math.min(1, lt / drive)), vTr = lt < drive ? 400 : 0;
  // (the steep site's emptied truck pulls away once the module is across, gathering speed, and fades as it goes)
  const away = id === 'steep' ? Math.max(0, lt - 13.3) : 0, goneK = id === 'steep' ? Math.max(0, Math.min(1, (lt - 14.2) / 1.6)) : 0;
  if (away > 0) { sTr = Math.min(st.len - 20, st.stopS + 260 * away * away); vTr = 520 * away; }
  // the escort: ahead of the truck on the same road (22 m, closing to 15 m as they stop), drawing in to the right-hand side over
  // its last 14 m; as a car steers: its rear axle follows, its front one leads, its wheels turned along the way ahead
  if (st.escort) {
    const E = (d) => Math.max(0, Math.min(st.len - 2, d)), end = st.stopS + 1500;
    const lane = (d) => { const u = Math.max(0, Math.min(1, (d - (end - 1400)) / 1300)); return (st.lane ? 110 : 120) * u * u * (3 - 2 * u); };
    const path = (d) => { const u = E(d) / st.len, q = st.way.getPointAt(u), t2 = st.way.getTangentAt(u), o = lane(d); return [q.x - t2.z * o, q.z + t2.x * o]; };
    const s0 = Math.max(0, sTr + 2200 - 700 * Math.min(1, sTr / Math.max(1, st.stopS))) + (away > 0 ? 0 : 0), ax = path(s0 - 175), bx = path(s0 + 175), cx2 = path(s0 + 240), head = Math.atan2(-(bx[1] - ax[1]), bx[0] - ax[0]);
    let st2 = Math.atan2(-(cx2[1] - bx[1]), cx2[0] - bx[0]) - head; while (st2 > Math.PI) st2 -= 2 * Math.PI; while (st2 < -Math.PI) st2 += 2 * Math.PI;
    st.escort.position.set((ax[0] + bx[0]) / 2, 0, (ax[1] + bx[1]) / 2); st.escort.rotation.y = head;
    for (const w of st.wheels ?? []) { if (w.spin) w.spin.rotation.z = -s0 / 38; w.hold.rotation.y = w.front ? Math.max(-.5, Math.min(.5, st2)) : 0; }
    for (const b of st.beacons ?? []) b.material = Math.sin(t * 9) > 0 ? (FH.beaconOn ??= glowMat('#f2a23a', 1.6)) : (FH.beaconOff ??= mat('#d9a658'));
    A.escort = W((ax[0] + bx[0]) / 2, 300, (ax[1] + bx[1]) / 2);
  }
  let pose = null;
  if (R) { pose = rigAt(R, st.way, st.len, sTr, vTr, t); A.truck = W(...pose.cab); }
  // the load on the deck, on the crawler, or carried across between them
  if (L && pose) {
    let lp = [...pose.deck], yaw = pose.yaw;
    if (id === 'steep' && st.crawler) {
      // the crawler waits beside the pullout; at 11 s the module slides across onto it (2 s), at 14 s it climbs
      // (it waits beside where the truck's deck stops: worked out from the stop, not from the truck on its way in)
      const side = 600, kp = st.way.getPointAt(st.stopS / st.len), tl = st.way.getPointAt(Math.max(0, (st.stopS + TD.bogie) / st.len)), sh = Math.atan2(-(kp.z - tl.z), kp.x - tl.x);
      // (on the camera's side of the trailer, so it is seen waiting; the module comes across toward the camera onto it)
      const dk = [kp.x + TD.load * Math.cos(sh), kp.z - TD.load * Math.sin(sh)], bn = [Math.sin(sh), Math.cos(sh)];
      const c0 = [dk[0] + bn[0] * side, 0, dk[1] + bn[1] * side], cyaw = sh;
      const cl = st.climb, k = Math.max(0, Math.min(1, (lt - 17.3) / 5.7)), kk = k * k * (3 - 2 * k);
      let cx = c0[0], cz = c0[2], cy = 0, chead = cyaw, pitch = 0;
      const q0 = cl.getPointAt(0);
      if (lt >= 15.8 && lt < 17.3) {
        // the truck gone, straight across the road where the trailer stood to the climb's foot, turning as it goes
        const f = (lt - 15.8) / 1.5, e = f * f * (3 - 2 * f);
        cx = c0[0] + (q0.x - c0[0]) * e; cz = c0[2] + (q0.z - c0[2]) * e; cy = st.hAt(cx, cz);
        const h1 = Math.atan2(-(q0.z - c0[2]), q0.x - c0[0]), d0 = cl.getTangentAt(0), h2 = Math.atan2(-d0.z, d0.x);
        let da = h1 - cyaw, db = h2 - h1; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; while (db > Math.PI) db -= 2 * Math.PI; while (db < -Math.PI) db += 2 * Math.PI;
        chead = e < .3 ? cyaw + da * (e / .3) : h1 + db * Math.max(0, (e - .7) / .3);
      } else if (lt >= 17.3) {
        // then up it, pitched with the grade
        const s = kk * st.climbLen, q = cl.getPointAt(Math.min(1, s / st.climbLen)), d = cl.getTangentAt(Math.min(1, s / st.climbLen));
        cx = q.x; cz = q.z; cy = st.hAt(q.x, q.z); chead = Math.atan2(-d.z, d.x);
        const q2 = cl.getPointAt(Math.min(1, s / st.climbLen + .02)); pitch = Math.atan2(st.hAt(q2.x, q2.z) - cy, Math.hypot(q2.x - q.x, q2.z - q.z) || 1);
      }
      st.crawlerHold.position.set(cx, cy, cz); st.crawlerHold.rotation.y = chead; st.crawlerTilt.rotation.z = pitch;
      const onC = [cx, cy + 147, cz];
      if (lt < 11) { /* on the truck */ }
      else if (lt < 13) { const f = (lt - 11) / 2, e = f * f * (3 - 2 * f); lp = [pose.deck[0] + (onC[0] - pose.deck[0]) * e, pose.deck[1] + (onC[1] - pose.deck[1]) * e + Math.sin(Math.PI * e) * 30, pose.deck[2] + (onC[2] - pose.deck[2]) * e]; }
      else { lp = onC; yaw = chead; }
      L.rotation.order = 'YXZ'; L.rotation.set(0, yaw, 0); L.position.set(...lp);
      L.rotation.order = 'YXZ'; if (lt >= 13) { L.rotation.set(0, chead, pitch); }
      A.crawler = W(cx, cy + 520, cz);
    } else { L.position.set(...lp); L.rotation.set(0, yaw, 0); }
    A.load = W(L.position.x, L.position.y + L.userData.top + 60, L.position.z);
    // the wooded lane: the clearance envelope (14 ft wide, 14 ft over the road) round the load, as it rides
    if (st.env) {
      // (two boxes, the trailer's and the tractor's, each on its own heading: the whole rig inside 14 ft by 14 ft)
      const hw = 213, y1 = 427, seg = [], boxAt = (cx, cz, yw, u0, u1) => { const c = Math.cos(yw), s = Math.sin(yw), P2 = (u, v, y) => [cx + u * c + v * s, y, cz - u * s + v * c]; const q = [P2(u0, -hw, 2), P2(u1, -hw, 2), P2(u1, hw, 2), P2(u0, hw, 2), P2(u0, -hw, y1), P2(u1, -hw, y1), P2(u1, hw, y1), P2(u0, hw, y1)]; for (const [i, j] of [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]]) seg.push(q[i], q[j]); };
      const kp = R.trailer.position, tr = R.tractor;
      boxAt(kp.x, kp.z, R.trailer.rotation.y, -1640, -360); boxAt(tr.position.x, tr.position.z, tr.rotation.y, -340, 560);
      st.env.geometry.setPositions(seg.flat()); st.env.computeLineDistances();
    }
    // the low bridge: the load's top carried across to the gauge as a terracotta line, its clearance said while under
    if (st.bridge) {
      const B = st.bridge, top = L.position.y + L.userData.top, under = Math.abs((L.position.x - B.at[0]) * B.d[0] + (L.position.z - B.at[1]) * B.d[1]) < 1400;
      const gx = B.at[0] - B.n[0] * (950 + 2) * B.near, gz = B.at[1] - B.n[1] * (950 + 2) * B.near;
      st.gaugeLine.visible = under; if (under) st.gaugeLine.geometry.setPositions([L.position.x, top, L.position.z, gx, top, gz]);
      const word = `${metric ? (S.gable ? '3.99 M' : '3.84 M') : S.gable ? '13′-1″' : '12′-7″'} HIGH · CLEARANCE OK`, wk = `${word}|${under}`;
      if (wk !== st.okKey) { st.okKey = wk; if (st.okWord) st.G.remove(st.okWord); st.okWord = null; if (under) { st.okWord = lettering([{ text: word, px: 14, weight: 700, col: P.terra, track: .14 }, { text: `UNDER THE ${metric ? '4.11 M' : '13′-6″'} POSTED TRUSS`, px: 10.5, weight: 600, col: '#6b645a', track: .14 }], { scale: 4.8, align: 'center', base: 'middle', turn: wayAngle(...(() => { const d = st.curve.getTangentAt(.3); return [d.x, d.z]; })()) }); st.G.add(st.okWord); } }
      // (along the road before the bridge, off its near edge)
      if (st.okWord) { const [wx, wz] = onSheet(-1700, 985); st.okWord.position.set(wx, 4, wz); }
      A.gauge = W(gx, top + 40, gz);
    } else A.gauge = null;
  } else { A.load = null; A.gauge = null; }
  if (id !== 'steep') A.crawler = null;
  A.pad = st.pad ? W(st.pad[0], st.pad[1] + 200, st.pad[2]) : null;
  // ---- the loop's seam: everything that moves fades out over its last 0.8 s and in over its first 0.6 s, so the next
  // load never jumps back into place
  const a = Math.max(0, Math.min(1, lt / .6, (span - lt) / .8));
  for (const o of [R?.root, st.escort, L, st.crawlerHold]) { if (!o) continue; const ao = (o === R?.root || o === st.escort) ? a * (1 - goneK) : a, was = o.userData.fa ?? 1; if (Math.abs(ao - was) > .005 || (ao >= 1 && was < 1)) { fadeTo(o, ao); o.userData.fa = ao; } }
  if (goneK > .98) { A.truck = null; A.escort = null; }
  if (a < .02) { A.truck = null; A.load = null; A.escort = null; A.crawler = null; }
}
