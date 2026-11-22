// The processor (the creator's reference, 120 mm square): a satin charcoal tray, its rim notched at the sides, holding a
// cobalt circuit board printed with fine traces; gold contact fingers in groups along each edge, each wired in by a thin
// gold trace; four raised cobalt cores, each on its dark pad, round a small black chip in the middle; small black parts
// and tiny passives between. A coral pulse of light crosses the cores once per beat (channel beat counts them: driven
// fast it is a flicker, at one a second it crosses and stops). Parts are named for the Blender round trip (pulse,
// pulse-trail-1/2 move); pale turns it to an unlit model.
// Its cache (chapter 4): channel cache raises a stash beside each core (a pale tray on its outer side, the small parts
// sinking away); levels parts the two rows of cores and shows the three sizes: L1 a coral plate set into each core's
// corner, the tray beside it L2, and one pale L3 sheet through the middle that every core touches. l1, l2, l3 light
// each; tint turns all of it coral (about half the chip); miss runs 0 → 3, each level flashing empty in turn.
const FW = 120, RIM = 7, RIM_H = 5.2, BASE = 2.2, PCB_T = 1.6, PCB_Y = BASE, TOP = PCB_Y + PCB_T;
const CORE = 24, CORE_H = 3.4, PAD = 27, PAD_H = 1.1, CC = 18;   // the cores: size, height, their pads, centres at ±CC
const OPEN_FLOOR = .3;   // the inside floor of a core, seen once its cover is lifted
const RUN = .42;   // the part of a beat the pulse spends crossing; the rest it is gone
const BOARD = '#2b50b8', CORE_COL = '#3a60d0';
// the cache: the tray (L2) beside each core, the L1 plate in its corner, the L3 sheet between the rows (mm)
const TRAY_W = 6, TRAY_D = 24, TRAY_H = 1, RIM_W = .5, RIM_UP = .9, TRAY_X = PAD / 2 + 1 + TRAY_W / 2;
const L1 = 9, L1_OFF = 5, L3_W = 77, L3_D = 16, L3_H = 1.5, PART = 4.5;   // PART: how far each row of cores moves out
const C_L1 = '#ef5c42', C_L2 = '#f3c4b0', C_L3 = '#efe2d2', C_TINT = '#ef5c42', C_EMPTY = '#4b4e55';
// a fine grid of cells, printed on a cache's surface
function cells(x, w, d, col, pitch) {
  x.fillStyle = col; const p = pitch || .9;
  for (let u = p * .5; u < w; u += p) x.fillRect(u, 0, .09, d);
  for (let v = p * .5; v < d; v += p * .75) x.fillRect(0, v, w, .07);
}
function cacheMat(col) { return new THREE.MeshStandardMaterial({ color: col, roughness: .4, metalness: .05, envMapIntensity: .7, emissive: col, emissiveIntensity: 0 }); }

// the tray's outline with its notches: two on the near and far sides, one in the middle of the left and right
function trayShape() {
  const s = new THREE.Shape(), h = FW / 2, r = 5, nw = 6, nd = 3.4;
  // drawn in (x, -z) as rrect does: start at the far-left corner, going round clockwise as seen from above
  s.moveTo(-h + r, h);
  for (const x of [-h / 2, h / 2]) { s.lineTo(x - nw, h); s.lineTo(x - nw, h - nd); s.lineTo(x + nw, h - nd); s.lineTo(x + nw, h); }
  s.lineTo(h - r, h); s.quadraticCurveTo(h, h, h, h - r);
  s.lineTo(h, nw); s.lineTo(h - nd, nw); s.lineTo(h - nd, -nw); s.lineTo(h, -nw);
  s.lineTo(h, -h + r); s.quadraticCurveTo(h, -h, h - r, -h);
  for (const x of [h / 2, -h / 2]) { s.lineTo(x + nw, -h); s.lineTo(x + nw, -h + nd); s.lineTo(x - nw, -h + nd); s.lineTo(x - nw, -h); }
  s.lineTo(-h + r, -h); s.quadraticCurveTo(-h, -h, -h, -h + r);
  s.lineTo(-h, -nw); s.lineTo(-h + nd, -nw); s.lineTo(-h + nd, nw); s.lineTo(-h, nw);
  s.lineTo(-h, h - r); s.quadraticCurveTo(-h, h, -h + r, h);
  return s;
}

// the fingers: groups along each edge as [x, z, along-x?]; and where each one's trace runs in to
function fingers() {
  const out = [], P2 = 3.1, e = FW / 2 - RIM - 4.5;
  const row = (n, c, fixed, alongX, sign) => { for (let i = 0; i < n; i++) { const u = c + (i - (n - 1) / 2) * P2; out.push(alongX ? { x: u, z: sign * fixed, ax: true, s: sign } : { x: sign * fixed, z: u, ax: false, s: sign }); } };
  row(11, -26, e, true, -1); row(11, 24, e, true, -1);
  row(13, -25, e, true, 1); row(13, 24, e, true, 1);
  row(8, -26, e, false, -1); row(8, 18, e, false, -1);
  row(8, -22, e, false, 1); row(8, 22, e, false, 1);
  return out;
}

function boardPrint(x, w, d) {
  // fine lighter traces and vias in the solder mask, then the gold traces from each finger in toward the cores
  const R = rng(7), cx = w / 2, cz = d / 2;
  traces(x, w, d, 11, 'rgba(160,190,255,.2)');
  x.strokeStyle = 'rgba(170,198,255,.22)'; x.lineWidth = .3;
  for (const r of [42, 46]) { x.beginPath(); x.roundRect(cx - r, cz - r, 2 * r, 2 * r, 6); x.stroke(); }
  x.lineCap = 'round'; x.strokeStyle = 'rgba(214,176,92,.9)'; x.lineWidth = .32;
  for (const f of fingers()) {
    const fx = cx + f.x, fz = cz + f.z, inX = f.ax ? 0 : -f.s, inZ = f.ax ? -f.s : 0;
    const a = [fx + inX * 4, fz + inZ * 4], mid = [fx + inX * (8 + R() * 3), fz + inZ * (8 + R() * 3)];
    const b = [mid[0] + inX * 4 + (f.ax ? (cx - fx) * .12 : 0), mid[1] + inZ * 4 + (f.ax ? 0 : (cz - fz) * .12)];
    x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(mid[0], mid[1]); x.lineTo(b[0], b[1]); x.stroke();
    x.fillStyle = 'rgba(214,176,92,.9)'; x.beginPath(); x.arc(b[0], b[1], .45, 0, 7); x.fill();
  }
}

function build(p) {
  const o = new THREE.Group(), root = named(new THREE.Group(), 'cpu'); o.add(root);
  const char = mat('#2b2c30', { rough: .5, env: .6 });
  // the tray: its notched outline extruded, the board's well cut out of it, and its floor under the board
  const tray = trayShape(), well = new THREE.Path(); rrect(well, -FW / 2 + RIM, -FW / 2 + RIM, FW / 2 - RIM, FW / 2 - RIM, 2.5); tray.holes.push(well);
  root.add(named(extrude(tray, RIM_H, char, .7, { seg: 2, curve: 10 }), 'tray'));
  root.add(named(rbox(FW - 2 * RIM + 1, BASE, FW - 2 * RIM + 1, char, { r: .5 }), 'tray-floor'));
  // the board, its traces printed on it
  const bw = FW - 2 * RIM - .8;
  root.add(named(at(rbox(bw, PCB_T, bw, mat(BOARD, { rough: .42, env: .8 }), { r: .4 }), 0, PCB_Y, 0), 'board'));
  root.add(named(print(bw - .4, bw - .4, boardPrint, { ppu: 14, y: TOP + .015, rough: .4 }), 'board-print'));
  // gold fingers
  const fs = fingers().map(f => f.ax ? [f.x, TOP, f.z, 1.9, .22, 6.5] : [f.x, TOP, f.z, 6.5, .22, 1.9]);
  root.add(named(boxes(fs, GOLD()), 'fingers'));
  // the cores on their pads, the chip in the middle
  const cores = named(new THREE.Group(), 'cores'); root.add(cores);
  // each core: a thin charcoal floor (the inside of the core, hidden while its cover is on) under its cobalt cover;
  // channel open lifts the cover of core params.core (0–3, default 1: the right-hand far one) up and away
  const covers = [], groups = [], trays = [], l1s = [];
  const lv = { l1: [], l2: [], l3: [] };   // the cache's meshes by level (their materials coloured in update)
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz], i) => {
    const cg = named(new THREE.Group(), `core-${i}`); cg.position.set(sx * CC, 0, sz * CC); cores.add(cg); groups.push(cg);
    cg.add(at(rbox(PAD, PAD_H, PAD, mat('#24262a', { rough: .55 }), { r: .4 }), 0, TOP, 0));
    cg.add(named(at(rbox(CORE - .4, OPEN_FLOOR, CORE - .4, mat('#202227', { rough: .5, env: .5 }), { r: .2 }), 0, TOP + PAD_H, 0), `core-floor-${i}`));
    const cover = named(new THREE.Group(), `core-cover-${i}`); cover.position.set(0, TOP + PAD_H, 0);
    cover.add(rbox(CORE, CORE_H, CORE, mat(CORE_COL, { rough: .34, env: .8 }), { r: .6 }));
    // L1: a coral plate set into the core's corner nearest its tray and the middle
    const l1 = named(new THREE.Group(), `l1-${i}`); l1.position.set(sx * L1_OFF, CORE_H, -sz * L1_OFF); cover.add(l1);
    const l1m = rbox(L1, .3, L1, cacheMat(C_L1), { r: .15 }); l1m.castShadow = false; l1.add(l1m); lv.l1.push(l1m);
    l1.add(print(L1 - .6, L1 - .6, (x, W, D) => cells(x, W, D, 'rgba(255,240,230,.35)', .8), { ppu: 40, y: .315, rough: .4 }));
    l1s.push(l1);
    cg.add(cover); covers.push(cover);
    // the tray beside it (the stash, then L2): a pale floor printed with cells, a low rim round it
    const tr = named(new THREE.Group(), `tray-${i}`); tr.position.set(sx * TRAY_X, TOP, 0); cg.add(tr);
    const tm = cacheMat(C_L2), floor = rbox(TRAY_W, TRAY_H, TRAY_D, tm, { r: .3 }); tr.add(floor); lv.l2.push(floor);
    tr.add(print(TRAY_W - 2 * RIM_W - .2, TRAY_D - 2 * RIM_W - .2, (x, W, D) => cells(x, W, D, 'rgba(150,80,60,.22)', .9), { ppu: 30, y: TRAY_H + .015, rough: .45 }));
    for (const [x, z, w, d] of [[-(TRAY_W - RIM_W) / 2, 0, RIM_W, TRAY_D], [(TRAY_W - RIM_W) / 2, 0, RIM_W, TRAY_D], [0, -(TRAY_D - RIM_W) / 2, TRAY_W, RIM_W], [0, (TRAY_D - RIM_W) / 2, TRAY_W, RIM_W]]) {
      const r = at(rbox(w, RIM_UP, d, tm, { r: .2 }), x, TRAY_H, z); tr.add(r); lv.l2.push(r);
    }
    trays.push(tr);
  });
  // L3: one pale sheet between the two rows, shared by every core
  const l3 = named(new THREE.Group(), 'l3'); l3.position.set(0, TOP, 0); root.add(l3);
  const l3m = rbox(L3_W, L3_H, L3_D, cacheMat(C_L3), { r: .4 }); l3.add(l3m); lv.l3.push(l3m);
  l3.add(print(L3_W - .8, L3_D - .8, (x, W, D) => cells(x, W, D, 'rgba(120,90,70,.28)', .7), { ppu: 30, y: L3_H + .015, rough: .45 }));
  Object.assign(o.userData, { covers, groups, trays, l1s, l3, lv });
  const cc = named(chip(11, 9, 2.2, { mark: false, col: '#1d1f23' }), 'centre-chip'); cc.position.y = TOP; root.add(cc);
  const small = [cc];
  // small black parts and tiny passives between the cores and the fingers
  const R = rng(5), ics = [];
  for (const [x, z, w, d] of [[0, -18, 5, 3.4], [0, 18, 5, 3.4], [-18, 0, 3.4, 5], [18, 0, 3.4, 5], [-6, -6, 2.4, 1.6], [6, 7, 2.4, 1.6], [-36, 36, 4, 2.6], [36, -36, 4, 2.6], [37, 34, 2.6, 4], [-37, -33, 2.6, 4]]) ics.push([x, TOP, z, w, .9, d]);
  for (let i = 0; i < 14; i++) { const a = R() * Math.PI * 2, r = 37 + R() * 4; ics.push([Math.cos(a) * r, TOP, Math.sin(a) * r, 1.6, .7, 1]); }
  const icm = named(boxes(ics, mat('#1f2125', { rough: .5 })), 'parts'); root.add(icm); small.push(icm);
  // (in the strips between the cores and the fingers, never under a core)
  const pas = named(group(passives(12, -40, -42, 40, -34, 9, TOP, .8), passives(12, -40, 34, 40, 42, 10, TOP, .8), passives(9, -42, -30, -34, 30, 11, TOP, .8), passives(9, 34, -30, 42, 30, 12, TOP, .8)), 'passives'); root.add(pas); small.push(pas);
  o.userData.small = small;
  // the pulse: a coral bar of light across the cores, two fainter ones behind it
  const glowMat = (k) => new THREE.MeshStandardMaterial({ color: P.coral, emissive: P.coral, emissiveIntensity: 3.2 * k, roughness: .4 });
  const PY = TOP + PAD_H + CORE_H + .15;
  const bar = (name, k) => { const b = named(new THREE.Group(), name); const m = rbox(2.4, .8, CC * 2 + CORE, glowMat(k), { r: .35 }); m.castShadow = false; b.add(m); b.position.y = PY; root.add(b); return b; };
  o.userData.pulse = [bar('pulse', 1), bar('pulse-trail-1', .55), bar('pulse-trail-2', .25)];
  o.userData.PY = PY;
  return o;
}

function update(o, p, ch) {
  const cl = (v) => Math.max(0, Math.min(1, v || 0));
  const ca = cl(ch.cache), le = cl(ch.levels), lz = CC + PART * eio(le);
  const b = Math.max(0, ch.beat || 0), f = b - Math.floor(b), x0 = -CC - CORE / 2 + 1.5, x1 = CC + CORE / 2 - 1.5;
  o.userData.pulse.forEach((m, i) => {
    const g = f - i * .045, cross = Math.max(0, Math.min(1, g / RUN));
    const s = g > 0 && g < RUN ? Math.pow(Math.sin(Math.PI * cross), .6) * (1 - i * .25) : 0;
    m.position.set(x0 + (x1 - x0) * eio(cross), o.userData.PY, 0);
    m.scale.set(Math.max(.001, s), Math.max(.001, s), (2 * lz + CORE) / (2 * CC + CORE));
  });
  // the opened core's cover: up and back, tipping a little, gone once clear (the others stay on)
  const oc = Math.round(p.core ?? 1), op = Math.max(0, Math.min(1, ch.open || 0)), e = eio(op);
  o.userData.covers.forEach((cv, i) => {
    const sx = i % 2 ? 1 : -1, sz = i < 2 ? -1 : 1, on = i === oc ? e : 0;
    cv.position.set(0, TOP + PAD_H + on * 22, -on * 14); cv.rotation.x = -on * .35; cv.visible = !(i === oc && op > .995);
  });
  // the cache: the rows part, the trays rise as the small parts sink, L1 and L3 rise with levels
  const u = o.userData;
  u.groups.forEach((g, i) => { const sx = i % 2 ? 1 : -1, sz = i < 2 ? -1 : 1; g.position.set(sx * CC, 0, sz * lz); });
  const rise = (g, k) => { const e = eio(k); g.visible = k > .002; g.scale.set(1, Math.max(.001, e), 1); };
  const ka = Math.max(ca, le);
  u.trays.forEach(t => rise(t, ka));
  u.small.forEach(m => { const k = 1 - Math.min(1, ka * 1.6); m.visible = k > .002; m.scale.y = Math.max(.001, k); });
  u.l1s.forEach(l => rise(l, le));
  rise(u.l3, le);
  // colours: each level its own, lit by l1 / l2 / l3, all coral by tint, empty grey while a miss passes it
  const ti = cl(ch.tint), ms = Math.max(0, Math.min(3, ch.miss || 0));
  const base = { l1: C_L1, l2: C_L2, l3: C_L3 }, cA = new THREE.Color(), cT = new THREE.Color(C_TINT), cE = new THREE.Color(C_EMPTY);
  ['l1', 'l2', 'l3'].forEach((k, n) => {
    const lit = cl(ch[k]), em = ms > n && ms < n + 1 ? Math.sin(Math.PI * (ms - n)) : 0;
    cA.set(base[k]).lerp(cT, ti).lerp(cE, em * .85);
    for (const m of u.lv[k]) for (const x of [].concat(m.material)) { x.color.copy(cA); if (x.emissive) { x.emissive.copy(cA); x.emissiveIntensity = lit * .55 * (1 - em); } }
  });
  paleTo(o, ch.pale || 0);
  // channel show fades the whole model in or out as one, every material at the same opacity, its fine print and gold
  // fingers with it (each mesh is given its own copy of its material the first time it fades)
  const sh = Math.max(0, Math.min(1, ch.show ?? 1));
  o.visible = sh > .002;
  if (sh < 1 || o.userData.faded) {
    let n = 0;
    o.traverse((m) => {
      if (!m.isMesh || !m.material) return;
      m.renderOrder = sh < 1 ? (m.userData.flat ? 1000 : 10) + n++ : 0;   // while it fades: solids bottom to top as built, then the prints last (as when opaque), so nothing hides under a print
      if (!m.userData.own) { m.userData.cast = m.castShadow; m.material = Array.isArray(m.material) ? m.material.map(x => x.clone()) : m.material.clone(); m.userData.own = (Array.isArray(m.material) ? m.material : [m.material]).map(x => [x.opacity, x.transparent]); }
      (Array.isArray(m.material) ? m.material : [m.material]).forEach((x, i) => { const [op, tr] = m.userData.own[i]; x.opacity = op * sh; x.transparent = tr || sh < 1; x.depthWrite = tr ? x.depthWrite : true; });
      m.castShadow = sh > .5 ? m.userData.cast : false;
    });
    o.userData.faded = sh < 1;
  }
}
