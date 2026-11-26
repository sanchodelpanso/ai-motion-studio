// The heap (2026-11-16 rebuild, chapter 5): the managed languages' one shared room. A tiled floor lying on the paper,
// HEAP printed at its corner; objects are small trays standing on its tiles (a name and a value on top); the program's
// names (a, b, feed) are dark tags at the floor's right edge, each with a string to its object; objects hold strings to
// other objects. The collector, a low graphite puck with a coral lens, docks at the room's top edge; it follows the
// strings from the names (a light runs along them, every object reached tints its top face green), then visits each object no
// string reaches: it folds flat and slides into the puck, its tile left free; a new object can land there. In Swift mode
// there is no collector: a counter clip on each object counts the names holding it, and the object folds the moment it
// reaches 0.
// params: w, d (the floor), cols, rows (its tiles), objs [[col, row, name, value], …], names [[name, obj], …] (from the
// top of the right edge down), links [[obj, obj], …], cut (the name whose string drops: a = null), fresh [col, row] (where
// the new object lands), tryObj (the object the collector tries and turns away from), swift (true: clips, no collector).
// channels: on 0 → 1 the floor lays itself out; n 0 → N objects drop in, in order, each with its names' strings; links
// 0 → 1 the strings between objects draw; cut 0 → 1 the cut name's string sags and fades; mark 0 → 1 the lights run
// from the names along the strings, green tints on what they reach; wake 0 → 1 the collector's lens lights and it rises off its
// dock; sweep 0 → 1 it visits the unreached objects in turn (each folds and slides into it) and comes back; fresh 0 → 1
// the new object lands; tryb 0 → 1 it goes to the object still reached, stops, turns away and comes back; gauge 0 → 1
// USED and ROOM bars on the paper beside the floor; count (Swift: the clips' number), fold 0 → 1 (Swift: the object goes).
// (creator 992) the floor a shade darker than the paper, so the white trays on it read (white on white before)
const __hpK = { FLOOR: '#dfe3e8', FSIDE: '#c7cdd4', GRID: '#b1b8c0', INK: P.ink, SOFT: P.inkSoft, OBJ: P.card, OBJS: P.paperEdge, NAME: '#f3f4f6', NAMES: '#d5dae0', /* (frosted try) */ STR: P.trace, GRN: P.right, LED: P.signal, PUCK: '#eef0f2', PUCKS: '#d0d5db', FREE: '#9da4ac' };
function __hpC(v) { return Math.max(0, Math.min(1, v)); }
function __hpW(v, a, b) { return __hpC((v - a) / (b - a)); }
function __hpE(k) { const t = __hpC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function __hpQ(v) { return Math.round(__hpC(v) * 30) / 30; }
// a string: a thin dark rod along a polyline on the paper, drawn to k (comment 497: unlit, so every string at any angle reads as one even stroke)
function __hpLine(g, pts, col, w) {
  const segs = []; for (let i = 1; i < pts.length; i++) { const A = new THREE.Vector3(...pts[i - 1]), B = new THREE.Vector3(...pts[i]), L = A.distanceTo(B); if (L < .01) continue; const m = new THREE.Mesh(__shared('hpRod', () => new THREE.CylinderGeometry(.5, .5, 1, 6).translate(0, .5, 0)), new THREE.MeshBasicMaterial({ color: col, transparent: true })); m.userData.flat = true; m.userData.seg = { A, B, L }; m.scale.set(w, L, w); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); m.position.copy(A); m.castShadow = false; m.visible = false; g.add(m); segs.push(m); }
  const L = segs.reduce((a, m) => a + m.userData.seg.L, 0);
  return { segs, L, pts };
}
function __hpDrawLine(o, k, a, sag) {
  let u = __hpC(k) * o.L; o.segs.forEach(m => { const { A, B, L } = m.userData.seg, f = __hpC(u / L); u -= L; m.visible = f > .002 && a > .01; if (!m.visible) return; const B2 = A.clone().lerp(B, f); if (sag) { A.y; } const d = B2.clone().sub(A); m.position.copy(A); m.position.y -= sag || 0; m.scale.y = Math.max(.01, d.length()); m.material.opacity = a; });
}
// (comment 498) an object high in the air casts no shadow: a far, blurred shadow block read as stepped light on the floor
function __hpShadow(o, on) { if (o.userData.cast === on) return; o.userData.cast = on; o.traverse(m => { if (m.isMesh && !m.userData.flat) m.castShadow = on; }); }
function __hpAt(o, k) { let u = __hpC(k) * o.L; for (const m of o.segs) { const { A, B, L } = m.userData.seg; if (u <= L) return A.clone().lerp(B, u / L); u -= L; } return o.segs.length ? o.segs[o.segs.length - 1].userData.seg.B.clone() : null; }
function build(p) {
  const g = new THREE.Group(), U = {};
  const w = Number(p.w) || 560, d = Number(p.d) || 270, cols = Number(p.cols) || 4, rows = Number(p.rows) || 3, tw = w / cols, td = d / rows;
  const objs = Array.isArray(p.objs) ? p.objs : [], names = Array.isArray(p.names) ? p.names : [], links = Array.isArray(p.links) ? p.links : [];
  const ctr = (c, r) => [-w / 2 + tw * (c + .5), -d / 2 + td * (r + .5)];
  U.w = w; U.d = d; U.swift = !!p.swift;
  // the floor and its print (tiles, HEAP, the free tiles' dashed outlines, the gauge)
  U.floorG = new THREE.Group(); g.add(U.floorG);
  // (comment 498) the thin floor receives the objects' shadows but casts none onto itself (no stepped shadow-map blocks on its face)
  { const fl = rbox(w + 16, 2.4, d + 16, __hpK.FLOOR, { r: 6, side: __hpK.FSIDE }); fl.traverse(m => { if (m.isMesh) { m.castShadow = false; m.receiveShadow = true; } }); U.floorG.add(fl); }
  const freeAt = (Array.isArray(p.objs) ? p.objs : []).map(o => ctr(o[0], o[1]));
  U.print = ink(w + 16, d + 16, (c, W, D, s) => {
    s = s || {}; const ox = 8, oz = 8;
    c.strokeStyle = __hpK.GRID; c.lineWidth = 1;
    for (let i = 0; i <= cols; i++) { c.beginPath(); c.moveTo(ox + i * tw, oz); c.lineTo(ox + i * tw, oz + d); c.stroke(); }
    for (let j = 0; j <= rows; j++) { c.beginPath(); c.moveTo(ox, oz + j * td); c.lineTo(ox + w, oz + j * td); c.stroke(); }
    txt(c, U.swift ? 'SWIFT' : 'HEAP', ox + 8, oz + 16, 15 + 9 * (s.hi || 0), { font: 'cond', weight: 800, col: (s.hi || 0) > .3 ? __hpK.INK : __hpK.SOFT, base: 'middle', track: .2 });
    // (creator 992) hi 0 → 1 → 0: the room named for a moment when the narration names it: its edge ringed, HEAP set larger
    if ((s.hi || 0) > .01) { c.save(); c.globalAlpha = s.hi; zoneRing(c, 2, 2, W - 4, D - 4, 8, 3); c.restore(); }
    (s.free || []).forEach(([i, a]) => { if (a <= .01) return; const [x, z] = freeAt[i]; c.save(); c.globalAlpha = a; c.strokeStyle = __hpK.FREE; c.setLineDash([5, 4]); c.lineWidth = 1.6; rr(c, ox + w / 2 + x - tw * .4, oz + d / 2 + z - td * .38, tw * .8, td * .76, 6); c.stroke(); c.restore(); });
  }, { ppu: 6, state: {} }); U.print.position.y = 2.45; U.print.material.depthWrite = false; U.floorG.add(U.print);
  // the gauge beside the floor (left of it): USED and ROOM
  U.gauge = ink(150, 90, (c, W, D, s) => { s = s || {}; const a = s.a || 0; if (a <= .01) return; c.save(); c.globalAlpha = a;
    const used = s.used ?? .5, bw = W - 70;
    txt(c, 'USED', 2, 26, 15, { font: 'cond', weight: 800, col: __hpK.INK, base: 'middle', track: .14 }); c.fillStyle = __hpK.INK; rr(c, 60, 18, Math.max(1, bw * used * (s.k1 ?? 1)), 16, 4); c.fill();
    if ((s.k2 ?? 1) > .01) { txt(c, 'ROOM', 2, 64, 15, { font: 'cond', weight: 800, col: __hpK.INK, base: 'middle', track: .14 }); c.strokeStyle = __hpK.INK; c.lineWidth = 1.6; rr(c, 60, 56, Math.max(1, bw * (s.k2 ?? 1)), 16, 4); c.stroke(); } c.restore(); }, { ppu: 8, state: {} });
  const ga = Array.isArray(p.gaugeAt) && p.gaugeAt.length === 2 ? p.gaugeAt.map(Number) : [-w / 2 - 100, -d / 2 + 50];
  U.gauge.position.set(ga[0], .05, ga[1]); U.gauge.material.depthWrite = false; g.add(U.gauge);
  // the objects: trays with their name and value on top
  U.objs = objs.map(([c, r, nm, val], i) => {
    const [x, z] = ctr(c, r), o = new THREE.Group(); o.position.set(x, 2.4, z); g.add(o);
    // (frosted, comments 1100–1108) an object is frosted glass lit from inside: green once the collector reaches it (kept)
    const body = glassBox(76, 12, 50, { r: 6, bevel: 1, core: .64 }); o.add(body);
    const top = ink(70, 44, (cc, W, D, st) => { const tk = (st && st.t) || 0; if (tk > .01 && false) { const gc = new THREE.Color(__hpK.GRN); cc.fillStyle = `rgba(${Math.round(gc.r * 255)},${Math.round(gc.g * 255)},${Math.round(gc.b * 255)},${(.62 * tk).toFixed(3)})`; cc.beginPath(); cc.roundRect(0, 0, W, D, 4); cc.fill(); } txt(cc, String(nm), 6, 13, 11, { font: 'cond', weight: 800, col: __hpK.SOFT, base: 'middle', track: .12 }); txt(cc, String(val ?? ''), W - 6, 31, 16, { font: 'mono', weight: 700, col: __hpK.INK, align: 'right', base: 'middle' }); }, { ppu: 10, state: { t: 0 } });
    top.position.y = 12.1; top.material.depthWrite = false; o.add(top);
    o.traverse(m => { if (m.isMesh && !m.userData.flat) { m.castShadow = true; m.receiveShadow = true; } });
    // its ring (reached) and, in Swift, its counter clip
    // (comment 496) reached: the object's own top face tints green (no outline round it)
    const ring = new THREE.Mesh(__shared('hpTint2', () => { const sh = new THREE.Shape(), W2 = 37, D2 = 24, R = 5.5; sh.moveTo(-W2 + R, -D2); sh.lineTo(W2 - R, -D2); sh.quadraticCurveTo(W2, -D2, W2, -D2 + R); sh.lineTo(W2, D2 - R); sh.quadraticCurveTo(W2, D2, W2 - R, D2); sh.lineTo(-W2 + R, D2); sh.quadraticCurveTo(-W2, D2, -W2, D2 - R); sh.lineTo(-W2, -D2 + R); sh.quadraticCurveTo(-W2, -D2, -W2 + R, -D2); return new THREE.ShapeGeometry(sh, 4).rotateX(-Math.PI / 2); }), new THREE.MeshBasicMaterial({ color: __hpK.GRN, transparent: true, opacity: 0, depthWrite: false })); ring.position.y = 12.3; ring.renderOrder = 3; ring.visible = false; // (creator 2026-11-19 'artifacts') the tint is painted into the print behind the type (reink t), no plane over it ring.userData.flat = true; o.add(ring);
    let clip = null; if (p.swift) { clip = new THREE.Group(); clip.position.set(30, 12, -20); const cb = rbox(26, 6, 22, '#e3e6ea', { r: 4, side: '#c9ced5' }); clip.add(cb); /* (frosted) a light clip, dark count */ const cf = ink(22, 18, (cc, W, D, s) => { s = s || {}; txt(cc, String(s.v ?? 0), W / 2, D / 2 + 1, 15, { font: 'mono', weight: 700, col: P.ink, align: 'center', base: 'middle' }); }, { ppu: 12, lit: false, state: { v: 0 } }); cf.position.y = 6.1; cf.material.depthWrite = false; clip.add(cf); clip.userData.face = cf; o.add(clip); }
    return { o, x, z, ring, clip, base: [x, z], top, body };
  });
  // the names at the right edge, their strings to their objects
  U.names = names.map(([nm, oi], i) => {
    const z = -d / 2 + d * (i + .5) / names.length, x = w / 2 + 64, t = new THREE.Group(); t.position.set(x, 0, z); g.add(t);
    const tag = rbox(56, 7, 28, __hpK.NAME, { r: 5, side: __hpK.NAMES }); t.add(tag);
    const f = ink(52, 24, (cc, W, D, st) => { st = st || {}; const dk = st.d || 0; txt(cc, String(nm), W / 2, D / 2 + 1, 15, { font: 'mono', weight: 700, col: dk > .01 ? `rgba(43,46,51,${1 - .68 * dk})` : '#2b2e33', align: 'center', base: 'middle' }); }, { ppu: 10, lit: false, state: {} }); f.position.y = 7.1; f.material.depthWrite = false; t.add(f);
    t.traverse(m => { if (m.isMesh && !m.userData.flat) m.castShadow = true; });
    const O = U.objs[oi]; const pts = [[x - 30, 4, z], [O.x + 40, 8, O.z]];
    return { t, oi, face: f, line: __hpLine(g, pts, __hpK.STR, 1.6), name: nm };
  });
  U.links = links.map(([a, b]) => { const A = U.objs[a], B = U.objs[b], dx = B.x - A.x, dz = B.z - A.z, L = Math.hypot(dx, dz) || 1; return { a, b, line: __hpLine(g, [[A.x + dx / L * 40, 8, A.z + dz / L * 28], [B.x - dx / L * 40, 8, B.z - dz / L * 28]], __hpK.STR, 1.6) }; });
  // reachability after the cut: from every name but the cut one, along the links
  const cutList = (Array.isArray(p.cut) ? p.cut : p.cut ? [p.cut] : []).map(String), cut = names.findIndex(nm => nm[0] === cutList[0]);
  U.cutIdx = names.map(nm => cutList.indexOf(String(nm[0])));
  const reach = new Set(), order = [], q = names.map((nm, i) => i === cut ? -1 : nm[1]).filter(v => v >= 0);
  while (q.length) { const v = q.shift(); if (reach.has(v)) continue; reach.add(v); order.push(v); links.forEach(([a, b]) => { if (a === v && !reach.has(b)) q.push(b); }); }
  U.cut = cut; U.order = order; U.dead = U.objs.map((_, i) => i).filter(i => !reach.has(i));
  // the lights that follow the strings (one per name, then one per link), coral
  U.lights = [...U.names.filter((_, i) => i !== cut).map(n => n.line), ...U.links.map(l => l.line)].map(line => { const m = new THREE.Mesh(__shared('hpDot', () => new THREE.SphereGeometry(4, 12, 8)), glow(__hpK.LED)); m.visible = false; m.userData.flat = true; g.add(m); return { m, line }; });
  // (comment 398) the notes still held: a light runs along each kept name's string to its object, its ring flashing
  U.holds = U.names.filter((_, i) => U.cutIdx[i] < 0).map(N => { const m = new THREE.Mesh(__shared('hpDot', () => new THREE.SphereGeometry(4, 12, 8)), glow(__hpK.LED)); m.visible = false; m.userData.flat = true; g.add(m); return { m, line: N.line, oi: N.oi }; });
  // the collector: a low puck with a coral lens, docked above the floor's top edge
  if (!p.swift) {
    const pk = new THREE.Group(); g.add(pk); U.puck = pk;
    pk.add(cyl(26, 12, __hpK.PUCK, 28)); const rim = cyl(27.5, 2.2, __hpK.PUCKS, 28); pk.add(rim);
    U.lens = new THREE.Mesh(__shared('hpLens', () => new THREE.SphereGeometry(6, 14, 10)), glow(__hpK.LED).clone()); U.lens.material.transparent = true; U.lens.position.set(0, 9, 22); U.lens.userData.flat = true; pk.add(U.lens);
    const gc = ink(30, 16, (cc, W, D) => txt(cc, 'GC', W / 2, D / 2 + 1, 12, { font: 'cond', weight: 800, col: '#2b2e33', align: 'center', base: 'middle', track: .2 }), { ppu: 10, lit: false, state: 1 }); gc.position.y = 12.1; gc.material.depthWrite = false; pk.add(gc);
    pk.traverse(m => { if (m.isMesh && !m.userData.flat) m.castShadow = true; });
    U.dock = [0, -d / 2 - 36];
    // (comment 397) the runtime it belongs to: a gold trace from that runtime's edge (rt) down to its dock, lit on tie
    if (Array.isArray(p.rt) && p.rt.length === 2) { const [rx, rz] = p.rt.map(Number), pts = [[rx, .6, rz], [rx, .6, U.dock[1]], [U.dock[0] + 30, .6, U.dock[1]]];
      U.tieW = []; for (let i = 1; i < pts.length; i++) { const A = new THREE.Vector3(...pts[i - 1]), B = new THREE.Vector3(...pts[i]), L = A.distanceTo(B), dd = B.clone().sub(A).normalize(), side = new THREE.Vector3().crossVectors(dd, new THREE.Vector3(0, 1, 0)).normalize(), up = new THREE.Vector3().crossVectors(side, dd).normalize();
        const m = new THREE.Mesh(__shared('hptie', () => new ADD.RoundedBoxGeometry(1, .6, 3.2, 2, .27)), pinMat()); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(dd, up, side)); m.castShadow = false; m.receiveShadow = true; m.userData.seg = { A, d: dd, L }; m.visible = false; g.add(m); U.tieW.push(m); }
      U.tieL = __hpLine(g, pts.map(q => [q[0], 1.4, q[2]]), __hpK.LED, 1); U.tieL.segs.forEach(m => { m.visible = false; });
      U.tieDot = new THREE.Mesh(__shared('hpDot', () => new THREE.SphereGeometry(4, 12, 8)), glow(__hpK.LED)); U.tieDot.visible = false; U.tieDot.userData.flat = true; g.add(U.tieDot); }
    // (creator, 2026-11-19 "replace that circle animation with laser like scanning from gc") the scan: a thin lit line across the
    // floor, fed by two fine beams from the puck's lens, running down the room and back while the puck stays at its dock
    { const lm = glow(__hpK.LED).clone(); lm.transparent = true; lm.depthWrite = false; U.scanMat = lm;
      const rod = (r) => { const m = new THREE.Mesh(__shared('hpScanRod' + r, () => new THREE.CylinderGeometry(r, r, 1, 8).translate(0, .5, 0)), lm); m.userData.flat = true; m.castShadow = false; m.visible = false; g.add(m); return m; };
      U.scan = { line: rod(2.2), b1: rod(1.1), b2: rod(1.1), w, d };
      const fm = new THREE.MeshBasicMaterial({ color: new THREE.Color(P.signal), transparent: true, opacity: .1, depthWrite: false, side: THREE.DoubleSide }); U.scan.fanM = fm;
      const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); U.scan.fan = new THREE.Mesh(fg, fm); U.scan.fan.userData.flat = true; U.scan.fan.visible = false; U.scan.fan.frustumCulled = false; g.add(U.scan.fan); }
    U.lamp = new THREE.PointLight(__hpK.LED, 0, 90, 2); U.lamp.castShadow = false; g.add(U.lamp);
    U.pstrike = new THREE.Mesh(new THREE.BoxGeometry(70, 3, 9), mat('#0b0c0e')); U.pstrike.rotation.y = -.5; U.pstrike.position.y = 13.5; U.pstrike.visible = false; pk.add(U.pstrike);
  }
  // the new object (lands on fresh)
  if (Array.isArray(p.fresh)) { const [x, z] = ctr(p.fresh[0], p.fresh[1]), o = new THREE.Group(); o.position.set(x, 2.4, z); const body = rbox(76, 12, 50, __hpK.OBJ, { r: 6, bevel: 1, side: __hpK.OBJS }); o.add(body); const top = ink(70, 44, (cc, W, H, st) => { txt(cc, 'Video', 6, 13, 11, { font: 'cond', weight: 800, col: __hpK.SOFT, base: 'middle', track: .12 }); txt(cc, String(st && st.alt ? (p.freshVal2 ?? '41') : (p.freshVal ?? '0')), W - 6, 31, 16, { font: 'mono', weight: 700, col: __hpK.INK, align: 'right', base: 'middle' }); }, { ppu: 10, state: { alt: 0 } }); top.position.y = 12.1; top.material.depthWrite = false; o.add(top); o.visible = false; o.traverse(m => { if (m.isMesh && !m.userData.flat) m.castShadow = true; }); g.add(o); U.freshO = { o, x, z, top }; }
  // (creator 994) freshName: the name whose string ties to the new object as it lands (a = new Video(0)), so the
  // collector leaves it: something points to it
  if (U.freshO && p.freshName) { const N = U.names.find(n => n.name === String(p.freshName)); if (N) { const x = N.t.position.x, z = N.t.position.z; U.freshTie = { N, line: __hpLine(g, [[x - 30, 4, z], [U.freshO.x + 40, 8, U.freshO.z]], __hpK.STR, 1.6) }; } }
  U.tryObj = Number(p.tryObj ?? -1);
  g.userData = U;
  return g;
}
function __upd_heap(g, p, ch, x) {
  const U = g.userData, C = __hpC, W = __hpW, E = __hpE, Q = __hpQ;
  const on = E(ch.on ?? 1), n = Math.max(0, ch.n ?? 99), links = C(ch.links ?? 1), cut = C(ch.cut ?? 0), mark = C(ch.mark ?? 0);
  const wake = C(ch.wake ?? 0), sweep = C(ch.sweep ?? 0), fresh = C(ch.fresh ?? 0), tryb = C(ch.tryb ?? 0), gauge = C(ch.gauge ?? 0), fold = C(ch.fold ?? 0);
  g.visible = on > .002; U.floorG.scale.set(Math.max(.001, on), 1, Math.max(.001, on));
  // the sweep: the puck's path through the dead objects and back; each folds as it is reached
  const dead = U.dead, stops = dead.map(i => [U.objs[i].x, U.objs[i].z]), path = U.dock ? [U.dock, ...stops, U.dock] : [];
  const legs = Math.max(1, path.length - 1), sp = sweep * legs, leg = Math.min(legs - 1, Math.floor(sp)), lf = sp - leg;
  const gone = U.objs.map(() => 0);
  dead.forEach((oi, j) => { gone[oi] = C((sp - (j + 1)) * 2.2 + .4); });
  if (U.swift) U.objs.forEach((_, i) => { gone[i] = fold; });
  // objects: in, in order; folded flat and drawn into the puck when gone
  let puckAt = U.dock ? [...U.dock] : [0, 0];
  if (U.dock && sweep > 0 && sweep < 1) { const A = path[leg], B = path[leg + 1], e = E(lf); puckAt = [A[0] + (B[0] - A[0]) * e, A[1] + (B[1] - A[1]) * e]; }
  { const pt = C(ch.patrol ?? 0), S = U.scan; if (S) { const on2 = U.dock && pt > 0 && pt < 1; [S.line, S.b1, S.b2, S.fan].forEach(m => { m.visible = !!on2; }); if (on2) {
    // down the room and back (eased each way), the line fading in at the top edge and out once back there
    const zz = -S.d / 2 + 8 + (S.d - 16) * (pt < .5 ? E(pt * 2) : 1 - E((pt - .5) * 2)), fade = Math.min(1, pt * 12, (1 - pt) * 12);
    S.mt = fade; U.scanMat.opacity = fade; S.fanM.opacity = .16 * fade;
    const L = new THREE.Vector3(U.dock[0], 10, U.dock[1] + 22), A = new THREE.Vector3(-S.w / 2 + 6, 4, zz), B = new THREE.Vector3(S.w / 2 - 6, 4, zz);
    const put = (m, P0, P1) => { const dd = P1.clone().sub(P0), l = dd.length(); m.position.copy(P0); m.scale.set(1, Math.max(1e-3, l), 1); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dd.normalize()); };
    put(S.line, A, B); put(S.b1, L, A); put(S.b2, L, B);
    const pa = S.fan.geometry.attributes.position; pa.setXYZ(0, L.x, L.y, L.z); pa.setXYZ(1, A.x, A.y, A.z); pa.setXYZ(2, B.x, B.y, B.z); pa.needsUpdate = true; } } }
  // sweep2: a second round for the new object alone (dock → it → dock); it folds and slides into the puck
  const sw2 = C(ch.sweep2 ?? 0), sp2 = sw2 * 2, gone2 = U.freshO ? C((sp2 - 1) * 2.2 + .4) * (sw2 > 0 ? 1 : 0) : 0;
  if (U.dock && U.freshO && sw2 > 0 && sw2 < 1) { const P2 = [U.dock, [U.freshO.x, U.freshO.z], U.dock], lg = Math.min(1, Math.floor(sp2)), A = P2[lg], B = P2[lg + 1], e = E(sp2 - lg); puckAt = [A[0] + (B[0] - A[0]) * e, A[1] + (B[1] - A[1]) * e]; }
  if (U.dock && tryb > 0 && U.tryObj >= 0 && !(sw2 > 0 && sw2 < 1)) { const O = U.objs[U.tryObj], T = [O.x + 82, O.z - 45], k = tryb < .4 ? E(tryb / .4) : tryb < .6 ? 1 : 1 - E((tryb - .6) / .4); puckAt = [U.dock[0] + (T[0] - U.dock[0]) * k, U.dock[1] + (T[1] - U.dock[1]) * k]; }
  U.objs.forEach((O, i) => {
    const inK = C(n - i), drop = E(inK), gk = gone[i];
    O.o.visible = inK > .002 && gk < .999;
    if (!O.o.visible) return;
    const flat = E(W(gk, 0, .45)), pull = E(W(gk, .45, 1));
    O.o.position.set(O.base[0] + (puckAt[0] - O.base[0]) * pull, 2.4 + (1 - drop) * 60, O.base[1] + (puckAt[1] - O.base[1]) * pull); __hpShadow(O.o, drop > .9);
    O.o.scale.set(1 - .7 * pull, Math.max(.05, 1 - .92 * flat), 1 - .7 * pull);
    O.ring.material.opacity = 0;
  });
  // rings on what the lights reach, in the order they reach it
  U.order.forEach((oi, j) => { const O = U.objs[oi]; if (!O.o.visible) return; O.ring.material.opacity = Q(W(mark, .25 + j * .2, .45 + j * .2) * (1 - W(sweep, .85, 1))) * .95; });
  const hold = C(ch.hold ?? 0), holdRing = Q(W(hold, .3, .5) * (1 - W(hold, .8, 1)));
  if (holdRing > 0) { const seen = new Set(); U.holds.forEach(H => { const add = (oi) => { if (seen.has(oi)) return; seen.add(oi); const O = U.objs[oi]; if (O && O.o.visible) O.ring.material.opacity = Math.max(O.ring.material.opacity, holdRing * .95); U.links.forEach(L => { if (L.a === oi) add(L.b); }); }; add(H.oi); }); }
  U.objs.forEach(O => { O.ring.material.opacity *= .6; });
  U.objs.forEach(O => { const tk = Math.round(Math.min(1, O.ring.material.opacity / .57) * 10) / 10; if (O.top) reink(O.top, { t: tk }); if (O.body && O.body.userData.glow) O.body.userData.glow('#4fd18b', tk * .85); });
  U.holds.forEach(H => { const k = W(hold, 0, .45); H.m.visible = k > 0 && k < 1; if (H.m.visible) { const at = __hpAt(H.line, E(k)); if (at) H.m.position.copy(at).setY(10); } });
  // name strings (each with its object), the cut one sagging and fading
  const nmN = Math.max(0, ch.names ?? 99), cutN = Math.max(0, ch.cut ?? 0);
  U.names.forEach((N, i) => { const inK = Math.min(C(n - N.oi), C(nmN - i)); N.t.visible = inK > .002; N.t.scale.setScalar(Math.max(.001, E(Math.min(1, inK * 3)))); const ci = U.cutIdx[i], ck = ci >= 0 ? C(cutN - ci) : 0, a = (1 - W(ck, .2, 1)) * (U.swift ? 1 - fold : 1); if (N.face) reink(N.face, { d: Q(W(ck, .3, 1)) }); __hpDrawLine(N.line, E(W(inK, .3, 1)), a, 6 * E(ck)); });
  U.links.forEach(L => { const a = 1 - Math.max(gone[L.a], gone[L.b]); __hpDrawLine(L.line, E(links) * (C(n - Math.max(L.a, L.b)) > .5 ? 1 : 0), a, 0); });
  // the lights along the strings
  U.lights.forEach((Lt, j) => { const k = W(mark, j * .12, j * .12 + .3); Lt.m.visible = k > 0 && k < 1; if (Lt.m.visible) { const at = __hpAt(Lt.line, E(k)); if (at) Lt.m.position.copy(at).setY(10); } });
  // the free tiles' outlines: where the swept objects were
  const free = dead.map(oi => [oi, Q(W(gone[oi], .6, 1)) * (1 - (U.freshO && Math.abs(U.objs[oi].x - U.freshO.x) < 1 && Math.abs(U.objs[oi].z - U.freshO.z) < 1 ? fresh * (1 - Q(W(gone2, .6, 1))) : 0))]);
  reink(U.print, { hi: __hpQ(ch.hi ?? 0), free });
  // USED grows first, then ROOM to twice it
  reink(U.gauge, { a: Q(W(gauge, 0, .1)), k1: Q(E(W(gauge, .05, .45))), k2: Q(E(W(gauge, .5, 1))), used: .5 });
  // the puck: woken (lens bright, lifted), moving, turned toward where it goes
  if (U.puck) { U.puck.position.set(puckAt[0], 1 + 3 * wake, puckAt[1]); const dk = C(ch.dark ?? 0); const tt = Number(x?.t ?? 0), pulse = .62 + .38 * Math.cos(tt * Math.PI * 2 / 2.2); U.lens.material.opacity = (.25 + .75 * wake * (wake > .99 ? pulse : 1)) * (1 - .9 * dk); U.lens.scale.setScalar(1 + .25 * wake * (wake > .99 ? pulse : 1) * (1 - dk)); U.puck.visible = on > .5; U.pstrike.visible = dk > .01; U.pstrike.scale.x = Math.max(.01, E(dk));
    if (sweep > 0 && sweep < 1) { const A = path[leg], B = path[leg + 1]; U.puck.rotation.y = Math.atan2(B[0] - A[0], B[1] - A[1]); } else if (sw2 > 0 && sw2 < 1 && U.freshO) { const tx = Math.floor(sp2) < 1 ? U.freshO.x - U.dock[0] : U.dock[0] - U.freshO.x, tz = Math.floor(sp2) < 1 ? U.freshO.z - U.dock[1] : U.dock[1] - U.freshO.z; U.puck.rotation.y = Math.atan2(tx, tz) + Math.PI * 2 * sw2; } else if (tryb > 0 && tryb < 1) U.puck.rotation.y = tryb < .5 ? 0 : tryb < .8 ? Math.PI * E((tryb - .5) / .3) : Math.PI * (1 - E((tryb - .8) / .2)); else U.puck.rotation.y = 0; }
  // the runtime's trace to the dock: drawn, then a signal runs down it into the puck (tie)
  let lampAt = null;
  if (U.tieW) { const tie = C(ch.tie ?? 1), T = U.tieW.reduce((a, m) => a + m.userData.seg.L, 0); let u = E(W(tie, 0, .4)) * T; U.tieW.forEach(m => { const { A, d: dd, L } = m.userData.seg, f2 = C(u / L); u -= L; m.visible = f2 > .002 && on > .5; if (!m.visible) return; m.scale.set(f2 * L + 3.2, 1, 1); m.position.copy(A).addScaledVector(dd, f2 * L / 2); });
    const sk = W(tie, .35, 1); U.tieDot.visible = sk > 0 && sk < 1; if (U.tieDot.visible) { const at = __hpAt(U.tieL, E(sk)); if (at) { U.tieDot.position.copy(at).setY(4); lampAt = at; } } }
  if (!lampAt) { const Lt = U.lights.find(l => l.m.visible) || U.holds.find(h => h.m.visible); if (Lt) lampAt = Lt.m.position; }
  if (U.lamp) { U.lamp.intensity = lampAt ? (TUNE.lampIm ?? 1300) : (U.puck && wake > .99 && (C(ch.dark ?? 0) < .5) ? (TUNE.lampIm ?? 1300) * .18 * (.62 + .38 * Math.cos(Number(x?.t ?? 0) * Math.PI * 2 / 2.2)) : 0); if (lampAt) U.lamp.position.set(lampAt.x, 14, lampAt.z); else if (U.puck) U.lamp.position.set(U.puck.position.x, 22, U.puck.position.z + 22); }
  // (comment 747) freshAlt over 0.5: the new object shows freshVal2 (scene 24: the object `a` pointed to, 41)
  if (U.freshO && U.freshO.top) reink(U.freshO.top, { alt: C(ch.freshAlt ?? 0) > .5 ? 1 : 0 });
  if (U.freshTie) __hpDrawLine(U.freshTie.line, E(C(ch.freshTie ?? 0)), 1);
  if (U.freshO) { const k = E(fresh), fl = E(W(gone2, 0, .45)), pl = E(W(gone2, .45, 1)); U.freshO.o.visible = fresh > .002 && gone2 < .999; U.freshO.o.position.set(U.freshO.x + (puckAt[0] - U.freshO.x) * pl, 2.4 + (1 - k) * 60, U.freshO.z + (puckAt[1] - U.freshO.z) * pl); U.freshO.o.scale.set(1 - .7 * pl, Math.max(.05, 1 - .92 * fl), 1 - .7 * pl); __hpShadow(U.freshO.o, k > .9); }
  if (U.swift) U.objs.forEach(O => { if (O.clip) reink(O.clip.userData.face, { v: Math.round(ch.count ?? 0) }); });
}

// (creator, comment 969) the heap as a wireframe (look's wireframe(g, k)), after its own update
function update(g, p, ch, x) { const r = __upd_heap(g, p, ch, x); wireframe(g, ch.wireframe ?? 0, 1.4); return r; }
