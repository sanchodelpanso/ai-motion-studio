// ==== 05 LIVE (showcases/homes/PLAN.md; refs/1-neighbourhood, sheet-a's last panel): a small neighbourhood of finished
// homes, each from the same five modules in its own cladding and roof, matte canopy trees, dashed paths with people on
// them; the client's home (the Design knobs) among them, its roofs lifted so its rooms show. The evening (the light's
// chips) dims the sun and the paper, lights the windows warm, and lamps glow by the doors. In cm; the drawing lies at
// LAYOUT.live on the sheet.
// Channels: preset, clad, roof (the client's home), dusk (0 day → 1 evening), hl, clock.
// Anchors: yours, plus one for each neighbour (n-1 … n-6).
const O = LAYOUT.panels.live;
const YOURS = [-150, 0, 950];
// the neighbours: [x, z, turn, preset, cladding, roof]
const HOUSES = [
  [-2350, -250, 0, 2, 2, 0], [-800, -1750, Math.PI / 2, 1, 3, 1], [1150, -1250, 0, 3, 1, 0],
  [2250, 650, -Math.PI / 2, 0, 2, 1], [-2500, 2050, Math.PI, 0, 1, 1], [1500, 2300, Math.PI / 2, 1, 0, 0],
];

function build(p) {
  const root = new THREE.Group(), g = new THREE.Group(), A = {}, S = { key: '', halos: [], walkers: [] };
  root.userData.anchors = A; root.userData.state = S; g.position.set(O[0], 0, O[1]); root.add(g); S.g = g;
  const pads = [[YOURS[0], YOURS[2], 1900, 1600, 5], ...HOUSES.map(([x, z, t], i) => { const w = Math.abs(Math.sin(t)) > .5 ? [1500, 1800] : [1800, 1500]; return [x, z, w[0], w[1], i + 11]; })];
  g.add(groundOf({ pads, hills: [[-2200, -3200, 2200, 4], [2600, 3000, 2000, 4], [-200, 3900, 1400, 2.5]], step: .24 }));
  // ---- the neighbours: their homes far from the camera's close look (no rooms), their glass shared so evening lights it
  S.glass = new THREE.MeshStandardMaterial({ color: '#eef2f1', transparent: true, opacity: .12, depthWrite: false, emissive: '#f6c27a', emissiveIntensity: 0, roughness: .4 });
  HOUSES.forEach(([x, z, turn, pi, ci, ri], i) => {
    const h = homeOf(homeSpec(pi, ci, ri), { bare: true });
    h.root.position.set(x, 0, z); h.root.rotation.y = turn; g.add(h.root);
    h.root.traverse(o => { if (o.isMesh && o.material === FH.pane) o.material = S.glass; });
    const top = Math.max(...h.mods.map(m => m.userData.rest[1])) + 340;
    A[`n-${i + 1}`] = [O[0] + x, top, O[1] + z];
    const lamp = glow('#ffc070', 260, 0); lamp.position.set(x + Math.cos(turn) * 700, 120, z - Math.sin(turn) * 700); g.add(lamp); S.halos.push(lamp);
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
  treesAt(g, [[-3500, -2000, 620, 'round', 3], [3500, -2300, 560, 'bare', 6], [3600, 2900, 600, 'round', 8]]);
  // ---- the drawing's own words: completed homes, set in a day
  const words = (text, sx, sy) => { const q = onSheet(sx, sy), l = lettering([{ text, px: 14, weight: 600, col: P.terra, track: .22 }], { scale: 5.6, align: 'center' }); l.position.set(q[0], 0, q[1]); g.add(l); };
  words('COMPLETED HOMES · EACH SET IN ONE DAY', -1500, 2050);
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
    S.lines?.parent?.remove(S.lines);
    const seg = []; for (const m of S.home.mods) { const [L, , W] = m.userData.spec.size, [x, y, z] = m.userData.rest; for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) seg.push([x + sx * L / 2, y + H0, z + sz * W / 2], [x + sx * L / 2, y + H0 + 170, z + sz * W / 2]); m.userData.roof.position.y = H0 + 170; }
    S.lines = dotted(seg, { col: P.line, w: 1, dash: 10, gap: 10, opacity: .7 }); S.home.root.add(S.lines);
  }
  // ---- the evening: the look's dusk, the glass lit, the lamps on
  const dk = eio(Math.max(0, Math.min(1, ch.dusk ?? 0)));
  TUNE.dusk = dk;
  S.glass.opacity = .12 + .8 * dk; S.glass.emissiveIntensity = 1.1 * dk; S.glass.color.set(dk > .02 ? '#f3d9a8' : '#eef2f1');
  for (const h of S.halos) { h.material.opacity = .55 * dk; h.visible = dk > .02; }
  // ---- people on the paths
  const t = unsmooth(ch.clock ?? 0) * 600;
  for (const w of S.walkers) { const c = S.lanes[w.lane], u = (((w.u0 + t * w.speed) % 1) + 1) % 1, q = c.getPointAt(u), d = c.getTangentAt(u); w.f.position.set(q.x, 0, q.z); w.f.rotation.y = Math.atan2(-d.z, d.x) * (w.speed > 0 ? 1 : 1) + (w.speed > 0 ? 0 : Math.PI); }
  A.yours = [O[0] + YOURS[0], Math.max(...S.home.mods.map(m => m.userData.rest[1])) + 560, O[1] + YOURS[2]];
}
