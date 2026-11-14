// The phone, lying on the paper screen up: one model of five layers that comes apart along one line and closes again.
// Bottom to top: back shell (the back glass, its charging coil and the camera's ring seen from inside), logic board
// (slate board with its real parts: the processor under its shield with memory on top, storage, radio, power, the
// camera module), frame with battery (aluminium sides with antenna breaks, a plate, the battery), display (the
// panel, drawing this video's page), glass (the cover glass, clear with a dark rim).
// open 0 → 1: the layers lift along explode (one step a layer, the glass first and furthest; closing, the last lifted
// lands first) with thin guide lines up the corners. chip 0 → 1: on the board the processor opens in order, shield,
// memory package, lid, leaving the silicon on its substrate. dieOut / memOut hide the silicon / the memory package
// (they have been drawn out as parts of their own). lit: the processor takes the accent colour; focus dims the rest.
// liked, count, tone, next, ripple (the press, two orange rings spreading from the thumb): the page (videoPage). Units: mm; the phone's middle at its origin, its top toward -z.
const W = 72, L = 150, R = 10;
const LAYERS = ['back', 'board', 'frame', 'display', 'glass'];
const CHIP = [10, -44];
function build(p) {
  const g = new THREE.Group(), lay = {};
  for (const k of LAYERS) { lay[k] = new THREE.Group(); g.add(lay[k]); }
  // back shell: the back glass, seen from inside (a light grey plate, the charging coil, the camera's opening)
  const back = slab(rounded(W, L, R, 6), 1.1, P.alu, P.aluSide);
  lay.back.add(back); back.userData.keepShadow = true;
  const inside = ink(W - 6, L - 6, (c, w, d) => {
    c.fillStyle = '#d9dcdf'; rr(c, 0, 0, w, d, 7); c.fill();
    c.strokeStyle = '#b7a48c'; c.lineWidth = .55;
    for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(w / 2, d * .55, 8 + i * 1.25, 0, Math.PI * 2); c.stroke(); }
    c.fillStyle = '#2a2c31'; rr(c, 4, 4, 27, 27, 6); c.fill();
    for (const [x, y] of [[11, 11], [24, 11], [11, 24]]) { c.fillStyle = '#4a4e55'; c.beginPath(); c.arc(x, y, 5, 0, Math.PI * 2); c.fill(); c.fillStyle = '#16181b'; c.beginPath(); c.arc(x, y, 3.2, 0, Math.PI * 2); c.fill(); }
    txt(c, 'DESIGNED IN THE PAPER · ASSEMBLED ON THE DESK', w / 2, d - 8, 1.5, { col: '#9a9ea4', align: 'center' });
  }, { ppu: 10 });
  inside.position.y = 1.14; lay.back.add(inside);
  // logic board: one slate board across the top of the phone, a notch for the camera module
  const B = { x0: -W / 2 + 4, x1: W / 2 - 4, z0: -L / 2 + 6, z1: -6 };
  const outline = [[B.x0 + 30, B.z0], [B.x1 - 3, B.z0], [B.x1, B.z0 + 3], [B.x1, B.z1 - 3], [B.x1 - 3, B.z1], [B.x0 + 3, B.z1], [B.x0, B.z1 - 3], [B.x0, B.z0 + 33], [B.x0 + 3, B.z0 + 30], [B.x0 + 27, B.z0 + 30], [B.x0 + 30, B.z0 + 27]];
  const brd = new THREE.Group(); brd.position.y = 1.4; lay.board.add(brd);
  brd.add(slab(outline, 1, P.board, P.boardSide));
  const bw = B.x1 - B.x0, bd = B.z1 - B.z0, chipAt = [CHIP[0] - B.x0, CHIP[1] - B.z0];
  const pr = ink(bw, bd, (c, w, d) => {
    c.save(); c.beginPath(); outline.forEach(([x, z], i) => (i ? c.lineTo : c.moveTo).call(c, x - B.x0, z - B.z0)); c.closePath(); c.clip();
    c.strokeStyle = P.trace; c.lineWidth = .32;
    const r = rng(41);
    // 45° bundles fanning out of the processor to its neighbours
    for (const [tx, ty, n] of [[52, 8, 6], [56, 50, 5], [20, 52, 7], [48, 40, 4], [38, 6, 5]]) {
      for (let k = 0; k < n; k++) {
        const o = (k - n / 2) * .9, sx = chipAt[0] + Math.sign(tx - chipAt[0]) * 10, sy = chipAt[1] + o;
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
  const nand = part(15, 1.4, 12, P.part, 24, -44); nand.material = [nandMat, mat(P.partSide)]; mark(12, 3, 'NAND 256G', 24, -45.5, 2.43);
  part(15, 1.4, 12, P.part, 24, -28); mark(12, 3, 'PMIC', 24, -28, 2.43);
  part(17, 1.8, 11, P.shield, -12, -16, P.shieldSide); mark(13, 3, 'RF', -12, -16, 2.83, '#6f757d');
  part(10, 1.3, 9, P.part, 8, -16); part(8, 1.1, 6, P.part, 24, -14);
  part(9, 1.2, 4, '#b9bdc2', -26, -16, '#8f949a'); part(4, 1.2, 9, '#b9bdc2', 31, -60, '#8f949a'); part(9, 1.2, 4, '#b9bdc2', -2, -66, '#8f949a');
  const f = field([{ size: [1.2, .7, .7], col: '#c9cdd2', count: 140 }, { size: [1.6, .9, .9], col: P.part, count: 90 }, { size: [2.4, 1, 1.6], col: '#3a3d43', count: 24 }], bw - 6, bd - 6, 9,
    [[CHIP[0] - B.x0 - bw / 2, CHIP[1] - B.z0 - bd / 2, 26, 26], [24 - B.x0 - bw / 2, -44 - B.z0 - bd / 2, 18, 15], [24 - B.x0 - bw / 2, -28 - B.z0 - bd / 2, 18, 15], [-12 - B.x0 - bw / 2, -16 - B.z0 - bd / 2, 20, 14], [8 - B.x0 - bw / 2, -16 - B.z0 - bd / 2, 13, 12], [-18 - B.x0 - bw / 2, -55 - B.z0 - bd / 2, 34, 34]]);
  f.group.position.set(B.x0 + bw / 2, 1, B.z0 + bd / 2); brd.add(f.group);
  // the camera module: a dark block in the notch, three lenses standing up through the frame's plate
  const cam = new THREE.Group(); cam.position.set(-20, 1.4, -53); lay.board.add(cam);
  cam.add(rbox(26, 2, 26, '#3a3d43', { r: 3, side: '#2a2c31' }));
  for (const [x, z] of [[-6.5, -6.5], [6.5, -6.5], [-6.5, 6.5]]) {
    const l = cyl(5.2, 5.6, '#2a2c31', 20); l.position.set(x, 2, z); cam.add(l);
    const gl = cyl(3.4, .3, '#1a2433', 20); gl.position.set(x, 7.6, z); cam.add(gl);
  }
  // the processor package on the board: substrate, silicon, lid, memory package, shield (bottom to top)
  const chip = new THREE.Group(); chip.position.set(CHIP[0], 2.4, CHIP[1]); lay.board.add(chip);
  const sub = rbox(17, .8, 17, '#4b5160', { r: .6, side: '#383d49' }); chip.add(sub);
  const die = rbox(10, .6, 10, P.silicon, { r: .2, side: P.siliconSide }); die.position.y = .8; chip.add(die);
  const dieTop = ink(9.6, 9.6, (c, w, d) => {
    c.fillStyle = P.siliconTop; c.fillRect(0, 0, w, d);
    c.fillStyle = P.core; for (let i = 0; i < 6; i++) c.fillRect(.5 + (i % 3) * 1.6, .5 + Math.floor(i / 3) * 2.2, 1.3, 1.9);
    c.fillStyle = P.cache; c.fillRect(.5, 5.1, 4.6, 1.2);
    c.fillStyle = '#6d7684'; c.fillRect(5.6, .5, 3.5, 5.8);
    c.fillStyle = '#9aa3af'; c.fillRect(.5, 6.9, 8.6, 2.2);
  }, { ppu: 40 });
  dieTop.position.y = 1.42; die.add(dieTop); die.userData.top = dieTop;
  const lid = rbox(14, .6, 14, '#9aa0a8', { r: .5, side: '#7c828b' }); lid.position.y = 1.5; chip.add(lid);
  const mem = rbox(15, 1.1, 15, P.part, { r: .5, side: P.partSide }); mem.position.y = 2.2; chip.add(mem);
  const memT = printed(12, 6, 'LPDDR5', { color: '#9aa1a9', size: 2.4, weight: 600, font: MONO }); memT.position.y = 1.13; mem.add(memT);
  const shieldMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(P.shield), flatShading: true, roughness: TUNE.roughness, metalness: TUNE.metalness });
  const shield = new THREE.Group(); shield.position.y = 3.4; chip.add(shield);
  const sh = rbox(21, 2.2, 21, P.shield, { r: .8, side: P.shieldSide }); sh.material = [shieldMat, mat(P.shieldSide)]; shield.add(sh);
  for (const [x, z] of [[-6, -6], [6, -6], [-6, 6], [6, 6], [0, 0]]) { const h = cyl(.7, .05, '#b9bdc2', 10); h.position.set(x, 2.2, z); shield.add(h); }
  // frame with battery: aluminium sides (antenna breaks, buttons), a plate inside, the battery on it
  const frame = new THREE.Group(); lay.frame.add(frame);
  const ring = plateRing(W, L, R, 2, 7.4, P.alu); ring.position.y = 1.1; frame.add(ring);
  for (const [x, z, w, d] of [[-W / 2 + 1, -48, 2.2, 1.4], [W / 2 - 1, -48, 2.2, 1.4], [-W / 2 + 1, 52, 2.2, 1.4], [W / 2 - 1, 52, 2.2, 1.4], [18, -L / 2 + 1, 1.4, 2.2], [-18, L / 2 - 1, 1.4, 2.2]]) {
    const b = box(w + .1, 7.42, d, '#5d6168'); b.position.set(x, 1.1, z); frame.add(b);
  }
  for (const [z, len] of [[-34, 12], [-18, 8], [-6, 8]]) { const b = rbox(1.2, 2.2, len, P.aluDark, { r: .5 }); b.position.set(z === -34 ? W / 2 + .4 : -W / 2 - .4, 3.6, z); frame.add(b); }
  const inner = new THREE.Group(); frame.add(inner);
  const plate = slab(rounded(W - 4, L - 4, R - 2, 5), .8, '#b9bdc2', '#9a9fa6', [[-26.5, -59.5, 6.2], [-13.5, -59.5, 6.2], [-26.5, -46.5, 6.2]]);
  plate.position.y = 3.8; inner.add(plate);
  const bat = rbox(58, 3.2, 74, P.battery, { r: 3, side: P.batterySide }); bat.position.set(0, 4.6, 28); inner.add(bat);
  const batT = ink(46, 30, (c, w, d) => {
    txt(c, 'Li-ion', 2, 9, 6, { font: 'sans', weight: 700, col: P.batteryInk });
    txt(c, '3.87 V · 4,383 mAh', 2, 16, 3.2, { font: 'mono', col: '#c4c7cc' });
    c.strokeStyle = '#c4c7cc'; c.lineWidth = .4; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(2, 22 + i * 2); c.lineTo(30 - i * 5, 22 + i * 2); c.stroke(); }
  }, { ppu: 12 });
  batT.position.set(0, 7.83, 30); inner.add(batT);
  const spk = rbox(22, 2.6, 9, '#3a3d43', { r: 1, side: P.partSide }); spk.position.set(-12, 4.6, 67); inner.add(spk);
  const tap = rbox(16, 2.6, 7, '#7d8188', { r: 1 }); tap.position.set(14, 4.6, 68); inner.add(tap);
  // display: the panel, drawing this video's page
  const disp = rbox(W - 3, 1, L - 3, P.screenSide, { r: R - 1.5, side: P.screenSide }); disp.position.y = 8.5; lay.display.add(disp);
  const page = ink(W - 6, L - 6, (c, w, d, s) => videoPage(c, w, d, s), { ppu: 14, lit: false, state: pageState(p, {}) });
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
  g.userData = { nandMat, inner, backPlate: back, lay, chip, shield, mem, lid, die, sub, shieldMat, page, guides, gr, corners };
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
    const s = eio((open * 1.6 - (4 - i) * .15) / 1);
    u.lay[k].position.set(ex[0] * i * s, ex[1] * i * s + (i >= 2 ? clear * (420 + i * 60) : 0), ex[2] * i * s);
  });
  // apart, the layers lifted off cast no shadow (the references float them on the page) and none falls on another (as the references draw it)
  const apart = open > .02;
  if (u.apart !== apart) { u.apart = apart; g.traverse(o => { if (o.isMesh && !o.userData.flat) o.receiveShadow = !apart || o === u.backPlate; }); for (const k of ['board', 'frame', 'display', 'glass']) u.lay[k].traverse(o => { if (o.isMesh) o.castShadow = !apart; }); }
  u.lay.glass.userData.glare.visible = open > .3;
  u.guides.visible = open > .02;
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
  u.mem.position.y = 2.2 + step(.33) * 20;
  u.lid.position.y = 1.5 + step(.66) * 10;
  u.die.visible = (ch.dieOut ?? 0) < .5;
  u.mem.visible = (ch.memOut ?? 0) < .5;
  const lit = Math.max(0, Math.min(1, ch.lit ?? 0));
  u.shieldMat.color.set(P.shield).lerp(new THREE.Color(P.signal), lit);
  u.nandMat.color.set(P.part).lerp(new THREE.Color(P.signal), Math.max(0, Math.min(1, ch.storage ?? 0)));
  accent(u.chip, lit > .5 || (ch.focus ?? 0) > 0);
  if ((ch.focus ?? 0) > 0) dimRest(ch.focus);
  // cut over 0.5: a look through the glass, as a dive sees it: the glass, the display and the frame's inside gone,
  // the logic board seen inside the frame's sides
  const cut = (ch.cut ?? 0) > .5;
  u.lay.glass.visible = u.lay.display.visible = u.inner.visible = !cut;
  reink(u.page, pageState(p, ch));
}
