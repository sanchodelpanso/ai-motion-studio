// ==== 01 DESIGN (showcases/homes/PLAN.md; refs/sheet-a's first panel): the five module types in a row, open-topped
// and furnished (living, bedroom, kitchen, bath core, porch), and beside them the client's home built from the knobs:
// four homes of the same modules, in a cladding, under a flat or gable roof. It drops into place when the choice
// changes; Explode lifts its roofs off, then takes its modules apart (dotted lines from where each sat); the road
// limits draw each module's legal envelope on a low-bed (why a house is cut into these boxes). In cm; the drawing lies
// at LAYOUT.design on the sheet.
// Channels: preset, clad, roof, road (0 hide → 1 show), explode (0 whole, .5 roofs off, 1 apart), hl (a hotspot's
// module: 1 living, 2 kitchen, 3 bath core, 4 bedroom, 5 the second bedroom: its outline and dimensions drawn), clock.
// Anchors: ex-a, ex-b (the explode line), lineup, road, home, m-living, m-kitchen, m-bath, m-bedroom, m-bedroom2 (each
// module's hotspot, on its roof; none where the home has no such module).
// A change of cladding or roof washes the new home in over 250 ms (the old one fades off it); a change of home drops
// its modules into place.
const O = LAYOUT.panels.design;
const ROW = { x: -1500, z0: 1250, gap: 160 };          // the row of types: along -z from z0, their long sides along x
const HOME = [1650, 0, 120];                            // where the client's home stands
// each home's own step along the row's way from HOME (cabin, studio, family, hillside): the Hillside's upper floor sits
// back-left, so it stands 300 further on, its stack pulled apart kept clear of the row, its labels and the ADD arc
const SHIFT = [0, 0, 0, 120];
const TYPES = [
  { name: 'Living', size: [1200, H0, 420], clad: 'sage', room: 'living' },
  { name: 'Bedroom', size: [1080, H0, 420], clad: 'birch', room: 'bedroom', skylight: true },
  { name: 'Kitchen', size: [1200, H0, 420], clad: 'concrete', room: 'kitchen' },
  { name: 'Bath core', size: [600, H0, 420], clad: 'charcoal', room: 'bath' },
  { name: 'Porch', size: [720, H0, 420], clad: 'birch', room: 'porch', open: true },
];

function build(p) {
  const root = new THREE.Group(), g = new THREE.Group(), A = {}, S = { key: '', home: null, drop: 0, last: '' };
  root.userData.anchors = A; root.userData.state = S; g.position.set(O[0], 0, O[1]); root.add(g); S.g = g; stageOf(g, O[0], O[1]);
  g.add(groundOf({ pads: [[ROW.x, 0, 1500, 3000, 3], [HOME[0], HOME[2], 2100, 1700, 5]], hills: [[-2600, -2800, 2200, 5], [2600, 2600, 2400, 4], [-600, 3800, 1600, 3], [2400, -3600, 1500, 2.5]], step: .2 }));
  // ---- the row of types: open-topped, their near sides open or glazed so the rooms show, a name in front of each
  let z = ROW.z0;
  TYPES.forEach((t, i) => {
    const [L, , W] = t.size, at = [ROW.x, B, z - W / 2];
    // each type clad on its outside faces, its roof on, its front glazed so its room shows (the porch an open frame)
    const spec = t.open ? { id: t.name, size: t.size, clad: t.clad, front: 'none', back: 'frame', left: 'frame', right: 'none', room: t.room, roof: 'none' }
      : { id: t.name, size: t.size, clad: t.clad, front: 'glass', back: 'solid', left: 'solid', right: 'window', room: t.room, roof: 'flat', skylight: t.skylight };
    const m = moduleOf(spec, { near: 5600 }); m.position.set(at[0], at[1], at[2]); g.add(m);
    if (t.open) { const beams = new THREE.Group(); for (let k = 0; k < 6; k++) { const b = pbox(10, 12, W - 10, FH.floorEdge); b.position.set(-L / 2 + 40 + k * (L - 80) / 5, H0 - 12, 0); beams.add(b); } for (const zz of [-W / 2 + 6, W / 2 - 6]) { const r = pbox(L - 20, 14, 10, FH.floorEdge); r.position.set(0, H0 - 26, zz); beams.add(r); } mergeStatic(beams); m.add(beams); }
    const pl = texBox(L - 40, B, W - 40, 'concrete'); pl.position.set(at[0], 0, at[2]); g.add(pl);
    const lab = lettering([{ text: t.name.toUpperCase(), px: 13, weight: 600, col: P.terra, track: .18 }], { scale: 4.6, base: 'middle', turn: ALONG_Z });
    // (the names in one group shown close up only; inside it, the name or the name counted twice)
    const names = lod(new THREE.Group(), 7000); g.add(names);
    lab.position.set(at[0] + L / 2 + 110, 2, at[2] + W / 2 - 30); names.add(lab);
    const two = lettering([{ text: `${t.name.toUpperCase()} ×2`, px: 13, weight: 600, col: P.terra, track: .18 }], { scale: 4.6, base: 'middle', turn: ALONG_Z });
    two.position.copy(lab.position); two.visible = false; names.add(two);
    (S.types ??= []).push({ room: t.room, obj: m, lab, two });   // (close up only: too small to read on the whole sheet, as the sheet's own words)
    z -= W + ROW.gap;
  });
  const zEnd = z + ROW.gap;
  // the row's dimension line in front: a terracotta line with slashes at each module's sides, its overall length
  { const x = ROW.x + 600 + 260, ticks = [[x, 2, ROW.z0], [x, 2, zEnd]]; let zz = ROW.z0; for (const t of TYPES) { ticks.push(...slash(x, 2, zz), ...slash(x, 2, zz - t.size[2])); zz -= t.size[2] + ROW.gap; } g.add(solidLines(ticks, { col: P.terra, w: 1, opacity: .9 })); }
  A.lineup = [O[0] + ROW.x - 600, 320, O[1] + ROW.z0 - 200];
  // ---- the arrows from the row to the home: STACK and ADD, dashed arcs in the air with their words
  // (each arc in a group of its own: STACK shows only for a home with an upper floor)
  const arc = (a, b, h, word, at = .5) => {
    const grp = new THREE.Group(), outer = g; g.add(grp);
    const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(...a), new THREE.Vector3((a[0] + b[0]) / 2, h, (a[2] + b[2]) / 2), new THREE.Vector3(...b)), seg = [];
    for (let i = 0; i < 40; i++) seg.push(c.getPoint(i / 40).toArray(), c.getPoint((i + 1) / 40).toArray());
    grp.add(dotted(seg, { col: P.terra, w: 1.4, dash: 30, gap: 26, opacity: .85 }));
    const e = c.getPoint(1), d = c.getTangent(1), hd = arrowHead([e.x, e.y, e.z], [d.x, d.z], P.terra, 1.2); hd.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); grp.add(hd);
    void outer;
    const m = c.getPoint(at), lab = lettering([{ text: word, px: 13, weight: 700, col: P.terra, track: .22 }], { scale: 4.6, align: 'center', base: 'bottom' }); lab.position.set(m.x, m.y + 30, m.z); lod(lab, 7000); grp.add(lab);
    return grp;
  };
  S.stackArc = arc([ROW.x + 150, 420, ROW.z0 - 650], [HOME[0] - 420, 780, HOME[2] + 40], 3600, 'STACK');
  arc([ROW.x + 250, 420, zEnd + 450], [HOME[0] - 560, 460, HOME[2] - 520], 1750, 'ADD');
  // ---- the home's own marks, trees, people; the dotted lines of its explode and of the road limits (written as they change)
  // (the first tree stands at the row's far end, by the figure, on paper the step's card leaves clear; the figure by the
  // home's front corner stands off it, clear of the Hillside's front module pulled apart)
  treesAt(g, [[-2580, 1040, 640, 'round', 2], [-2600, 2300, 560, 'round', 5], [3300, -1400, 600, 'bare', 3], [3000, 1700, 520, 'round', 4], [200, -2600, 700, 'round', 6], [800, 2700, 480, 'bare', 9]]);
  peopleAt(g, [[ROW.x - 820, ROW.z0 + 250, -.4], [HOME[0] - 700, HOME[2] + 900, .5, 'walk'], [HOME[0] + 1200, HOME[2] + 1000, 2.6]]);
  S.lines = dotted([[0, 0, 0], [0, 1, 0]], { col: P.line, w: 1, dash: 10, gap: 10, opacity: .7 }); S.lines.visible = false; g.add(S.lines);
  S.road = dotted([[0, 0, 0], [0, 1, 0]], { col: P.terra, w: 1.2, dash: 14, gap: 10, opacity: .9 }); S.road.visible = false; g.add(S.road);
  return root;
}

function update(root, p, ch) {
  const S = root.userData.state, A = root.userData.anchors; if (!S) return;
  const g = S.g, pi = Math.round(stopOf(ch.preset, 4)), ci = Math.round(stopOf(ch.clad, 4)), ri = Math.round(stopOf(ch.roof, 2)), key = `${pi}|${ci}|${ri}`;
  // ---- a new choice: the home built again, its modules dropping into place one after another
  if (key !== S.key) {
    const sameHome = !!S.home && S.pi === pi;
    S.key = key; S.pi = pi;
    // a new cladding or roof washes in: the old home kept a moment over the new one, fading off it (250 ms)
    if (S.wash) { g.remove(S.wash.root); S.wash = null; }
    if (S.home) { if (sameHome) { S.wash = { root: S.home.root, t0: performance.now() }; } else g.remove(S.home.root); }
    S.at = [HOME[0] + SHIFT[Math.max(0, Math.min(3, pi))], 0, HOME[2]];
    S.home = homeOf(homeSpec(pi, ci, ri), { near: 5600 }); S.home.root.position.set(...S.at); g.add(S.home.root);
    if (!sameHome) S.drop = S.first ? performance.now() : -1e9;
    S.first = true; S.last = ''; S.lastHl = '';
  }
  if (S.wash) {
    const k = (performance.now() - S.wash.t0) / 250;
    if (k >= 1) { g.remove(S.wash.root); S.wash = null; } else { fadeTo(S.wash.root, 1 - eio(k)); S.wash.root.renderOrder = 2; }
  }
  const H = S.home, now = performance.now(), ex = Math.max(0, Math.min(1, ch.explode ?? .5)), e1 = eio(Math.min(1, ex * 2)), e2 = eio(Math.max(0, ex * 2 - 1));
  // ---- the explode: roofs up first (higher the higher the module), then the modules apart (up the upper ones, the
  // ground ones out from the middle), each settling in after a drop with a little bounce
  const top = Math.max(...H.mods.map(m => m.userData.rest[1]));
  let dropping = false;
  H.mods.forEach((m, i) => {
    const [rx, ry, rz] = m.userData.rest, up = ry > 100, k = Math.max(0, Math.min(1, (now - S.drop - i * 140) / 620)), drop = (1 - (k < 1 ? 1 - Math.pow(1 - k, 3) * (1 - 2.2 * k * (1 - k)) : 1)) * 520;
    if (k < 1) dropping = true;
    const out = up ? 0 : Math.sign(rz || 1) * e2 * 210, lift = up ? e2 * 300 : 0;
    m.position.set(rx, ry + lift + drop, rz + out);
    m.userData.roof.position.y = H0 + e1 * (200 + (ry === top ? 120 : 0)) + e2 * 80;
    if (m.userData.plinth) m.userData.plinth.position.z = rz + out;
  });
  if (H.porch) H.porch.position.y = 0;
  // (the fading home keeps the new one's pose, so the wash is a change of colour, not of place)
  if (S.wash) { const old = S.wash.root.children.filter(o => o.userData.rest); old.forEach((m, i) => { const n = H.mods[i]; if (n) { m.position.copy(n.position); if (m.userData.roof && n.userData.roof) m.userData.roof.position.y = n.userData.roof.position.y; } }); }
  // ---- the dotted lines: from where each module sat to where it is, roofs to their modules; the road limits' boxes
  const ld = `${ex.toFixed(3)}|${dropping}|${key}`;
  if (ld !== S.last) {
    S.last = ld; const seg = [], [hx, , hz] = S.at;
    if (!dropping) for (const m of H.mods) {
      const [L, , W] = m.userData.spec.size, [rx, ry, rz] = m.userData.rest, p = m.position, r = m.userData.roof.position.y;
      for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const x = hx + p.x + sx * L / 2, z = hz + p.z + sz * W / 2;
        if (p.y - ry > 6 || Math.abs(p.z - rz) > 6) seg.push([hx + rx + sx * L / 2, ry, hz + rz + sz * W / 2], [x, p.y, z]);
        if (r - H0 > 8) seg.push([x, p.y + H0, z], [x, p.y + r, z]);
      }
    }
    S.lines.visible = seg.length > 0; if (seg.length) { S.lines.geometry.dispose(); S.lines.geometry = new LINES.LineSegmentsGeometry(); S.lines.geometry.setPositions(seg.flat(2)); S.lines.computeLineDistances(); }
  }
  const road = Math.max(0, Math.min(1, ch.road ?? 0)), rk = `${road > .5}|${ld}`;
  if (rk !== S.lastRoad) {
    S.lastRoad = rk; const seg = [];
    if (road > .5 && !dropping) for (const m of H.mods) {
      // a module's envelope on a low-bed: 14 ft wide, 13 ft 6 in above the road (the deck 3 ft 10 in under it)
      const [L] = m.userData.spec.size, p = m.position, x0 = S.at[0] + p.x - L / 2 - 20, x1 = S.at[0] + p.x + L / 2 + 20, z0 = S.at[2] + p.z - 213, z1 = S.at[2] + p.z + 213, y0 = p.y - 6, y1 = p.y + 411 - 116;
      const c = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]];
      for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]]) seg.push(c[a], c[b]);
    }
    S.road.visible = seg.length > 0; if (seg.length) { S.road.geometry.dispose(); S.road.geometry = new LINES.LineSegmentsGeometry(); S.road.geometry.setPositions(seg.flat(2)); S.road.computeLineDistances(); }
  }
  // ---- anchors (world): the explode line to the home's right, the home's top, a road box's top corner. The line stands
  // the same for every home, clear of the widest pulled apart (its back module out, its roof up) and of its cast
  // shadow, and low and short
  // enough that its stop names keep under the 02 Build exit and its name over the controls below; its foot on the paper
  // a little nearer than the home's, so Whole sits at the home's base line
  const hw = [O[0] + HOME[0], 0, O[1] + HOME[2]], foot = [hw[0] + 160, 0, hw[2] + 160], a = faceAt(foot, 1490, 10), b = faceAt(foot, 1490, 665);
  A['ex-a'] = a; A['ex-b'] = b; A.home = [O[0] + S.at[0], 760, O[1] + S.at[2]];
  const m0 = H.mods[H.mods.length - 1]; A.road = [O[0] + S.at[0] + m0.position.x + m0.userData.spec.size[0] / 2, m0.position.y + 300, O[1] + S.at[2] + m0.position.z + 213];
  // ---- each module's hotspot on its roof (a little toward its front), as it stands now; the hovered one outlined
  const KEYS = ['m-living', 'm-kitchen', 'm-bath', 'm-bedroom', 'm-bedroom2'], byKey = {};
  for (const m of H.mods) { const r = m.userData.spec.room, k = r === 'bedroom' && byKey['m-bedroom'] ? 'm-bedroom2' : `m-${r}`; if (!byKey[k]) byKey[k] = m; }
  // (on its top where nothing stands over it, nearest its middle and a little toward the camera; else its front face)
  const covered = (m, x, z) => H.mods.some(o => o !== m && o.position.y > m.position.y + 50 && Math.abs(x - o.position.x) < o.userData.spec.size[0] / 2 && Math.abs(z - o.position.z) < o.userData.spec.size[2] / 2);
  // (each mark at least ~50 px from the others on screen: the best place on its module that keeps that distance)
  const scr = (x, y, z) => [(x - z) * .7071, (x + z) * .3536 - y * .866], placed = [];
  if (S.stackArc) S.stackArc.visible = H.mods.some(m => m.userData.rest[1] > 100);
  // the kit row: the types this home uses at full strength, the others faded back; a type used twice counted
  { const n = {}; for (const m of H.mods) n[m.userData.spec.room] = (n[m.userData.spec.room] ?? 0) + 1;
    const fk = `${pi}|${FH.kit ? 1 : 0}`;
    if (fk !== S.typeKey) { S.typeKey = fk; for (const t of S.types ?? []) { const used = t.room === 'porch' || (n[t.room] ?? 0) > 0; fadeTo(t.obj, used ? 1 : .28); const twice = (n[t.room] ?? 0) > 1; fadeTo(t.lab, used ? 1 : .4); t.lab.visible = !twice; t.two.visible = twice; } } }
  for (const k of KEYS) {
    const m = byKey[k]; if (!m) { A[k] = null; continue; }
    const [L, , Wm] = m.userData.spec.size, up = m.userData.roof.position.y > H0 + 8 ? 0 : 24, cands = [];
    for (let i = 0; i <= 8; i++) for (let j = 0; j <= 4; j++) { const u = -.4 + i * .1, v = -.36 + j * .18, x = m.position.x + u * L, z = m.position.z + v * Wm; if (covered(m, x, z)) continue; cands.push({ p: [x, m.position.y + H0 + up, z], sc: -(Math.abs(u) * 1.6 + Math.abs(v)) + (u + v) * .1 }); }
    for (const fu of [.25, -.25, 0]) cands.push({ p: [m.position.x + L * fu, m.position.y + H0 * .55, m.position.z + Wm / 2], sc: -3 - Math.abs(fu) });
    // (a module enclosed on every side the camera sees, as the Compound's bath core: its far end and back as a last resort)
    cands.push({ p: [m.position.x - L / 2, m.position.y + H0 * .6, m.position.z], sc: -5 }, { p: [m.position.x - L / 4, m.position.y + H0 * .6, m.position.z - Wm / 2], sc: -5.5 });
    cands.sort((a, b) => b.sc - a.sc);
    const ok = cands.find(c => { const s = scr(...c.p); return placed.every(q => Math.hypot(q[0] - s[0], q[1] - s[1]) > 240); }) ?? cands[0];
    placed.push(scr(...ok.p));
    A[k] = [O[0] + S.at[0] + ok.p[0], ok.p[1], O[1] + S.at[2] + ok.p[2]];
  }
  const hl = Math.round(ch.hl ?? 0), hm = hl >= 1 && hl <= 5 ? byKey[KEYS[hl - 1]] : null, hk = `${hl}|${ld}|${hm ? hm.position.toArray().map(v => v.toFixed(0)).join(',') : ''}`;
  if (hk !== S.lastHl) {
    S.lastHl = hk;
    if (S.hlG) { g.remove(S.hlG); S.hlG = null; }
    if (hm && !dropping) S.hlG = outlineOf(hm, S.at, H), g.add(S.hlG);
  }
}

/** A module's outline in terracotta and its two dimensions, as a drawing marks the piece it is talking about: the
 * length along its front edge, the width along its right end, each a dimension line with slashes and its figure. */
function outlineOf(m, at, home) {
  const G = new THREE.Group(), [L, , W] = m.userData.spec.size, H = H0 + 22, p = m.position, x0 = at[0] + p.x - L / 2, x1 = x0 + L, z0 = at[2] + p.z - W / 2, z1 = z0 + W, y0 = p.y - 2, y1 = p.y + H;
  const c = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], seg = [];
  for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]]) seg.push(c[a], c[b]);
  const box = solidLines(seg, { col: P.terra, w: 2.2, opacity: 1 }); box.renderOrder = 40; box.material.depthTest = false; G.add(box);
  // the dimensions on the ground, out in front of the whole house and beyond its right end (clear of the other modules,
  // the rails and the porch), dotted plumb lines down from the module's corners to them
  // (the width at the house's left end: the right end runs toward the title block's corner)
  let hz = z1, hx = x0; for (const o of home?.mods ?? []) { const [lo, , wo] = o.userData.spec.size; hz = Math.max(hz, at[2] + o.position.z + wo / 2); hx = Math.min(hx, at[0] + o.position.x - lo / 2); }
  const yl = 3, fz = hz + 140, rx = hx - 140, dims = [];
  dims.push([x0, yl, fz], [x1, yl, fz], [x0, yl, fz - 40], [x0, yl, fz + 30], [x1, yl, fz - 40], [x1, yl, fz + 30], ...slash(x0, yl, fz), ...slash(x1, yl, fz));
  // (the width only for a module at the house's front-left corner: further back, its line would fall over the modules in front)
  const corner = Math.abs(z1 - hz) < 5 && Math.abs(x0 - hx) < 5;
  if (corner) dims.push([rx, yl, z0], [rx, yl, z1], [rx + 40, yl, z0], [rx - 30, yl, z0], [rx + 40, yl, z1], [rx - 30, yl, z1], ...slash(rx, yl, z0), ...slash(rx, yl, z1));
  const plumb = [[x0, y0, z1], [x0, yl, z1], [x0, yl, z1], [x0, yl, fz - 40], [x1, y0, z1], [x1, yl, z1], [x1, yl, z1], [x1, yl, fz - 40], ...(corner ? [[x0, yl, z0], [rx + 40, yl, z0], [x0, y0, z0], [x0, yl, z0]] : [])];
  const pl = dotted(plumb, { col: P.terra, w: 1.1, dash: 10, gap: 8, opacity: .9 }); pl.renderOrder = 40; G.add(pl);   // (hidden where the house stands in front of it)
  const dl = solidLines(dims, { col: P.terra, w: 1.3, opacity: 1 }); dl.renderOrder = 40; dl.material.depthTest = false; G.add(dl);
  const word = (text, x, z, turn) => { const l = lettering([{ text, px: 13, weight: 700, col: P.terra, track: .12 }], { scale: 4.6, align: 'center', base: 'top', turn }); l.position.set(x, yl + 4, z); l.renderOrder = 41; l.traverse(o => { if (o.material) o.material.depthTest = false; }); return l; };
  G.add(word(feet(L), (x0 + x1) / 2, fz + 50, -ALONG_Z));
  if (corner) G.add(word(feet(W === 420 ? 411.5 : W), rx - 70, (z0 + z1) / 2, ALONG_Z));   // (a module's nominal width, as the road limits have it: 13′-6″)
  return G;
}
