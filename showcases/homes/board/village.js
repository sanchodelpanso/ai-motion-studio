// ==== 05 LIVE (showcases/homes/PLAN.md; refs/1-neighbourhood, sheet-a's last panel): a small neighbourhood of finished
// homes, each from the same five modules in its own cladding and roof, matte canopy trees, dashed paths with people on
// them; the client's home (the Design knobs) among them, its roofs lifted so its rooms show. The evening (the light's
// chips) dims the sun and the paper, lights the windows warm, and lamps glow by the doors. In cm; the drawing lies at
// LAYOUT.live on the sheet.
// Channels: preset, clad, roof (the client's home), dusk (0 day → 1 evening), hl, clock.
// Anchors: yours, plus one for each neighbour (n-1 … n-6).
const O = LAYOUT.panels.live;
const YOURS = [-100, 0, 250];
// the neighbours: [x, z, turn, preset, cladding, roof], round the client's home and inside the drawing's frame
const HOUSES = [
  [-2350, -450, 0, 2, 2, 0], [-650, -2050, Math.PI / 2, 1, 3, 1], [1450, -1350, 0, 3, 1, 0],
  [1900, 1000, -Math.PI / 2, 0, 2, 1], [-2050, 1650, Math.PI, 0, 1, 1], [450, 2450, Math.PI / 2, 1, 0, 0],
];

function build(p) {
  const root = new THREE.Group(), g = new THREE.Group(), A = {}, S = { key: '', halos: [], pools: [], walkers: [] };
  root.userData.anchors = A; root.userData.state = S; g.position.set(O[0], 0, O[1]); root.add(g); S.g = g; stageOf(g, O[0], O[1]);
  const pads = [[YOURS[0], YOURS[2], 1900, 1600, 5], ...HOUSES.map(([x, z, t], i) => { const w = Math.abs(Math.sin(t)) > .5 ? [1500, 1800] : [1800, 1500]; return [x, z, w[0], w[1], i + 11]; })];
  g.add(groundOf({ pads, lawn: true, hills: [[-2200, -3200, 2200, 4], [2600, 3000, 2000, 4], [-200, 3900, 1400, 2.5]], step: .24 }));
  // ---- the neighbours: their homes far from the camera's close look (no rooms), their glass shared so evening lights it
  S.glass = new THREE.MeshStandardMaterial({ color: '#eef2f1', transparent: true, opacity: .12, depthWrite: false, emissive: '#f6c27a', emissiveIntensity: 0, roughness: .4 });
  HOUSES.forEach(([x, z, turn, pi, ci, ri], i) => {
    const h = homeOf(homeSpec(pi, ci, ri), { bare: true });
    h.root.position.set(x, 0, z); h.root.rotation.y = turn; g.add(h.root);
    h.root.traverse(o => { if (o.isMesh && o.material === FH.pane) o.material = S.glass; });
    const top = Math.max(...h.mods.map(m => m.userData.rest[1])) + 340;
    A[`n-${i + 1}`] = [O[0] + x, top, O[1] + z];
    const lamp = glow('#ffc070', 260, 0); lamp.position.set(x + Math.cos(turn) * 700, 120, z - Math.sin(turn) * 700); g.add(lamp); S.halos.push(lamp);
    // the windows' light spilling on the ground in front, in the evening
    const spill = pool('#ffcf8a', 900, 0); spill.position.set(x - Math.sin(turn) * 420, .5, z - Math.cos(turn) * -420); g.add(spill); S.pools.push(spill);
  });
  // ---- the paths: dashed curves from home to home, people walking them on the clock
  const lanes = [
    [[-3200, 1200], [-1700, 700], [-150, 0], [1400, -300], [3200, -100]],
    [[-800, -3000], [-700, -1000], [-150, 0], [400, 1500], [600, 3200]],
  ];
  S.lanes = lanes.map(pts => new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 2, z)), false, 'centripetal', .5));
  for (const c of S.lanes) { const seg = []; for (let i = 0; i < 120; i++) seg.push(c.getPointAt(i / 120).toArray(), c.getPointAt((i + 1) / 120).toArray()); g.add(dotted(seg, { col: P.line, w: 1.1, dash: 26, gap: 22, opacity: .55 })); const e = c.getPointAt(.97), d = c.getTangentAt(.97); g.add(arrowHead([e.x, 3, e.z], [d.x, d.z], P.line, .9)); }
  for (const [lane, u0, speed] of [[0, .1, .012], [0, .55, -.009], [1, .3, .011], [1, .8, -.013]]) { const f = figure({ h: 175, pose: 'walk' }); g.add(f); S.walkers.push({ f, lane, u0, speed }); }
  peopleAt(g, [[YOURS[0] - 650, YOURS[2] + 700, .7], [YOURS[0] - 500, YOURS[2] + 760, 3.6]]);
  // ---- trees: matte canopies round the homes (the neighbourhood's own), ink trees at its edge
  const r = rng(41);
  for (const [x, z, h] of [[-1300, 200, 780], [-1500, -900, 700], [300, -600, 820], [-300, -2600, 760], [2200, -1500, 700], [2900, 1700, 640], [600, 1300, 720], [-1300, 1900, 760], [-3300, 600, 680], [2000, -400, 600], [-1900, -2200, 740], [300, 2700, 660]]) {
    const t = canopyTree({ h: h * (.9 + r() * .2), seed: Math.round(x + z), col: r() < .5 ? P.foliage : '#a6ad8a' }); t.position.set(x, 0, z); g.add(t);
  }
  for (const [x, z, h, sd] of [[-3000, -1900, 620, 3], [2900, -2200, 560, 6], [2700, 2500, 600, 8]]) { const t = canopyTree({ h, seed: sd, col: '#b4ad86' }); t.position.set(x, 0, z); g.add(t); }
  // ---- the drawing's own words, as the sheet letters them: two dimension lines along the cluster's front edges, COMPLETED
  // HOMES along them; SET IN ONE DAY along the client's home; a dashed ring round its lawn
  const dim = (a, b, text) => {
    const d = [b[0] - a[0], b[2] - a[2]], L = Math.hypot(...d), n = [-d[1] / L * 60, d[0] / L * 60];
    g.add(solidLines([a, b, ...slash(a[0], 2, a[2]), ...slash(b[0], 2, b[2]), [a[0] - n[0], 2, a[2] - n[1]], [a[0] + n[0], 2, a[2] + n[1]], [b[0] - n[0], 2, b[2] - n[1]], [b[0] + n[0], 2, b[2] + n[1]]], { col: P.terra, w: 1.1, opacity: .9 }));
    const ang = Math.atan2(-(d[0] - d[1]) * .5 / SQ2, (d[0] + d[1]) / SQ2 * 0 + (d[0] - d[1]) / SQ2) ;
    const sx = (d[0] - d[1]) / SQ2, sy = (d[0] + d[1]) / (2 * SQ2), turn = Math.atan2(-sy, sx);
    const m = [(a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2], l = lettering([{ text, px: 12, weight: 700, col: P.terra, track: .22 }], { scale: 4.8, align: 'center', base: 'bottom', turn: turn > Math.PI / 2 || turn < -Math.PI / 2 ? turn + Math.PI : turn });
    l.position.set(m[0] + n[0] * .8, 2, m[2] + n[1] * .8); g.add(l); void ang;
  };
  dim([-3200, 2, 2500], [-3200, 2, -1300], 'COMPLETED HOMES');
  dim([-2700, 2, 3000], [1900, 2, 3000], 'EACH SET IN ONE DAY');
  { const seg = []; for (let i = 0; i < 64; i++) { const a0 = i / 64 * Math.PI * 2, a1 = (i + 1) / 64 * Math.PI * 2; seg.push([YOURS[0] + Math.cos(a0) * 1200, 3, YOURS[2] + Math.sin(a0) * 1000], [YOURS[0] + Math.cos(a1) * 1200, 3, YOURS[2] + Math.sin(a1) * 1000]); } g.add(dotted(seg, { col: P.terra, w: 1.2, dash: 22, gap: 18, opacity: .8 })); }
  return root;
}

function update(root, p, ch) {
  const S = root.userData.state, A = root.userData.anchors; if (!S) return;
  const g = S.g, pi = Math.round(stopOf(ch.preset, 4)), ci = Math.round(stopOf(ch.clad, 4)), ri = Math.round(stopOf(ch.roof, 2)), key = `${pi}|${ci}|${ri}`;
  // ---- the client's home: built again when its choice changes, its roofs lifted so its rooms show
  if (key !== S.key) {
    S.key = key; if (S.home) g.remove(S.home.root);
    S.home = homeOf(homeSpec(pi, ci, ri), { near: 5600 }); S.home.root.position.set(...YOURS); g.add(S.home.root);
    S.home.root.traverse(o => { if (o.isMesh && o.material === FH.pane) o.material = S.glass; });
  }
  // ---- the evening: the look's dusk, the glass lit, the lamps on
  const dk = eio(Math.max(0, Math.min(1, ch.dusk ?? 0)));
  TUNE.dusk = dk;
  S.glass.opacity = .12 + .8 * dk; S.glass.emissiveIntensity = 1.1 * dk; S.glass.color.set(dk > .02 ? '#f3d9a8' : '#eef2f1');
  for (const h of S.halos) { h.material.opacity = .55 * dk; h.visible = dk > .02; }
  for (const p of S.pools) { p.material.opacity = .5 * dk; p.visible = dk > .02; }
  // ---- people on the paths
  const t = unsmooth(ch.clock ?? 0) * 600;
  for (const w of S.walkers) { const c = S.lanes[w.lane], u = (((w.u0 + t * w.speed) % 1) + 1) % 1, q = c.getPointAt(u), d = c.getTangentAt(u); w.f.position.set(q.x, 0, q.z); w.f.rotation.y = Math.atan2(-d.z, d.x) * (w.speed > 0 ? 1 : 1) + (w.speed > 0 ? 0 : Math.PI); }
  A.yours = [O[0] + YOURS[0], Math.max(...S.home.mods.map(m => m.userData.rest[1])) + 560, O[1] + YOURS[2]];
}
