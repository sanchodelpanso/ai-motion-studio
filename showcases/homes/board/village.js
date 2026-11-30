// ==== 05 LIVE (showcases/homes/PLAN.md; refs/1-neighbourhood, sheet-a's last panel): a small neighbourhood of finished
// homes, each from the same five modules in its own cladding and roof, matte canopy trees, dashed paths with people on
// them; the client's home (the Design knobs) among them, its roofs lifted so its rooms show. The evening (the light's
// chips) dims the sun and the paper, lights the windows warm, and lamps glow by the doors. In cm; the drawing lies at
// LAYOUT.live on the sheet.
// Channels: preset, clad, roof (the client's home), dusk (0 day → 1 evening), hl (a hotspot's piece: 1 your roof's
// solar array, 2 your glazing, 3 your deck; 11-16 a neighbour, ringed), clock (people walking, cloud shadows drifting).
// Anchors: yours, y-roof, y-glass, y-deck, plus one for each neighbour (n-1 … n-6).
// The evening (2026-11-29): the paper a deep slate-blue wash (the look's dusk), long warm pools of light out of every
// window, soffit and path lights, the neighbours dimmed so the client's home leads; by day, faint cloud shadows drift
// across the site, one every 12 s.
const O = LAYOUT.panels.live;
/** A piece of a module's roof (its terrace's glass rail): not a window, so never lit by the evening. */
const underRoof = (o) => { for (let p = o.parent; p; p = p.parent) if (p.name === 'roof') return true; return false; };
const YOURS = [-100, 0, 250];
// the neighbours: [x, z, turn, preset, cladding, roof], round the client's home and inside the drawing's frame
// (each a configuration a visitor can load: the lesson's pins name them)
const HOUSES = [
  [-2350, -450, 0, 2, 1, 0], [-650, -2050, Math.PI / 2, 1, 2, 1], [1450, -1350, 0, 3, 0, 0],
  [1900, 1000, -Math.PI / 2, 0, 2, 1], [-2050, 1650, Math.PI, 0, 3, 1], [450, 2450, Math.PI / 2, 1, 0, 0],
];

function build(p) {
  const root = new THREE.Group(), g = new THREE.Group(), A = {}, S = { key: '', halos: [], pools: [], walkers: [] };
  root.userData.anchors = A; root.userData.state = S; g.position.set(O[0], 0, O[1]); root.add(g); S.g = g; stageOf(g, O[0], O[1]);
  const pads = [[YOURS[0], YOURS[2], 1900, 1600, 5], ...HOUSES.map(([x, z, t], i) => { const w = Math.abs(Math.sin(t)) > .5 ? [1500, 1800] : [1800, 1500]; return [x, z, w[0], w[1], i + 11]; })];
  // ---- the gravel road: a stippled band round the client's lot and out to the drawing's edges, under the lawns
  { const road = decal(8400, 8400, (c, W, D) => {
      const k = W / 8400, P2 = (x, z) => [(x + 4200) * k, (z + 4200) * k], rr = rng(5);
      const draw = () => { c.beginPath(); c.ellipse(...P2(YOURS[0] + 80, YOURS[2] + 60), 1560 * k, 1330 * k, 0, 0, Math.PI * 2); c.stroke(); for (const pts of [[[1500, 300], [2500, 250], [4200, -300]], [[-600, 1500], [-900, 2700], [-700, 4200]], [[-1500, -300], [-2700, 350], [-4200, 900]], [[300, -1200], [200, -2600], [-300, -4200]]]) { c.beginPath(); c.moveTo(...P2(...pts[0])); c.quadraticCurveTo(...P2(...pts[1]), ...P2(...pts[2])); c.stroke(); } };
      c.lineCap = 'round'; c.strokeStyle = 'rgba(138, 128, 110, .5)'; c.lineWidth = 470 * k; draw();
      c.strokeStyle = '#e9e3d6'; c.lineWidth = 452 * k; draw();
      c.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 170000; i++) { c.fillStyle = rr() < .62 ? 'rgba(96,86,70,.5)' : 'rgba(255,255,255,.75)'; const q = 4 + rr() * 5; c.fillRect(rr() * W, rr() * D, q, q); }
    }, { ppu: .42, y: .2, order: 0, lit: false }); road.material.userData.nightK = .82; road.material.polygonOffset = false; g.add(road); }
  g.add(groundOf({ pads, lawn: true, hills: [[-2200, -3200, 2200, 4], [2600, 3000, 2000, 4], [-200, 3900, 1400, 2.5]], step: .24 }));
  // ---- the client's home set apart: its lot tinted warm over its lawn (the accent's soft tone), inside its ring
  { const r = rng(77), mine = decal(2300, 1900, (c, W, D) => {
      const cx = W / 2, cy = D / 2, n = 28, pts = [];
      for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, k = .9 + r() * .1; pts.push([cx + Math.cos(a) * W / 2 * k, cy + Math.sin(a) * D / 2 * k]); }
      c.beginPath(); pts.forEach(([x, y], i) => { const [px, py] = pts[(i + n - 1) % n]; i ? c.quadraticCurveTo(px, py, (x + px) / 2, (y + py) / 2) : c.moveTo(x, y); }); c.closePath();
      c.fillStyle = 'rgba(176, 190, 134, .0)'; c.fill();
    }, { ppu: .9, y: .5, order: 2, lit: false });
    mine.position.x += YOURS[0]; mine.position.z += YOURS[2]; g.add(mine); }
  // ---- the neighbours: their homes far from the camera's close look (no rooms), their glass shared so evening lights it
  S.glass = new THREE.MeshStandardMaterial({ color: '#6f675b', transparent: true, opacity: .72, depthWrite: false, emissive: '#f6c27a', emissiveIntensity: 0, roughness: .4 });
  S.mine = new THREE.MeshStandardMaterial({ color: '#5d574d', transparent: true, opacity: .7, depthWrite: false, emissive: '#ffb04a', emissiveIntensity: 0, roughness: .4 });
  S.myLamp = glow('#ffb860', 300, 0); g.add(S.myLamp);   // (by its porch steps: placed with the home)
  S.mySpill = pool('#ffc070', 1300, 0); S.mySpill.scale.set(1900, 1, 1100); S.mySpill.position.set(YOURS[0], .6, YOURS[2] + 640); g.add(S.mySpill);
  S.dimMats = []; S.rings = [];
  HOUSES.forEach(([x, z, turn, pi, ci, ri], i) => {
    const spec = homeSpec(pi, ci, ri), h = homeOf(spec, { bare: true });
    h.root.position.set(x, 0, z); h.root.rotation.y = turn; g.add(h.root);
    h.root.traverse(o => { if (o.isMesh && o.material === FH.pane && !underRoof(o)) o.material = S.glass; else if (o.isMesh && o.material && !o.material.transparent && o.material.color) { const own = o.material.clone(); own.userData = { base: own.color.clone() }; o.material = own; S.dimMats.push(own); } });
    // the evening's long pools of window light out of each glazed side, toward the front
    const c = Math.cos(turn), sn = Math.sin(turn);
    for (const m of spec.modules) { if (m.at[1] > 100 && m.front !== 'glass') continue; const [L, , Wd] = m.size, out = Wd / 2 + (m.at[1] > 100 ? 420 : 300), lx = m.at[0], lz = m.at[2] + out;
      const pl = pool('#ffb257', 1, 0); pl.scale.set(L * 1.05, 1, m.at[1] > 100 ? 760 : 620); pl.rotation.y = turn; pl.position.set(x + lx * c + lz * sn, .5, z - lx * sn + lz * c); g.add(pl); S.pools.push(pl); }
    // its ring when its hotspot is open
    { const seg = []; for (let k = 0; k < 48; k++) { const a0 = k / 48 * Math.PI * 2, a1 = (k + 1) / 48 * Math.PI * 2; seg.push([x + Math.cos(a0) * 1000, 3, z + Math.sin(a0) * 850], [x + Math.cos(a1) * 1000, 3, z + Math.sin(a1) * 850]); } const ring = dotted(seg, { col: P.terra, w: 2.2, dash: 26, gap: 14, opacity: 1 }); ring.visible = false; g.add(ring); S.rings.push(ring); }
    const top = Math.max(...h.mods.map(m => m.userData.rest[1])) + 340;
    A[`n-${i + 1}`] = [O[0] + x, top, O[1] + z];
    const lamp = glow('#ffc070', 260, 0); lamp.position.set(x + Math.cos(turn) * 700, 120, z - Math.sin(turn) * 700); g.add(lamp); S.halos.push(lamp);
  });
  // ---- the paths: dashed curves from home to home, people walking them on the clock
  // (the lanes are the gravel road's own lines: in from the west, round the client's lot and out east; up from the south,
  // round its west side and out north)
  const lanes = [
    [[-4200, 900], [-2700, 350], [-1560, -250], [-900, -820], [-20, -1020], [1100, -640], [1540, 310], [2500, 250], [4200, -300]],
    [[-700, 4200], [-900, 2700], [-680, 1520], [-1300, 1080], [-1580, 310], [-1100, -640], [-20, -1020], [200, -2600], [-300, -4200]],
  ];
  S.lanes = lanes.map(pts => new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 2, z)), false, 'centripetal', .5));
  for (const c of S.lanes) { const seg = []; for (let i = 0; i < 120; i++) seg.push(c.getPointAt(i / 120).toArray(), c.getPointAt((i + 1) / 120).toArray()); g.add(dotted(seg, { col: P.line, w: 1.1, dash: 26, gap: 22, opacity: .55 })); const e = c.getPointAt(.97), d = c.getTangentAt(.97); g.add(arrowHead([e.x, 3, e.z], [d.x, d.z], P.line, .9)); }
  // (two walkers, each back and forth on a stretch of road east and north of the client's lot: none through the opening's title)
  for (const [lane, a, b, speed, ph] of [[0, .86, .97, .03, 0], [1, .83, .96, .03, .5]]) { const f = figure({ h: 175, pose: 'walk' }); g.add(f); S.walkers.push({ f, lane, a, b, speed, ph }); }
  // path lights: a low bollard every 7 m along each lane, its glow and its pool at evening
  S.paths = [];
  for (const c of S.lanes) for (let u = .06; u < .96; u += .085) { const q = c.getPointAt(u), d = c.getTangentAt(u), x = q.x - d.z * 265, z = q.z + d.x * 265; const post = pbox(10, 70, 10, FH.bollard ??= mat('#5d5a56')); post.position.set(x, 0, z); g.add(post); const gl = glow('#ffc070', 180, 0); gl.position.set(x, 72, z); g.add(gl); const pl = pool('#ffc070', 360, 0); pl.position.set(x, .6, z); g.add(pl); S.paths.push(gl, pl); }
  // cloud shadows: soft dark blots drifting across the drawing by day, one passing every 12 s
  S.clouds = []; for (let i = 0; i < 3; i++) { const cl = pool('#4e4636', 1, .09); cl.scale.set(3200 + i * 500, 1, 2100 + i * 300); cl.renderOrder = 3; g.add(cl); S.clouds.push(cl); }
  // ---- trees: matte canopies round the homes (the neighbourhood's own), ink trees at its edge
  const r = rng(41);
  // (none stands before a home's corner or on the drawing's dimension lines)
  // (each placed where, on Live's view, its trunk and canopy cover no home, keep off the client's ring and lot, the
  // dimension lines, the callout, the paths and one another)
  // (modelled broadleaf trees from the Blender kit, three kinds, each turned and scaled its own way; those by the client's
  // home stand to its left and behind it as the opening frames it, none in front of its glass)
  { const kinds = ['tree_a', 'tree_b', 'tree_c'], list = [];
    for (const [x, z, h] of [[-1660, -1090, 700], [-150, -2860, 760], [2390, -1730, 700], [3250, 1700, 640], [1560, 2100, 720], [-140, 2850, 760], [2450, 140, 600], [-1900, -2200, 740], [-2900, -1880, 620], [2900, -1650, 560], [2700, 2500, 600],
      [-1330, -260, 760], [-1380, 520, 640], [-1050, -900, 700], [1350, 1950, 560]]) list.push([kinds[Math.floor(r() * 3)], x, z, h / 760 * (1.1 + r() * .22), r() * 6.28]);
    plantAt(g, list, S); }
  // ---- cars on the gravel (a saloon and an estate from the Blender kit); a few plants by each neighbour's front
  plantAt(g, [['car', -400, -1150, 1, .2], ['car_b', 240, -1840, 1, 1.42], ['car', 1560, 620, 1, 1.75], ['car_b', -1650, 1250, 1, 2.6]], S);
  { const list = [], rr = rng(31);
    for (const [x, z, turn] of HOUSES) { const c = Math.cos(turn), sn = Math.sin(turn);
      for (const [name, lx, lz, sc] of [['grass_a', 660, 330, 1.1], ['shrub_b', 670, 130, 1.1], ['spiky_a', -650, 450, 1], ['ground_b', 640, -120, 1.2], ['grass_b', -660, 250, 1.1]]) list.push([name, x + lx * c + lz * sn, z - lx * sn + lz * c, sc * (.9 + rr() * .3), rr() * 6]); }
    plantAt(g, list, S); }
  // ---- the drawing's own words, as the sheet letters them: two dimension lines along the cluster's front edges, COMPLETED
  // HOMES along them; SET IN ONE DAY along the client's home; a dashed ring round its lawn
  S.dayInk = []; S.nightInk = [];
  const dim = (a, b, text, f = .5) => { for (const night of [false, true]) dimOne(a, b, text, f, night); };
  const dimOne = (a, b, text, f, night) => {
    const col = night ? '#f2b49c' : P.terra, d = [b[0] - a[0], b[2] - a[2]], L = Math.hypot(...d), n = [-d[1] / L * 60, d[0] / L * 60];
    const ln = solidLines([a, b, ...slash(a[0], 2, a[2]), ...slash(b[0], 2, b[2]), [a[0] - n[0], 2, a[2] - n[1]], [a[0] + n[0], 2, a[2] + n[1]], [b[0] - n[0], 2, b[2] - n[1]], [b[0] + n[0], 2, b[2] + n[1]]], { col, w: 1.1, opacity: .9 });
    const hold = new THREE.Group(), near = lod(new THREE.Group(), 7000); hold.add(ln); near.add(hold); g.add(near); (night ? S.nightInk : S.dayInk).push(hold);
    const ang = Math.atan2(-(d[0] - d[1]) * .5 / SQ2, (d[0] + d[1]) / SQ2 * 0 + (d[0] - d[1]) / SQ2) ;
    const sx = (d[0] - d[1]) / SQ2, sy = (d[0] + d[1]) / (2 * SQ2), turn = Math.atan2(-sy, sx);
    const m = [a[0] + (b[0] - a[0]) * f, 0, a[2] + (b[2] - a[2]) * f], l = lettering([{ text, px: 12, weight: 700, col, track: .22 }], { scale: 4.8, align: 'center', base: 'bottom', turn: turn > Math.PI / 2 || turn < -Math.PI / 2 ? turn + Math.PI : turn });
    l.position.set(m[0] + n[0] * .8, 2, m[2] + n[1] * .8); hold.add(l); void ang;   // (close up only: too small to read on the whole sheet, as the sheet's own words)
  };
  dim([-3700, 2, 2000], [-3700, 2, -1000], 'COMPLETED HOMES', .3);
  dim([-2100, 2, 3700], [1700, 2, 3700], 'EACH SET IN ONE DAY', .3);
  { const seg = []; for (let i = 0; i < 64; i++) { const a0 = i / 64 * Math.PI * 2, a1 = (i + 1) / 64 * Math.PI * 2; seg.push([YOURS[0] + Math.cos(a0) * 1200, 3, YOURS[2] + Math.sin(a0) * 1000], [YOURS[0] + Math.cos(a1) * 1200, 3, YOURS[2] + Math.sin(a1) * 1000]); } g.add(dotted(seg, { col: P.line, w: 1.1, dash: 22, gap: 16, opacity: .7 })); }
  return root;
}

/**
 * The client's lot planted for the home that stands on it (in the home's own cm): a mulch bed hugging its front, right
 * of the deck, and round its right end; in it shrubs, grasses, spiky plants and groundcover, the tall ones by the wall;
 * tufts by its left end; stepping stones from the deck's steps toward the road; stools and a low table on the lawn.
 */
function lotOf(spec, S) {
  const G = new THREE.Group(), rr = rng(19 + spec.modules.length), ground = spec.modules.filter(m => m.at[1] === 0);
  const zb = ground.some(m => m.at[0] > 0 && m.at[2] < 0) ? -430 : -10, dx = spec.porch ? spec.porch.at[0] + spec.porch.size[0] / 2 + 20 : -200;
  const outline = rounded([[dx, 424], [dx, 620], [420, 670], [670, 660], [800, 540], [820, 180], [800, zb - 60], [604, zb - 60], [604, 424]], [0, 70, 120, 110, 110, 120, 70, 0, 0], 6);
  const bed = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape(outline.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: 5, bevelEnabled: false }).rotateX(-Math.PI / 2), FH.mulchMat ??= mat('#6f5a47', { rough: 1 }));
  bed.receiveShadow = true; bed.castShadow = false; G.add(bed);
  // (spaced so the mulch shows between them: grasses and spiky plants as many as shrubs)
  const tall = ['grass_a', 'shrub_a', 'spiky_a', 'grass_a', 'shrub_b', 'spiky_a'], low = ['ground_b', 'spiky_b', 'grass_b', 'ground_b', 'grass_b', 'spiky_b'], list = [];
  // the right end: a tall row by the wall, a low one outside it
  for (let z = zb, i = 0; z < 560; z += 128, i++) { list.push([tall[i % 6], 655 + rr() * 20, z + rr() * 30, .8 + rr() * .3, rr() * 6]); list.push([low[(i + 2) % 6], 748 + rr() * 24, z + 64 + rr() * 30, .8 + rr() * .3, rr() * 6]); }
  // the front, right of the deck
  for (let x = dx + 50, i = 0; x < 600; x += 124, i++) { list.push([tall[(i + 3) % 6], x + rr() * 20, 470 + rr() * 20, .75 + rr() * .3, rr() * 6]); list.push([low[i % 6], x + 62 + rr() * 24, 585 + rr() * 24, .8 + rr() * .3, rr() * 6]); }
  // tufts by the left end and the deck's far corner
  for (const [x, z, k] of [[-690, 200, 'grass_a'], [-700, 60, 'spiky_a'], [-680, 330, 'ground_b'], [-650, 480, 'grass_b']]) list.push([k, x, z, .9 + rr() * .3, rr() * 6]);
  plantAt(G, list, S);
  // stepping stones from the foot of the deck's steps toward the road
  const stone = FH.stoneMat2 ??= mat('#b3ad9f'), sx = spec.porch ? spec.porch.at[0] - spec.porch.size[0] / 2 + 120 : -470, sz = spec.porch ? spec.porch.at[1] + spec.porch.size[1] / 2 + 130 : 800;
  for (let i = 0; i < 5; i++) { const st = new THREE.Mesh(shared('stepstone2', () => new THREE.CylinderGeometry(33, 36, 6, 9)), stone); st.position.set(sx - i * 8 - (i % 2) * 30, 3, sz + i * 74); st.rotation.y = i * 1.3; st.scale.set(1.1, 1, .8); st.receiveShadow = true; G.add(st); }
  // two stools and a low table on the lawn in front of the bed
  const wood = FH.stoolMat2 ??= mat('#9c7b5a'); for (const [x, z, r, h] of [[330, 770, 30, 44], [255, 800, 17, 40], [395, 815, 17, 40], [330, 850, 17, 40]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r * .85, h, 14).translate(0, h / 2, 0), wood); c.position.set(x, 0, z); c.castShadow = c.receiveShadow = true; G.add(c); }
  return G;
}

function update(root, p, ch) {
  const S = root.userData.state, A = root.userData.anchors; if (!S) return;
  const g = S.g, pi = Math.round(stopOf(ch.preset, 4)), ci = Math.round(stopOf(ch.clad, 4)), ri = Math.round(stopOf(ch.roof, 2)), key = `${pi}|${ci}|${ri}`;
  // ---- the client's home: built again when its choice changes, its roofs lifted so its rooms show
  if (key !== S.key) {
    S.key = key; if (S.home) g.remove(S.home.root);
    const spec = homeSpec(pi, ci, ri); S.home = homeOf(spec, { near: 5600, lived: true }); S.home.root.position.set(...YOURS); g.add(S.home.root);
    const pc = spec.porch ? [spec.porch.at[0] - spec.porch.size[0] / 2 + 120, spec.porch.at[1] + spec.porch.size[1] / 2 + 90] : [-450, 700];
    S.myLamp.position.set(YOURS[0] + pc[0], 110, YOURS[2] + pc[1]);
    S.home.root.traverse(o => { if (o.isMesh && (o.material === FH.pane || o.material === S.glass) && !underRoof(o)) o.material = S.mine; });
    if (S.lot) g.remove(S.lot); S.lot = lotOf(spec, S); S.lot.position.set(...YOURS); g.add(S.lot);
    // the solar-ready roof: an 8.4 kW array on the top modules (racked on a flat roof, flush on a gable's front slope)
    // the solar-ready roof: an 8.4 kW array on the largest top module, mounted in its roof (flush on a gable's front
    // slope, racked in two rows on a flat deck), so it lies on the roof whatever the roof does
    for (const gl of S.soffit ?? []) g.remove(gl);
    const top = Math.max(...spec.modules.map(m => m.at[1])), pv = S.pvMat = mat('#2c313a', { own: true, rough: .4 }), frameM = FH.pvFrame ??= mat('#c9c6bf');
    const tmod = S.home.mods.filter(m => m.userData.rest[1] === top + B).sort((a, b) => b.userData.spec.size[0] - a.userData.spec.size[0] || b.userData.rest[2] - a.userData.rest[2])[0];
    S.solar = new THREE.Group();
    { const [L, , Wd] = tmod.userData.spec.size, n = Math.floor((L - 160) / 110);
      if (ri > 0) { const rise = Wd * .42, half = Wd / 2 + 22, ang = Math.atan2(rise, half), slope = Math.hypot(half, rise), fr = new THREE.Group(); fr.position.set(0, rise / 2 + 9, half / 2); fr.rotation.x = ang; for (let k = 0; k < n; k++) { const pnl = pbox(100, 4, slope * .6, pv); pnl.position.set(-L / 2 + 135 + k * 110, 9, -slope * .05); fr.add(pnl); } S.solar.add(fr); }
      // (a flat roof: two rows of large panels lying flush, clear of the skylight, inside the rim)
      else { const m = L >= 1150 ? 4 : 3, c = L * .2; for (let r = 0; r < 2; r++) for (let k = 0; k < m; k++) { const pnl = pbox(168, 5, 104, pv); pnl.position.set(c + (k - (m - 1) / 2) * 176, 22, -56 + r * 112); S.solar.add(pnl); } void frameM; }
      tmod.userData.roof.add(S.solar); }
    S.soffit = []; for (const m of spec.modules.filter(m => m.front === 'glass')) { const gl = glow('#ffd28a', 220, 0); gl.position.set(YOURS[0] + m.at[0], m.at[1] + B + m.size[1] - 20, YOURS[2] + m.at[2] + m.size[2] / 2 + 30); g.add(gl); S.soffit.push(gl); }
    const liv = spec.modules.find(m => m.room === 'living') ?? spec.modules[0], tm = tmod.userData.spec;
    S.yAnch = { roof: [YOURS[0] + tm.at[0] - tm.size[0] * .2, tm.at[1] + B + H0 + 90, YOURS[2] + tm.at[2]], glass: [YOURS[0] + liv.at[0] + liv.size[0] * .34, 150, YOURS[2] + liv.at[2] + liv.size[2] / 2 + 10], deck: spec.porch ? [YOURS[0] + spec.porch.at[0] - 150, 55, YOURS[2] + spec.porch.at[1] + 60] : null };
  }
  // ---- the evening: the look's dusk, the glass lit, the lamps on
  const dk = eio(Math.max(0, Math.min(1, ch.dusk ?? 0))), hl = Math.round(ch.hl ?? 0);
  TUNE.dusk = dk;
  // the neighbours dimmed toward their silhouettes in the evening, so the client's lit home leads
  if (S.dimK !== dk) {
    S.dimK = dk; for (const m of S.dimMats) m.color.copy(m.userData.base).multiplyScalar(1 - .42 * dk);
    // the lawns and the lots printed on the paper (unlit prints) go down with it toward the slate wash
    if (!S.prints) { S.prints = []; g.traverse(o => { if (o.isMesh && o.userData.print && o.material?.isMeshBasicMaterial) { o.material.userData.base ??= o.material.color.clone(); S.prints.push(o.material); } }); }
    for (const m of S.prints) m.color.copy(m.userData.base).lerp(new THREE.Color('#5d6a80'), (m.userData.nightK ?? .55) * dk);
    for (const n of ['foliage_l', 'foliage_m', 'foliage_d', 'trunk', 'carpaint', 'carpaint2', 'grass', 'blade']) { const m = kitMat(n); m.userData.day ??= m.color.clone(); m.color.copy(m.userData.day).lerp(new THREE.Color('#3f4a58'), .5 * dk); }
  }
  for (const h of S.dayInk) h.visible = dk < .5; for (const h of S.nightInk) h.visible = dk >= .5;
  for (const gl of S.paths) { gl.material.opacity = (gl.isSprite ? .8 : .55) * dk; gl.visible = dk > .02; }
  for (const gl of S.soffit ?? []) { gl.material.opacity = .9 * dk; gl.visible = dk > .02; }
  // the hotspots: the array, the glass, the deck lit when theirs is open; a neighbour ringed
  if (S.pvMat) { S.pvMat.emissive.set(hl === 1 ? P.terra : '#000000'); S.pvMat.emissiveIntensity = hl === 1 ? .6 : 0; }
  S.rings.forEach((r, i) => { r.visible = hl === 11 + i; });
  // (the neighbours' windows lit low, so the client's home leads the evening)
  S.glass.opacity = .72; S.glass.emissiveIntensity = .5 * dk; S.glass.color.set('#6f675b').lerp(new THREE.Color('#b8a88c'), dk);
  // the client's home lit warmer and brighter than its neighbours (its rooms still seen through its glass)
  S.mine.opacity = .7 + .06 * dk; S.mine.emissiveIntensity = 1.7 * dk; S.mine.color.set('#5d574d').lerp(new THREE.Color('#ffd089'), dk);
  S.myLamp.material.opacity = .85 * dk; S.myLamp.visible = dk > .02; S.mySpill.material.opacity = .7 * dk; S.mySpill.visible = dk > .02;
  for (const h of S.halos) { h.material.opacity = .55 * dk; h.visible = dk > .02; }
  for (const p of S.pools) { p.material.opacity = .26 * dk; p.visible = dk > .02; }
  // ---- people on the paths
  const t = unsmooth(ch.clock ?? 0) * 600;
  sway(S, t);
  for (const w of S.walkers) { const c = S.lanes[w.lane], k = ((t * w.speed + w.ph) % 2 + 2) % 2, fwd = k < 1, u = w.a + (w.b - w.a) * (fwd ? k : 2 - k), q = c.getPointAt(u), d = c.getTangentAt(u); w.f.position.set(q.x - d.z * 150, 0, q.z + d.x * 150); w.f.rotation.y = Math.atan2(-d.z, d.x) + (fwd ? 0 : Math.PI); }
  A.yours = [O[0] + YOURS[0], Math.max(...S.home.mods.map(m => m.userData.rest[1])) + 560, O[1] + YOURS[2]];
  const ya = S.yAnch ?? {}; A['y-roof'] = ya.roof ? [O[0] + ya.roof[0], ya.roof[1], O[1] + ya.roof[2]] : null; A['y-glass'] = ya.glass ? [O[0] + ya.glass[0], ya.glass[1], O[1] + ya.glass[2]] : null; A['y-deck'] = ya.deck ? [O[0] + ya.deck[0], ya.deck[1], O[1] + ya.deck[2]] : null;
  S.mine.emissiveIntensity = Math.max(S.mine.emissiveIntensity, hl === 2 ? 1.2 : 0); if (hl === 2 && dk < .02) { S.mine.opacity = .6; S.mine.color.set('#ffd089'); }
  // the cloud shadows by day: across the drawing from its top left, staggered so one passes every 12 s
  for (const [i, cl] of S.clouds.entries()) { const u = ((t / 36 + i / 3) % 1 + 1) % 1, [sx, sy] = [-4200 + u * 8400, -1400 + i * 1100 + u * 600], [x, z] = onSheet(sx, sy); cl.position.set(x, .9, z); cl.material.opacity = .085 * (1 - dk) * Math.sin(Math.PI * u); cl.visible = dk < .98; }
}
