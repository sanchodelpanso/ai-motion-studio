// The phone, lying on the paper screen up: one model of four layers that comes apart along one line and closes again.
// Bottom to top (creator, comment 150): bottom case (one piece: the back shell with its charging coil, the aluminium
// sides, a plate, the battery, the camera module whose lenses face out through the back), logic board
// (green board after the creator's dissection: RF cages, micro-chips, passives, gold-ringed holes and notches, the
// processor in a gold frame with micro-pins round a dark die, the LPDDR5 package over it), display (the
// panel, drawing this video's page), glass (the cover glass, clear with a dark rim).
// open 0 → 1: the layers lift along explode (the glass first and furthest; closing, the last lifted lands first), each
// to its STEP: the logic board keeps one step (the anchor every detail view is drawn out of), the bottom case half a
// step under it; no guide lines between the layers (comment 151). chip 0 → 1: on the board the memory package lifts off the
// processor, leaving the silicon in its gold frame (no shield, no lid). dieOut / memOut hide the silicon / the memory package
// (they have been drawn out as parts of their own). lit: the processor takes the accent colour; focus dims the rest.
// liked, count, tone, next, ripple (the press, two orange rings spreading from the thumb): the page (videoPage). Units: mm; the phone's middle at its origin, its top toward -z.
const W = 72, L = 150, R = 10;
const LAYERS = ['frame', 'board', 'display', 'glass'];
const STEP = { frame: .5, board: 1, display: 2, glass: 3 };
const CHIP = [10, -44];
function build(p) {
  const g = new THREE.Group(), lay = {};
  for (const k of LAYERS) { lay[k] = new THREE.Group(); g.add(lay[k]); }
  // the case's back shell (merged into the bottom case, comment 150): the back glass seen from inside, holes for the lenses
  const back = slab(rounded(W, L, R, 6), 1.1, P.alu, P.aluSide, [[-26.5, -59.5, 6.2], [-13.5, -59.5, 6.2], [-26.5, -46.5, 6.2]]);
  lay.frame.add(back); back.userData.keepShadow = true;
  const inside = ink(W - 6, L - 6, (c, w, d) => {
    c.fillStyle = '#d9dcdf'; rr(c, 0, 0, w, d, 7); c.fill();
    c.strokeStyle = '#b7a48c'; c.lineWidth = .55;
    for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(w / 2, d * .55, 8 + i * 1.25, 0, Math.PI * 2); c.stroke(); }
    c.fillStyle = '#2a2c31'; rr(c, 4, 4, 27, 27, 6); c.fill();
    for (const [x, y] of [[11, 11], [24, 11], [11, 24]]) { c.fillStyle = '#4a4e55'; c.beginPath(); c.arc(x, y, 5, 0, Math.PI * 2); c.fill(); c.fillStyle = '#16181b'; c.beginPath(); c.arc(x, y, 3.2, 0, Math.PI * 2); c.fill(); }
    txt(c, 'DESIGNED IN THE PAPER · ASSEMBLED ON THE DESK', w / 2, d - 8, 1.5, { col: '#9a9ea4', align: 'center' });
  }, { ppu: 10, flat: false });
  inside.position.y = 1.14; lay.frame.add(inside);
  // logic board: one slate board across the top of the phone, a notch for the camera module
  const B = { x0: -W / 2 + 3, x1: W / 2 - 3, z0: -L / 2 + 5, z1: 24 };
  // one rounded plate, a half-round notch in each side (gold-rimmed, as in the creator's dissection)
  const NOTCH = [[B.x1, -30, -1], [B.x0, -12, 1]];
  const outline = [[B.x0 + 4, B.z0], [B.x1 - 4, B.z0], [B.x1, B.z0 + 4]];
  for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + Math.PI * i / 8; outline.push([B.x1 - Math.cos(a) * 3.2, -30 + Math.sin(a) * 3.2]); }
  outline.push([B.x1, B.z1 - 4], [B.x1 - 4, B.z1], [B.x0 + 4, B.z1], [B.x0, B.z1 - 4]);
  for (let i = 0; i <= 8; i++) { const a = Math.PI / 2 - Math.PI * i / 8; outline.push([B.x0 + Math.cos(a) * 3.2, -12 + Math.sin(a) * 3.2]); }
  outline.push([B.x0, B.z0 + 4]);
  const brd = new THREE.Group(); brd.position.y = 1.4; lay.board.add(brd);
  brd.add(slab(outline, 1, P.board, P.boardSide));
  const bw = B.x1 - B.x0, bd = B.z1 - B.z0, chipAt = [CHIP[0] - B.x0, CHIP[1] - B.z0];
  const pr = ink(bw, bd, (c, w, d) => {
    c.save(); c.beginPath(); outline.forEach(([x, z], i) => (i ? c.lineTo : c.moveTo).call(c, x - B.x0, z - B.z0)); c.closePath(); c.clip();
    c.strokeStyle = P.trace; c.lineWidth = .32;
    const r = rng(41);
    // 45° bundles fanning out of the processor to its neighbours
    for (const [tx, ty, n] of [[60, 8, 6], [58, 58, 6], [14, 62, 7], [50, 82, 5], [36, 4, 5], [12, 86, 5]]) {
      for (let k = 0; k < n; k++) {
        const o = (k - n / 2) * .9, sx = chipAt[0] + Math.sign(tx - chipAt[0]) * 14, sy = chipAt[1] + o;
        const mx = sx + Math.sign(tx - sx) * Math.abs(ty - sy) * .5;
        c.beginPath(); c.moveTo(sx, sy); c.lineTo(mx, sy); c.lineTo(mx + Math.sign(tx - mx) * Math.abs(ty + o - sy), ty + o); c.lineTo(tx, ty + o); c.stroke();
      }
    }
    c.fillStyle = P.via;
    for (let i = 0; i < 220; i++) { c.beginPath(); c.arc(r() * w, r() * d, .28, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = P.pad;
    for (let i = 0; i < 26; i++) { const x = 4 + r() * (w - 8), y = 4 + r() * (d - 8), n = 3 + Math.floor(r() * 6), v = r() < .5; for (let k = 0; k < n; k++) c.fillRect(x + (v ? 0 : k * .9), y + (v ? k * .9 : 0), .5, .5); }
    c.restore();
  }, { ppu: 16 });
  pr.position.set(B.x0 + bw / 2, 1.02, B.z0 + bd / 2); brd.add(pr);
  // its parts, real ones: storage, radio can, power, connectors, the camera module in its notch
  const part = (w, h, d, col, x, z, side) => { const m = rbox(w, h, d, col, { r: .5, side: side || P.partSide }); m.position.set(x, 1, z); brd.add(m); return m; };
  const mark = (w, d, text, x, z, y, col) => { const t = printed(w, d, text, { color: col || '#8d939b', size: d * .5, weight: 600, font: MONO }); t.position.set(x, y, z); brd.add(t); };
  const nandMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(P.part), flatShading: true, roughness: TUNE.roughness, metalness: TUNE.metalness });
  // the dissection's board: silver RF shielding cages with perforated lids, black micro-chips, tan passives, a few tall
  // capacitors and gold-ringed mounting holes round the processor's gold frame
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
  const nand = part(15, 1.4, 12, P.part, 17, -21); nand.material = [nandMat, mat(P.partSide)]; mark(12, 3, 'NAND 256G', 17, -22.5, 2.43);
  part(14, 1.3, 11, P.part, -17, -6); mark(10, 3, 'PMIC', -17, -6, 2.33);
  cage(24, 14, -18, -24); cage(24, 16, 18, 4); cage(12, 7, 22, -65); cage(20, 16, -20, -56);
  part(9, 1.1, 9, P.part, 1, -9); part(10, 1.1, 8, P.part, -20, 12); part(8, 1, 7, P.part, -4, 15); part(10, 1, 5, P.part, 6, -65); part(6, 1, 8, P.part, 29.5, -52); part(5, 1, 5, P.part, 29.5, -38); part(8, 1, 6, P.part, -20, -42);
  part(9, 1.2, 4, '#b9bdc2', 8, 20, '#8f949a');
  tall(-29, -1); tall(-29, 4.5); tall(22, 19);
  hole(-29, 20); hole(29, 20); hole(-28, -35);
  for (const [x, z, s] of NOTCH) { const rg = new THREE.Mesh(new THREE.RingGeometry(3.2, 4.5, 20, 1, s < 0 ? Math.PI / 2 : -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2), mat('#c9a24a')); rg.position.set(x, 1.03, z); brd.add(rg); }
  const ex = (x, z, w, d) => [x - B.x0 - bw / 2, z - B.z0 - bd / 2, w, d];
  const f = field([{ size: [1.2, .7, .7], col: '#cdb486', count: 170 }, { size: [1.2, .7, .7], col: '#c9cdd2', count: 70 }, { size: [1.6, .9, .9], col: P.part, count: 110 }, { size: [2.4, 1, 1.6], col: '#3a3d43', count: 30 }], bw - 6, bd - 6, 9,
    [ex(CHIP[0], CHIP[1], 30, 30), ex(17, -21, 17, 14), ex(-17, -6, 16, 13), ex(-18, -24, 26, 16), ex(18, 4, 26, 18), ex(22, -65, 14, 9), ex(1, -9, 11, 11), ex(-20, 12, 12, 10), ex(-4, 15, 10, 9), ex(6, -65, 12, 7), ex(29.5, -45, 8, 22), ex(8, 20, 11, 6), ex(-29, 2, 6, 12), ex(22, 19, 6, 6), ex(-29, 20, 6, 6), ex(29, 20, 6, 6), ex(-28, -35, 6, 6), ex(-20, -56, 22, 18), ex(-20, -42, 10, 8), ex(33, -30, 10, 10), ex(-33, -12, 10, 10)]);
  f.group.position.set(B.x0 + bw / 2, 1, B.z0 + bd / 2); brd.add(f.group);
  // the camera module: a dark block sitting on the bottom case's plate, its three lenses facing out of the back:
  // down through the plate's holes and standing out under the case (comment 150). It rides with the case (inner, below)
  const cam = new THREE.Group(); cam.position.set(-20, 4.6, -53); lay.frame.add(cam);
  cam.add(rbox(26, 2, 26, '#3a3d43', { r: 3, side: '#2a2c31' }));
  for (const [x, z] of [[-6.5, -6.5], [6.5, -6.5], [-6.5, 6.5]]) {
    const l = cyl(5.2, 7, '#2a2c31', 20); l.position.set(x, -7, z); cam.add(l);
    const gl = cyl(3.4, .3, '#1a2433', 20); gl.position.set(x, -7.3, z); cam.add(gl);
  }
  // the processor package on the board: substrate, silicon, lid, memory package, shield (bottom to top)
  const chip = new THREE.Group(); chip.position.set(CHIP[0], 2.4, CHIP[1]); lay.board.add(chip);
  const sub = rbox(21, .8, 21, '#1f2a22', { r: .6, side: '#141b16' }); chip.add(sub);
  // the gold stiffener frame round the package and two rows of gold micro-pins round the die, as in the dissection
  const goldF = plateRing(26, 26, 1.4, 1.8, .6, '#c9a24a'); chip.add(goldF);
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
  dieTop.position.y = .63; die.add(dieTop); die.userData.top = dieTop;
  // no shield and no lid in the dissection: the memory package sits straight over the die (both kept, never shown)
  const lid = rbox(14, .6, 14, '#9aa0a8', { r: .5, side: '#7c828b' }); lid.position.y = 1.5; lid.visible = false; chip.add(lid);
  const memMat = new THREE.MeshStandardMaterial({ color: new THREE.Color('#17191c'), flatShading: true, roughness: TUNE.roughness, metalness: TUNE.metalness });
  const mem = rbox(24, 1.4, 24, '#17191c', { r: .7, side: '#0e0f11' }); mem.material = [memMat, mat('#0e0f11')]; mem.position.y = 1.6; chip.add(mem);
  const memT = printed(20, 8, 'LPDDR5', { color: '#8e949b', size: 4.2, weight: 700, font: MONO }); memT.position.y = 1.43; mem.add(memT);
  const shieldMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(P.shield), flatShading: true, roughness: TUNE.roughness, metalness: TUNE.metalness });
  const shield = new THREE.Group(); shield.position.y = 3.4; shield.visible = false; chip.add(shield);
  const sh = rbox(21, 2.2, 21, P.shield, { r: .8, side: P.shieldSide }); sh.material = [shieldMat, mat(P.shieldSide)]; shield.add(sh);
  for (const [x, z] of [[-6, -6], [6, -6], [-6, 6], [6, 6], [0, 0]]) { const h = cyl(.7, .05, '#b9bdc2', 10); h.position.set(x, 2.2, z); shield.add(h); }
  // frame with battery: aluminium sides (antenna breaks, buttons), a plate inside, the battery on it
  const frame = new THREE.Group(); lay.frame.add(frame);
  const ring = plateRing(W, L, R, 2, 7.4, P.alu); ring.position.y = 1.1; frame.add(ring);
  for (const [x, z, w, d] of [[-W / 2 + 1, -48, 2.2, 1.4], [W / 2 - 1, -48, 2.2, 1.4], [-W / 2 + 1, 52, 2.2, 1.4], [W / 2 - 1, 52, 2.2, 1.4], [18, -L / 2 + 1, 1.4, 2.2], [-18, L / 2 - 1, 1.4, 2.2]]) {
    const b = box(w + .1, 7.42, d, '#5d6168'); b.position.set(x, 1.1, z); frame.add(b);
  }
  for (const [z, len] of [[-34, 12], [-18, 8], [-6, 8]]) { const b = rbox(1.2, 2.2, len, P.aluDark, { r: .5 }); b.position.set(z === -34 ? W / 2 + .4 : -W / 2 - .4, 3.6, z); frame.add(b); }
  const inner = new THREE.Group(); frame.add(inner); inner.add(cam);
  const plate = slab(rounded(W - 4, L - 4, R - 2, 5), .8, '#b9bdc2', '#9a9fa6', [[-26.5, -59.5, 6.2], [-13.5, -59.5, 6.2], [-26.5, -46.5, 6.2]]);
  plate.position.y = 3.8; inner.add(plate);
  const bat = rbox(58, 3.2, 74, P.battery, { r: 3, side: P.batterySide }); bat.position.set(0, 4.6, 28); inner.add(bat);
  const batT = ink(46, 30, (c, w, d) => {
    txt(c, 'Li-ion', 2, 9, 6, { font: 'sans', weight: 700, col: P.batteryInk });
    txt(c, '3.87 V · 4,383 mAh', 2, 16, 3.2, { font: 'mono', col: '#c4c7cc' });
    c.strokeStyle = '#c4c7cc'; c.lineWidth = .4; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(2, 22 + i * 2); c.lineTo(30 - i * 5, 22 + i * 2); c.stroke(); }
  }, { ppu: 12, flat: false });
  batT.position.set(0, 7.83, 30); inner.add(batT);
  const spk = rbox(22, 2.6, 9, '#3a3d43', { r: 1, side: P.partSide }); spk.position.set(-12, 4.6, 67); inner.add(spk);
  const tap = rbox(16, 2.6, 7, '#7d8188', { r: 1 }); tap.position.set(14, 4.6, 68); inner.add(tap);
  // display: the panel, drawing this video's page
  const disp = rbox(W - 3, 1, L - 3, P.screenSide, { r: R - 1.5, side: P.screenSide }); disp.position.y = 8.5; lay.display.add(disp);
  const page = ink(W - 6, L - 6, (c, w, d, s) => videoPage(c, w, d, s), { ppu: 14, lit: false, flat: false, state: pageState(p, {}) });
  page.position.y = 9.53; lay.display.add(page);
  const flex = rbox(14, .3, 12, '#c9a95e', { r: .8, side: '#9e8445' }); flex.position.set(-12, 8.2, L / 2 - 14); lay.display.add(flex);
  // glass: clear, a dark rim round it (the edge you see), a hair above the display
  const gl = rbox(W, .8, L, P.glass, { r: R }); gl.material = new THREE.MeshStandardMaterial({ color: new THREE.Color(P.glass), transparent: true, opacity: .05, roughness: .1, metalness: 0, depthWrite: false });
  gl.position.y = 9.6; lay.glass.add(gl);
  const rim = plateRing(W, L, R, 1.3, .82, P.bezel); rim.position.y = 9.6; lay.glass.add(rim);
  // two faint glare lines across it, so the glass reads as glass when it is lifted off
  const glare = ink(W - 4, L - 4, (c, w, d) => { c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(w * .62, 0); c.lineTo(w * .05, d * .42); c.stroke(); c.lineWidth = .7; c.beginPath(); c.moveTo(w * .8, 0); c.lineTo(w * .2, d * .45); c.stroke(); }, { ppu: 8 });
  glare.position.y = 10.44; lay.glass.add(glare); lay.glass.userData.glare = glare;
  // the guide lines up the corners, from the back shell to the glass
  const guides = new THREE.Group(); g.add(guides);
  const corners = [[-W / 2 + 3, -L / 2 + 3], [W / 2 - 3, -L / 2 + 3], [-W / 2 + 3, L / 2 - 3], [W / 2 - 3, L / 2 - 3]];
  const gr = corners.map(() => { const r = rod([0, 0, 0], [0, 1, 0], .16, P.inkFaint); guides.add(r); return r; });
  g.userData = { nandMat, inner, backPlate: back, lay, chip, shield, mem, lid, die, sub, shieldMat, memMat, page, guides, gr, corners };
  return g;
}
function pageState(p, ch) {
  return { title: p.title || '', channel: p.channel || '', count: Math.round(ch.count ?? 41), liked: (ch.liked ?? 0) > .5 ? 1 : 0, tone: (ch.tone ?? 0) > 1.5 ? 'right' : (ch.tone ?? 0) > .5 ? 'wrong' : '', next: Math.round((ch.next ?? 0) * 10) / 10, ripple: Math.round(Math.max(0, Math.min(1, ch.ripple ?? 0)) * 20) / 20 };
}
function update(g, p, ch) {
  const u = g.userData, ex = Array.isArray(p.explode) && p.explode.length === 3 ? p.explode : [0, 34, -42];
  const open = Math.max(0, Math.min(1, ch.open ?? 0));
  // each layer's own share of open: the glass first, then down the stack; even steps when fully open
  // clear 0 → 1: the layers above the logic board carried on up out of the frame, so the board can be looked at from above
  const clear = eio(ch.clear ?? 0);
  LAYERS.forEach((k, i) => {
    const s = eio((open * 1.6 - (3 - i) * .15) / 1);
    const st = STEP[k] * s, up = k === 'display' || k === 'glass';
    u.lay[k].position.set(ex[0] * st, ex[1] * st + (up ? clear * (420 + i * 60) : 0), ex[2] * st);
  });
  // apart, the layers lifted off cast no shadow (the references float them on the page) and none falls on another (as the references draw it)
  const apart = open > .02;
  if (u.apart !== apart) { u.apart = apart; g.traverse(o => { if (o.isMesh && !o.userData.flat) o.receiveShadow = !apart || o === u.backPlate; }); for (const k of ['board', 'frame', 'display', 'glass']) u.lay[k].traverse(o => { if (o.isMesh) o.castShadow = !apart; }); }
  u.lay.glass.userData.glare.visible = open > .3;
  // no guide lines between the layers (comment 151)
  u.guides.visible = false;
  if (u.guides.visible) {
    const top = u.lay.glass.position;
    u.guides.visible = clear < .05;
    u.corners.forEach(([x, z], i) => {
      const a = new THREE.Vector3(x, 1.1, z), b = new THREE.Vector3(x + top.x, 9.6 + top.y, z + top.z), r = u.gr[i];
      r.position.copy(a); r.scale.set(1, Math.max(1e-4, a.distanceTo(b)), 1);
      r.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize());
    });
  }
  // the processor opens in order: shield, memory package, lid (each lifts above the one below)
  const c = Math.max(0, Math.min(1, ch.chip ?? 0)), step = (a) => eio((c - a) / .34);
  u.shield.position.y = 3.4 + step(0) * 30;
  // the memory package lifts straight off the die and hovers there, as the dissection shows it: 12 mm in the teardown
  // (clear of the display above), on to 24 once the layers above are cleared away
  u.mem.position.y = 1.6 + eio(c / .6) * (12 + 12 * clear);
  u.lid.position.y = 1.5 + step(.66) * 10;
  u.die.visible = (ch.dieOut ?? 0) < .5;
  u.mem.visible = (ch.memOut ?? 0) < .5;
  const lit = Math.max(0, Math.min(1, ch.lit ?? 0));
  u.memMat.color.set('#17191c').lerp(new THREE.Color(P.signal), lit);
  u.nandMat.color.set(P.part).lerp(new THREE.Color(P.signal), Math.max(0, Math.min(1, ch.storage ?? 0)));
  accent(u.chip, lit > .5 || (ch.focus ?? 0) > 0);
  if ((ch.focus ?? 0) > 0) dimRest(ch.focus);
  // cut over 0.5: a look through the glass, as a dive sees it: the glass, the display and the frame's inside gone,
  // the logic board seen inside the frame's sides
  const cut = (ch.cut ?? 0) > .5;
  u.lay.glass.visible = u.lay.display.visible = u.inner.visible = !cut;
  reink(u.page, pageState(p, ch));
}
