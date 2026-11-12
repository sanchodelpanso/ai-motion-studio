// The phone: one model in THREE layers, one per kind of code on it (creator, 2026-11-12, the Switch page's horizontal
// explode): the display (the panel and its cover in one: Swift draws what is on it), the logic board (green, the SoC
// with its CPU, GPU and LPDDR5 memory on top, storage, power: C and C++), and the bottom layer (the case: its aluminium
// frame and back, the battery, and the modules near the hardware, camera, 5G modem with its antenna, Wi-Fi, USB-C,
// speaker: where assembly drives the hardware). Built lying screen up, its middle at its origin, its top toward -z.
// stand 0 → 1: it stands up on its bottom edge (that edge stays on the paper), leaning back 18°, its screen toward +z.
// open 0 → 1: it comes apart sideways, the Switch page's way: the display first, then the board, each lifting clear
// of the frame along its normal and sliding out to -x (spread apart, the display two steps), coming to stand on the
// paper beside the one before; the bottom layer stays. Lying, the same opening lays them side by side on the paper.
// chip 0 → 1: the memory package slides off the SoC along the board's normal (horizontal when standing), then out to
// the side, the die bare
// in its gold frame. dieOut / memOut hide the die / the package (drawn out as parts of their own). lit: the SoC in the
// accent colour; modem: the modem, its antenna and the Wi-Fi module in the accent colour; focus dims the rest.
// liked, count, tone, next, ripple (the press: two orange rings from the thumb): the page (videoPage). Units: mm.
const W = 72, L = 150, R = 10;
const LAYERS = ['bottom', 'board', 'display'];
// each layer's depth band in the lying phone (its lowest y), how far it rises clear of the frame, and its steps sideways
const BASE = { bottom: 0, board: 6.2, display: 10 }, RISE = { bottom: 0, board: 7, display: 12 }, STEPS = { bottom: 0, board: 1, display: 2 };
const LEAN = 72 * Math.PI / 180;
const CHIP = [10, -48];
function build(p) {
  const g = new THREE.Group(), wrap = {}, stand = {}, lay = {};
  for (const k of LAYERS) {
    wrap[k] = new THREE.Group(); stand[k] = new THREE.Group(); lay[k] = new THREE.Group();
    stand[k].position.set(0, 0, L / 2); lay[k].position.set(0, 0, -L / 2);
    g.add(wrap[k]); wrap[k].add(stand[k]); stand[k].add(lay[k]);
  }
  // ── the bottom layer: back, frame, battery and the modules near the hardware ──
  const B = lay.bottom;
  const back = slab(rounded(W, L, R, 6), 1.1, P.alu, P.aluSide, [[-26.5, -59.5, 6.2], [-13.5, -59.5, 6.2], [-26.5, -46.5, 6.2]]);
  B.add(back);
  const inside = ink(W - 6, L - 6, (c, w, d) => {
    c.fillStyle = '#dfe2e6'; rr(c, 0, 0, w, d, 7); c.fill();
    c.strokeStyle = '#b7a48c'; c.lineWidth = .55;
    for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(w / 2, d * .58, 8 + i * 1.25, 0, Math.PI * 2); c.stroke(); }
  }, { ppu: 10 });
  inside.position.y = 1.13; B.add(inside);
  const ring = plateRing(W, L, R, 2, 10.2, P.alu); ring.position.y = 1.1; B.add(ring);
  for (const [x, z, w, d] of [[-W / 2 + 1, -48, 2.2, 1.4], [W / 2 - 1, -48, 2.2, 1.4], [-W / 2 + 1, 52, 2.2, 1.4], [W / 2 - 1, 52, 2.2, 1.4], [18, -L / 2 + 1, 1.4, 2.2], [-18, L / 2 - 1, 1.4, 2.2]]) {
    const b = box(w + .1, 10.22, d, '#5d6168'); b.position.set(x, 1.1, z); B.add(b);
  }
  for (const [z, len, side] of [[-34, 12, 1], [-18, 8, -1], [-6, 8, -1]]) { const b = rbox(1.2, 2.4, len, P.aluDark, { r: .5 }); b.position.set(side * (W / 2 + .4), 5, z); B.add(b); }
  // the battery, lower down, its label on its face
  const bat = rbox(56, 3.6, 72, P.battery, { r: 3, side: P.batterySide }); bat.position.set(0, 1.3, 24); B.add(bat);
  const batT = printed(40, 24, 'Li-ion · 4,383 mAh', { color: P.batteryInk, size: 4.4, weight: 700, font: FONT }); batT.position.set(0, 4.95, 22); B.add(batT);
  // a module: a small board with a silver shielding can, its name on the can's lid (a label on its face)
  const modMat = {}, module = (name, x, z, w, d, can) => {
    const m = new THREE.Group(); m.position.set(x, 1.15, z); B.add(m);
    m.add(rbox(w, .8, d, '#2f6b48', { r: .8, side: '#1f4a31' }));
    const c = rbox(can[0], 1.8, can[1], '#c9cdd2', { r: .5, side: '#9ca2a9' }); c.position.y = .8; m.add(c);
    const t = printed(can[0] - 1.5, Math.min(can[1] - 1.5, 6), name, { color: '#2c3440', size: Math.min(4.2, (can[1] - 1.5) * .62), weight: 800, font: FONT }); t.position.y = 2.64; m.add(t);
    modMat[name] = c; return m;
  };
  // the camera module: a dark block with its lenses facing out of the back (down through the shell's holes)
  const cam = new THREE.Group(); cam.position.set(-20, 1.15, -53); B.add(cam);
  cam.add(rbox(26, 4.6, 26, '#3a3d43', { r: 3, side: '#2a2c31' }));
  for (const [x, z] of [[-6.5, -6.5], [6.5, -6.5], [-6.5, 6.5]]) { const l = cyl(5.2, 5, '#2a2c31', 20); l.position.set(x, -5, z); cam.add(l); const gl = cyl(3.4, .3, '#1a2433', 20); gl.position.set(x, -5.3, z); cam.add(gl); }
  const camT = printed(20, 5, 'CAMERA', { color: '#c9ccd1', size: 3.8, weight: 800, font: FONT }); camT.position.set(0, 4.65, 8.5); cam.add(camT);
  module('5G MODEM', 16, -56, 28, 22, [22, 14]);
  module('WI-FI', 19, -33, 22, 14, [16, 9]);
  // the antenna: thin gold bands along the frame's top and its upper sides (the radio's way out)
  const antMat = mat('#c9a24a'), ant = new THREE.Group(); B.add(ant);
  for (const [x, z, w, d] of [[0, -L / 2 + 3.3, W - 26, .9], [W / 2 - 3.3, -54, .9, 26], [-W / 2 + 3.3, -40, .9, 18]]) { const a = new THREE.Mesh(new THREE.BoxGeometry(w, .5, d).translate(0, .25, 0), antMat); a.position.set(x, 1.15, z); ant.add(a); }
  // USB-C at the bottom wall, the speaker and the vibration motor beside it, flex cables to the modules
  const usb = rbox(10, 3.4, 7, '#c4c8cd', { r: 1.4, side: '#959aa1' }); usb.position.set(0, 1.4, L / 2 - 6); B.add(usb);
  const usbT = printed(10, 3.4, 'USB-C', { color: '#2c3440', size: 2.6, weight: 800, font: FONT }); usbT.position.set(0, 4.83, L / 2 - 6.4); B.add(usbT);
  const spk = rbox(18, 3, 8, '#3a3d43', { r: 1.2, side: P.partSide }); spk.position.set(-20, 1.3, L / 2 - 8); B.add(spk);
  const tap = rbox(16, 3, 7, '#7d8188', { r: 1.2 }); tap.position.set(20, 1.3, L / 2 - 8); B.add(tap);
  for (const [x, z, w, d] of [[8, -8, 3.2, 92], [16, -44, 3.2, 6]]) { const f = box(w, .25, d, '#c9a95e'); f.position.set(x, 1.15, z); B.add(f); }
  // ── the logic board: one L-shaped green board across the top, the camera's corner cut away ──
  const BD = { x0: -W / 2 + 3, x1: W / 2 - 3, z0: -L / 2 + 4, z1: 46, nx: -2, nz: -36 };
  const outline = [[BD.nx, BD.z0], [BD.x1 - 3, BD.z0], [BD.x1, BD.z0 + 3], [BD.x1, BD.z1 - 3], [BD.x1 - 3, BD.z1], [BD.x0 + 3, BD.z1], [BD.x0, BD.z1 - 3], [BD.x0, BD.nz + 3], [BD.x0 + 3, BD.nz], [BD.nx - 3, BD.nz], [BD.nx, BD.nz - 3]];
  const brd = new THREE.Group(); brd.position.y = BASE.board; lay.board.add(brd);
  brd.add(slab(outline, 1, P.board, P.boardSide));
  const bw = BD.x1 - BD.x0, bd = BD.z1 - BD.z0, chipAt = [CHIP[0] - BD.x0, CHIP[1] - BD.z0];
  const pr = ink(bw, bd, (c, w, d) => {
    c.save(); c.beginPath(); outline.forEach(([x, z], i) => (i ? c.lineTo : c.moveTo).call(c, x - BD.x0, z - BD.z0)); c.closePath(); c.clip();
    c.strokeStyle = P.trace; c.lineWidth = .32;
    const r = rng(41);
    for (const [tx, ty, n] of [[64, 50, 6], [12, 54, 7], [50, 72, 5], [62, 10, 5], [40, 76, 5], [52, 104, 6], [16, 96, 5]]) {
      for (let k = 0; k < n; k++) {
        const o = (k - n / 2) * .9, sx = chipAt[0] + Math.sign(tx - chipAt[0]) * 14, sy = chipAt[1] + o;
        const mx = sx + Math.sign(tx - sx) * Math.abs(ty - sy) * .5;
        c.beginPath(); c.moveTo(sx, sy); c.lineTo(mx, sy); c.lineTo(mx + Math.sign(tx - mx) * Math.abs(ty + o - sy), ty + o); c.lineTo(tx, ty + o); c.stroke();
      }
    }
    c.fillStyle = P.via; for (let i = 0; i < 200; i++) { c.beginPath(); c.arc(r() * w, r() * d, .28, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = P.pad;
    for (let i = 0; i < 22; i++) { const x = 4 + r() * (w - 8), y = 4 + r() * (d - 8), n = 3 + Math.floor(r() * 6), v = r() < .5; for (let k = 0; k < n; k++) c.fillRect(x + (v ? 0 : k * .9), y + (v ? k * .9 : 0), .5, .5); }
    c.restore();
  }, { ppu: 16 });
  pr.position.set(BD.x0 + bw / 2, 1.02, BD.z0 + bd / 2); brd.add(pr);
  const part = (w, h, d, col, x, z, side) => { const m = rbox(w, h, d, col, { r: .5, side: side || P.partSide }); m.position.set(x, 1, z); brd.add(m); return m; };
  const mark = (w, d, text, x, z, y, col) => { const t = printed(w, d, text, { color: col || '#9aa0a8', size: d * .55, weight: 700, font: MONO }); t.position.set(x, y, z); brd.add(t); };
  const nandMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(P.part), flatShading: true, roughness: TUNE.roughness, metalness: TUNE.metalness });
  const cage = (w, d, x, z) => {
    const m = rbox(w, 1.9, d, '#c6cacf', { r: .5, side: '#9ca2a9' }); m.position.set(x, 1, z); brd.add(m);
    const t = ink(w - .8, d - .8, (c, cw, cd) => {
      c.strokeStyle = 'rgba(150,155,162,.9)'; c.lineWidth = .9; rr(c, .7, .7, cw - 1.4, cd - 1.4, .8); c.stroke();
      c.fillStyle = 'rgba(70,74,81,.7)';
      for (let j = 0, yy = 2.6; yy < cd - 2; j++, yy += 2.3) for (let xx = 2.6 + (j % 2) * 1.15; xx < cw - 2; xx += 2.3) { c.beginPath(); c.arc(xx, yy, .5, 0, Math.PI * 2); c.fill(); }
    }, { ppu: 24 });
    t.position.set(x, 2.93, z); brd.add(t); return m;
  };
  const hole = (x, z) => { const a = cyl(2.7, .14, '#c9a24a', 20); a.position.set(x, 1, z); brd.add(a); const b = cyl(1.4, .16, '#18201b', 16); b.position.set(x, 1, z); brd.add(b); };
  const tall = (x, z) => { const a = cyl(1.9, 2.8, '#2b2e33', 16); a.position.set(x, 1, z); brd.add(a); const b = cyl(1.6, .12, '#b9bdc2', 16); b.position.set(x, 3.8, z); brd.add(b); };
  const nand = part(16, 1.4, 12, P.part, -18, -21); nand.material = [nandMat, mat(P.partSide)]; mark(13, 3, 'NAND 256G', -18, -21, 2.43);
  part(13, 1.3, 10, P.part, 20, -16); mark(10, 3, 'PMIC', 20, -16, 2.33);
  cage(26, 10, -4, -5); cage(10, 18, 26, -58); cage(30, 15, -10, 24);
  const conn = rbox(16, 1.6, 5, '#c4c8cd', { r: .6, side: '#8f949a' }); conn.position.set(18, 1, 34); brd.add(conn);
  part(10, 1.1, 8, P.part, 20, 14); part(8, 1, 7, P.part, -26, 40); part(12, 1.2, 7, P.part, 4, 40);
  part(9, 1.1, 8, P.part, 6, -24); part(8, 1, 6, P.part, -28, -6); part(7, 1, 6, P.part, 28, -4);
  tall(-29, -30); tall(-23, -30); tall(28, -31);
  hole(-29, 43); hole(29, 43); hole(29, -70);
  const ex = (x, z, w, d) => [x - BD.x0 - bw / 2, z - BD.z0 - bd / 2, w, d];
  const notchAvoid = [BD.x0 + (BD.nx - BD.x0) / 2, BD.z0 + (BD.nz - BD.z0) / 2, BD.nx - BD.x0 + 3, BD.nz - BD.z0 + 3];
  const f = field([{ size: [1.2, .7, .7], col: '#cdb486', count: 150 }, { size: [1.2, .7, .7], col: '#c9cdd2', count: 60 }, { size: [1.6, .9, .9], col: P.part, count: 90 }, { size: [2.4, 1, 1.6], col: '#3a3d43', count: 24 }], bw - 6, bd - 6, 9,
    [ex(...notchAvoid), ex(CHIP[0], CHIP[1], 31, 31), ex(-18, -21, 18, 14), ex(20, -16, 15, 12), ex(-4, -5, 28, 12), ex(26, -58, 12, 20), ex(6, -24, 11, 10), ex(-28, -6, 10, 8), ex(28, -4, 9, 8), ex(-26, -30, 12, 6), ex(28, -31, 6, 6), ex(-29, 43, 6, 6), ex(29, 43, 6, 6), ex(29, -70, 6, 6), ex(-10, 24, 32, 17), ex(18, 34, 18, 7), ex(20, 14, 12, 10), ex(-26, 40, 10, 9), ex(4, 40, 14, 9)]);
  f.group.position.set(BD.x0 + bw / 2, 1, BD.z0 + bd / 2); brd.add(f.group);
  // the SoC: substrate in a gold frame, two rows of gold micro-pins round the die, the LPDDR5 package over it
  const chip = new THREE.Group(); chip.position.set(CHIP[0], BASE.board + 1, CHIP[1]); lay.board.add(chip);
  chip.add(rbox(21, .8, 21, '#1f2a22', { r: .6, side: '#141b16' }));
  chip.add(plateRing(27, 27, 1.4, 1.8, .6, '#c9a24a'));
  const pinG = new THREE.BoxGeometry(.55, .3, .55); pinG.translate(0, .15, 0);
  const pins = new THREE.InstancedMesh(pinG, mat('#d6ac4e'), 120), dm = new THREE.Object3D(); let pi = 0;
  for (let row = 0; row < 2; row++) { const e = 8.2 + row * 1.1; for (let k = 0; k < 15; k++) { const t = -7 + k; for (const [x, z] of [[t, -e], [t, e], [-e, t], [e, t]]) { dm.position.set(x, .8, z); dm.updateMatrix(); pins.setMatrixAt(pi++, dm.matrix); } } }
  chip.add(pins);
  const die = rbox(14, .6, 14, P.silicon, { r: .2, side: P.siliconSide }); die.position.y = .8; chip.add(die);
  const dieTop = ink(13.6, 13.6, (c, w, d) => {
    c.scale(w / 9.6, d / 9.6); w = d = 9.6; c.fillStyle = '#23272e'; c.fillRect(0, 0, w, d);
    c.fillStyle = P.core; for (let i = 0; i < 6; i++) c.fillRect(.5 + (i % 3) * 1.6, .5 + Math.floor(i / 3) * 2.2, 1.3, 1.9);
    c.fillStyle = P.cache; c.fillRect(.5, 5.1, 4.6, 1.2);
    c.fillStyle = '#6d7684'; c.fillRect(5.6, .5, 3.5, 5.8);
    c.fillStyle = '#9aa3af'; c.fillRect(.5, 6.9, 8.6, 2.2);
  }, { ppu: 40 });
  dieTop.position.y = .63; die.add(dieTop);
  const memMat = new THREE.MeshStandardMaterial({ color: new THREE.Color('#17191c'), flatShading: true, roughness: TUNE.roughness, metalness: TUNE.metalness });
  const mem = rbox(24, 1.4, 24, '#17191c', { r: .7, side: '#0e0f11' }); mem.material = [memMat, mat('#0e0f11')]; mem.position.y = 1.6; chip.add(mem);
  const memT = printed(20, 8, 'LPDDR5', { color: '#8e949b', size: 4.2, weight: 700, font: MONO }); memT.position.y = 1.43; mem.add(memT);
  // ── the display: the panel and its cover in one, drawing this video's page ──
  const D = lay.display;
  const disp = rbox(W - 3, 1, L - 3, P.screenSide, { r: R - 1.5, side: P.screenSide }); disp.position.y = BASE.display; D.add(disp);
  const page = ink(W - 6, L - 6, (c, w, d, s) => videoPage(c, w, d, s), { ppu: 14, lit: false, state: pageState(p, {}) });
  page.position.y = BASE.display + 1.03; D.add(page);
  const rim = plateRing(W - 3, L - 3, R - 1.5, 1.4, 1.1, P.bezel); rim.position.y = BASE.display + .05; D.add(rim);
  const flex = rbox(14, .3, 12, '#c9a95e', { r: .8, side: '#9e8445' }); flex.position.set(-12, BASE.display - .3, L / 2 - 14); D.add(flex);
  g.userData = { wrap, stand, lay, nandMat, chip, mem, die, memMat, page, modMat, antMat, ant, mods: [modMat['5G MODEM'], modMat['WI-FI']] };
  return g;
}
function pageState(p, ch) {
  return { title: p.title || '', channel: p.channel || '', count: Math.round(ch.count ?? 41), liked: (ch.liked ?? 0) > .5 ? 1 : 0, tone: (ch.tone ?? 0) > 1.5 ? 'right' : (ch.tone ?? 0) > .5 ? 'wrong' : '', next: Math.round((ch.next ?? 0) * 10) / 10, ripple: Math.round(Math.max(0, Math.min(1, ch.ripple ?? 0)) * 20) / 20 };
}
// where one layer is for open (the take's helpers mirror this: phoneLayer in scripts/v3-desk.mjs)
function layerPose(k, open, a, spread) {
  const e = k === 'display' ? eio(Math.min(1, open * 1.5)) : k === 'board' ? eio(Math.max(0, Math.min(1, open * 1.5 - .5))) : 0;
  const up = RISE[k] * ease(Math.min(1, e / .35)), side = eio(Math.max(0, Math.min(1, (e - .25) / .75)));
  return { up, x: -STEPS[k] * spread * side, y: -(BASE[k] + up) * Math.cos(a) * side };
}
function update(g, p, ch) {
  const u = g.userData, a = LEAN * eio(Math.max(0, Math.min(1, ch.stand ?? 0))), open = Math.max(0, Math.min(1, ch.open ?? 0));
  const spread = Number(p.spread) || 100;
  for (const k of LAYERS) {
    const q = layerPose(k, open, a, spread);
    u.wrap[k].position.set(q.x, q.y, 0); u.stand[k].rotation.x = a; u.lay[k].position.y = q.up;
  }
  // the SoC opens: the memory package slides off along the board's normal, the die bare in its gold frame
  const c = Math.max(0, Math.min(1, ch.chip ?? 0));
  // off the die along the normal, then out to the side, so the die shows from the three-quarter view
  u.mem.position.set(-34 * eio(Math.max(0, Math.min(1, (c - .3) / .7))), 1.6 + ease(Math.min(1, c / .4)) * 12, 0);
  u.die.visible = (ch.dieOut ?? 0) < .5;
  u.mem.visible = (ch.memOut ?? 0) < .5;
  const lit = Math.max(0, Math.min(1, ch.lit ?? 0)), modem = Math.max(0, Math.min(1, ch.modem ?? 0));
  u.memMat.color.set('#17191c').lerp(new THREE.Color(P.signal), lit);
  u.nandMat.color.set(P.part).lerp(new THREE.Color(P.signal), Math.max(0, Math.min(1, ch.storage ?? 0)));
  for (const m of u.mods) { if (!m.userData.own) { m.material = [new THREE.MeshStandardMaterial({ color: new THREE.Color('#c9cdd2'), flatShading: true, roughness: TUNE.roughness, metalness: TUNE.metalness }), mat('#9ca2a9')]; m.userData.own = true; } m.material[0].color.set('#c9cdd2').lerp(new THREE.Color(P.signal), modem); }
  if (!u.antOwn) { u.antOwn = new THREE.MeshStandardMaterial({ color: new THREE.Color('#c9a24a'), flatShading: true, roughness: TUNE.roughness, metalness: TUNE.metalness }); u.ant.children.forEach(m => { m.material = u.antOwn; }); }
  u.antOwn.color.set('#c9a24a').lerp(new THREE.Color(P.signal), modem);
  accent(u.chip, lit > .5 || ((ch.focus ?? 0) > 0 && modem < .5));
  for (const m of u.mods) accent(m.parent, modem > .5); accent(u.ant, modem > .5);
  if ((ch.focus ?? 0) > 0) dimRest(ch.focus);
  reink(u.page, pageState(p, ch));
}
