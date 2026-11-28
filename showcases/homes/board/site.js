// ==== 04 SET: crane day on the site (showcases/homes/PLAN.md). The client's home (preset, cladding, roof: the Design
// knobs) is set in one day: each module arrives on the low-bed, the tower crane picks it, swings and lowers it onto its
// plinth, the truck pulls away and the next one comes; a gable roof's cassettes go up last. Everything is a function of
// the hour (07:00 → 16:00), so dragging the day line scrubs the whole site, and the sun swings with it (TUNE.keyYaw).
// Gusts over the crane's limit hold the lifts. In cm; the drawing lies at LAYOUT.set on the sheet.
// Channels: preset, clad, roof (the home), hour (the day line, 07:00 → 16:00), auto (the step's idle move: ≥ 1 the day
// plays itself), wind (0 → 40 mph), hl (a hovered label's piece: 1 crane, 2 truck, 3 home).
// Anchors: crane, hook, truck, home, joint, day-a, day-b, day-now, wind-a, wind-b, hold, next.
const O = LAYOUT.panels.set;
const CR = { at: [-1100, 0, 300], s: .85 };                 // the crane: where its mast stands, its scale
const JIB_Y = 1810, PARK = 1450;                             // the trolley's rail under the jib (crane cm), the hook's rest height (world cm)
// the truck: where its wheels stand (cm, from showcases/homes/blender/kit.py's TRUCK)
const TD = { steer: { x: 375, z: 102, r: 52 }, drive: { x: [30, -105], z: 92, r: 52 }, trail: { x: [-1220, -1350, -1480], z: 98, r: 40 }, cabPivot: [505, 110], bogie: -1350, deck: 116, load: -975 };
// its route (the kingpin's path, x and z), where it stops
const ROUTE = [[-4600, 1720], [-3300, 1560], [-2000, 1380], [-600, 1200], [600, 1150], [1600, 900], [2400, 100], [3000, -1100], [3500, -2600]], STOP = [-600, 1200];
// a visit in hours about its lift: comes in from L − .5, parked from L − .25 to L + .25, gone by L + .5 (each a stop)
const VISIT = [.5, .25, .25, .5];
const T_IN = 9, T_BRAKE = 3.2, T_OUT = 7, T_ACC = 4.5;        // seconds of the truck's own time: in (cruise, brake), out (pull away, cruise)
const DAY = [7, 16];
const JD = { at: [1750, 0, -700] };                         // DETAIL A, the module joint: where it stands

function build(p) {
  const root = new THREE.Group(), g = new THREE.Group(), anchors = {}, S = { key: '', lifts: [], hold: false, last: '' };
  root.userData.anchors = anchors; root.userData.state = S; g.position.set(O[0], 0, O[1]); root.add(g); S.g = g; stageOf(g, O[0], O[1]);
  // ---- the ground: contours with the pads cut out (the home's, the crane's), gravel on them
  g.add(groundOf({ pads: [[0, 0, 2000, 1700, 5]], hills: [[-2400, -2600, 2400, 6], [2800, 1600, 2200, 4.5], [800, -3900, 1500, 3], [-2600, 3600, 1300, 2.5]], step: .2, tilt: 1.2 }));
  treesAt(g, [[-200, -2100, 700, 'round', 2], [-3600, 1100, 640, 'round', 3], [-2900, 2500, 520, 'bare', 4], [2600, 300, 480, 'bare', 8]]);
  peopleAt(g, [[-700, 640, -.6], [600, 640, 2.2, 'walk'], [-1050, 1000, .9]]);
  // ---- the drafting marks: the home's length along its front, its height up the side
  const terra = { col: P.terra, w: 1.1, opacity: .95 }, L = 1200, zf = 950;
  g.add(solidLines([[-L / 2, 2, zf], [L / 2, 2, zf], [-L / 2, 2, 470], [-L / 2, 2, zf + 60], [L / 2, 2, 470], [L / 2, 2, zf + 60], ...slash(-L / 2, 2, zf), ...slash(L / 2, 2, zf)], terra));
  // ---- the route, as the sheets draw movement: dashes and arrowheads
  S.route = new THREE.CatmullRomCurve3(ROUTE.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal', .5); S.routeLen = S.route.getLength();
  { let best = 0, bd = 1e9; for (let i = 0; i <= 800; i++) { const q = S.route.getPointAt(i / 800), d = Math.hypot(q.x - STOP[0], q.z - STOP[1]); if (d < bd) { bd = d; best = i / 800; } } S.s1 = best * S.routeLen; }
  { const seg = []; for (let i = 0; i < 260; i++) { const a = S.route.getPointAt(.1 + i / 260 * .8), b = S.route.getPointAt(.1 + (i + 1) / 260 * .8); seg.push([a.x, 3, a.z], [b.x, 3, b.z]); }
    g.add(dotted(seg, { col: P.terra, w: 1.1, dash: 34, gap: 30, opacity: .5 }));
    for (const u of [.25, .75]) { const q = S.route.getPointAt(u), d = S.route.getTangentAt(u); g.add(arrowHead([q.x, 5, q.z], [d.x, d.z])); } }
  // ---- the day line: a dimension line printed along the foot of the drawing (the handle runs on it), and the status
  const dayA = onSheet(-3200, 1180), dayB = onSheet(900, 1180);
  S.day = [[dayA[0], 0, dayA[1]], [dayB[0], 0, dayB[1]]];
  S.status = null;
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
    const gk = pbox(150, 7, 7, rubber); gk.position.set(J[0] - 2, 140, J[2] + 76); d.add(gk); const gk2 = pbox(7, 7, 150, rubber); gk2.position.set(J[0] + 76, 140, J[2] - 2); d.add(gk2);
    d.add(rod([J[0] + 84, 40, J[2] - 30], [J[0] + 84, 138, J[2] - 30], 4, copper)); const ring = pbox(14, 9, 14, steel); ring.position.set(J[0] + 84, 133, J[2] - 30); d.add(ring);
    g.add(lod(d, 2300));
    const title = lettering([{ text: 'DETAIL A', px: 13, weight: 700, col: P.terra, track: .24 }, { text: 'MODULE JOINT · FULL SIZE', px: 11, weight: 600, col: '#6b645a', track: .16 }], { scale: 1.25, align: 'center' });
    const tq = faceAt([J[0], 0, J[2]], 0, -95); title.position.set(tq[0], tq[1], tq[2]); g.add(title); lod(title, 2600);
  }
  // ---- the crane (its parts from the kit) and the truck, when the kit's file lands; the home now
  S.hook = new THREE.Group(); g.add(S.hook);
  S.cables = solidLines([[0, 0, 0], [0, 1, 0]], { col: '#4a4744', w: 1.4, opacity: .95 }); g.add(S.cables);
  withKit(() => {
    const c = S.crane = { root: new THREE.Group(), slew: new THREE.Group(), trolley: null, hook: null };
    c.root.position.set(...CR.at); c.root.scale.setScalar(CR.s);
    const mast = ghost(kitPiece('crane_mast'), false), top = ghost(kitPiece('crane_slew'), false);
    // (a crane drawn light: its own pale members, no ink round every one of them)
    for (const o of [mast, top]) o.traverse(m => { if (m.isMesh) m.userData.noInk = true; });
    c.slew.add(top); c.slew.position.y = 0; c.root.add(mast, c.slew);
    c.trolley = ghost(kitPiece('crane_trolley'), false); c.trolley.traverse(m => { if (m.isMesh) m.userData.noInk = true; }); c.trolley.position.y = JIB_Y; c.slew.add(c.trolley);
    c.hook = kitPiece('crane_hook'); S.hook.add(c.hook);
    g.add(c.root);
    S.truck = truckRig(); if (S.truck) g.add(S.truck.root);
    S.key = '';   // the home's lifts are laid again with the truck there
  });
  return root;
}

// ---- the home and its lifts: the modules (ground first, then up), then a gable roof's cassettes
function lay(S, ch) {
  const pi = Math.round(stopOf(ch.preset, 4)), ci = Math.round(stopOf(ch.clad, 4)), ri = Math.round(stopOf(ch.roof, 2)), key = `${pi}|${ci}|${ri}|${S.truck ? 1 : 0}`;
  if (key === S.key) return;
  S.key = key;
  for (const it of S.lifts) it.obj.parent?.remove(it.obj);
  S.home?.root.parent?.remove(S.home.root);
  const spec = homeSpec(pi, ci, ri), home = S.home = homeOf(spec, { near: 5600 });
  S.g.add(home.root);
  const lifts = [];
  for (const m of [...home.mods].sort((a, b) => a.userData.rest[1] - b.userData.rest[1] || b.userData.rest[2] - a.userData.rest[2])) {
    const [Lm, Hm, Wm] = m.userData.spec.size;
    m.parent.remove(m); S.g.add(m);
    lifts.push({ obj: m, rest: m.userData.rest, size: [Lm, Hm + 20, Wm], kind: 'module', name: m.userData.spec.room });
  }
  for (const m of home.mods) if (m.userData.spec.roof === 'gable') {
    const r = m.userData.roof; m.remove(r); S.g.add(r);
    const [Lm, , Wm] = m.userData.spec.size;
    lifts.push({ obj: r, rest: [m.userData.rest[0], m.userData.rest[1] + Hm(m), m.userData.rest[2]], size: [Lm, Wm * .42, Wm], kind: 'roof', name: 'roof' });
  }
  // straps round each load (shown while it is on the truck)
  for (const it of lifts) {
    const st = new THREE.Group(); st.name = 'straps';
    for (const f of [-.35, 0, .35]) { const s = pbox(5, it.size[1] + 14, it.size[2] + 14, FH.strap ??= mat(P.terra)); s.position.set(it.size[0] * f, -2, 0); st.add(s); }
    mergeStatic(st); st.visible = false; it.obj.add(st); it.straps = st;
  }
  // when each goes up (hours): 08:00, then as many as the day holds, the roof last
  const n = lifts.length, gap = Math.min(1.5, (14.5 - 8) / Math.max(1, n - 1));
  lifts.forEach((it, i) => { it.L = 8 + Math.round(i * gap * 4) / 4; });
  S.lifts = lifts;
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
  const tGo = T_IN + 1e6 * 0;  // (standing is folded out: t past T_IN is the pull away)
  let s, v;
  if (t < tb) { s = v0 * t; v = v0; }
  else if (t < T_IN) { const q = t - tb; s = v0 * tb + v0 * q - dec * q * q / 2; v = v0 - dec * q; }
  else if (t < T_IN + .001) { s = S1; v = 0; }
  else { const q = t - T_IN - .001; if (q < T_ACC) { s = S1 + acc * q * q / 2; v = acc * q; } else { s = S1 + acc * T_ACC * T_ACC / 2 + acc * T_ACC * (q - T_ACC); v = acc * T_ACC; } }
  void tGo;
  // the bodies' answer to each change of pace (cm/s²): the chassis stiff, the cab on its own softer mounts
  let aCh = 0, aCab = 0;
  for (const [t0, da] of [[tb, -dec], [T_IN, dec], [T_IN + .001, acc], [T_IN + .001 + T_ACC, -acc]]) { aCh += da * stepR(t - t0, 3.4, 9); aCab += da * stepR(t - t0, 2.1, 6.2); }
  const Lr = S.routeLen, at = (d) => S.route.getPointAt(Math.max(0, Math.min(1, (s + d) / Lr))), k = at(0), ahead = at(TD.steer.x), tail = at(TD.bogie);
  const head = Math.atan2(-(ahead.z - k.z), ahead.x - k.x), tHead = Math.atan2(-(k.z - tail.z), k.x - tail.x);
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
  // the deck's middle, where a load stands, and which way it points
  const c = Math.cos(tHead), sn = Math.sin(tHead);
  return { deck: [k.x + TD.load * c, TD.deck + hT, k.z - TD.load * sn], yaw: tHead, v };
}

/** A smooth 0 → 1 over [a, b]. */
const span = (h, a, b) => eio(Math.max(0, Math.min(1, (h - a) / (b - a))));

function update(root, p, ch) {
  const S = root.userData.state, A = root.userData.anchors; if (!S) return;
  lay(S, ch);
  // the hour: the step's idle move plays the day (auto ≥ 1); else the day line's own, kept where the play left it
  const knobH = DAY[0] + (DAY[1] - DAY[0]) * (ch.hour ?? .611), auto = ch.auto ?? 0;
  if (S.prevKnob !== knobH) { S.prevKnob = knobH; S.held = null; }
  let h;
  if (auto >= 1) { h = 7.75 + (DAY[1] - 7.75) * Math.min(1, auto - 1); S.held = h; } else h = S.held ?? knobH;
  const mph = Math.round(stopOf(ch.wind ?? 0, 9)) * 5, hold = mph >= 30, gapK = eio(Math.max(0, Math.min(1, ch.gap ?? 0)));
  // the sun crosses the sky with the day (at 12:30, the look's own light)
  TUNE.keyYaw = 95 - (h - 7) * 23.5; TUNE.keyPitch = 22 + 38 * Math.sin(Math.PI * Math.max(0, Math.min(1, (h - 7) / 9.5)));
  const g = S.g;
  // ---- each lift's state at this hour: ahead (not here yet), on its truck, on the hook (up, across, down), set. Over the
  // crane's limit the lift that is due waits on its truck (and the truck with it)
  const c = S.crane, cs = CR.s, lifts = S.lifts;
  const toward = (x, z) => [Math.atan2(-(z - CR.at[2]), x - CR.at[0]), Math.hypot(x - CR.at[0], z - CR.at[2])];
  const turn = (a0, a1, t) => { let d = a1 - a0; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a0 + d * t; };
  const pick = (() => { const u = S.s1 / S.routeLen, q = S.route.getPointAt(u), d = S.route.getTangentAt(u), yaw = Math.atan2(-d.z, d.x); return { at: [q.x + TD.load * Math.cos(yaw), TD.deck, q.z - TD.load * Math.sin(yaw)], yaw }; })();
  const [pickS, pickR] = toward(pick.at[0], pick.at[2]);
  const active = lifts.findIndex(it => h >= it.L - .15 && h < it.L + .8), held = hold && active >= 0;
  let hookLoad = null, onTruck = null, event = '';
  for (const [i, it] of lifts.entries()) {
    const o = it.obj, L0 = it.L, [rx, ry, rz] = it.rest;
    it.on = h < L0 - VISIT[0] + 1e-4 ? 'ahead' : h < L0 || (held && i === active) ? 'truck' : h < L0 + .8 ? 'hook' : 'set';
    if (held && i > active) it.on = 'ahead';
    o.visible = it.on !== 'ahead'; it.straps.visible = it.on === 'truck';
    if (it.on === 'truck') onTruck = it;
    if (it.on === 'set') { o.position.set(rx, ry, rz); o.rotation.set(0, 0, 0); }
    if (it.on !== 'hook') continue;
    const up = span(h, L0, L0 + .2), across = span(h, L0 + .2, L0 + .55), down = span(h, L0 + .55, L0 + .8);
    const [s1, r1] = toward(rx, rz), slew = turn(pickS, s1, across), reach = pickR + (r1 - pickR) * across;
    const liftY = 1000 + (it.kind === 'roof' ? 300 : 0), y = down > 0 ? liftY + (ry - liftY) * (1 - Math.pow(1 - down, 2)) : TD.deck + (liftY - TD.deck) * up;
    const sway = (mph / 40) * 22 * Math.sin(h * 140);
    o.position.set(CR.at[0] + Math.cos(slew) * reach + sway, y, CR.at[2] - Math.sin(slew) * reach); o.rotation.set(0, turn(pick.yaw, 0, across), 0);
    hookLoad = { y: y + it.size[1] + 200, it, slew, reach };
    event = `${fmt(h)} — ${it.kind === 'roof' ? 'ROOF CASSETTE UP' : `${i === 0 ? 'FIRST MODULE · ' : ''}${(it.name || 'module').toUpperCase()} GOING UP`}`;
  }
  if (held) event = `${fmt(h)} — LIFT ON HOLD · GUSTS ${mph} MPH, LIMIT 25`;
  else if (!event) {
    const done = lifts.length && lifts.every(it => it.on === 'set');
    event = done ? `${fmt(h)} — SET, SEALED, CONNECTED · IN ONE DAY` : onTruck ? `${fmt(h)} — ${(onTruck.kind === 'roof' ? 'roof cassette' : `${onTruck.name || ''} module`).toUpperCase()} ON THE LOW-BED` : h < 8 ? `${fmt(h)} — PADS READY, FIRST TRUCK DUE` : `${fmt(h)} — NEXT TRUCK ON ITS WAY`;
  }
  // ---- the crane's pose by the hour alone: on a lift, with it; between lifts, from where the last went down toward the next pick
  let slew, reach, hy;
  const prev = [...lifts].reverse().find(it => it.on === 'set'), next = lifts.find(it => it.on !== 'set');
  if (hookLoad) { slew = hookLoad.slew; reach = hookLoad.reach; hy = hookLoad.y; }
  else {
    const from = prev ? toward(prev.rest[0], prev.rest[2]) : [pickS, pickR], t = next ? span(h, prev ? prev.L + .85 : 7, next.L - .2) : 0;
    slew = turn(from[0], pickS, t); reach = from[1] + (pickR - from[1]) * t;
    hy = PARK;
    if (prev && h < prev.L + 1.05) hy = prev.rest[1] + prev.size[1] + 200 + (PARK - prev.rest[1] - prev.size[1] - 200) * span(h, prev.L + .8, prev.L + 1.05);
    if (onTruck && h > onTruck.L - .2) { const low = TD.deck + onTruck.size[1] + 200; hy = PARK + (low - PARK) * span(h, onTruck.L - .2, onTruck.L); }
  }
  // ---- the crane: its top swung, the trolley out, the hook at its height; the hoist's falls, the slings to a load
  if (c) {
    c.slew.rotation.y = slew; c.trolley.position.x = reach / cs;
    const tx = CR.at[0] + Math.cos(slew) * reach, tz = CR.at[2] - Math.sin(slew) * reach, ty = (JIB_Y - 42) * cs;
    S.hook.position.set(tx, hy, tz); c.hook.scale.setScalar(100 * cs); c.hook.rotation.y = slew;
    const pts = [[tx - 20, ty, tz], [tx - 20, hy, tz], [tx + 20, ty, tz], [tx + 20, hy, tz]];
    if (hookLoad) { const o = hookLoad.it.obj, [Lm, Hh, Wm] = hookLoad.it.size, cy = Math.cos(o.rotation.y), sy = Math.sin(o.rotation.y); for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const lx = sx * Lm * .42, lz = sz * Wm * .42; pts.push([tx, hy - 125, tz], [o.position.x + lx * cy + lz * sy, o.position.y + Hh, o.position.z - lx * sy + lz * cy]); } }
    S.cables.geometry.setPositions(pts.flat());
    A.crane = [g.position.x + CR.at[0], 1980 * cs, g.position.z + CR.at[2]];
    A.hook = [g.position.x + tx, hy - 60, g.position.z + tz];
  }
  // ---- the truck: its visit (in, standing, out) by the hour, its load on its deck; on hold it stands with the waiting load
  if (S.truck) {
    const R = S.truck;
    let vis = null;
    if (held) vis = { it: lifts[active], t: T_IN };
    else for (const it of lifts) { const a0 = it.L - VISIT[0], a1 = it.L - VISIT[1], d0 = it.L + VISIT[2], d1 = it.L + VISIT[3]; if (h > a0 + 1e-4 && h < d1 - 1e-4) { vis = { it, t: h < a1 ? (h - a0) / (a1 - a0) * T_IN : h < d0 ? T_IN : T_IN + .001 + (h - d0) / (d1 - d0) * T_OUT }; break; } }
    R.root.visible = !!vis;
    if (vis) {
      const q = truckAt(S, vis.t);
      if (vis.it.on === 'truck') { const o = vis.it.obj; o.position.set(q.deck[0], q.deck[1], q.deck[2]); o.rotation.set(0, q.yaw, 0); }
      A.truck = [g.position.x + q.deck[0], 460, g.position.z + q.deck[2]];
    } else A.truck = null;
  }
  // ---- the status line over the day line, written again only when it changes
  const status = event + (hold && !event.includes('HOLD') ? ` · GUSTS ${mph} MPH: LIFTS WILL WAIT` : '');
  if (status !== S.last) {
    S.last = status; if (S.status) g.remove(S.status);
    S.status = lettering([{ text: status, px: 15, weight: 600, col: P.terra, track: .14 }], { scale: 6.5, base: 'bottom' });
    const a = S.day[0], q = faceAt(a, 0, 220); S.status.position.set(q[0], q[1], q[2]); g.add(S.status);
  }
  // ---- anchors (world): the day line and where the hour is on it, the wind line by the mast, the home, a joint
  const W = (x, y, z) => [g.position.x + x, y, g.position.z + z];
  A['day-a'] = W(...S.day[0]); A['day-b'] = W(...S.day[1]);
  const k = (h - DAY[0]) / (DAY[1] - DAY[0]); A['day-now'] = W(S.day[0][0] + (S.day[1][0] - S.day[0][0]) * k, 0, S.day[0][2] + (S.day[1][2] - S.day[0][2]) * k);
  const wa = faceAt([CR.at[0], 0, CR.at[2]], -430, 380), wb = faceAt([CR.at[0], 0, CR.at[2]], -430, 1150);
  A['wind-a'] = W(...wa); A['wind-b'] = W(...wb);
  const nx = onSheet(2700, 300); A.home = W(0, 760, 0); A.next = W(nx[0], 0, nx[1]);
  const top = S.lifts.find(it => it.kind === 'module' && it.rest[1] > 100);
  A.joint = top ? W(top.rest[0] - top.size[0] / 2 + 60, top.rest[1], top.rest[2] + top.size[2] / 2) : W(0, 330, 420);
  A.hold = W(CR.at[0], 2150 * CR.s, CR.at[2]);
  // the joint's detail: its parts, the line that opens it, the mark that leads to it
  { const J = JD.at, gy = gapK * 70; S.jUp.position.y = 140 + gy;
    A['j-plate'] = W(J[0] + 60, 150, J[2] + 86); A['j-gasket'] = W(J[0] - 20, 141, J[2] + 80); A['j-services'] = W(J[0] + 86, 150 + gy * .5, J[2] - 30);
    A['gap-a'] = W(...faceAt([J[0], 0, J[2]], -235, 30)); A['gap-b'] = W(...faceAt([J[0], 0, J[2]], -235, 230));
    // the mark that opens it: at the home's own joint (its first upper module's corner), once that module is set
    const upSet = S.lifts.find(it => it.kind === 'module' && it.rest[1] > 100 && it.on === 'set');
    A['joint-pin'] = upSet ? W(upSet.rest[0] + upSet.size[0] / 2 - 40, upSet.rest[1] + 40, upSet.rest[2] - upSet.size[2] / 2) : null; }
}
const fmt = (h) => { const hh = Math.floor(h + 1e-6), mm = Math.round((h - hh) * 60 / 15) * 15; return `${String(mm === 60 ? hh + 1 : hh).padStart(2, '0')}:${String(mm === 60 ? 0 : mm).padStart(2, '0')}`; };
