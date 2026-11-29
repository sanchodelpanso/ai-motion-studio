// ==== 04 SET: crane day on the site (showcases/homes/PLAN.md). The client's home (preset, cladding, roof: the Design
// knobs) is set in one day by a 120-ton all-terrain mobile crane standing on its outriggers on steel mats: each module
// arrives on its low-bed (on a tracked crawler at a steep site), the crane picks it (18 minutes a pick), slews, luffs and
// telescopes its boom out and lowers it onto its saddles on helical piers; the truck pulls away and the next one comes.
// Then the crew bolts the modules together (tie plates every 24 in along each marriage wall), the roof is locked (a gable
// that rode hinged flat is raised on its hinges; a flat roof's seams are welded), and the utilities meet at one manifold
// under the bath core. Everything is a function of the hour (08:00 → 16:00), so dragging the day line scrubs the whole
// site, and the sun swings with it (TUNE.keyYaw). In cm; the drawing lies at LAYOUT.set on the sheet.
// Channels: preset, clad, roof (the home), access (the kind of site: 0 open lot, 1/3 wooded, 2/3 steep, 1 low bridge),
// hour (the day line, 08:00 → 16:00), auto (the step's idle move: ≥ 1 the day plays itself), gap (the joint opened), hl
// (a hotspot's piece: 1 the piers, 2 the marriage wall's seam, 3 the utility umbilical).
// Anchors: crane, hook, truck, home, joint, day-a, day-b, day-now, next, pin-pier, pin-seam, pin-umb, joint-pin, j-*, gap-a, gap-b.
const O = LAYOUT.panels.set;
const MC = { at: [-1750, 0, -250], yaw: Math.PI / 2, slew: [-220, 200], pivot: [-170, 245], ramFoot: [70, 95], ramTop: 460, boom: [[1150, 105], [1100, 88], [1060, 74], [1020, 62]], outX: [455, -560], lap: 140 };
// the truck: where its wheels stand (cm, from showcases/homes/blender/kit.py's TRUCK)
const TD = { steer: { x: 375, z: 102, r: 52 }, drive: { x: [30, -105], z: 92, r: 52 }, trail: { x: [-1220, -1350, -1480], z: 98, r: 40 }, cabPivot: [505, 110], bogie: -1350, deck: 116, load: -975 };
// its route (the kingpin's path, x and z), where it stops
const ROUTE = [[-4600, 1720], [-3300, 1560], [-2000, 1380], [-600, 1200], [600, 1150], [1600, 900], [2400, 100], [3000, -1100], [3500, -2600]], STOP = [-600, 1200];
// a visit in hours about its lift: comes in from L − .35, parked from L − .2 to L + .15, gone by L + .35
const VISIT = [.35, .2, .15, .35];
const T_IN = 9, T_BRAKE = 3.2, T_OUT = 7, T_ACC = 4.5;        // seconds of the truck's own time: in (cruise, brake), out (pull away, cruise)
const DAY = [8, 16];
// the day's milestones (hours): the picks from 08:30 every 45 min (18 min each); bolt-up; the roof; the utilities
const PICK0 = 8.5, PICK_GAP = .75, PICK = .3, BOLT = [11.75, 12.5], ROOF = [12.75, 13.5], UTIL = [15.5, 15.9];
const JD = { at: [1750, 0, -700] };                         // DETAIL A, the module joint: where it stands
const JS = { at: [699, 0, -1268], end: [317, 0, -887] };    // the joint's station on clear ground right of the house; where its leader ends (by its circle)

function build(p) {
  const root = new THREE.Group(), g = new THREE.Group(), anchors = {}, S = { key: '', lifts: [], last: '', seated: -1, prevH: 0 };
  root.userData.anchors = anchors; root.userData.state = S; g.position.set(O[0], 0, O[1]); root.add(g); S.g = g; stageOf(g, O[0], O[1]);
  // ---- the ground: contours with the pads cut out (the home's, the crane's), gravel on them
  g.add(groundOf({ pads: [[0, 0, 2000, 1700, 5], [MC.at[0], MC.at[2], 900, 1800, 6]], hills: [[-2400, -2600, 2400, 6], [2800, 1600, 2200, 4.5], [800, -3900, 1500, 3], [-2600, 3600, 1300, 2.5]], step: .2, tilt: 1.2 }));
  treesAt(g, [[-200, -2100, 700, 'round', 2], [-3600, 1100, 640, 'round', 3], [-2900, 2500, 520, 'bare', 4], [2000, 100, 480, 'bare', 8]]);
  peopleAt(g, [[-700, 640, -.6], [600, 640, 2.2, 'walk'], [-1050, 1000, .9]]);
  // the wooded site's pines round the pad (shown for that site): behind and beside it, never over the day line or the
  // next stage's mark
  S.woods = new THREE.Group(); { const r = rng(23), list = []; for (let i = 0; i < 40; i++) { const a = r() * Math.PI * 2, d = 1700 + r() * 1300; const x = Math.cos(a) * d * 1.2, z = Math.sin(a) * d; const sx = (x - z) * .7071, sy = (x + z) * .3536; if (Math.hypot(x - MC.at[0], z - MC.at[2]) < 1300 || (z > 700 && x < 600 && x > -4800) || sy > 250 || (sx > 2300 && sy > -700)) continue; list.push([x, z, 640 + r() * 300, 'pine', Math.round(r() * 99)]); } treesAt(S.woods, list); } g.add(S.woods); S.woods.visible = false;
  // ---- the drafting marks: the home's length along its front, its height up the side
  const terra = { col: P.terra, w: 1.1, opacity: .95 }, L = 1200, zf = 950;
  g.add(solidLines([[-L / 2, 2, zf], [L / 2, 2, zf], [-L / 2, 2, 470], [-L / 2, 2, zf + 60], [L / 2, 2, 470], [L / 2, 2, zf + 60], ...slash(-L / 2, 2, zf), ...slash(L / 2, 2, zf)], terra));
  // ---- the route, as the sheets draw movement: dashes and arrowheads
  S.route = new THREE.CatmullRomCurve3(ROUTE.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal', .5); S.routeLen = S.route.getLength();
  { let best = 0, bd = 1e9; for (let i = 0; i <= 800; i++) { const q = S.route.getPointAt(i / 800), d = Math.hypot(q.x - STOP[0], q.z - STOP[1]); if (d < bd) { bd = d; best = i / 800; } } S.s1 = best * S.routeLen; }
  { const seg = []; for (let i = 0; i < 260; i++) { const a = S.route.getPointAt(.1 + i / 260 * .8), b = S.route.getPointAt(.1 + (i + 1) / 260 * .8); seg.push([a.x, 3, a.z], [b.x, 3, b.z]); }
    g.add(dotted(seg, { col: P.terra, w: 1.1, dash: 34, gap: 30, opacity: .5 }));
    for (const u of [.25, .75]) { const q = S.route.getPointAt(u), d = S.route.getTangentAt(u); g.add(arrowHead([q.x, 5, q.z], [d.x, d.z])); } }
  // ---- the day line: a dimension line printed along the foot of the drawing (the handle runs on it)
  const dayA = onSheet(-3200, 1180), dayB = onSheet(900, 1180);
  S.day = [[dayA[0], 0, dayA[1]], [dayB[0], 0, dayB[1]]];
  // ---- the crane's steel mats under its outriggers, laid before 08:00
  { const mats = new THREE.Group(), mm = FH.craneMat ??= mat('#9a958c'); const c = Math.cos(MC.yaw), s = Math.sin(MC.yaw);
    for (const x of MC.outX) for (const sy of [-1, 1]) { const lx = x, lz = sy * 650, m = pbox(240, 12, 240, mm); m.position.set(MC.at[0] + lx * c + lz * s, 0, MC.at[2] - lx * s + lz * c); m.rotation.y = MC.yaw; mats.add(m); }
    mergeStatic(mats); g.add(mats); }
  // ---- DETAIL A, the module joint, drawn full size on its own stand beside the site: the corner of a module below (its
  // wall, the roof's rim and membrane on it) and of the module that sits on it (its floor cassette, its cladding); between
  // them the steel plate and its bolts across the seam, the gasket along it, a service pipe coupled through. The close-up
  // opens it (gap): the upper corner lifts off the plate.
  {
    const J = JD.at, d = new THREE.Group(), up = new THREE.Group(), steel = FH.jointSteel ??= mat('#6d6a66'), rubber = FH.jointRubber ??= mat('#34312e'), copper = FH.jointCopper ??= mat('#b5734a');
    const stand = texBox(230, 12, 230, 'concrete'); stand.position.set(J[0], 0, J[2]); d.add(stand);
    const low = new THREE.Group();
    low.add(Object.assign(texBox(160, 104, 160, 'birch'), {}));                                   // the lower wall's cladding (outside)
    const pl = texBox(150, 104, 150, 'plaster'); pl.position.set(-6, 0, -6); low.add(pl);
    const rim = pbox(164, 20, 164, FH.rimMat); rim.position.y = 104; low.add(rim);
    const mem = texBox(140, 2, 140, 'membrane'); mem.position.set(-8, 124, -8); low.add(mem);
    low.position.set(J[0], 16, J[2]); mergeStatic(low); d.add(low);
    const fl = pbox(164, 24, 164, FH.floorEdge ??= mat(P.birchDeep)); fl.position.y = 0; up.add(fl);
    const cl = pbox(160, 90, 160, FH.sageWall ??= mat(P.sage)); cl.position.y = 24; up.add(cl);
    for (let i = 0; i < 6; i++) { const b = pbox(4, 90, 2.5, FH.battenMat ??= mat(P.sageDeep)); b.position.set(-80 + 14 + i * 28, 24, 81); up.add(b); }
    const pipeUp = rod([84, -2, -30], [84, 80, -30], 4, copper); up.add(pipeUp);
    up.position.set(J[0], 140, J[2]); mergeStatic(up); d.add(up); S.jUp = up;
    // the plate, its bolts and washers; the gasket; the lower pipe and its coupling (they stay on the module below)
    const plate = pbox(70, 60, 3, steel); plate.position.set(J[0] + 60, 120, J[2] + 82); d.add(plate);
    for (const [bx, by] of [[-22, 10], [22, 10], [-22, 46], [22, 46]]) { const w = new THREE.Mesh(shared('washer', () => new THREE.CylinderGeometry(6, 6, 1.5, 16).rotateX(Math.PI / 2)), steel); w.position.set(J[0] + 60 + bx, 120 + by, J[2] + 84.5); d.add(w); const b = new THREE.Mesh(shared('bolt', () => new THREE.CylinderGeometry(4, 4, 5, 6).rotateX(Math.PI / 2)), steel); b.position.set(J[0] + 60 + bx, 120 + by, J[2] + 87); d.add(b); }
    // the gasket: a strip along the lower module's top rim, proud of its two faces in view (so a line of it shows at the
    // seam once closed), in a colour that reads against the charcoal rim and the steel; on the front it stops at the plate
    const gasket = FH.jointGasket ??= mat(P.mustardDeep);
    const gf = pbox(104, 8, 12, gasket); gf.position.set(J[0] - 30, 136, J[2] + 82); d.add(gf);
    const gr = pbox(12, 8, 156, gasket); gr.position.set(J[0] + 82, 136, J[2] - 2); d.add(gr);
    void rubber;
    d.add(rod([J[0] + 84, 40, J[2] - 30], [J[0] + 84, 138, J[2] - 30], 4, copper)); const ring = pbox(14, 9, 14, steel); ring.position.set(J[0] + 84, 133, J[2] - 30); d.add(ring);
    g.add(lod(d, 2300));
    const title = lettering([{ text: 'DETAIL A', px: 13, weight: 700, col: P.terra, track: .24 }, { text: 'MODULE JOINT · FULL SIZE', px: 11, weight: 600, col: '#6b645a', track: .16 }], { scale: 1.25, align: 'center' });
    const tq = faceAt([J[0], 0, J[2]], 0, -95); title.position.set(tq[0], tq[1], tq[2]); g.add(title); lod(title, 2600);
  }
  // ---- the home's joint station stands on clear ground right of the house (JS.at), with a short leader from the seam
  // between its modules (a ring on the seam, dashes to the station's circle); drawn over the house, shown while the
  // station is (once an upper module is set), on the stage close up only
  { const ld = S.jLead = new THREE.Group(), near = new THREE.Group(), lineCol = P.terra;
    const line = dotted([[0, 0, 0], [0, 1, 0]], { col: lineCol, w: 1.6, dash: 30, gap: 16, opacity: 1 });
    const ringPts = []; for (let i = 0; i <= 28; i++) { const a = i / 28 * Math.PI * 2; ringPts.push(faceAt([0, 0, 0], Math.cos(a) * 30, Math.sin(a) * 30)); }
    const ring = solidLines(segs(ringPts), { col: lineCol, w: 1.6, opacity: 1 });
    const dot = new THREE.Mesh(shared('jlead-dot', () => new THREE.CircleGeometry(30, 28)), new THREE.MeshBasicMaterial({ color: P.paper, depthTest: false, transparent: true, opacity: .95 }));
    dot.lookAt(TOWARD); dot.userData.noInk = true;
    // (the line, then the paper dot over its end, then the ring round the dot)
    [line, dot, ring].forEach((o, i) => { o.renderOrder = 30 + i; o.material.depthTest = false; ld.add(o); });
    // (lod shows and hides the outer group by the view's span; the leader's own showing is the inner one's)
    ld.userData = { line, mark: [ring, dot] }; ld.visible = false; near.add(ld); g.add(lod(near, 9000)); }
  // ---- the crane (its parts from the kit) and the truck, when the kit's file lands; the home now
  S.hook = new THREE.Group(); g.add(S.hook);
  S.cables = solidLines([[0, 0, 0], [0, 1, 0]], { col: '#4a4744', w: 1.4, opacity: .95 }); g.add(S.cables);
  S.extras = new THREE.Group(); g.add(S.extras);
  // the staging the kind of site asks for, lettered by the crane's mats; a steep site's transfer apron at the pad's edge
  S.stageWords = ['OPEN LOT · TRUCK TO THE PAD', 'WOODED LANE · 14′ CLEARANCE KEPT', 'STEEP SITE · CRAWLER TRANSFER APRON', 'LOW BRIDGE · STANDARD DOT LOADS'].map(t => { const l = lettering([{ text: t, px: 12, weight: 700, col: P.terra, track: .2 }], { scale: 4.6, base: 'middle', turn: ALONG_Z }); l.position.set(MC.at[0] - 600, 3, MC.at[2] + 900); l.visible = false; g.add(lod(l, 7000)); return l; });
  S.apron = new THREE.Group(); { const ap = texBox(1500, 6, 700, 'concrete'); ap.material = FH.apronMat ??= mat('#d6cdbd'); ap.position.set(-1500, 0, 1050); S.apron.add(ap); const seg = []; for (let i = 0; i <= 10; i++) seg.push([-2250 + i * 150, 7, 700], [-2250 + i * 150 + 60, 7, 1400]); S.apron.add(solidLines(seg, { col: P.terra, w: 1, opacity: .5 })); } S.apron.visible = false; g.add(S.apron);
  withKit(() => {
    const k = (n) => { const o = kitPiece(n); o.traverse(m => { if (m.isMesh) m.castShadow = true; }); return o; };
    const c = S.crane = { root: new THREE.Group(), turret: new THREE.Group(), boom: new THREE.Group(), secs: [], ram: null, rod: null, hook: null };
    c.root.position.set(...MC.at); c.root.rotation.y = MC.yaw;
    c.root.add(k('mc_carrier'));
    for (const x of MC.outX) for (const sy of [-1, 1]) { const o = k('mc_out'); o.position.set(x, 0, -sy * 100); o.rotation.y = sy > 0 ? 0 : Math.PI; const hold = new THREE.Group(); hold.add(o); o.position.set(0, 0, 0); hold.position.set(x, 0, -sy * 100); hold.rotation.y = sy > 0 ? 0 : Math.PI; o.position.z = -220; c.root.add(hold); }
    c.turret.position.set(MC.slew[0], MC.slew[1], 0); c.turret.add(k('mc_turret')); c.root.add(c.turret);
    c.boom.position.set(MC.pivot[0], MC.pivot[1], 0); c.turret.add(c.boom);
    for (let i = 0; i < MC.boom.length; i++) { const sct = k(`mc_boom${i}`); c.boom.add(sct); c.secs.push(sct); }
    c.ram = k('mc_ram'); c.rod = k('mc_rod'); c.turret.add(c.ram, c.rod);
    c.hook = k('mc_hook'); S.hook.add(c.hook);
    g.add(c.root);
    S.truck = truckRig(); if (S.truck) g.add(S.truck.root);
    const cr = kitPiece('crawler'); if (cr) { S.crawler = new THREE.Group(); S.crawler.add(cr); S.crawler.visible = false; g.add(S.crawler); }
    S.key = '';   // the home's lifts are laid again with the truck there
  });
  return root;
}

// ---- the home and its lifts: the modules (ground first, then up, each in its letter's order), the piers they set on
function lay(S, ch) {
  const pi = Math.round(stopOf(ch.preset, 4)), ci = Math.round(stopOf(ch.clad, 4)), ri = Math.round(stopOf(ch.roof, 2)), key = `${pi}|${ci}|${ri}|${S.truck ? 1 : 0}`;
  if (key === S.key) return;
  S.key = key; S.seated = -1;
  for (const it of S.lifts) it.obj.parent?.remove(it.obj);
  S.home?.root.parent?.remove(S.home.root);
  S.extras.clear();
  const spec = homeSpec(pi, ci, ri), home = S.home = homeOf(spec, { near: 5600 });
  S.g.add(home.root);
  // the plinths give way to helical piers: a steel post on each, a saddle on top with its locating pin
  S.piers = new THREE.Group(); S.pierMats = [];
  const pm = FH.pierSteel ??= mat('#8f8b84', { own: true }), sm = FH.pierSaddle ??= mat('#5d5a56', { own: true }); S.pierMats = [pm, sm];
  for (const pl of home.plinths) pl.visible = false;
  for (const m of home.mods) if (m.userData.rest[1] < 100) {
    const [Lm, , Wm] = m.userData.spec.size, [rx, , rz] = m.userData.rest;
    for (const sz of [-1, 1]) for (let i = 0; i <= Math.round(Lm / 300); i++) {
      const x = rx - Lm / 2 + 40 + i * (Lm - 80) / Math.round(Lm / 300), z = rz + sz * (Wm / 2 - 30);
      const post = pbox(16, B - 6, 16, pm); post.position.set(x, 0, z); S.piers.add(post);
      const sd = pbox(44, 6, 36, sm); sd.position.set(x, B - 6, z); S.piers.add(sd);
    }
  }
  S.extras.add(S.piers);
  const lifts = [];
  for (const m of [...home.mods].sort((a, b) => a.userData.rest[1] - b.userData.rest[1] || (a.userData.spec.id < b.userData.spec.id ? -1 : 1))) {
    const [Lm, Hm, Wm] = m.userData.spec.size;
    m.parent.remove(m); S.g.add(m);
    lifts.push({ obj: m, rest: m.userData.rest, size: [Lm, Hm + 20, Wm], kind: 'module', name: m.userData.spec.room });
  }
  // straps round each load (shown while it is on the truck); a gable rides folded flat on its module until the roof is locked
  for (const it of lifts) {
    // the road's wrap (open sides and all) and three straps over it, round the outside only
    const st = new THREE.Group(); st.name = 'straps'; const [Lm, Hh, Wm] = it.size, sm = FH.strap ??= mat(P.terra);
    const film = texBox(Lm + 20, Hh + 16, Wm + 20, 'film'); film.position.y = -6; film.material = FH.filmMat ??= new THREE.MeshStandardMaterial({ color: '#ffffff', map: tex('film'), roughness: .5, transparent: true, opacity: .62, depthWrite: false }); film.castShadow = false; film.userData.noInk = true; st.add(film);
    for (const f of [-.35, 0, .35]) { const x = Lm * f; for (const z of [-Wm / 2 - 12, Wm / 2 + 12]) { const s = pbox(6, Hh + 14, 3, sm); s.position.set(x, -6, z); st.add(s); } const t = pbox(6, 3, Wm + 26, sm); t.position.set(x, Hh + 8, 0); st.add(t); }
    st.visible = false; it.obj.add(st); it.straps = st;
  }
  lifts.forEach((it, i) => { it.L = PICK0 + i * PICK_GAP; });
  S.lifts = lifts; S.gable = ri > 0;
  // the bolt-up's tie plates along every marriage wall (where two modules meet), shown one after another
  S.ties = []; const tieM = FH.tieMat ??= mat('#4a4744');
  for (let i = 0; i < lifts.length; i++) for (let j = i + 1; j < lifts.length; j++) {
    const a = lifts[i], b = lifts[j]; if (Math.abs(a.rest[1] - b.rest[1]) > 10) continue;
    const za = a.rest[2], zb = b.rest[2], xa0 = a.rest[0] - a.size[0] / 2, xa1 = a.rest[0] + a.size[0] / 2, xb0 = b.rest[0] - b.size[0] / 2, xb1 = b.rest[0] + b.size[0] / 2;
    if (Math.abs(Math.abs(za - zb) - 420) < 5) { const z = (za + zb) / 2, x0 = Math.max(xa0, xb0), x1 = Math.min(xa1, xb1); if (x1 - x0 < 100) continue; for (let x = x0 + 30; x < x1 - 20; x += 61) { const t = pbox(22, 8, 4, tieM); t.position.set(x, a.rest[1] + Hm(a.obj) + 22, z); t.visible = false; S.extras.add(t); S.ties.push(t); } }
    if (Math.abs(za - zb) < 5) { const x = Math.abs(xa1 - xb0) < 5 ? xa1 : Math.abs(xb1 - xa0) < 5 ? xb1 : null; if (x === null) continue; for (let z = za - a.size[2] / 2 + 30; z < za + a.size[2] / 2 - 20; z += 61) { const t = pbox(4, 8, 22, tieM); t.position.set(x, a.rest[1] + Hm(a.obj) + 22, z); t.visible = false; S.extras.add(t); S.ties.push(t); } }
  }
  // the roof's seams on a flat home, welded across the top modules' joints; the gable's hinge
  const top = Math.max(...lifts.map(it => it.rest[1])), tops = lifts.filter(it => it.rest[1] === top);
  S.seams = []; for (const it of tops) { const [x, y, z] = it.rest, [Lm, , Wm] = it.size, yy = y + H0 + 23; S.seams.push([[x - Lm / 2 + 10, yy, z - Wm / 2 + 8], [x + Lm / 2 - 10, yy, z - Wm / 2 + 8]], [[x - Lm / 2 + 10, yy, z + Wm / 2 - 8], [x + Lm / 2 - 10, yy, z + Wm / 2 - 8]]); }
  S.seamLine = solidLines([[0, 0, 0], [0, 1, 0]], { col: P.terra, w: 2, opacity: 1 }); S.extras.add(S.seamLine);
  // the umbilical: a trench from the pad's edge to the manifold under the bath core, and its junction box
  const bath = lifts.find(it => it.name === 'bath') ?? lifts[0], [bx, , bz] = bath.rest;
  S.umbAt = [bx + 120, 14, bz + 60];
  S.trench = dotted([[bx + 120, 3, bz + 60], [bx + 120, 3, -1300], [bx + 120, 3, -1300], [1600, 3, -1300]], { col: P.terra, w: 1.6, dash: 26, gap: 14, opacity: 1 }); S.trench.visible = false; S.extras.add(S.trench);
  S.umbBox = new THREE.Mesh(shared('umb-box', () => new THREE.BoxGeometry(70, 26, 50).translate(0, 13, 0)), FH.umbMat ??= glowMat('#f2a23a', 0)); S.umbBox.position.set(...S.umbAt); S.extras.add(S.umbBox);
  S.umbGlow = glow('#ffb860', 520, 0); S.umbGlow.position.set(bx + 120, 30, bz + 60); S.extras.add(S.umbGlow);
}
function Hm(m) { return m.userData.spec.size[1]; }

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
const bump = (s) => .7 * Math.sin(s / 170) + .45 * Math.sin(s / 61 + 1.3);
/** The truck at its own time t (s) of a visit: in (cruise, brake), standing, out (pull away, cruise); where it is, how fast. */
function truckAt(S, t) {
  const R = S.truck, S1 = S.s1, S2 = S.routeLen - S1, tb = T_IN - T_BRAKE, v0 = S1 / (tb + T_BRAKE / 2), dec = v0 / T_BRAKE, acc = S2 / (T_ACC * T_ACC / 2 + T_ACC * (T_OUT - T_ACC));
  let s, v;
  if (t < tb) { s = v0 * t; v = v0; }
  else if (t < T_IN) { const q = t - tb; s = v0 * tb + v0 * q - dec * q * q / 2; v = v0 - dec * q; }
  else if (t < T_IN + .001) { s = S1; v = 0; }
  else { const q = t - T_IN - .001; if (q < T_ACC) { s = S1 + acc * q * q / 2; v = acc * q; } else { s = S1 + acc * T_ACC * T_ACC / 2 + acc * T_ACC * (q - T_ACC); v = acc * T_ACC; } }
  let aCh = 0, aCab = 0;
  for (const [t0, da] of [[tb, -dec], [T_IN, dec], [T_IN + .001, acc], [T_IN + .001 + T_ACC, -acc]]) { aCh += da * stepR(t - t0, 3.4, 9); aCab += da * stepR(t - t0, 2.1, 6.2); }
  const Lr = S.routeLen, at = (d) => S.route.getPointAt(Math.max(0, Math.min(1, (s + d) / Lr))), k = at(0), ahead = at(TD.steer.x), tail = at(TD.bogie);
  const head = Math.atan2(-(ahead.z - k.z), ahead.x - k.x), tHead = Math.atan2(-(k.z - tail.z), k.x - tail.x);
  // a steep site's loads come up on the crawler instead (one body along the way, its deck at 147 cm)
  if (S.useCrawler && S.crawler) {
    S.crawler.visible = true; S.crawler.position.set(k.x, 0, k.z); S.crawler.rotation.y = head; R.root.visible = false;
    return { deck: [k.x - 30 * Math.cos(head), 147, k.z + 30 * Math.sin(head)], yaw: head, v };
  }
  if (S.crawler) S.crawler.visible = false;
  R.tractor.position.set(k.x, 0, k.z); R.tractor.rotation.y = head; R.trailer.position.set(k.x, 0, k.z); R.trailer.rotation.y = tHead;
  const far = at(TD.steer.x * 2), steer = Math.atan2(-(far.z - ahead.z), far.x - ahead.x) - head;
  const live = Math.min(1, v / 300), hF = bump(s + TD.steer.x) * live, hR = bump(s - 40) * live, hT = bump(s + TD.bogie) * live;
  const kCh = .5 / 240 * Math.PI / 180, kCab = 1.5 / 240 * Math.PI / 180;
  R.body.position.y = (hF + hR) / 2; R.body.rotation.z = (hF - hR) / (TD.steer.x + 40) + kCh * aCh;
  R.cp.rotation.z = kCab * (aCab - aCh * .3); R.cp.position.y = TD.cabPivot[1] + (v < 1 ? .1 * Math.sin(t * 58) : 0);
  const lat = v * v * Math.sin(steer) / TD.steer.x, roll = Math.max(0, Math.min(1, Math.abs(lat) / 400)) * Math.sign(lat) * .02;
  R.cp.rotation.x = roll; R.bp.rotation.x = roll * .5;
  R.bp.position.y = hT; R.bp.rotation.z = (R.body.position.y + kCh * aCh * -30 - hT) / -TD.bogie;
  for (const w of R.wheels) { w.spin.rotation.z = -w.sz * s / w.r; if (w.steer) w.hold.rotation.y = (w.sz > 0 ? 0 : Math.PI) + steer; }
  for (const b of R.beacons) b.material = v > 5 && Math.sin(t * 9) > 0 ? (FH.beaconOn ??= glowMat('#f2a23a', 1.6)) : (FH.beaconOff ??= mat('#d9a658'));
  const c = Math.cos(tHead), sn = Math.sin(tHead);
  return { deck: [k.x + TD.load * c, TD.deck + hT, k.z - TD.load * sn], yaw: tHead, v };
}

/** A smooth 0 → 1 over [a, b]. */
const span = (h, a, b) => eio(Math.max(0, Math.min(1, (h - a) / (b - a))));

/** The crane posed to hold its hook over (x, z) at height hy: slewed, luffed and telescoped (the boom's head above the hook). */
function poseCrane(S, x, z, hy) {
  const c = S.crane; if (!c) return null;
  const cy = Math.cos(MC.yaw), sy = Math.sin(MC.yaw);
  // the slew axis in the drawing's frame
  const ax = MC.at[0] + MC.slew[0] * cy, az = MC.at[2] - MC.slew[0] * sy;
  const slew = Math.atan2(-(z - az), x - ax) - MC.yaw, r = Math.max(400, Math.hypot(x - ax, z - az));
  const headY = Math.max(hy + 380, 900), dx = r - MC.pivot[0] - 60, dy = headY - (MC.slew[1] + MC.pivot[1]);
  const Lb = Math.hypot(dx, dy), th = Math.atan2(dy, dx);
  c.turret.rotation.y = slew; c.boom.rotation.z = th;
  // the sections run out evenly from the base one's length to the whole boom's
  const secs = MC.boom, Lmin = secs[0][0] + 40, ext = Math.max(0, Lb - Lmin) / (secs.length - 1);
  // (each section's root where the one below lets it out)
  let o2 = 0; c.secs.forEach((sct, i) => { sct.position.set(o2, 0, 0); if (i < secs.length - 1) o2 += 30 + Math.min(Math.max(0, ext), secs[i][0] - MC.lap); });
  // the ram from its foot on the turret to its lug under the base section
  const foot = new THREE.Vector3(MC.ramFoot[0], MC.ramFoot[1], 0), lug = new THREE.Vector3(MC.pivot[0] + Math.cos(th) * MC.ramTop + Math.sin(th) * (secs[0][1] + 20), MC.pivot[1] + Math.sin(th) * MC.ramTop - Math.cos(th) * (secs[0][1] + 20), 0);
  const d = lug.clone().sub(foot), ang = Math.atan2(d.y, d.x), len = d.length();
  c.ram.position.copy(foot); c.ram.rotation.set(0, 0, ang); c.rod.position.set(foot.x + Math.cos(ang) * (len - 360), foot.y + Math.sin(ang) * (len - 360), 0); c.rod.rotation.set(0, 0, ang);
  // the head's sheave, in the drawing's frame
  const tipL = o2 + secs[secs.length - 1][0] + 55, hx = MC.pivot[0] + Math.cos(th) * tipL, hyy = MC.slew[1] + MC.pivot[1] + Math.sin(th) * tipL - 30;
  const wa = MC.yaw + slew; return [ax + Math.cos(wa) * hx, hyy, az - Math.sin(wa) * hx, slew];
}

function update(root, p, ch) {
  const S = root.userData.state, A = root.userData.anchors; if (!S) return;
  lay(S, ch);
  // the hour: the step's idle move plays the day (auto ≥ 1); else the day line's own, kept where the play left it
  const knobH = DAY[0] + (DAY[1] - DAY[0]) * (ch.hour ?? .5), auto = ch.auto ?? 0;
  if (S.prevKnob !== knobH) { S.prevKnob = knobH; S.held = null; }
  let h;
  if (auto >= 1) { h = DAY[0] + (DAY[1] - DAY[0]) * Math.min(1, auto - 1); S.held = h; } else h = S.held ?? knobH;
  const gapK = eio(Math.max(0, Math.min(1, ch.gap ?? 0))), access = Math.round(stopOf(ch.access ?? 0, 4)), hl = Math.round(ch.hl ?? 0);
  S.woods.visible = access === 1; S.useCrawler = access === 2; S.apron.visible = access === 2;
  S.stageWords.forEach((l, i) => { l.visible = i === access; });
  // the sun crosses the sky with the day (at 12:30, the look's own light)
  TUNE.keyYaw = 95 - (h - 7) * 23.5; TUNE.keyPitch = 22 + 38 * Math.sin(Math.PI * Math.max(0, Math.min(1, (h - 7) / 9.5)));
  const g = S.g, lifts = S.lifts;
  // ---- each lift's state at this hour: ahead (not here yet), on its truck, on the hook (up, across, down), set
  const pick = (() => { const u = S.s1 / S.routeLen, q = S.route.getPointAt(u), d = S.route.getTangentAt(u), yaw = Math.atan2(-d.z, d.x); return { at: [q.x + TD.load * Math.cos(yaw), S.useCrawler ? 147 : TD.deck, q.z - TD.load * Math.sin(yaw)], yaw }; })();
  let hookLoad = null, onTruck = null, seated = 0;
  for (const it of lifts) {
    const o = it.obj, L0 = it.L, [rx, ry, rz] = it.rest;
    it.on = h < L0 - VISIT[0] + 1e-4 ? 'ahead' : h < L0 ? 'truck' : h < L0 + PICK ? 'hook' : 'set';
    o.visible = it.on !== 'ahead'; it.straps.visible = it.on === 'truck';
    if (it.on === 'truck') onTruck = it;
    if (it.on === 'set') { o.position.set(rx, ry, rz); o.rotation.set(0, 0, 0); seated++; }
    if (it.on !== 'hook') continue;
    const up = span(h, L0, L0 + PICK * .3), across = span(h, L0 + PICK * .3, L0 + PICK * .75), down = span(h, L0 + PICK * .75, L0 + PICK);
    const liftY = 900, y = down > 0 ? liftY + (ry - liftY) * (1 - Math.pow(1 - down, 2)) : pick.at[1] + (liftY - pick.at[1]) * up;
    const x = pick.at[0] + (rx - pick.at[0]) * across, z = pick.at[2] + (rz - pick.at[2]) * across;
    o.position.set(x, y, z); o.rotation.set(0, pick.yaw + (0 - pick.yaw) * across, 0);
    hookLoad = { it, x, z, y: y + it.size[1] + 200 };
  }
  // a module seating on its saddles, as the day goes forward by hand or by itself: a low pneumatic thud
  if (S.seated >= 0 && seated === S.seated + 1 && h > S.prevH && h - S.prevH < .5) globalThis.__lessonSound?.('thud');
  S.seated = seated; S.prevH = h;
  // ---- the crane: on a lift, its hook over the load; between lifts, back toward the next pick (or parked over the pad)
  let hx, hz, hy;
  const prev = [...lifts].reverse().find(it => it.on === 'set'), next = lifts.find(it => it.on !== 'set');
  if (hookLoad) { hx = hookLoad.x; hz = hookLoad.z; hy = hookLoad.y; }
  else {
    // between lifts the hook swings round the crane's axis (its angle and reach eased, never across the crane itself)
    const cy = Math.cos(MC.yaw), sy = Math.sin(MC.yaw), ax = MC.at[0] + MC.slew[0] * cy, az = MC.at[2] - MC.slew[0] * sy;
    const polar = ([x, z]) => [Math.atan2(-(z - az), x - ax), Math.hypot(x - ax, z - az)];
    const from = prev ? [prev.rest[0], prev.rest[2], prev.rest[1] + prev.size[1] + 200] : [pick.at[0], pick.at[2], 900];
    const to = next ? [pick.at[0], pick.at[2], 900] : [0, 0, 1100], k = next ? span(h, prev ? prev.L + PICK + .05 : DAY[0], next.L - .1) : span(h, (prev?.L ?? DAY[0]) + PICK + .05, (prev?.L ?? DAY[0]) + PICK + .6);
    const [a0, r0] = polar(from), [a1, r1] = polar(to); let da = a1 - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    const a = a0 + da * k, r = r0 + (r1 - r0) * k; hx = ax + Math.cos(a) * r; hz = az - Math.sin(a) * r; hy = from[2] + (to[2] - from[2]) * k;
    if (onTruck && h > onTruck.L - .1) { const low = pick.at[1] + onTruck.size[1] + 200; hy = hy + (low - hy) * span(h, onTruck.L - .1, onTruck.L); hx = pick.at[0]; hz = pick.at[2]; }
  }
  const head = poseCrane(S, hx, hz, hy);
  if (head && S.crane) {
    S.hook.position.set(hx, hy, hz); S.crane.hook.scale.setScalar(100); S.crane.hook.rotation.y = MC.yaw + head[3];
    const pts = [[head[0] - 15, head[1], head[2]], [hx - 15, hy, hz], [head[0] + 15, head[1], head[2]], [hx + 15, hy, hz]];
    if (hookLoad) { const o = hookLoad.it.obj, [Lm, Hh, Wm] = hookLoad.it.size, cy = Math.cos(o.rotation.y), sy = Math.sin(o.rotation.y); for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const lx = sx * Lm * .42, lz = sz * Wm * .42; pts.push([hx, hy - 160, hz], [o.position.x + lx * cy + lz * sy, o.position.y + Hh, o.position.z - lx * sy + lz * cy]); } }
    S.cables.geometry.setPositions(pts.flat());
    A.crane = [g.position.x + MC.at[0], 700, g.position.z + MC.at[2]];
    A.hook = [g.position.x + hx, hy - 60, g.position.z + hz];
  }
  // ---- the truck: its visit (in, standing, out) by the hour, its load on its deck
  if (S.truck) {
    const R = S.truck;
    let vis = null;
    for (const it of lifts) { const a0 = it.L - VISIT[0], a1 = it.L - VISIT[1], d0 = it.L + VISIT[2], d1 = it.L + VISIT[3]; if (h > a0 + 1e-4 && h < d1 - 1e-4) { vis = { it, t: h < a1 ? (h - a0) / (a1 - a0) * T_IN : h < d0 ? T_IN : T_IN + .001 + (h - d0) / (d1 - d0) * T_OUT }; break; } }
    R.root.visible = !!vis && !S.useCrawler; if (S.crawler && !vis) S.crawler.visible = false;
    if (vis) {
      const q = truckAt(S, vis.t);
      if (vis.it.on === 'truck') { const o = vis.it.obj; o.position.set(q.deck[0], q.deck[1], q.deck[2]); o.rotation.set(0, q.yaw, 0); }
      A.truck = [g.position.x + q.deck[0], 460, g.position.z + q.deck[2]];
    } else A.truck = null;
  }
  // ---- after the picks: the tie plates bolted along the seams, the roof locked (gables raised; flat seams welded), the
  // utilities connected (the trench, the manifold's box lit)
  const nt = S.ties.length, tk = span(h, BOLT[0], BOLT[1]); S.ties.forEach((t, i) => { t.visible = tk * nt > i + .5; });
  const rk = span(h, ROOF[0], ROOF[1]);
  for (const it of lifts) { const r = it.obj.userData.roof; if (!r) continue; if (it.obj.userData.spec.roof === 'gable') { r.scale.y = .12 + .88 * (it.on === 'set' ? rk : 0); } }
  { const seg = []; if (!S.gable && rk > 0) for (const [a, b] of S.seams) seg.push(a, [a[0] + (b[0] - a[0]) * rk, a[1], a[2] + (b[2] - a[2]) * rk]); S.seamLine.visible = seg.length > 0; if (seg.length) S.seamLine.geometry.setPositions(seg.flat()); }
  const uk = span(h, UTIL[0], UTIL[1]), lit = Math.max(uk, hl === 3 ? 1 : 0);
  S.trench.visible = uk > .01 || hl === 3; S.umbBox.material.emissiveIntensity = 1.6 * lit; S.umbGlow.material.opacity = .9 * lit; S.umbGlow.visible = lit > .02;
  for (const m of S.pierMats) { m.emissive?.set(hl === 1 ? P.terra : '#000000'); if (m.emissive) m.emissiveIntensity = hl === 1 ? .55 : 0; }
  // ---- anchors (world): the day line and where the hour is on it, the home, a joint, the three hotspots
  const W = (x, y, z) => [g.position.x + x, y, g.position.z + z];
  A['day-a'] = W(...S.day[0]); A['day-b'] = W(...S.day[1]);
  const k = (h - DAY[0]) / (DAY[1] - DAY[0]); A['day-now'] = W(S.day[0][0] + (S.day[1][0] - S.day[0][0]) * k, 0, S.day[0][2] + (S.day[1][2] - S.day[0][2]) * k);
  const nx = onSheet(2700, 300); A.home = W(0, 760, 0); A.next = W(nx[0], 0, nx[1]);
  const first = lifts[0], second = lifts[1], bath = lifts.find(it => it.name === 'bath') ?? first;
  if (first) A['pin-pier'] = W(first.rest[0] - first.size[0] / 2 + 40, 20, first.rest[2] + first.size[2] / 2 + 40);
  A['pin-seam'] = second ? W(first.rest[0] - first.size[0] / 2 + 40, 200, (first.rest[2] + second.rest[2]) / 2) : null;
  A['pin-umb'] = bath ? W(S.umbAt[0], 30, S.umbAt[2] + bath.size[2] / 2) : null;
  const top = S.lifts.find(it => it.kind === 'module' && it.rest[1] > 100);
  A.joint = top ? W(top.rest[0] - top.size[0] / 2 + 60, top.rest[1], top.rest[2] + top.size[2] / 2) : W(0, 330, 420);
  // the joint's detail: its parts, the line that opens it, the mark that leads to it
  { const J = JD.at, gy = gapK * 70; S.jUp.position.y = 140 + gy;
    // each callout's dot on its own part, at the side the labels are on (right): the plate's right edge, the gasket's
    // end at the right corner, the coupling where the pipe's two runs meet (it stays on the lower run)
    A['j-plate'] = W(J[0] + 90, 150, J[2] + 85); A['j-gasket'] = W(J[0] + 88, 140, J[2] - 70); A['j-services'] = W(J[0] + 86, 137, J[2] - 30);
    A['gap-a'] = W(...faceAt([J[0], 0, J[2]], -235, 30)); A['gap-b'] = W(...faceAt([J[0], 0, J[2]], -235, 230));
    // the mark that opens it: on clear ground right of the house, once its first upper module is set; its leader from the
    // seam that module sits on, on its front face just inside the module below's right end
    const upSet = S.lifts.find(it => it.kind === 'module' && it.rest[1] > 100 && it.on === 'set');
    A['joint-pin'] = upSet ? W(...JS.at) : null;
    S.jLead.visible = !!upSet;
    if (upSet && S.jLeadKey !== S.key) {
      S.jLeadKey = S.key;
      const zf = upSet.rest[2] + upSet.size[2] / 2, below = S.lifts.filter(it => it.kind === 'module' && it.rest[1] < 100 && Math.abs(it.rest[2] - zf + 1) <= it.size[2] / 2);
      // (an upper module overhanging the one below by a little: its corner reads as the joint; by a lot, a cantilever:
      // the seam just inside the end of the module below)
      const xu = upSet.rest[0] + upSet.size[0] / 2, xl = Math.max(...below.map(it => it.rest[0] + it.size[0] / 2), -1e9);
      const xr = xl < -1e8 ? xu - 60 : xu - xl <= 150 ? xu - 20 : xl - 60, seam = [xr, upSet.rest[1], zf];
      const { line, mark } = S.jLead.userData;
      line.geometry.setPositions([...seam, ...JS.end]); line.computeLineDistances();
      for (const m of mark) m.position.set(...seam);
    } }
}
const fmt = (h) => { const hh = Math.floor(h + 1e-6), mm = Math.round((h - hh) * 60 / 15) * 15; return `${String(mm === 60 ? hh + 1 : hh).padStart(2, '0')}:${String(mm === 60 ? 0 : mm).padStart(2, '0')}`; };
void fmt;
