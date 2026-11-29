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
  [-2350, -450, 0, 2, 1, 0], [-650, -2050, Math.PI / 2, 1, 2, 1], [1450, -1350, 0, 3, 3, 0],
  [1900, 1000, -Math.PI / 2, 0, 2, 1], [-2050, 1650, Math.PI, 0, 3, 1], [450, 2450, Math.PI / 2, 1, 0, 0],
];

function build(p) {
  const root = new THREE.Group(), g = new THREE.Group(), A = {}, S = { key: '', halos: [], pools: [], walkers: [] };
  root.userData.anchors = A; root.userData.state = S; g.position.set(O[0], 0, O[1]); root.add(g); S.g = g; stageOf(g, O[0], O[1]);
  const pads = [[YOURS[0], YOURS[2], 1900, 1600, 5], ...HOUSES.map(([x, z, t], i) => { const w = Math.abs(Math.sin(t)) > .5 ? [1500, 1800] : [1800, 1500]; return [x, z, w[0], w[1], i + 11]; })];
  g.add(groundOf({ pads, lawn: true, hills: [[-2200, -3200, 2200, 4], [2600, 3000, 2000, 4], [-200, 3900, 1400, 2.5]], step: .24 }));
  // ---- the client's home set apart: its lot tinted warm over its lawn (the accent's soft tone), inside its ring
  { const r = rng(77), mine = decal(2300, 1900, (c, W, D) => {
      const cx = W / 2, cy = D / 2, n = 28, pts = [];
      for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, k = .9 + r() * .1; pts.push([cx + Math.cos(a) * W / 2 * k, cy + Math.sin(a) * D / 2 * k]); }
      c.beginPath(); pts.forEach(([x, y], i) => { const [px, py] = pts[(i + n - 1) % n]; i ? c.quadraticCurveTo(px, py, (x + px) / 2, (y + py) / 2) : c.moveTo(x, y); }); c.closePath();
      c.fillStyle = 'rgba(214, 160, 142, .34)'; c.fill(); c.lineWidth = 2.4; c.strokeStyle = 'rgba(155, 74, 51, .35)'; c.stroke();
    }, { ppu: .9, y: .5, order: 2, lit: false });
    mine.position.x += YOURS[0]; mine.position.z += YOURS[2]; g.add(mine); }
  // ---- the neighbours: their homes far from the camera's close look (no rooms), their glass shared so evening lights it
  S.glass = new THREE.MeshStandardMaterial({ color: '#eef2f1', transparent: true, opacity: .12, depthWrite: false, emissive: '#f6c27a', emissiveIntensity: 0, roughness: .4 });
  S.mine = new THREE.MeshStandardMaterial({ color: '#eef2f1', transparent: true, opacity: .12, depthWrite: false, emissive: '#ffb04a', emissiveIntensity: 0, roughness: .4 });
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
  const lanes = [
    [[-3200, 1200], [-1700, 700], [-150, 0], [1400, -300], [3200, -100]],
    [[-800, -3000], [-700, -1000], [-150, 0], [400, 1500], [600, 3200]],
  ];
  S.lanes = lanes.map(pts => new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 2, z)), false, 'centripetal', .5));
  for (const c of S.lanes) { const seg = []; for (let i = 0; i < 120; i++) seg.push(c.getPointAt(i / 120).toArray(), c.getPointAt((i + 1) / 120).toArray()); g.add(dotted(seg, { col: P.line, w: 1.1, dash: 26, gap: 22, opacity: .55 })); const e = c.getPointAt(.97), d = c.getTangentAt(.97); g.add(arrowHead([e.x, 3, e.z], [d.x, d.z], P.line, .9)); }
  for (const [lane, u0, speed] of [[0, .1, .012], [0, .55, -.009], [1, .3, .011], [1, .8, -.013]]) { const f = figure({ h: 175, pose: 'walk' }); g.add(f); S.walkers.push({ f, lane, u0, speed }); }
  // path lights: a low bollard every 7 m along each lane, its glow and its pool at evening
  S.paths = [];
  for (const c of S.lanes) for (let u = .06; u < .96; u += .085) { const q = c.getPointAt(u), d = c.getTangentAt(u), x = q.x - d.z * 140, z = q.z + d.x * 140; const post = pbox(10, 70, 10, FH.bollard ??= mat('#5d5a56')); post.position.set(x, 0, z); g.add(post); const gl = glow('#ffc070', 180, 0); gl.position.set(x, 72, z); g.add(gl); const pl = pool('#ffc070', 360, 0); pl.position.set(x, .6, z); g.add(pl); S.paths.push(gl, pl); }
  // cloud shadows: soft dark blots drifting across the drawing by day, one passing every 12 s
  S.clouds = []; for (let i = 0; i < 3; i++) { const cl = pool('#4e4636', 1, .09); cl.scale.set(3200 + i * 500, 1, 2100 + i * 300); cl.renderOrder = 3; g.add(cl); S.clouds.push(cl); }
  peopleAt(g, [[YOURS[0] - 650, YOURS[2] + 700, .7], [YOURS[0] - 500, YOURS[2] + 760, 3.6]]);
  // ---- trees: matte canopies round the homes (the neighbourhood's own), ink trees at its edge
  const r = rng(41);
  // (none stands before a home's corner or on the drawing's dimension lines)
  // (each placed where, on Live's view, its trunk and canopy cover no home, keep off the client's ring and lot, the
  // dimension lines, the callout, the paths and one another)
  for (const [x, z, h] of [[-1660, -1090, 700], [-150, -2860, 760], [2390, -1730, 700], [3250, 1700, 640], [1560, 2100, 720], [-140, 2850, 760], [2450, 140, 600], [-1900, -2200, 740]]) {
    const t = canopyTree({ h: h * (.9 + r() * .2), seed: Math.round(x + z), col: r() < .5 ? P.foliage : '#a6ad8a' }); t.position.set(x, 0, z); g.add(t);
  }
  for (const [x, z, h, sd] of [[-2900, -1880, 620, 3], [2900, -1650, 560, 6], [2700, 2500, 600, 8]]) { const t = canopyTree({ h, seed: sd, col: '#b4ad86' }); t.position.set(x, 0, z); g.add(t); }
  // ---- the drawing's own words, as the sheet letters them: two dimension lines along the cluster's front edges, COMPLETED
  // HOMES along them; SET IN ONE DAY along the client's home; a dashed ring round its lawn
  S.dayInk = []; S.nightInk = [];
  const dim = (a, b, text, f = .5) => { for (const night of [false, true]) dimOne(a, b, text, f, night); };
  const dimOne = (a, b, text, f, night) => {
    const col = night ? '#f2b49c' : P.terra, d = [b[0] - a[0], b[2] - a[2]], L = Math.hypot(...d), n = [-d[1] / L * 60, d[0] / L * 60];
    const ln = solidLines([a, b, ...slash(a[0], 2, a[2]), ...slash(b[0], 2, b[2]), [a[0] - n[0], 2, a[2] - n[1]], [a[0] + n[0], 2, a[2] + n[1]], [b[0] - n[0], 2, b[2] - n[1]], [b[0] + n[0], 2, b[2] + n[1]]], { col, w: 1.1, opacity: .9 });
    const hold = new THREE.Group(); hold.add(ln); g.add(lod(hold, 7000)); (night ? S.nightInk : S.dayInk).push(hold);
    const ang = Math.atan2(-(d[0] - d[1]) * .5 / SQ2, (d[0] + d[1]) / SQ2 * 0 + (d[0] - d[1]) / SQ2) ;
    const sx = (d[0] - d[1]) / SQ2, sy = (d[0] + d[1]) / (2 * SQ2), turn = Math.atan2(-sy, sx);
    const m = [a[0] + (b[0] - a[0]) * f, 0, a[2] + (b[2] - a[2]) * f], l = lettering([{ text, px: 12, weight: 700, col, track: .22 }], { scale: 4.8, align: 'center', base: 'bottom', turn: turn > Math.PI / 2 || turn < -Math.PI / 2 ? turn + Math.PI : turn });
    l.position.set(m[0] + n[0] * .8, 2, m[2] + n[1] * .8); hold.add(l); void ang;   // (close up only: too small to read on the whole sheet, as the sheet's own words)
  };
  dim([-3700, 2, 2000], [-3700, 2, -1000], 'COMPLETED HOMES', .3);
  dim([-2100, 2, 3700], [1700, 2, 3700], 'EACH SET IN ONE DAY', .3);
  { const seg = []; for (let i = 0; i < 64; i++) { const a0 = i / 64 * Math.PI * 2, a1 = (i + 1) / 64 * Math.PI * 2; seg.push([YOURS[0] + Math.cos(a0) * 1200, 3, YOURS[2] + Math.sin(a0) * 1000], [YOURS[0] + Math.cos(a1) * 1200, 3, YOURS[2] + Math.sin(a1) * 1000]); } g.add(dotted(seg, { col: P.terra, w: 2.2, dash: 26, gap: 14, opacity: 1 })); }
  return root;
}

function update(root, p, ch) {
  const S = root.userData.state, A = root.userData.anchors; if (!S) return;
  const g = S.g, pi = Math.round(stopOf(ch.preset, 4)), ci = Math.round(stopOf(ch.clad, 4)), ri = Math.round(stopOf(ch.roof, 2)), key = `${pi}|${ci}|${ri}`;
  // ---- the client's home: built again when its choice changes, its roofs lifted so its rooms show
  if (key !== S.key) {
    S.key = key; if (S.home) g.remove(S.home.root);
    const spec = homeSpec(pi, ci, ri); S.home = homeOf(spec, { near: 5600 }); S.home.root.position.set(...YOURS); g.add(S.home.root);
    const pc = spec.porch ? [spec.porch.at[0] - spec.porch.size[0] / 2 + 120, spec.porch.at[1] + spec.porch.size[1] / 2 + 90] : [-450, 700];
    S.myLamp.position.set(YOURS[0] + pc[0], 110, YOURS[2] + pc[1]);
    S.home.root.traverse(o => { if (o.isMesh && (o.material === FH.pane || o.material === S.glass) && !underRoof(o)) o.material = S.mine; });
    // the solar-ready roof: an 8.4 kW array on the top modules (racked on a flat roof, flush on a gable's front slope)
    // the solar-ready roof: an 8.4 kW array on the largest top module, mounted in its roof (flush on a gable's front
    // slope, racked in two rows on a flat deck), so it lies on the roof whatever the roof does
    for (const gl of S.soffit ?? []) g.remove(gl);
    const top = Math.max(...spec.modules.map(m => m.at[1])), pv = S.pvMat = mat('#3d4552', { own: true, rough: .45 }), frameM = FH.pvFrame ??= mat('#c9c6bf');
    const tmod = S.home.mods.filter(m => m.userData.rest[1] === top + B).sort((a, b) => b.userData.spec.size[0] - a.userData.spec.size[0] || b.userData.rest[2] - a.userData.rest[2])[0];
    S.solar = new THREE.Group();
    { const [L, , Wd] = tmod.userData.spec.size, n = Math.floor((L - 160) / 110);
      if (ri > 0) { const rise = Wd * .42, half = Wd / 2 + 22, ang = Math.atan2(rise, half), slope = Math.hypot(half, rise), fr = new THREE.Group(); fr.position.set(0, rise / 2 + 9, half / 2); fr.rotation.x = ang; for (let k = 0; k < n; k++) { const pnl = pbox(100, 4, slope * .6, pv); pnl.position.set(-L / 2 + 135 + k * 110, 9, -slope * .05); fr.add(pnl); } S.solar.add(fr); }
      else for (let r = 0; r < 2; r++) for (let k = 0; k < n; k++) { const x = -L / 2 + 135 + k * 110, z = -Wd / 4 + r * 180; const pnl = pbox(100, 4, 140, pv); pnl.rotation.x = .26; pnl.position.set(x, 42, z); S.solar.add(pnl); const leg = pbox(96, 20, 4, frameM); leg.position.set(x, 22, z - 55); S.solar.add(leg); }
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
    for (const m of S.prints) m.color.copy(m.userData.base).lerp(new THREE.Color('#5d6a80'), .55 * dk);
  }
  for (const h of S.dayInk) h.visible = dk < .5; for (const h of S.nightInk) h.visible = dk >= .5;
  for (const gl of S.paths) { gl.material.opacity = (gl.isSprite ? .8 : .55) * dk; gl.visible = dk > .02; }
  for (const gl of S.soffit ?? []) { gl.material.opacity = .9 * dk; gl.visible = dk > .02; }
  // the hotspots: the array, the glass, the deck lit when theirs is open; a neighbour ringed
  if (S.pvMat) { S.pvMat.emissive.set(hl === 1 ? P.terra : '#000000'); S.pvMat.emissiveIntensity = hl === 1 ? .6 : 0; }
  S.rings.forEach((r, i) => { r.visible = hl === 11 + i; });
  // (the neighbours' windows lit low, so the client's home leads the evening)
  S.glass.opacity = .12 + .5 * dk; S.glass.emissiveIntensity = .34 * dk; S.glass.color.set(dk > .02 ? '#b8a88c' : '#eef2f1');
  // the client's home lit warmer and brighter than its neighbours (its rooms still seen through its glass)
  S.mine.opacity = .12 + .6 * dk; S.mine.emissiveIntensity = 1.7 * dk; S.mine.color.set(dk > .02 ? '#ffd089' : '#eef2f1');
  S.myLamp.material.opacity = .85 * dk; S.myLamp.visible = dk > .02; S.mySpill.material.opacity = .7 * dk; S.mySpill.visible = dk > .02;
  for (const h of S.halos) { h.material.opacity = .55 * dk; h.visible = dk > .02; }
  for (const p of S.pools) { p.material.opacity = .26 * dk; p.visible = dk > .02; }
  // ---- people on the paths
  const t = unsmooth(ch.clock ?? 0) * 600;
  for (const w of S.walkers) { const c = S.lanes[w.lane], u = (((w.u0 + t * w.speed) % 1) + 1) % 1, q = c.getPointAt(u), d = c.getTangentAt(u); w.f.position.set(q.x, 0, q.z); w.f.rotation.y = Math.atan2(-d.z, d.x) * (w.speed > 0 ? 1 : 1) + (w.speed > 0 ? 0 : Math.PI); }
  A.yours = [O[0] + YOURS[0], Math.max(...S.home.mods.map(m => m.userData.rest[1])) + 560, O[1] + YOURS[2]];
  const ya = S.yAnch ?? {}; A['y-roof'] = ya.roof ? [O[0] + ya.roof[0], ya.roof[1], O[1] + ya.roof[2]] : null; A['y-glass'] = ya.glass ? [O[0] + ya.glass[0], ya.glass[1], O[1] + ya.glass[2]] : null; A['y-deck'] = ya.deck ? [O[0] + ya.deck[0], ya.deck[1], O[1] + ya.deck[2]] : null;
  S.mine.emissiveIntensity = Math.max(S.mine.emissiveIntensity, hl === 2 ? 1.2 : 0); if (hl === 2 && dk < .02) { S.mine.opacity = .5; S.mine.color.set('#ffd089'); }
  // the cloud shadows by day: across the drawing from its top left, staggered so one passes every 12 s
  for (const [i, cl] of S.clouds.entries()) { const u = ((t / 36 + i / 3) % 1 + 1) % 1, [sx, sy] = [-4200 + u * 8400, -1400 + i * 1100 + u * 600], [x, z] = onSheet(sx, sy); cl.position.set(x, .9, z); cl.material.opacity = .085 * (1 - dk) * Math.sin(Math.PI * u); cl.visible = dk < .98; }
}
