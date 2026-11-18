// An everyday device opened like a model kit, its memory chips lit cobalt from within (it-is-in-everything, fewer-pcs):
// params.kind 'laptop' (its keyboard deck lifted off beside it: the board, two memory chips and, with params.cpu, the
// processor with that logo), 'phone' (its back off beside it), 'console' (the Switch 2: a tablet between two Joy-Con 2s,
// its screen panel lifted off), 'xbox' (the Series X: a tall black tower, its side panel off), 'gpu' (a graphics card,
// eight memory chips round its processor). Memory shows as sheet B2 draws it: chips in a dark socket with a raised
// frame and a rim that lights cobalt. params.logo a brand logo printed on it. Channels: open (the cover lifted off, 0 → 1),
// glow (its memory chips lit, 0 → 1).
function chipGlow(w, d, k = 1.8) {
  const g = new THREE.Group(), c = DS.box(w, 1.2, d, 'chip', { bevel: .2 }); g.add(c);
  const m = new THREE.MeshBasicMaterial({ color: DS.color('memory'), transparent: true, opacity: 0, depthWrite: false });
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(w * k, d * k).rotateX(-Math.PI / 2), m); halo.position.y = k > 1.3 ? 1.3 : -.1; g.add(halo);
  g.userData.m = m; return g;
}
function build(p) {
  const kind = String(p.kind || 'laptop'), o = new THREE.Group(), g = DS.named(new THREE.Group(), `device-${kind}`); o.add(g);
  const glows = [], add = (x) => { glows.push(x.userData.m); return x; };
  // a memory socket as sheet B2 draws one (2026-11-16): a dark well with n chips, a raised frame round it, a rim inside
  // the frame that lights cobalt with the memory; lying flat, its foot on y = 0
  const socket = (sw, sd, n = 1, frameLook = '#5a5855') => {
    const k = new THREE.Group(), well = DS.box(sw, .8, sd, '#121212', { bevel: .2 }); k.add(well);
    for (const [w2, d2, x2, z2] of [[sw + 9, 3, 0, -sd / 2 - 3.5], [sw + 9, 3, 0, sd / 2 + 3.5], [3, sd + 4, -sw / 2 - 3.5, 0], [3, sd + 4, sw / 2 + 3.5, 0]]) { const f = DS.box(w2, 2.6, d2, frameLook, { bevel: .6 }); f.position.set(x2, 0, z2); k.add(f); }
    const cw = n > 1 ? (sw - 4 * (n + 1)) / n : sw * .7;
    for (let i = 0; i < n; i++) { const c = add(chipGlow(cw, sd * .72, 1.08)); c.position.set(n > 1 ? -sw / 2 + 4 + cw / 2 + i * (cw + 4) : 0, .8, 0); k.add(c); }
    const rimM = new THREE.MeshBasicMaterial({ color: DS.color('memory'), transparent: true, opacity: 0, depthWrite: false }); glows.push(rimM);
    for (const [w2, d2, x2, z2] of [[sw + 2, 1.2, 0, -sd / 2 - .6], [sw + 2, 1.2, 0, sd / 2 + .6], [1.2, sd, -sw / 2 - .6, 0], [1.2, sd, sw / 2 + .6, 0]]) { const r = new THREE.Mesh(new THREE.BoxGeometry(w2, 1.2, d2), rimM); r.position.set(x2, 2, z2); k.add(r); }
    return k;
  };
  const matte = (c, rough = .66) => new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: .05 });
  // (review: "memory is in everything" read only from a tiny label on the laptop) the one memory marker every device
  // carries: MEMORY printed in chalk beside its socket, its letters filling the print's depth so they read at video size;
  // front: 1 stands it up facing +z (a wall's board), else it lies flat
  const memTag = (w, d, front) => { const f = (c, cw, cd) => { const px = cd * .82; DS.text(c, 'MEMORY', cw / 2 - DS.textWidth('MEMORY', px, { face: 'strong' }) / 2, cd * .86, px, { face: 'strong', col: COL.chalk }); }; return front ? DS.printFront(w, d, f, { ppu: 10, lit: false }) : DS.print(w, d, f, { ppu: 10, lit: false }); };
  let cover = null, coverRest = null, coverOpen = null, cpuCard = null;
  const id = String(p.logo || ''), cpuId = String(p.cpu || '');
  const logoPrint = (w, d, tint) => { const m = DS.print(w, d, (c, cw, cd) => { DS.logo(c, id, 0, 0, cw, cd, tint ? { tint } : undefined); }, { ppu: 12, state: { r: '' } }); m.userData.logoId = id; return m; };
  const prints = [];
  if (kind === 'laptop') {
    // (2026-11-16, sheet B2's laptop, "as close to image as possible") a light silver aluminium wedge; its lid open past
    // upright, the inner face all black glass; on the deck black keys standing in their well and a wide trackpad. The
    // deck is what lifts off to show the memory (and the processor, params.cpu) on the board beneath.
    const W = 300, D = 210, T0 = 7, alu = new THREE.MeshStandardMaterial({ color: '#b9b8b5', metalness: .45, roughness: .5 }); alu.userData.env = .55; // (v3: duller, so the base keeps a grey ramp and an edge instead of blowing out white)
    const base = DS.rbox(W, T0, D, alu, { r: 12, bevel: 1.6 }); g.add(base);
    const board = DS.box(W * .86, 1.6, D * .7, 'board', { bevel: .3 }); board.position.set(0, T0, -10); g.add(board);
    // (review: the bare chips under a wide cobalt halo read as a blurred blue bar) two memory sockets as the phone's, each a
    // dark well with its chip and a thin cobalt rim, and MEMORY printed under them in chalk
    for (let i = 0; i < 2; i++) { const k = socket(40, 20); k.position.set(-78 + i * 54, T0 + 1.6, -46); g.add(k); }
    // (review: at 21 deep it printed under 14 px at video size) a larger MEMORY under the sockets
    const memLab = memTag(150, 30); memLab.position.set(-51, T0 + 1.9, -12); g.add(memLab);
    // (review) the processor's maker as the desk's logo cards draw it: a cream paper card with the real logo, its own soft shadow
    if (cpuId) { const cpu = DS.box(44, 3, 44, 'alu', { bevel: .6 }); cpu.position.set(60, T0 + 1.6, -36); g.add(cpu); const lc = VOX.piece(50, 22, (c, w, h) => { c.fillStyle = COL.card; c.fillRect(0, 0, w, h); VOX.grain(c, w, h, 41, .04); DS.logo(c, cpuId, w * .12, h * .18, w * .76, h * .64); }, { color: COL.card, ppu: 10, lift: 1.2, state: { ready: DS.ready(cpuId) } }); lc.traverse(m => { if (m.isMesh && m.name === 'paper') m.castShadow = true; }); lc.position.set(60, T0 + 4.8, -36); lc.rotation.y = .04; g.add(lc); cpuCard = lc; }
    const deckY = T0 + 3.6, lid = new THREE.Group(); lid.position.set(0, deckY + 4, -D / 2 + 3); lid.rotation.x = -(1.95 - Math.PI / 2); g.add(lid);
    const panel = DS.rbox(W, 5, D, alu, { r: 12, bevel: 1.4 }); panel.rotation.x = Math.PI / 2; panel.position.set(0, D / 2, 0); lid.add(panel);
    const glassM = new THREE.MeshStandardMaterial({ color: '#0c0d0f', roughness: .32, metalness: .2 }); glassM.userData.env = .45; // (v2: a softer screen; the glossy one blew out under this desk's light)
    const face = new THREE.Mesh(new THREE.ShapeGeometry(DS.rshape(W - 6, D - 6, 9)), glassM); face.position.set(0, D / 2, 5.15); lid.add(face);
    const scrM = new THREE.MeshStandardMaterial({ color: '#131519', roughness: .38, metalness: .1 }); scrM.userData.env = .4; const scr = new THREE.Mesh(new THREE.PlaneGeometry(W - 22, D - 26), scrM); scr.position.set(0, D / 2 + 2, 5.25); lid.add(scr);
    // (review) params.beside −1: the deck lifted up and away as the other devices' covers are, so nothing lies beside it
    cover = new THREE.Group(); coverRest = [0, deckY, 0, 0]; coverOpen = Number(p.beside) < 0 ? [0, 30, 0, 0] : Number(p.beside) ? [W + 24, 0, 30, .08] : [W * .62 + 30, 0, 40, .3]; g.add(cover); // (review) params.beside: set down clear of the base, beside it and square to it, not slid under its corner
    const deck = DS.rbox(W * .99, 4, D * .98, alu, { r: 11, bevel: 1.2 }); cover.add(deck);
    // the keys' well, a dark tray under the keys, and the keys themselves (rows as a MacBook's: a short function row,
    // four rows, a bottom row with the space bar)
    const kw0 = W * .84, kz0 = -D / 2 + 16, well = DS.box(kw0 + 6, .6, D * .44 + 6, '#1d1e20', { bevel: .3 }); well.position.set(0, 4, kz0 + D * .22); cover.add(well);
    const keyM = new THREE.MeshStandardMaterial({ color: '#141416', roughness: .5, metalness: .1 }), keys = [];
    const rows = [[14, .55], [14, 1], [14, 1], [13, 1], [12, 1], [9, 1]], gap = 2.2, rh = (D * .44 - gap * 5) / 5.55;
    let z = kz0;
    rows.forEach(([n, hk], j) => {
      const h = rh * hk, w = (kw0 - gap * (n - 1)) / n;
      let x = -kw0 / 2;
      for (let i = 0; i < n; i++) {
        const ww = j === 5 && i === 3 ? w * 4.1 : j === 5 ? (kw0 - w * 4.1 - gap * 8) / 8 : (j === 3 && (i === 0 || i === n - 1)) ? w : w;
        keys.push([x + ww / 2, z + h / 2, ww, h]); x += ww + gap;
      }
      z += h + gap;
    });
    const keyG = new ADD.RoundedBoxGeometry(1, 1.4, 1, 1, .2);
    const km = new THREE.InstancedMesh(keyG, keyM, keys.length); keys.forEach(([x, zz, ww, hh], i) => km.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(x, 4.9, zz), new THREE.Quaternion(), new THREE.Vector3(ww, 1, hh)))); km.castShadow = true; km.receiveShadow = true; cover.add(km);
    // the trackpad: a wide glass-smooth inset, a hairline round it
    const tp = DS.print(W * .44, D * .3, (c, cw, cd) => { c.fillStyle = 'rgba(255,255,255,.10)'; DS.rr(c, 0, 0, cw, cd, 5); c.fill(); c.strokeStyle = 'rgba(70,70,74,.5)'; c.lineWidth = .7; DS.rr(c, .5, .5, cw - 1, cd - 1, 5); c.stroke(); }, { ppu: 4 });
    tp.position.set(0, 4.05, D / 2 - D * .19); cover.add(tp);
  } else if (kind === 'phone') {
    // (2026-11-16, sheet B2's phone) a graphite slab lying on its face, its back off: two memory sockets side by side,
    // each a dark recess with its chip, its rim lit when the memory glows
    // (review: "a flat grey slab, it does not read as a phone") a phone as the laptop and the Switch are finished: a
    // rounded aluminium frame with its side buttons, the dark inside its back opens onto, the triple camera in its corner
    // (three glass lenses in a raised island), the battery, and the memory socket with MEMORY printed under it
    const PW = 160, PD = 80, PT = 9, frameM = new THREE.MeshStandardMaterial({ color: '#bdbcb8', metalness: .5, roughness: .42 }); frameM.userData.env = .6;
    const body = DS.rbox(PW, PT, PD, frameM, { r: 16, bevel: 2 }); g.add(body);
    const inner = DS.rbox(PW - 7, 1.2, PD - 7, matte('#232426', .7), { r: 13, bevel: .3 }); inner.position.y = PT - .4; g.add(inner);
    for (const [bx, bw, bz] of [[-38, 14, -1], [-18, 14, -1], [30, 22, 1]]) { const b = DS.box(bw, 3.6, 2.2, frameM, { bevel: .6 }); b.position.set(bx, 2.6, bz * (PD / 2 + .6)); g.add(b); }
    const isl = DS.rbox(38, 3.2, 38, matte('#2c2d30', .45), { r: 9, bevel: .8 }); isl.position.set(-PW / 2 + 25, PT + .6, -PD / 2 + 25); g.add(isl);
    const lensGlass = new THREE.MeshStandardMaterial({ color: '#07080a', roughness: .08, metalness: .3 }); lensGlass.userData.env = 1.3;
    for (const [lx, lz] of [[-8, -8], [-8, 8], [8, 0]]) { const ring = DS.cyl(7.2, 2.4, frameM, { seg: 28 }); ring.position.set(-PW / 2 + 25 + lx, PT + 3.6, -PD / 2 + 25 + lz); g.add(ring); const gl = DS.cyl(5.4, 1, lensGlass, { seg: 28 }); gl.position.set(-PW / 2 + 25 + lx, PT + 5.8, -PD / 2 + 25 + lz); g.add(gl); }
    const flash = DS.cyl(2.4, 1, matte('#e8e2cf', .4), { seg: 16 }); flash.position.set(-PW / 2 + 37, PT + 3.8, -PD / 2 + 37); g.add(flash);
    const batt = DS.rbox(40, 3, PD - 22, matte("#55534f", .6), { r: 4, bevel: .5 }); batt.position.set(PW / 2 - 28, PT, 0); g.add(batt);
    const k = socket(46, 22, 2); k.position.set(-4, PT + .6, -9); g.add(k);
    const lab = memTag(60, 13); lab.position.set(-4, PT + 1, 15); g.add(lab);
    cover = DS.rbox(PW - 4, 3, PD - 4, '#4a4946', { r: 14, bevel: 1 }); coverRest = [0, PT + 2.6, 0, 0]; coverOpen = [0, 0, 120, -.2]; g.add(cover);
  } else if (kind === 'console') {
    // (2026-11-16, sheet B2's finish) the Switch 2 as a model kit: a matte black tablet between two Joy-Con 2s (matte
    // black, rounded outside, a thin blue / red strip on each inner rail, a stick and four buttons each, minus / plus,
    // capture / home); its glass screen panel is what lifts off, to show the board and its memory socket
    const TW = 204, TD = 116, TT = 9, JW = 34, top = TT + 7, body = matte('#25262a');
    const tab = DS.rbox(TW, TT, TD, body, { r: 8, bevel: 1.4 }); g.add(tab);
    const board = DS.box(TW * .82, 1.4, TD * .74, 'board', { bevel: .3 }); board.position.set(0, TT, 0); g.add(board);
    const k = socket(74, 34, 2, '#3b3c40'); k.position.set(-10, TT + 1.4, -13); g.add(k);
    const lab = memTag(84, 17); lab.position.set(-10, TT + 1.7, 22); g.add(lab);
    const proc = DS.box(30, 2.2, 30, 'alu', { bevel: .5 }); proc.position.set(52, TT + 1.4, 4); g.add(proc);
    const jcShape = (s) => { const sh = new THREE.Shape(), x0 = -JW / 2, x1 = JW / 2, z0 = -TD / 2, z1 = TD / 2, ro = 17, ri = 2.5, rL = s < 0 ? ro : ri, rR = s < 0 ? ri : ro;
      sh.moveTo(x0 + rL, z0); sh.lineTo(x1 - rR, z0); sh.quadraticCurveTo(x1, z0, x1, z0 + rR); sh.lineTo(x1, z1 - rR); sh.quadraticCurveTo(x1, z1, x1 - rR, z1);
      sh.lineTo(x0 + rL, z1); sh.quadraticCurveTo(x0, z1, x0, z1 - rL); sh.lineTo(x0, z0 + rL); sh.quadraticCurveTo(x0, z0, x0 + rL, z0); return sh; };
    const dark = matte('#121315', .5);
    for (const s of [-1, 1]) {
      const jg = new THREE.Group(); jg.position.x = s * (TW / 2 + JW / 2 + 3); g.add(jg);
      const geo = new THREE.ExtrudeGeometry(jcShape(s), { depth: top - 3, bevelEnabled: true, bevelThickness: 1.5, bevelSize: 1.5, bevelSegments: 3, curveSegments: 10 }); geo.rotateX(Math.PI / 2); geo.translate(0, top - 1.5, 0);
      const jc = new THREE.Mesh(geo, matte('#2c2d32', .62)); jc.castShadow = jc.receiveShadow = true; jg.add(jc);
      const strip = DS.box(2.6, top - .4, TD - 14, matte(s < 0 ? '#3fb5e8' : '#ec4a3f', .5), { bevel: .4 }); strip.position.set(-s * (JW / 2 + 1.5), .4, 0); jg.add(strip);
      // the stick (upper on the left, lower on the right) and the four buttons opposite it
      const sz = s < 0 ? -TD * .2 : TD * .14, bz = s < 0 ? TD * .14 : -TD * .2;
      const ring = DS.cyl(10.5, 1.2, dark, { seg: 28 }); ring.position.set(0, top, sz); jg.add(ring);
      const stick = DS.cyl(8.6, 6, matte('#18191c', .55), { seg: 28, top: 8 }); stick.position.set(0, top + .6, sz); jg.add(stick);
      const cap = DS.cyl(7.4, .8, matte('#2a2b30', .8), { seg: 28 }); cap.position.set(0, top + 6.4, sz); jg.add(cap);
      for (const [dx, dz] of [[0, -7.5], [7.5, 0], [0, 7.5], [-7.5, 0]]) { const b = DS.cyl(3.4, 2.4, dark, { seg: 18 }); b.position.set(dx, top, bz + dz); jg.add(b); }
      // minus / plus near the top, capture / home below the buttons
      if (s < 0) { const mn = DS.box(6, 1.6, 1.8, dark, { bevel: .3 }); mn.position.set(JW * .18, top, -TD * .42); jg.add(mn); const cap2 = DS.box(5, 1.6, 5, dark, { bevel: .8 }); cap2.position.set(JW * .12, top, TD * .36); jg.add(cap2); }
      else { for (const [w2, d2] of [[6, 1.8], [1.8, 6]]) { const pl = DS.box(w2, 1.6, d2, dark, { bevel: .3 }); pl.position.set(-JW * .18, top, -TD * .42); jg.add(pl); } const home = DS.cyl(3, 1.6, dark, { seg: 18 }); home.position.set(-JW * .12, top, TD * .36); jg.add(home); }
    }
    // the glass screen panel: black glass, a slim bezel round the dark screen
    cover = new THREE.Group(); coverRest = [0, TT + 4.6, 0, 0]; coverOpen = [0, 0, 170, .25]; g.add(cover);
    const glassM = new THREE.MeshStandardMaterial({ color: '#0b0c0e', roughness: .14, metalness: .2 }); glassM.userData.env = 1.2;
    const pane = DS.rbox(TW - 4, 2.4, TD - 4, glassM, { r: 7, bevel: .8 }); cover.add(pane);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(TW - 26, TD - 18).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#13151a', roughness: .06, metalness: .15 })); scr.position.y = 2.45; cover.add(scr);
  } else if (kind === 'xbox') {
    // (2026-11-16, sheet B2's finish) the Series X: a matte black tower with eased edges on a round foot, its top a
    // shallow dish of vent holes with the green glow inside, the round Xbox button and the disc slot on its front; its
    // side panel is what lifts off, to show the board and its memory sockets
    const XW = 150, XH = 300, F = 6, body = matte('#1f2023', .7);
    const foot = DS.cyl(54, F, '#0f1011', { seg: 40 }); g.add(foot);
    const box = DS.rbox(XW, XH - F, XW, body, { r: 10, bevel: 2.6 }); box.position.y = F; g.add(box);
    const dish = DS.cyl(66, 1.4, '#0c0c0d', { seg: 48 }); dish.position.y = XH - .6; g.add(dish);
    const vent = DS.print(128, 128, (c, w, d) => {
      const R = w / 2, gr = c.createRadialGradient(R, R, 2, R, R, R); gr.addColorStop(0, '#5fbf54'); gr.addColorStop(.55, '#2f7a33'); gr.addColorStop(1, '#0e2412');
      c.save(); c.beginPath(); c.arc(R, R, R, 0, 6.283); c.clip(); c.fillStyle = '#0b0c0c'; c.fillRect(0, 0, w, d);
      c.fillStyle = gr; const p = 6.2;
      for (let y = p / 2, j = 0; y < d; y += p * .87, j++) for (let x = (j % 2 ? p : p / 2); x < w; x += p) { c.beginPath(); c.arc(x, y, p * .36, 0, 6.283); c.fill(); }
      c.restore();
    }, { ppu: 8, lit: false }); vent.position.y = XH + .9; g.add(vent);
    // the front (+z): the round Xbox button near the top, the disc slot, a port and the pairing button low down
    const btn = DS.cyl(8, 2, matte('#26272b', .5), { seg: 28 }); btn.rotation.x = Math.PI / 2; btn.position.set(XW * .3, XH - 34, XW / 2 + 1); g.add(btn);
    const glyph = DS.printFront(10, 10, (c, w, d) => { c.strokeStyle = '#e9e9e9'; c.lineWidth = 1.1; c.beginPath(); c.arc(w / 2, d / 2, w * .38, 0, 6.283); c.stroke(); c.beginPath(); c.moveTo(w * .3, d * .3); c.lineTo(w * .7, d * .7); c.moveTo(w * .7, d * .3); c.lineTo(w * .3, d * .7); c.stroke(); }, { ppu: 16, lit: false }); glyph.position.set(XW * .3, XH - 34, XW / 2 + 3.1); g.add(glyph);
    const slot = DS.box(3, 150, 1.2, '#050506', { bevel: .3 }); slot.position.set(-XW * .3, 80, XW / 2 + .4); g.add(slot);
    const usb = DS.box(9, 4, 1.2, '#050506', { bevel: .3 }); usb.position.set(XW * .3, 26, XW / 2 + .4); g.add(usb);
    const pair = DS.cyl(2.6, 1.6, '#2c2d31', { seg: 16 }); pair.rotation.x = Math.PI / 2; pair.position.set(XW * .3, 40, XW / 2 + .8); g.add(pair);
    // the side (+x): a board on the inner wall and its memory in two sockets, facing out
    const board = DS.box(1.6, 250, 128, 'board', { bevel: .3 }); board.position.set(XW / 2 + .8, 26, 0); g.add(board);
    for (const [y, z] of [[150, -24], [230, 24]]) { const k = socket(70, 34, 2, '#3b3c40'); k.rotation.z = -Math.PI / 2; k.position.set(XW / 2 + 1.6, y, z); g.add(k); }
    const lab = memTag(116, 30, 1); lab.rotation.y = Math.PI / 2; lab.position.set(XW / 2 + 2.2, 80, 0); g.add(lab);
    cover = DS.rbox(5, XH - 22, XW - 12, body, { r: 2, bevel: 1 }); coverRest = [XW / 2 + 6, F + 8, 0, 0]; coverOpen = [190, 0, 30, -.5]; g.add(cover);
  } else {
    const card = DS.pcb(240, 2, 110, { role: 'board' }); g.add(card);
    const gpu = DS.box(50, 3, 50, 'alu', { bevel: .6 }); gpu.position.set(-20, 2, 0); g.add(gpu);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, c = add(chipGlow(14, 12)); c.position.set(-20 + Math.cos(a) * 46, 2, Math.sin(a) * 40); g.add(c); }
    const bracket = DS.box(4, 40, 110, 'alu', { bevel: .5 }); bracket.position.set(122, 0, 0); g.add(bracket);
    cover = DS.box(220, 22, 104, 'graphite.700', { bevel: 2 }); coverRest = [-10, 2, 0, 0]; coverOpen = [0, 0, 150, .2]; g.add(cover);
  }
  if (id) { const lp = logoPrint(60, 22, kind === 'xbox' ? '#e9e9e9' : null); lp.position.set(0, .5, kind === 'laptop' ? 140 : kind === 'console' ? 90 : kind === 'phone' ? 110 : kind === 'xbox' ? 110 : 90); g.add(lp); prints.push(lp); }
  // (v3) a cover other than the laptop's keyboard deck is lifted off and away as it opens, not left lying on the desk
  // as a loose dark slab
  o.userData.k = { cover, coverRest, coverOpen, glows, prints, cpuCard, away: kind !== 'laptop' || Number(p.beside) < 0 };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, open = DS.ease.inOut(DS.clamp01(ch.open ?? 0)), glow = DS.clamp01(ch.glow ?? 0);
  for (const pr of k.prints) DS.reprint(pr, { r: DS.ready(pr.userData.logoId) });
  if (k.cover) { const a = k.coverRest, b = k.coverOpen; k.cover.position.set(a[0] + (b[0] - a[0]) * open, a[1] + (b[1] - a[1]) * open + Math.sin(Math.PI * open) * 40, a[2] + (b[2] - a[2]) * open); k.cover.rotation.set(0, (a[3] + (b[3] - a[3]) * open), 0);
    if (k.away) { const sc = 1 - DS.clamp01((open - .2) / .7); k.cover.scale.setScalar(Math.max(.001, sc)); k.cover.visible = sc > .01; } }
  for (const m of k.glows) m.opacity = glow * .7;
  if (k.cpuCard?.userData.print) { try { DS.reprint(k.cpuCard.userData.print, { ready: DS.ready(String(p.cpu || '')) }); } catch (e) { globalThis.__devErr = String(e); } }
}
