// ==== 01 DESIGN (showcases/homes/PLAN.md; refs/sheet-a's first panel): the five module types in a row, open-topped
// and furnished (living, bedroom, kitchen, bath core, porch), and beside them the client's home built from the knobs:
// four homes of the same modules, in a cladding, under a flat or gable roof. It drops into place when the choice
// changes; Explode takes its modules apart, their roofs lifted (dotted lines from where each sat); a module pressed is
// looked at close (detail): the rest of the home fades, the module comes to the middle, its roof lifts, its dimensions and
// its marks are drawn; its CAD (userData.drawings.cad) is a sheet over the picture; the road
// limits draw each module's legal envelope on a low-bed (why a house is cut into these boxes). In cm; the drawing lies
// at LAYOUT.design on the sheet.
// Channels: preset, clad, roof, road (0 hide → 1 show), explode (0 whole → 1 apart), mod (the module looked at, k/5 of
// living, kitchen, bath core, bedroom, second bedroom), detail (0 → 1 looked at close), units (0 imperial, 1 metric), hl (a hotspot's
// module: 1 living, 2 kitchen, 3 bath core, 4 bedroom, 5 the second bedroom: its outline and dimensions drawn), clock.
// Anchors: d-1 … d-5 (the marks of the module looked at), ex-a, ex-b (the explode line), lineup, road, home, m-living, m-kitchen, m-bath, m-bedroom, m-bedroom2 (each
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
  S.addArc = arc([ROW.x + 250, 420, zEnd + 450], [HOME[0] - 560, 460, HOME[2] - 520], 1750, 'ADD');
  // ---- the home's own marks, trees, people; the dotted lines of its explode and of the road limits (written as they change)
  // (the first tree stands at the row's far end, by the figure, on paper the step's card leaves clear; the figure by the
  // home's front corner stands off it, clear of the Hillside's front module pulled apart)
  treesAt(g, [[-2580, 1040, 640, 'round', 2], [-2600, 2300, 560, 'round', 5], [3300, -1400, 600, 'bare', 3], [3000, 1700, 520, 'round', 4], [200, -2600, 700, 'round', 6], [800, 2700, 480, 'bare', 9]]);
  peopleAt(g, [['person_d', ROW.x - 820, ROW.z0 + 250, .5], ['person_a', HOME[0] - 760, HOME[2] + 960, .9], ['person_c', HOME[0] - 690, HOME[2] + 900, 1.4], ['person_b', HOME[0] + 1250, HOME[2] + 1000, 2.2]], { min: 1700 });
  S.lines = dotted([[0, 0, 0], [0, 1, 0]], { col: P.line, w: 1, dash: 10, gap: 10, opacity: .7 }); S.lines.visible = false; g.add(S.lines);
  S.road = dotted([[0, 0, 0], [0, 1, 0]], { col: P.terra, w: 1.2, dash: 14, gap: 10, opacity: .9 }); S.road.visible = false; g.add(S.road);
  S.close = new THREE.Group(); g.add(S.close);
  root.userData.drawings = { cad: { key: () => S.cad ? `${S.cad.key}` : '', svg: () => S.cad ? cadOf(S.cad) : '' } };
  return root;
}

const KEYS = ['m-living', 'm-kitchen', 'm-bath', 'm-bedroom', 'm-bedroom2'];
// the marks of a module looked at: on its roof panel, then four things of its room (cm, in the module's frame)
const MARKS = {
  living: (L, W) => [[-L * .19 - 4, 200, W / 2], [30, 27, -150], [330, 110, W / 2], [-250, 80, -118]],
  kitchen: (L, W) => L > 900 ? [[130, 92, -160], [110, 90, 20], [330, 200, -158], [-L * .2, 150, -W / 2]] : [[-100, 92, -160], [-190, 92, 10], [130, 208, -158], [60, 178, 152]],
  bath: (L, W) => [[-130, 60, -150], [L / 2 - 80, 214, -W / 2 + 60], [L / 2 - 36, 190, W / 2 - 110], [L / 2 - 90, 70, -W / 2 + 146]],
  bedroom: (L, W, sp) => L > 900 ? [[-210, 84, -150], [330, 235, -128], [L * .02, 190, W / 2], [-440, 90, 90]] : [[-60, 84, -150], [150, 238, -128], sp.front === 'window' ? [-122, 175, W / 2] : [L / 2, 160, -80]],
};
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
  const H = S.home, now = performance.now(), ex = Math.max(0, Math.min(1, ch.explode ?? 0)), e1 = eio(Math.min(1, ex * 2)), e2 = eio(Math.max(0, ex * 2 - 1));
  // ---- the explode: roofs up first (higher the higher the module), then the modules apart (up the upper ones, the
  // ground ones out from the middle), each settling in after a drop with a little bounce
  const top = Math.max(...H.mods.map(m => m.userData.rest[1]));
  // ---- the module looked at (kept while the view pulls back from it): the others fade, it comes to the middle
  const byKey = {}; for (const m of H.mods) { const r = m.userData.spec.room, k = r === 'bedroom' && byKey['m-bedroom'] ? 'm-bedroom2' : `m-${r}`; if (!byKey[k]) byKey[k] = m; }
  const want = Math.round(stopOf(ch.mod ?? 0, 6)), de = eio(Math.max(0, Math.min(1, ch.detail ?? 0))), metric = (ch.units ?? 0) > .5;
  if (want > 0) S.focus = KEYS[want - 1];
  const focus = S.focus ? byKey[S.focus] ?? H.mods[0] : null;
  let dropping = false;
  H.mods.forEach((m, i) => {
    const [rx, ry, rz] = m.userData.rest, up = ry > 100, k = Math.max(0, Math.min(1, (now - S.drop - i * 140) / 620)), drop = (1 - (k < 1 ? 1 - Math.pow(1 - k, 3) * (1 - 2.2 * k * (1 - k)) : 1)) * 520;
    if (k < 1) dropping = true;
    // (the bath core, behind everything, also draws out to the left, so each module of the home is seen)
    const out = up ? 0 : Math.sign(rz || 1) * e2 * 210, lift = up ? e2 * 300 : 0, aside = !up && m.userData.spec.room === 'bath' ? -e2 * 820 : 0;
    m.position.set(rx + aside, ry + lift + drop, rz + out);
    m.userData.roof.position.y = H0 + e1 * (200 + (ry === top ? 120 : 0)) + e2 * 80;
    if (m.userData.plinth) m.userData.plinth.position.z = rz + out;
    if (m === focus && de > 0) {
      const p0 = m.position.clone(), to = [HOME[0] - S.at[0], B, 0];
      m.position.set(p0.x + (to[0] - p0.x) * de, p0.y + (to[1] - p0.y) * de + Math.sin(Math.PI * de) * 60, p0.z + (to[2] - p0.z) * de);
      m.userData.roof.position.y = H0 + (m.userData.roof.position.y - H0) * (1 - de) + de * (m.userData.spec.roof === 'gable' ? 170 : 250);
      if (m.userData.plinth) m.userData.plinth.position.set(m.position.x, 0, m.position.z);
    } else if (m.userData.plinth) m.userData.plinth.position.x = rx + aside;
  });
  // (what is round it fades off; a module from upstairs gets a plinth of its own to stand on)
  const fk = `${Math.round(de * 25)}|${key}|${S.focus}|${FH.kit ? 1 : 0}`;
  if (fk !== S.fadeKey) {
    S.fadeKey = fk; const a = 1 - Math.round(de * 25) / 25;
    if (a < 1 || S.faded) { S.faded = a < 1; for (const m of H.mods) if (m !== focus) { fadeTo(m, a); if (m.userData.plinth) fadeTo(m.userData.plinth, a); } if (focus) { fadeTo(focus, 1); if (focus.userData.plinth) fadeTo(focus.userData.plinth, 1); } if (H.porch) fadeTo(H.porch, a); }
    // (the bath core's plant stands behind its solid end wall: looked at, that wall is cut down to a low one)
    if (S.cut) { S.cut.m.remove(S.cut.o); S.cut.body.visible = true; S.cut = null; }
    if (focus && de > .5 && focus.userData.spec.room === 'bath') {
      const sp = focus.userData.spec, body = focus.children.find(c => c.name === 'body'), o = moduleOf({ ...sp, right: 'none', roof: 'none', room: undefined }, {}), [L, , Wd] = sp.size, low = wall(Wd - 2 * T, 70, 'solid', sp.clad, {});
      low.position.set(L / 2 - T / 2, 24, 0); low.rotation.y = Math.PI / 2; o.add(low); focus.add(o); if (body) { body.visible = false; S.cut = { m: focus, body, o }; }
    }
    if (S.stand) { H.root.remove(S.stand); S.stand = null; }
    if (focus && !focus.userData.plinth && de > 0) { const [L, , Wd] = focus.userData.spec.size; S.stand = texBox(L - 40, B, Wd - 40, 'concrete', true); S.stand.position.set(HOME[0] - S.at[0], 0, 0); fadeTo(S.stand, 1 - a); H.root.add(S.stand); }
  }
  if (H.porch) H.porch.position.y = 0;
  // (the fading home keeps the new one's pose, so the wash is a change of colour, not of place)
  if (S.wash) { const old = S.wash.root.children.filter(o => o.userData.rest); old.forEach((m, i) => { const n = H.mods[i]; if (n) { m.position.copy(n.position); if (m.userData.roof && n.userData.roof) m.userData.roof.position.y = n.userData.roof.position.y; } }); }
  // ---- the dotted lines: from where each module sat to where it is, roofs to their modules; the road limits' boxes
  const ld = `${ex.toFixed(3)}|${dropping}|${key}|${de < .02}`;
  if (ld !== S.last) {
    S.last = ld; const seg = [], [hx, , hz] = S.at;
    if (!dropping && de < .02) for (const m of H.mods) {
      const [L, , W] = m.userData.spec.size, [rx, ry, rz] = m.userData.rest, p = m.position, r = m.userData.roof.position.y;
      for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const x = hx + p.x + sx * L / 2, z = hz + p.z + sz * W / 2;
        if (p.y - ry > 6 || Math.abs(p.z - rz) > 6 || Math.abs(p.x - rx) > 6) seg.push([hx + rx + sx * L / 2, ry, hz + rz + sz * W / 2], [x, p.y, z]);
        if (r - H0 > 8) seg.push([x, p.y + H0, z], [x, p.y + r, z]);
      }
    }
    S.lines.visible = seg.length > 0; if (seg.length) { S.lines.geometry.dispose(); S.lines.geometry = new LINES.LineSegmentsGeometry(); S.lines.geometry.setPositions(seg.flat(2)); S.lines.computeLineDistances(); }
  }
  const road = Math.max(0, Math.min(1, ch.road ?? 0)), rk = `${road > .5}|${ld}|${de < .02}`;
  if (rk !== S.lastRoad) {
    S.lastRoad = rk; const seg = [];
    if (road > .5 && !dropping && de < .02) for (const m of H.mods) {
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
  // (on its top where nothing stands over it, nearest its middle and a little toward the camera; else its front face)
  const covered = (m, x, z) => H.mods.some(o => o !== m && o.position.y > m.position.y + 50 && Math.abs(x - o.position.x) < o.userData.spec.size[0] / 2 && Math.abs(z - o.position.z) < o.userData.spec.size[2] / 2);
  // (whether another module, its lifted roof too, stands between a point and the camera)
  const hidden = (m, q) => H.mods.some(o => { const boxes = [[o.position.y, o.position.y + H0 + 20]], ry = o.userData.roof.position.y; if (ry > H0 + 8) boxes.push([o.position.y + ry, o.position.y + ry + 24]); return boxes.some(([y0, y1], bi) => { if (o === m && (bi === 0 || q[1] > o.position.y + H0 + 8)) return false; const [lo, , wo] = o.userData.spec.size, lim = [[o.position.x - lo / 2, o.position.x + lo / 2, TOWARD.x, q[0]], [y0, y1, TOWARD.y, q[1]], [o.position.z - wo / 2, o.position.z + wo / 2, TOWARD.z, q[2]]]; let t0 = 2, t1 = 1e5; for (const [a, b, d, v] of lim) { const u = (a - v) / d, w = (b - v) / d; t0 = Math.max(t0, Math.min(u, w)); t1 = Math.min(t1, Math.max(u, w)); } return t1 - t0 > 4; }); });
  // (each mark at least ~50 px from the others on screen: the best place on its module that keeps that distance)
  const scr = (x, y, z) => [(x - z) * .7071, (x + z) * .3536 - y * .866], placed = [];
  if (S.stackArc) S.stackArc.visible = de < .3 && H.mods.some(m => m.userData.rest[1] > 100);
  if (S.addArc) S.addArc.visible = de < .3;
  // the kit row: the types this home uses at full strength, the others faded back; a type used twice counted
  { const n = {}; for (const m of H.mods) n[m.userData.spec.room] = (n[m.userData.spec.room] ?? 0) + 1;
    const fk = `${pi}|${FH.kit ? 1 : 0}`;
    if (fk !== S.typeKey) { S.typeKey = fk; for (const t of S.types ?? []) { const used = t.room === 'porch' || (n[t.room] ?? 0) > 0; fadeTo(t.obj, used ? 1 : .28); const twice = (n[t.room] ?? 0) > 1; fadeTo(t.lab, used ? 1 : .4); t.lab.visible = !twice; t.two.visible = twice; } } }
  for (const k of KEYS) {
    const m = byKey[k]; if (!m) { A[k] = null; continue; }
    const [L, , Wm] = m.userData.spec.size, up = m.userData.roof.position.y > H0 + 8 ? 0 : 24, cands = [];
    for (let i = 0; i <= 8; i++) for (let j = 0; j <= 4; j++) { const u = -.4 + i * .1, v = -.36 + j * .18, x = m.position.x + u * L, z = m.position.z + v * Wm; if (covered(m, x, z)) continue; cands.push({ p: [x, m.position.y + H0 + up, z], sc: -(Math.abs(u) * 1.6 + Math.abs(v)) + (u + v) * .1 }); }
    for (const fu of [.25, -.25, 0]) cands.push({ p: [m.position.x + L * fu, m.position.y + H0 * .55, m.position.z + Wm / 2], sc: -3 - Math.abs(fu) });
    for (const fw of [0, .25, -.25]) cands.push({ p: [m.position.x + L / 2, m.position.y + H0 * .55, m.position.z + Wm * fw], sc: -3.2 - Math.abs(fw) });
    cands.sort((a, b) => b.sc - a.sc);
    // (only where the camera sees the module itself; none while the others hide it, as the bath core of a home that stands whole)
    const seen = cands.filter(c => !hidden(m, c.p)), ok = seen.find(c => { const s = scr(...c.p); return placed.every(q => Math.hypot(q[0] - s[0], q[1] - s[1]) > 240); }) ?? seen[0];
    if (!ok) { A[k] = null; continue; }
    placed.push(scr(...ok.p));
    A[k] = [O[0] + S.at[0] + ok.p[0], ok.p[1], O[1] + S.at[2] + ok.p[2]];
  }
  const hl = Math.round(ch.hl ?? 0), hm = hl >= 1 && hl <= 5 ? byKey[KEYS[hl - 1]] : null, hk = `${hl}|${ld}|${metric}|${hm ? hm.position.toArray().map(v => v.toFixed(0)).join(',') : ''}`;
  if (hk !== S.lastHl) {
    S.lastHl = hk;
    if (S.hlG) { g.remove(S.hlG); S.hlG = null; }
    if (hm && !dropping && de < .02) S.hlG = outlineOf(hm, S.at, H, metric), g.add(S.hlG);
  }
  // ---- looked at close: its three dimensions round it, its marks, its drawing
  const cadOn = (ch.view ?? 0) > .5, dk = focus && de > .9 && !cadOn ? `${key}|${S.focus}|${metric}` : '';
  // (its drawing open over the picture: the model under it is put away)
  if (focus) focus.visible = !(cadOn && de > .9); if (S.stand) S.stand.visible = !(cadOn && de > .9); if (focus?.userData.plinth) focus.userData.plinth.visible = !(cadOn && de > .9);
  if (dk !== S.closeKey) { S.closeKey = dk; S.close.clear(); if (dk) S.close.add(closeDims(focus.userData.spec, metric)); }
  for (let k = 1; k <= 5; k++) A[`d-${k}`] = null;
  if (focus) {
    const sp = focus.userData.spec, [L, , Wm] = sp.size, n = H.mods.indexOf(focus), spec = homeSpec(pi, ci, ri);
    if (de > .9) {
      const W = (q) => [O[0] + S.at[0] + focus.position.x + q[0], focus.position.y + q[1], O[1] + S.at[2] + focus.position.z + q[2]];
      A['d-1'] = W([L * .5, focus.userData.roof.position.y + 10, -Wm * .25]);
      (MARKS[sp.room]?.(L, Wm, sp) ?? []).forEach((q, k) => { A[`d-${k + 2}`] = W(q); });
    }
    S.cad = { key: `${key}|${S.focus}|${metric}`, spec: sp, metric, home: spec.label, n: H.mods.length, i: n, clad: { birch: 'birch boards', sage: 'sage board and batten', charcoal: 'charcoal standing seam', concrete: 'concrete panel' }[sp.clad] ?? sp.clad };
  } else S.cad = null;
}

/** A module looked at: its length, width and height, dimension lines on the ground in front of it and up its near corner. */
function closeDims(sp, metric) {
  const G = new THREE.Group(), [L, , W] = sp.size, x0 = HOME[0] - L / 2, x1 = HOME[0] + L / 2, z0 = HOME[2] - W / 2, z1 = HOME[2] + W / 2, y = 3, fz = z1 + 120, rx = x1 + 120, dims = [], col = P.terra;
  dims.push([x0, y, fz], [x1, y, fz], ...slash(x0, y, fz), ...slash(x1, y, fz), [x0, y, z1 + 20], [x0, y, fz + 34], [x1, y, z1 + 20], [x1, y, fz + 34]);
  dims.push([rx, y, z0], [rx, y, z1], ...slash(rx, y, z0), ...slash(rx, y, z1), [x1 + 20, y, z0], [rx + 34, y, z0], [x1 + 20, y, z1], [rx + 34, y, z1]);
  const hx = x0 - 70; dims.push([hx, B, z1], [hx, B + H0 + 20, z1], [hx - 22, B, z1], [x0 - 12, B, z1], [hx - 22, B + H0 + 20, z1], [x0 - 12, B + H0 + 20, z1]);
  const dl = solidLines(dims, { col, w: 1.3, opacity: 1 }); G.add(dl);
  const word = (t, p, turn, o) => { const l = lettering([{ text: t, px: 13, weight: 700, col, track: .1 }], { scale: L > 900 ? 2.5 : 1.9, align: o?.align ?? 'center', base: o?.base ?? 'top', turn }); l.position.set(...p); return l; };
  G.add(word(lengthOf(L, metric), [(x0 + x1) / 2, y, fz + 46], -ALONG_Z), word(lengthOf(411.4, metric), [rx + 46, y, (z0 + z1) / 2], ALONG_Z), word(lengthOf(H0 + 20, metric), [hx - 14, B + H0 / 2, z1], 0, { align: 'right', base: 'middle' }));
  return G;
}

/** A module's outline in terracotta and its two dimensions, as a drawing marks the piece it is talking about: the
 * length along its front edge, the width along its right end, each a dimension line with slashes and its figure. */
function outlineOf(m, at, home, metric) {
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
  G.add(word(lengthOf(L, metric), (x0 + x1) / 2, fz + 50, -ALONG_Z));
  if (corner) G.add(word(lengthOf(W === 420 ? 411.4 : W, metric), rx - 70, (z0 + z1) / 2, ALONG_Z));   // (a module's nominal width, as the road limits have it: 13′-6″)
  return G;
}

// ---- the CAD of a module: its plan, front elevation, end elevation and a section, dimensioned in the sheet's units, with
// its schedule of openings; drawn from what the model is built from (its size, walls, cladding, roof, furniture), so it
// follows every choice. SVG, in the player's own line weights (.cut a wall cut through, .ln, .thin, .hair, .dim, .axis).
const PLAN = {
  sofa: 'R-137 -46 274 92 14;R-137 -46 274 26 8;R-137 -46 24 92 8;R113 -46 24 92 8;L0 -20 0 44', coffee_table: 'R-30 -60 60 120 6', lounge: 'R-38 -42 76 84 20;R-38 -42 76 22 10', ottoman: 'R-40 -30 80 60 24', side_table: 'C0 0 26',
  dining_table: 'R-100 -47 200 94 8', dining_chair: 'R-22 -22 44 44 8;L-22 -22 22 -22;L-20 -27 20 -27', pendant: 'C0 0 22;L-30 0 30 0;L0 -30 0 30', plant_small: 'C0 0 18;L-12 -12 12 12;L-12 12 12 -12', plant_tall: 'C0 0 46;C0 0 17;L-32 -32 32 32;L-32 32 32 -32;L-45 0 45 0;L0 -45 0 45',
  rug_living: 'D-150 -100 300 200', rug_bed: 'D-130 -120 260 240', kitchen: 'R-151 -32 302 64 0;R-100 -20 50 40 6;C-75 -14 4;R40 -26 60 52 4;C56 -11 9;C84 -11 9;C56 13 9;C84 13 9;L-151 22 151 22', fridge: 'R-35 -34 70 68 0;L-35 -34 35 34;L-35 34 35 -34', island: 'R-100 -47 200 94 4;D-90 -37 180 74', bar_stool: 'C0 0 19',
  bath: 'R-42 -24 84 48 2;R-23 -14 46 28 12;R81 -28 38 18 4;E100 4 18 24;R155 -45 90 90 0;L155 -45 245 45;L155 45 245 -45;L155 -45 155 45', bed: 'R-92 -104 184 208 6;R-82 -98 74 40 8;R8 -98 74 40 8;L-92 -38 92 -38', wardrobe: 'R-90 -32 180 64 0;L-90 0 90 0;L-70 -14 -62 14;L-42 -14 -34 14;L-10 -14 -2 14;L24 -14 32 14;L58 -14 66 14', desk: 'R-65 -30 130 60 2', shelves: 'R-19 -54 38 108 0;L-19 -18 19 -18;L-19 18 19 18',
  stair: 'R-182 -50 364 100 0;L-156 -50 -156 50;L-130 -50 -130 50;L-104 -50 -104 50;L-78 -50 -78 50;L-52 -50 -52 50;L-26 -50 -26 50;L0 -50 0 50;L26 -50 26 50;L52 -50 52 50;L78 -50 78 50;L104 -50 104 50;L130 -50 130 50;L156 -50 156 50;L-170 0 160 0;L160 0 144 -8;L160 0 144 8',
};
const r1 = (v) => Math.round(v * 10) / 10;
/** A plan symbol at (X, Y) px, turned, s px a cm. */
function symbolOf(name, X, Y, turn, s) {
  const p = PLAN[name]; if (!p) return '';
  const el = p.split(';').map(q => { const k = q[0], n = q.slice(1).split(' ').map(v => r1(+v * s)); return k === 'R' || k === 'D' ? `<rect class="${k === 'D' ? 'hair' : 'thin'}" x="${n[0]}" y="${n[1]}" width="${n[2]}" height="${n[3]}" rx="${n[4] ?? 0}"${k === 'D' ? ' stroke-dasharray="3 2"' : ''}/>` : k === 'C' ? `<circle class="thin" cx="${n[0]}" cy="${n[1]}" r="${n[2]}"/>` : k === 'E' ? `<ellipse class="thin" cx="${n[0]}" cy="${n[1]}" rx="${n[2]}" ry="${n[3]}"/>` : `<path class="thin" d="M${n[0]} ${n[1]}L${n[2]} ${n[3]}"/>`; }).join('');
  return `<g transform="translate(${r1(X)} ${r1(Y)}) rotate(${r1(-turn * 180 / Math.PI)})">${el}</g>`;
}
function cadOf(o) {
  const { spec: m, metric, home, n, i, clad } = o, [L, , W] = m.size, VW = 964, VH = 712, len = (cm) => lengthOf(cm, metric), T = 18;
  const gable = m.roof === 'gable', rise = W * .42, hTop = gable ? 300 + rise + 26 : 322, wNom = 411.4;
  const GAP = 96, s = Math.min((VW - 78 - GAP - 66) / (L + W), (VH - 60 - 98 - 178) / (W + hTop)), w1 = L * s, w2 = W * s;
  const x0 = (VW - (w1 + GAP + w2)) / 2 + 12, yPlan = 58, yEl = yPlan + W * s + 98, base = yEl + hTop * s, x2 = x0 + w1 + GAP;
  let out = '', k = 0;
  const G = (inner, id) => { out += `<g data-k="${id ?? ''}" style="--k:${k * 110}ms">${inner}</g>`; k++; };
  const ln = (d, c = 'ln') => `<path class="${c}"${c === 'ln' ? ' pathLength="1"' : ''} d="${d}"/>`, rect = (x, y, w, h, c) => w > .05 && h > .05 ? `<rect class="${c}"${c === 'ln' ? ' pathLength="1"' : ''} x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}"/>` : '', tx = (t, x, y, c = '', a = 'middle', turn) => `<text class="${c}" x="${r1(x)}" y="${r1(y)}" text-anchor="${a}"${turn ? ` transform="rotate(${turn} ${r1(x)} ${r1(y)})"` : ''}>${t}</text>`;
  const tick = (x, y) => `M${r1(x - 3)} ${r1(y + 3)}L${r1(x + 3)} ${r1(y - 3)}`;
  /** A string of dimensions along y (xs: the points, px), each its length in cm; the figure left out where there is no room. */
  const dimH = (xs, cms, y, up = true) => { let d = `M${r1(xs[0] - 5)} ${r1(y)}H${r1(xs.at(-1) + 5)}`, t = ''; xs.forEach(x => { d += tick(x, y) + `M${r1(x)} ${r1(y + (up ? 4 : -4))}V${r1(y + (up ? 9 : -9))}`; }); cms.forEach((c, q) => { const w = xs[q + 1] - xs[q], f = len(c); if (w > f.length * 4.7) t += tx(f, (xs[q] + xs[q + 1]) / 2, y - 3, 'd'); }); return ln(d, 'dim') + t; };
  const dimV = (ys, cms, x, left = true) => { let d = `M${r1(x)} ${r1(Math.min(...ys) - 5)}V${r1(Math.max(...ys) + 5)}`, t = ''; ys.forEach(y => { d += tick(x, y) + `M${r1(x + (left ? 4 : -4))} ${r1(y)}H${r1(x + (left ? 9 : -9))}`; }); cms.forEach((c, q) => { const h = Math.abs(ys[q + 1] - ys[q]), f = len(c); if (h > f.length * 4.7) t += tx(f, x - 3, (ys[q] + ys[q + 1]) / 2, 'd', 'middle', -90); }); return ln(d, 'dim') + t; };
  const bubble = (t, x, y) => `<circle class="bub" cx="${r1(x)}" cy="${r1(y)}" r="7.5"/>${tx(t, x, y + 3.2, 'g')}`;
  const head = (t, x, y, sub) => `${ln(`M${r1(x)} ${r1(y + 4)}h${r1(Math.max(60, t.length * 8.2))}`, 'thin')}${tx(t, x, y, 'h', 'start')}${sub ? tx(sub, x, y + 14, 's', 'start') : ''}`;

  // ---- the openings, a side at a time, marked and counted for the schedule
  const open = (len0, kind) => kind === 'glass' ? [[-len0 / 2 + 30, len0 / 2 - 30, 20, 246]] : kind === 'bays' ? (len0 > 900 ? [[-len0 * .43, -len0 * .19, 0, 240], [-len0 * .07, len0 * .1, 72, 230], [len0 * .2, len0 * .42, 0, 240]] : [[-len0 * .3, len0 * .06, 0, 240]]) : kind === 'door' ? [[-len0 * .3, len0 * .02, 0, 236], [len0 * .14, len0 * .36, 90, 226]] : kind === 'window' ? (len0 > 600 ? [[-len0 * .32, -len0 * .08, 80, 226], [len0 * .12, len0 * .36, 80, 226]] : [[-len0 * .22, len0 * .22, 90, 226]]) : [];
  const iL = L - 32, iW = W - 32, sides = { front: [m.front, iL], back: [m.back, iL], left: [m.left, iW], right: [m.right, iW] }, SCH = [], marks = {};
  let nw = 0, nd = 0;
  for (const [id, [kind, ln0]] of Object.entries(sides)) marks[id] = open(ln0, kind).map(([a, b, y0, y1]) => { const mk = y0 < 5 ? `D${++nd}` : `W${++nw}`; SCH.push([mk, y0 < 5 ? (b - a > 170 ? 'Sliding glass door' : 'Glazed door') : 'Window, triple glazed', b - a, y1 - y0]); return { a, b, y0, y1, mk }; });

  // ---- 1 the plan
  const X = (x) => x0 + (x + L / 2) * s, Z = (z) => yPlan + (z + W / 2) * s, t = T * s;
  const px = { front: (u) => [u, W / 2], back: (u) => [-u, -W / 2], left: (u) => [-L / 2, u], right: (u) => [L / 2, -u] };
  let cut = '', glass = '', notes = '';
  for (const [id, [kind]] of Object.entries(sides)) {
    const ends = id === 'front' || id === 'back', half = (ends ? L : W) / 2;
    if (!kind || kind === 'none') { const a = px[id](-half), b = px[id](half); notes += `<path class="dash" d="M${r1(X(a[0]))} ${r1(Z(a[1]))}L${r1(X(b[0]))} ${r1(Z(b[1]))}"/>`; continue; }
    let u = -half; const seg = (a, b) => { const p = px[id](a), q = px[id](b), xa = Math.min(X(p[0]), X(q[0])), za = Math.min(Z(p[1]), Z(q[1])), w = ends ? Math.abs(X(q[0]) - X(p[0])) : t, h = ends ? t : Math.abs(Z(q[1]) - Z(p[1])); return [id === 'right' ? xa - t : xa, id === 'front' ? za - t : za, w, h]; };
    for (const q of marks[id]) {
      cut += rect(...seg(u, q.a), 'cut'); u = q.b;
      const [gx, gy, gw, gh] = seg(q.a, q.b), mid = [gx + gw / 2, gy + gh / 2];
      glass += rect(gx, gy, gw, gh, 'paper');
      if (q.y0 >= 5) glass += rect(gx, gy, gw, gh, 'thin') + (ends ? ln(`M${r1(gx)} ${r1(mid[1])}h${r1(gw)}`, 'ln') : ln(`M${r1(mid[0])} ${r1(gy)}v${r1(gh)}`, 'ln'));
      else if (q.b - q.a > 170) glass += ends ? ln(`M${r1(gx)} ${r1(mid[1] - 1.6)}h${r1(gw * .54)}M${r1(gx + gw * .46)} ${r1(mid[1] + 1.6)}h${r1(gw * .54)}`, 'ln') + rect(gx, gy, gw, gh, 'hair') : ln(`M${r1(mid[0] - 1.6)} ${r1(gy)}v${r1(gh * .54)}M${r1(mid[0] + 1.6)} ${r1(gy + gh * .46)}v${r1(gh * .54)}`, 'ln') + rect(gx, gy, gw, gh, 'hair');
      else { const dw = (q.b - q.a) * s, out2 = id === 'front' ? [gx, gy + gh, `M${r1(gx)} ${r1(gy + gh)}v${r1(dw)}A${r1(dw)} ${r1(dw)} 0 0 0 ${r1(gx + dw)} ${r1(gy + gh)}`] : id === 'left' ? [0, 0, `M${r1(gx)} ${r1(gy)}h${r1(-dw)}A${r1(dw)} ${r1(dw)} 0 0 0 ${r1(gx)} ${r1(gy + dw)}`] : [0, 0, `M${r1(gx + gw)} ${r1(gy)}h${r1(dw)}A${r1(dw)} ${r1(dw)} 0 0 1 ${r1(gx + gw)} ${r1(gy + dw)}`]; glass += ln(out2[2], 'thin') + rect(gx, gy, gw, gh, 'hair'); }
      const off = 12, quarter = -gw * .3, inn = id === 'front' ? [quarter, -off] : id === 'back' ? [quarter, off + 5] : id === 'left' ? [off + 3, 3] : [-off - 3, 3];
      notes += tx(q.mk, mid[0] + inn[0], mid[1] + inn[1] + (id === 'front' ? -4 : id === 'back' ? 4 : 0), 's');
    }
    cut += rect(...seg(u, half), 'cut');
  }
  G(bubble('1', X(-L / 2), yPlan - 34) + bubble('2', X(L / 2), yPlan - 34) + ln([X(-L / 2), X(L / 2)].map(q => `M${r1(q)} ${r1(yPlan - 26)}V${r1(Z(W / 2) + 12)}M${r1(q)} ${r1(yEl - 10)}V${r1(base + 8)}`).join(''), 'axis') + bubble('A', x0 - 58, Z(-W / 2)) + bubble('B', x0 - 58, Z(W / 2)) + ln(`M${r1(x0 - 50)} ${r1(Z(-W / 2))}H${r1(X(L / 2) + 8)}M${r1(x0 - 50)} ${r1(Z(W / 2))}H${r1(X(L / 2) + 8)}`, 'axis'));
  G(rect(X(-L / 2), Z(-W / 2), w1, W * s, 'paper') + cut + rect(X(-L / 2), Z(-W / 2), w1, W * s, 'ln') + glass);
  // (the furniture the model has; the bath core's plant)
  const list = (L < 900 && FURNISH[m.room + '_s']) || FURNISH[m.room] || [];
  let furn = ''; const dots = [];
  for (const [name, x, z, turn] of [...list, ...(m.stair && L < 900 ? [['stair', 104, 152]] : [])]) furn += symbolOf(name, X(x), Z(z), turn ?? 0, s);
  if (m.room === 'bath') { const bx = L / 2 - 150; furn += rect(X(bx - 2), Z(-W / 2 + 20), 4 * s, (W - 40) * s, 'cut') + `<circle class="thin" cx="${r1(X(bx + 70))}" cy="${r1(Z(-W / 2 + 60))}" r="${r1(30 * s)}"/>` + tx('WH', X(bx + 70), Z(-W / 2 + 60) + 3, 's') + rect(X(L / 2 - 37), Z(W / 2 - 140), 14 * s, 60 * s, 'thin') + rect(X(bx + 25), Z(-W / 2 + 135), 70 * s, 10 * s, 'thin') + tx('MANIFOLD', X(bx + 60), Z(-W / 2 + 165) + 4, 's') + ln(`M${r1(X(bx + 60))} ${r1(Z(-W / 2 + 145))}V${r1(Z(W / 2 - 60))}H${r1(X(-L / 2 + 60))}V${r1(Z(W / 2 - 110))}H${r1(X(bx - 30))}`, 'hot'); }
  G(furn);
  const area = areaOf(L, wNom, metric), lx = m.room === 'living' ? 118 : m.room === 'kitchen' ? (L < 900 ? 190 : -120) : m.room === 'bath' ? -40 : L < 900 ? -150 : 205, lz = m.room === 'living' ? -96 : m.room === 'kitchen' ? (L < 900 ? -10 : 118) : m.room === 'bath' ? 34 : L < 900 ? 130 : -20;
  G(notes + `<rect class="paper" x="${r1(X(lx) - 40)}" y="${r1(Z(lz) - 13)}" width="80" height="27" opacity=".88"/>` + tx(ROOM_NAMES[m.room] ?? '', X(lx), Z(lz) - 2, 'r') + tx(area, X(lx), Z(lz) + 10, 'n'));
  // the section's line through it
  const sx = L * (m.room === 'bath' ? -.28 : .02);
  G(ln(`M${r1(X(sx))} ${r1(yPlan - 16)}V${r1(Z(W / 2) + 20)}`, 'axis') + `<path class="dim" d="M${r1(X(sx))} ${r1(yPlan - 16)}h10l-4 -3m4 3l-4 3M${r1(X(sx))} ${r1(Z(W / 2) + 20)}h10l-4 -3m4 3l-4 3"/>` + tx('A', X(sx) - 6, yPlan - 12, 'g') + tx('A', X(sx) - 6, Z(W / 2) + 24, 'g'));
  // its dimensions: overall over it, the front's openings under it, its width at its left
  const strip = (q) => { const p = [-L / 2]; for (const o2 of q) p.push(o2.a, o2.b); p.push(L / 2); return p; };
  const fr = strip(marks.front), yD = Z(W / 2) + 42;
  G(dimH([X(-L / 2), X(L / 2)], [L], yPlan - 18) + (marks.front.length ? dimH(fr.map(X), fr.slice(1).map((v, q) => v - fr[q]), yD, false) : '') + dimV([Z(-W / 2), Z(W / 2)], [wNom], X(L / 2) + 26, false));
  G(head('1  Plan', x0, Z(W / 2) + 64, metric ? 'Scale 1:50 · dimensions in metres' : 'Scale 1:50 · dimensions in feet and inches'));

  // ---- 2, 3 the elevations
  const Y = (y) => base - y * s;
  const elev = (xL, wide, kind, mk, isEnd) => {
    const XE = (u) => xL + (u + wide / 2) * s, off = 16, none = !kind || kind === 'none';
    let g = rect(XE(-wide / 2), Y(300), wide * s, 276 * s, 'paper'), h = '';
    if (none) h += ln(`M${r1(XE(-wide / 2 + off))} ${r1(Y(296))}L${r1(XE(wide / 2 - off))} ${r1(Y(26))}M${r1(XE(-wide / 2 + off))} ${r1(Y(26))}L${r1(XE(wide / 2 - off))} ${r1(Y(296))}`, 'hair') + tx('Open to the next module', XE(0), Y(150), 's');
    else {
      const step = m.clad === 'charcoal' ? 16 : m.clad === 'sage' ? 30 : 15, insets = !isEnd && kind === 'bays' ? mk.slice(1).map((q, j) => [mk[j].b, q.a]) : [];
      for (const [a, b] of insets) g += rect(XE(a), Y(300), (b - a) * s, 276 * s, 'tone');
      let d = ''; for (let u = -wide / 2 + off + step / 2; u < wide / 2 - off; u += step) { if (insets.some(([a, b]) => u > a && u < b)) continue; const q = mk.find(o2 => u > o2.a - 5 && u < o2.b + 5); if (!q) d += `M${r1(XE(u))} ${r1(Y(300))}V${r1(Y(24))}`; else { d += `M${r1(XE(u))} ${r1(Y(300))}V${r1(Y(q.y1 + 24))}`; if (q.y0 > 5) d += `M${r1(XE(u))} ${r1(Y(q.y0 + 24))}V${r1(Y(24))}`; } }
      h += ln(d, 'hair');
      for (const q of mk) { const gx = XE(q.a), gy = Y(q.y1 + 24), gw = (q.b - q.a) * s, gh = (q.y1 - q.y0) * s; h += rect(gx, gy, gw, gh, 'glass') + rect(gx + 2, gy + 2, gw - 4, gh - 4, 'thin'); if (q.b - q.a > 170) h += ln(`M${r1(gx + gw / 2)} ${r1(gy)}v${r1(gh)}`, 'thin'); h += ln(`M${r1(gx + gw * .2)} ${r1(gy + gh * .55)}l${r1(gw * .16)} ${r1(-gh * .22)}M${r1(gx + gw * .26)} ${r1(gy + gh * .62)}l${r1(gw * .2)} ${r1(-gh * .28)}`, 'hair') + tx(q.mk, gx + gw / 2, gy - 3, 's'); }
      h += ln(`M${r1(XE(-wide / 2 + 10))} ${r1(Y(300))}V${r1(Y(24))}M${r1(XE(wide / 2 - 10))} ${r1(Y(300))}V${r1(Y(24))}`, 'ln');
    }
    h += rect(XE(-wide / 2), Y(300), wide * s, 276 * s, 'ln') + rect(XE(-wide / 2 - 1), Y(24), (wide + 2) * s, 24 * s, 'cut');
    if (gable && isEnd) h += `<path class="paper" d="M${r1(XE(-wide / 2 - 22))} ${r1(Y(300))}L${r1(XE(0))} ${r1(Y(300 + rise + 18))}L${r1(XE(wide / 2 + 22))} ${r1(Y(300))}Z"/>` + ln(`M${r1(XE(-wide / 2 - 22))} ${r1(Y(296))}L${r1(XE(0))} ${r1(Y(300 + rise + 20))}L${r1(XE(wide / 2 + 22))} ${r1(Y(296))}M${r1(XE(-wide / 2))} ${r1(Y(300))}L${r1(XE(0))} ${r1(Y(300 + rise))}L${r1(XE(wide / 2))} ${r1(Y(300))}Z`, 'ln');
    else if (gable) { let d = ''; for (let u = -wide / 2; u < wide / 2 + 20; u += 45) d += `M${r1(XE(u))} ${r1(Y(296))}V${r1(Y(300 + rise + 16))}`; h += rect(XE(-wide / 2 - 22), Y(300 + rise + 20), (wide + 44) * s, (rise + 24) * s, 'paper') + ln(d, 'hair') + rect(XE(-wide / 2 - 22), Y(300 + rise + 20), (wide + 44) * s, (rise + 24) * s, 'ln') + ln(`M${r1(XE(-wide / 2 - 22))} ${r1(Y(300 + rise + 10))}h${r1((wide + 44) * s)}`, 'thin'); }
    else h += rect(XE(-wide / 2 - 4), Y(320), (wide + 8) * s, 20 * s, 'tone') + rect(XE(-wide / 2 - 4), Y(320), (wide + 8) * s, 20 * s, 'ln');
    if (!gable && m.terrace && !isEnd) { let d = ''; for (let q = 0; q <= 4; q++) d += `M${r1(XE(-wide / 2 + 25 + q * (wide - 50) / 4))} ${r1(Y(320))}V${r1(Y(400))}`; void d; }
    return g + h;
  };
  const ground = (xa, xb) => { let d = `M${r1(xa)} ${r1(base)}H${r1(xb)}`; for (let q = xa + 4; q < xb - 4; q += 9) d += `M${r1(q + 5)} ${r1(base)}l-5 5`; return ln(d, 'thin'); };
  G(elev(x0, L, m.front, marks.front, false) + ground(x0 - 18, x0 + w1 + 18));
  const lv = (y, x, t2, dy = 0) => ln(`M${r1(x)} ${r1(Y(y))}h16M${r1(x + 4)} ${r1(Y(y) - 5)}l4 5l4 -5z${dy ? `M${r1(x + 16)} ${r1(Y(y))}l3 ${dy}` : ''}`, 'dim') + tx(t2, x + 21, Y(y) + 2.6 + dy, 'd', 'start');
  const sign = (cm) => (cm >= 0 ? '+' : '−') + len(Math.abs(cm));
  G(dimH([X(-L / 2), X(L / 2)], [L], base + 22, false) + lv(26, x0 + w1 + 8, metric ? '±0.00' : '±0′-0″') + lv(300, x0 + w1 + 8, sign(274), gable ? 0 : 6) + lv(gable ? 300 + rise + 20 : 320, x0 + w1 + 8, sign((gable ? 300 + rise + 20 : 320) - 26), gable ? 0 : -4) + dimV([Y(0), Y(26), Y(300), Y(gable ? 300 + rise + 20 : 320)], [26, 274, gable ? rise + 20 : 20], x0 - 24));
  G(head('2  Front elevation', x0, base + 46, `Cladding: ${clad}`));
  G(elev(x2, W, m.right, marks.right, true) + ground(x2 - 18, x2 + w2 + 18));
  G(dimH([x2, x2 + w2], [wNom], base + 22, false) + head('3  End elevation', x2, base + 46, 'Right-hand end'));

  // ---- 4 the section: the floor, the walls, the roof as they are made; at the plan's height, over the end elevation
  const yS = Z(W / 2) - 6, ks = Math.min(w2 / W, (W * s - 8) / (gable ? 540 : 330)), xs = x2 + (w2 - W * ks) / 2, SX = (z) => xs + (z + W / 2) * ks, SY = (y) => yS - y * ks;
  let sec = '';
  // the floor: underside board, joists (seen along), foam, pipes, deck
  sec += rect(SX(-W / 2), SY(4), W * ks, 4 * ks, 'cut') + rect(SX(-W / 2), SY(24), W * ks, 20 * ks, 'ins') + rect(SX(-W / 2), SY(28), 8 * ks, 24 * ks, 'wood') + rect(SX(W / 2 - 8), SY(28), 8 * ks, 24 * ks, 'wood') + rect(SX(-W / 2), SY(32), W * ks, 4 * ks, 'wood');
  for (let z = -W / 2 + 30; z < W / 2 - 10; z += 42) sec += `<circle class="hot" cx="${r1(SX(z))}" cy="${r1(SY(26))}" r="1.3"/>`;
  // the walls, cut (an opening where the section passes one)
  const wallCut = (zOut, dir, q) => { const z = (a, b) => [Math.min(SX(zOut + dir * a), SX(zOut + dir * b)), Math.abs(b - a) * ks]; const lay = (y0, y1) => { if (y1 - y0 < 4) return ''; const [a1, w1b] = z(0, 3), [a2, w2b] = z(5, 20), [a3, w3b] = z(20, 23); return rect(a1, SY(y1), w1b, (y1 - y0) * ks, 'cut') + rect(a2, SY(y1), w2b, (y1 - y0) * ks, 'ins') + rect(a3, SY(y1), w3b, (y1 - y0) * ks, 'thin'); }; if (!q) return lay(32, 300); const [gx, gw] = z(8, 14); return lay(32, q.y0 + 24) + lay(q.y1 + 24, 300) + rect(gx, SY(q.y1 + 24), gw, (q.y1 - q.y0) * ks, 'glass'); };
  const hit = (id) => marks[id].find(q => { const c = id === 'front' ? sx : -sx; return c > q.a && c < q.b; });
  if (m.back && m.back !== 'none') sec += wallCut(-W / 2, 1, hit('back')); else sec += ln(`M${r1(SX(-W / 2))} ${r1(SY(32))}V${r1(SY(300))}`, 'dash');
  if (m.front && m.front !== 'none') sec += wallCut(W / 2, -1, hit('front')); else sec += ln(`M${r1(SX(W / 2))} ${r1(SY(32))}V${r1(SY(300))}`, 'dash');
  // the roof: a flat panel, or the gable's two slopes
  if (gable) sec += `<path class="ins" d="M${r1(SX(-W / 2 - 20))} ${r1(SY(300))}L${r1(SX(0))} ${r1(SY(300 + rise))}L${r1(SX(W / 2 + 20))} ${r1(SY(300))}L${r1(SX(W / 2 + 20))} ${r1(SY(318))}L${r1(SX(0))} ${r1(SY(318 + rise))}L${r1(SX(-W / 2 - 20))} ${r1(SY(318))}Z"/>`;
  else sec += rect(SX(-W / 2 - 2), SY(318), (W + 4) * ks, 18 * ks, 'ins') + rect(SX(-W / 2 - 2), SY(321), (W + 4) * ks, 3 * ks, 'cut');
  sec += ln(`M${r1(SX(-W / 2 + 23))} ${r1(SY(296))}H${r1(SX(W / 2 - 23))}`, 'thin') + ln(`M${r1(SX(-W / 2 - 12))} ${r1(SY(0))}H${r1(SX(W / 2 + 12))}`, 'thin');
  // a person, for the height
  { const X0 = SX(W * .1), p = (z, y) => `${r1(X0 + z * ks)} ${r1(SY(32 + y))}`; sec += `<circle class="thin" cx="${r1(X0)}" cy="${r1(SY(32 + 164))}" r="${r1(10 * ks)}"/>` + ln(`M${p(-20, 145)}L${p(20, 145)}L${p(13, 88)}L${p(11, 0)}L${p(2, 0)}L${p(0, 80)}L${p(-2, 0)}L${p(-11, 0)}L${p(-13, 88)}Z`, 'thin'); }
  G(sec);
  const rv = (r, si) => metric ? `RSI ${si}` : `R-${r}`;
  G(dimV([SY(32), SY(296)], [264], SX(-W / 2) - 16) + tx(`Roof ${rv(60, '10.6')}`, SX(0), SY(gable ? 338 + rise : 332), 'n') + tx(`Floor ${rv(42, '7.4')}`, SX(0), SY(0) + 11, 'n') + (m.front && m.front !== 'none' ? tx(`Wall ${rv(29, '5.1')}`, SX(W / 2) + 6, SY(150), 'n', 'start') : tx(`Wall ${rv(29, '5.1')}`, SX(-W / 2) + 30 * ks, SY(170), 'n', 'start')) + head('4  Section A–A', x2, Z(W / 2) + 64, 'Ceiling height as dimensioned'));

  // ---- the foot: the schedule of openings, the notes, the title
  const yF = VH - 100, rows = SCH.slice(0, 6);
  let sch = head('Openings', 22, yF, ''); rows.forEach(([mk, name, w, h], q) => { const y = yF + 18 + q * 12.4; sch += tx(mk, 22, y, 'n', 'start') + tx(name, 46, y, 'n', 'start') + tx(`${len(w)} × ${len(h)}`, 250, y, 'd', 'end') + ln(`M22 ${r1(y + 3.6)}H250`, 'hair'); });
  if (!rows.length) sch += tx('None: this module is glazed through the ones beside it.', 22, yF + 18, 'n', 'start');
  G(sch);
  const NOTES = [`Frame: ${metric ? '38 × 140' : '2×6'} studs at ${metric ? '600 mm' : '24″'}, joists at ${metric ? '500 mm' : '20″'}.`, 'Airtight board taped at every joint; windows sealed to it.', `Cladding on battens over a ${metric ? '19 mm' : '¾″'} drained gap.`, m.room === 'bath' ? 'Water, waste and power join the site here, at one point.' : 'Water and power plug into the bath core next door.', 'Lifted at four points through the floor frame.'];
  let nt = head('Notes', 290, yF, ''); NOTES.forEach((q, j) => { nt += tx(`${j + 1}`, 290, yF + 18 + j * 12.4, 'n', 'start') + tx(q, 304, yF + 18 + j * 12.4, 'n', 'start'); });
  G(nt);
  const bx = 610, bw = VW - bx - 18, by = yF - 12, bh = 96;
  // a scale bar, its length round in the sheet's units
  const unit = metric ? 100 : 30.48, bar = metric ? [0, 1, 2, 3] : [0, 3, 6, 9];
  let sb = ''; for (let q = 0; q < 3; q++) sb += rect(bx + 14 + bar[q] * unit * s, by + 70, (bar[q + 1] - bar[q]) * unit * s, 5, q % 2 ? 'thin' : 'cut'); bar.forEach(q => { sb += tx(`${q}`, bx + 14 + q * unit * s, by + 86, 's'); }); sb += tx(metric ? 'm' : 'ft', bx + 14 + bar[3] * unit * s + 10, by + 86, 's', 'start');
  G(rect(bx, by, bw, bh, 'ln') + ln(`M${bx} ${by + 30}h${bw}M${bx} ${by + 58}h${bw}M${bx + bw - 92} ${by + 58}v${bh - 58}`, 'thin') + tx('FIELDHOUSE HOMES', bx + 14, by + 19, 'h', 'start') + tx(`The ${home} · module ${i + 1} of ${n}`, bx + bw - 12, by + 19, 'n', 'end') + tx(`${ROOM_NAMES[m.room] ?? ''} module`, bx + 14, by + 48, 'r', 'start') + tx('Plan · elevations · section', bx + bw - 12, by + 48, 'n', 'end') + sb + tx(`D-0${i + 1}`, bx + bw - 12, by + 84, 'r', 'end'));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VW} ${VH}" data-box="0 0 ${VW} ${VH}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${ROOM_NAMES[m.room] ?? ''} module: plan, elevations and section">${out}</svg>`;
}
