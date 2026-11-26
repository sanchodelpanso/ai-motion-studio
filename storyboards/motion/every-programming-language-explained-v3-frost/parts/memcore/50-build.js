function build(p) {
  const K = __mK, g = new THREE.Group(), U = {};
  // ── the board after the creator's memory-module picture: blue, gold fingers, tiny parts, the memory chips and the processor ──
  const brd = new THREE.Group(); g.add(brd); U.brd = brd;
  // the look's black PCB (one board for every scene, 2026-11-14)
  const bslab = rbox(1240, 8, 660, PCB.top, { r: 14, bevel: 1.5, side: PCB.side }); bslab.material = [pcbTop(220), pcbSide(8)]; bslab.position.set(-40, 0, -40); brd.add(bslab);
  bslab.material = bslab.material.map(m => m.clone()); bslab.renderOrder = -1;
  const bprint = ink(1236, 656, (c) => {
    const X = (x) => x + 658, Z = (z) => z + 368;
    c.strokeStyle = K.TRACE; c.lineWidth = 2.2;
    for (let k = 0; k < 14; k++) { const z = -150 + k * 16; c.beginPath(); c.moveTo(X(-234), Z(z)); c.lineTo(X(-210), Z(z)); c.lineTo(X(-190), Z(z + 10)); c.lineTo(X(150), Z(z + 10)); c.stroke(); }
    for (let k = 0; k < 10; k++) { const x = 180 + k * 26; c.beginPath(); c.moveTo(X(x), Z(115)); c.lineTo(X(x), Z(190)); c.lineTo(X(x + 40), Z(230)); c.stroke(); }
    for (let k = 0; k < 8; k++) { const z = -160 + k * 26; c.beginPath(); c.moveTo(X(455), Z(z)); c.lineTo(X(520), Z(z)); c.lineTo(X(550), Z(z - 30)); c.stroke(); }
    for (let k = 0; k < 9; k++) { const x = -560 + k * 30; c.beginPath(); c.moveTo(X(x), Z(114)); c.lineTo(X(x), Z(150)); c.lineTo(X(x + 22), Z(172)); c.lineTo(X(x + 22), Z(244)); c.stroke(); }
    c.strokeStyle = K.SILK; c.lineWidth = 2; c.strokeRect(X(-528), Z(-150), 296, 220); c.strokeRect(X(140), Z(-200), 320, 320);
    txt(c, 'MEMORY', X(-380), Z(96), 18, { font: 'cond', weight: 800, col: K.SILK, align: 'center', base: 'middle', track: .25 });
    txt(c, 'CPU', X(300), Z(140), 18, { font: 'cond', weight: 800, col: K.SILK, align: 'center', base: 'middle', track: .25 });
    // the gold contact fingers along the near edge, in two runs either side of the key gap
    c.fillStyle = K.PAD;
    for (let x = -632; x < 548; x += 11) { if (x > -170 && x < -128) continue; c.fillRect(X(x), Z(250), 7, 38); }
    // gold-ringed holes
    for (const [hx, hz] of [[-636, -346], [556, -346], [-636, 214]]) { c.beginPath(); c.arc(X(hx), Z(hz), 11, 0, Math.PI * 2); c.fillStyle = K.HOLE; c.fill(); c.lineWidth = 5; c.strokeStyle = K.PAD; c.stroke(); }
  }, { ppu: 3, lit: false, state: 1 }); bprint.position.set(-40, 8.15, -40); brd.add(bprint);
  U.fade = [bslab, bprint];
  // the tiny parts: black resistors and tan capacitors, each with two gold ends, in short rows by the chips
  const parts = [];
  for (let k = 0; k < 7; k++) parts.push([-556, -122 + k * 26, 0, k % 2]);
  for (let k = 0; k < 7; k++) parts.push([-500 + k * 40, -172, 1, (k + 1) % 2]);
  for (let k = 0; k < 6; k++) parts.push([-150 + k * 50, -206, 1, k % 3 === 0 ? 1 : 0]);
  for (let k = 0; k < 10; k++) parts.push([500 + (k % 2) * 40, 120 + (k >> 1) * 25, 0, (k >> 1) % 2]);
  for (let k = 0; k < 6; k++) parts.push([-150 + k * 52, 180, 0, (k + 1) % 2]);
  const bodyM = new THREE.InstancedMesh(__shared('msmdB', () => new THREE.BoxGeometry(10, 3.6, 5.4)), mat(P.crease).clone(), parts.length);
  const endM = new THREE.InstancedMesh(__shared('msmdE', () => new THREE.BoxGeometry(2.4, 4, 5.8)), pinMat().clone(), parts.length * 2);
  const po = new THREE.Object3D(), cR = new THREE.Color(K.SMDR), cC = new THREE.Color(K.SMDC);
  parts.forEach(([x, z, r, kind], i) => {
    po.rotation.set(0, r ? Math.PI / 2 : 0, 0); po.position.set(x, 9.8, z); po.updateMatrix(); bodyM.setMatrixAt(i, po.matrix); bodyM.setColorAt(i, kind ? cC : cR);
    for (const e of [-1, 1]) { const dx = r ? 0 : e * 4.6, dz = r ? e * 4.6 : 0; po.position.set(x + dx, 10, z + dz); po.updateMatrix(); endM.setMatrixAt(i * 2 + (e > 0 ? 1 : 0), po.matrix); }
  });
  brd.add(bodyM, endM); U.fade.push(bodyM, endM);
  // the board itself is gone (comment 224): its slab, print and parts are kept hidden, the chips stand on the paper
  for (const m of U.fade) m.visible = false; brd.position.y = -8;
  const soc = new THREE.Group(); soc.position.set(300, 8, -40); brd.add(soc); U.soc = soc;
  // the package's base (substrate and ball pads) sinks into the board as the die becomes the diagram
  U.socBase = new THREE.Group(); soc.add(U.socBase);
  // (comment 227) a CPU package: a black body with gold gull-wing pins on its four sides
  U.socBase.add(qfp(300, 300, 8, 24));
  const pads = []; for (let i = 0; i < 17; i++) for (let k = 0; k < 17; k++) { const x = (i - 8) * 16, z = (k - 8) * 16; if (Math.abs(x) < 80 && Math.abs(z) < 62) continue; pads.push([x, z]); }
  const padM = new THREE.InstancedMesh(__shared('mpad', () => new THREE.CylinderGeometry(4.2, 4.2, 2, 10).translate(0, 1, 0)), pinMat(), pads.length), pp = new THREE.Object3D();
  pads.forEach(([x, z], i) => { pp.position.set(x, 10.6, z); pp.updateMatrix(); padM.setMatrixAt(i, pp.matrix); }); U.socBase.add(padM);
  U.die = new THREE.Group(); U.die.position.y = 8; soc.add(U.die);
  U.die.add(rbox(132, 6, 96, K.DIE, { r: 3, side: K.DIES }));
  const dt = ink(130, 94, (c, W, H) => { c.fillStyle = P.serverSide; [[6, 6, 50, 40], [62, 6, 30, 18], [98, 6, 26, 18], [62, 28, 62, 18], [6, 52, 118, 36]].forEach(r => c.fillRect(...r)); c.fillStyle = '#b89a5e'; for (let x = 3; x < W - 2; x += 4) { c.fillRect(x, 1, 2, 2); c.fillRect(x, H - 3, 2, 2); } }, { ppu: 6, lit: false, state: 1 }); dt.position.y = 6.15; U.die.add(dt);
  U.lid = new THREE.Group(); soc.add(U.lid);
  U.lid.add(rbox(264, 18, 264, K.LID, { r: 8, bevel: 1.2, side: K.LIDS }));
  // its lid: a thin gold rim inset from the edge, the name engraved, a pin-1 mark (comment 227)
  for (const [w, d, x, z] of [[236, 3, 0, -116], [236, 3, 0, 116], [3, 236, -116, 0], [3, 236, 116, 0]]) { const b = box(w, .6, d, K.GOLD); b.material = pinMat(); b.position.set(x, 18, z); U.lid.add(b); }
  { const t = ink(220, 220, (c, W, H) => { txt(c, 'CPU', W / 2, H * .5, 62, { font: 'cond', weight: 700, col: P.aluDark, align: 'center', base: 'middle', track: .2 });
      // (no spec line under it: unreadable, and no chip codes, the creator's decision; reviewer comments 241, 246)
      c.fillStyle = '#4a4d52'; c.beginPath(); c.moveTo(10, 10); c.lineTo(34, 10); c.lineTo(10, 34); c.closePath(); c.fill(); }, { ppu: 4 });
    t.position.y = 18.1; U.lid.add(t); }
  U.lidRing = ink(260, 260, (c, W, H, s) => { if (s) { c.lineWidth = 6; c.strokeStyle = K.LED; c.beginPath(); c.roundRect(4, 4, W - 8, H - 8, 10); c.stroke(); } }, { ppu: 4, lit: false, state: null }); U.lidRing.position.y = 18.2; U.lid.add(U.lidRing);
  // the memory: four matte black chips in a block, as on the module in the picture; a coral ring round them on "patterns"
  // (comment 224, 2026-11-14) three memory chips in a vertical row, one where each of the memory's three blocks will lie
  // (PROGRAM, the free rows, DATA): opening, each one stretches into its block. No board under them: memory and the
  // processor need not share one, the abstract blocks follow
  U.mchips = [];   // (comment 226: now on the memory stick itself, made with the memory below)
  U.mring = __mLine(brd, [[-524, 9, -146], [-236, 9, -146], [-236, 9, 66], [-524, 9, 66], [-524, 9, -146]], K.LED, 2.6); U.mring.forEach(r => { r.visible = false; });
  // ── the memory: one linear list of rows, PROGRAM and DATA apart ──
  const mem = new THREE.Group(); mem.position.set((__mMEM.x0 + __mMEM.x1) / 2, 0, (__mMEM.z0 + __mMEM.z1) / 2); g.add(mem); U.mem = mem;
  const mw = __mMEM.x1 - __mMEM.x0, md = __mMEM.z1 - __mMEM.z0, mx = mem.position.x, mz = mem.position.z; void md;
  U.mx = mx; U.mz = mz;
  const blockAt = (z0, z1, top, side, far) => { const b = __mBlock(mw, 10, z1 - z0, top, side, far, false); b.material = [pcbSide(1), pcbTop(240, mw, z1 - z0)]; b.position.set(0, 0, (z0 + z1) / 2 - mz); return b; };
  // (comment 291) the plate's far end is the kit's board (pcbBoard): rounded corners and two plated mounting holes in its
  // margins; it runs on 20 under the next block, a little lower, so the blocks join with no seam
  { const tD = __mZP - __mMEM.z0 + 20, top = pcbBoard(mw, 9.4, tD, { r: 14, tile: 240, holes: [[-mw / 2 + 14, -tD / 2 + 13, 4.2], [mw / 2 - 14, -tD / 2 + 13, 4.2]] });
    top.position.z = __mMEM.z0 + tD / 2 - mz; mem.add(top); }
  mem.add(blockAt(__mZP, __mZF, K.BAND, K.CHS, false));
  U.free = blockAt(__mZF, __mZD, K.MEM, K.MEMS, false); mem.add(U.free);
  // (comment 226) the memory starts as a memory stick: its PCB with three chips on it, one over each of its blocks
  // (PROGRAM, the free rows, DATA); opening, the chips lift away and the rows are there under them
  // (comments 243, 245) as a real stick has them: three identical chips in one column with even gaps, legs on their long
  // sides only at one pitch, one label size; each its own materials so it can fade as it lifts
  for (const [z0, z1] of [[__mZP, __mZF], [__mZF, __mZD], [__mZD, __mZD + __mBD]]) {
    // (comment 293) blank packages: no print on them; (comment 300) a thin package, so the gull-wing legs of both long sides
    // show from the camera, each reaching the board
    const ch = qfp(250, 72, 6, 0, null, null, { two: true, pitch: 16, leg: 1.9 }); ch.position.set(-6, 10, (z0 + z1) / 2 - mz); ch.userData.y = 10; mem.add(ch); U.mchips.push(ch);
    ch.traverse(o => { if (o.isMesh) { o.material = (Array.isArray(o.material) ? o.material : [o.material]).map(x => { const c = x.clone(); c.transparent = true; return c; }); if (o.material.length === 1) o.material = o.material[0]; } });
  }
  const pd = __mZD - (__mMEM.z0 + 2);
  U.mtop = ink(mw - 4, pd, __mMemDraw, { ppu: 8, lit: false, state: null }); U.mtop.position.set(0, 10.2, __mMEM.z0 + 2 + pd / 2 - mz); mem.add(U.mtop); U.mtop.material.depthWrite = false;
  // DATA: its block, its four rows, its print and the plate's foot, one piece that the growing list can push along
  const data = new THREE.Group(); data.position.set(0, 0, __mZD + __mBD / 2 - mz); mem.add(data); U.data = data; U.dataZ = data.position.z;
  const dblk = __mBlock(mw, 10, __mBD, K.CH, K.CHS, false, false); dblk.material = [pcbSide(1), pcbTop(240, mw, __mBD)]; data.add(dblk);
  // (comment 279) the plate's foot is its own piece: the growing list pushes it along, DATA stays at 0x0C–0x0F
  const footG = new THREE.Group(); footG.position.copy(data.position); mem.add(footG); U.foot = footG;
  const footD = __mMEM.z1 - __mZD - __mBD, foot = pcbBoard(mw, 9.4, footD + 20, { r: 14, tile: 240, notches: [[-47, 1, 5]], holes: [[-mw / 2 + 14, -(footD + 20) / 2 + 10, 4.2]] }); foot.position.z = __mBD / 2 + footD / 2 - 10; footG.add(foot);
  // (comment 291) the plate's near end is the kit's board too: rounded corners, a plated hole in its left margin and a
  // plated half-moon notch in its near edge, in the fingers' key gap
  // small black chips on silver legs in the plate's right margin, as on a memory stick (comment 223, image 2)
  // (no small chips in the margin: black on the black board they read as hollow gold squares, comment 245)
  // (no plated holes on the stick's corners: at the distance it is seen from they read as white specks, comment 247)
  // the memory's near edge: gold fingers, as on a memory stick (comment 220)
  // (at the board's very edge, a strip as deep as before; the board below the last row is plain, comment 253)
  const fd = 6.5, mf = pcbFingers(mw - 40, 46, fd, .7); mf.position.set(0, 9.4, __mBD / 2 + footD - fd / 2 - .75); footG.add(mf);
  // (TUNE.smd, a take's own turn: small parts as on a real board, the creator's close-ups, 2026-11-15) two capacitors in
  // the left margin by the last free rows, three under the last row's right end
  if (TUNE.smd) {
    for (const z of [84, 104]) { const sp = smdPart('cap', TUNE.smdUnit ?? 7); sp.position.set(-616 - mx, 10, z - mz); mem.add(sp); }
    for (let i = 0; i < 3; i++) { const sp = smdPart('cap', TUNE.smdUnit ?? 7); sp.rotation.y = Math.PI / 2; sp.position.set(-236 + i * 16 - mx, 9.4, __mBD / 2 + 10); footG.add(sp); }
  }
  U.dtop = ink(mw - 4, __mBD - 2, __mDataDraw, { ppu: 6, lit: false, state: null }); U.dtop.position.y = 10.2; data.add(U.dtop); U.dtop.material.depthWrite = false;
  U.mcells = [];
  for (let i = 0; i < __mN; i++) {
    if (i >= 4 && i < 12) { U.mcells.push(null); continue; }
    const row = [];
    for (let j = 0; j < 8; j++) {
      const m = glassify(new THREE.Mesh(__mCell(), mat(K.OFF)));
      if (i < 4) { m.position.set(__mMX(j) - mx, 10, __mMZ(i) - mz); mem.add(m); }
      else { m.position.set(__mMX(j) - mx, 10, __mMZ(i) - __mZD - __mBD / 2); data.add(m); }
      row.push(m);
    }
    U.mcells.push(row);
  }
  // ── chapter 3, scene 12: C's scratchpad and lockers on the same memory ──
  // the scratchpad's cells: the free rows 0x04–0x0B, written by a running function, each cell in its own socket
  U.scells = [];
  for (let i = 4; i < 12; i++) { const row = []; for (let j = 0; j < 8; j++) { const m = glassify(new THREE.Mesh(__mCell(), mat(K.OFF))); m.position.set(__mMX(j) - mx, 10, __mMZ(i) - mz); m.visible = false; mem.add(m); row.push(m); } U.scells.push(row); }
  // the lockers: past DATA the plate runs on (lock), growing out of DATA's near edge and pushing the foot along, as the
  // list did in scene 8: rows 0x10, 0x11, a fold, rows 0x406 … 0x40C, its print revealed row by row as the plate passes
  { const lkG = new THREE.Group(); lkG.position.set(0, 0, __mZD + __mBD - mz); lkG.visible = false; mem.add(lkG); U.lkG = lkG;
    U.lkBlk = __mBlock(mw, 10, 1, K.MEM, K.MEMS, false, false); U.lkBlk.material = [pcbSide(1), pcbTop(240, mw, __mLKD)]; lkG.add(U.lkBlk);
    U.lktop = ink(mw - 4, __mLKD, __mLockDraw, { ppu: 8, lit: false, state: null }); U.lktop.position.set(0, 10.2, __mLKD / 2); U.lktop.material.depthWrite = false; lkG.add(U.lktop);
    U.jkCells = __mJK.map(([k]) => { const row = []; for (let j = 0; j < 8; j++) { const m = glassify(new THREE.Mesh(__mCell(), mat(K.OFF))); m.position.set(__mMX(j) - mx, 10, __mLKZ(k)); m.visible = false; lkG.add(m); row.push(m); } return row; });
    U.lkCells = [0, 1, 2, 3].map(r => { const row = []; for (let j = 0; j < 8; j++) { const m = glassify(new THREE.Mesh(__mCell(), mat(K.OFF))); m.position.set(__mMX(j) - mx, 10, __mLKZ(__mLK0 + r)); m.visible = false; lkG.add(m); row.push(m); } return row; }); }
  const ring28 = (col) => ink(28, 28, (c, W, H) => { c.strokeStyle = col; c.lineWidth = 2.6; c.beginPath(); c.roundRect(2, 2, W - 4, H - 4, 4); c.stroke(); }, { ppu: 10, lit: false, state: 1 });
  // the two cells about to change, ringed thin (zoneRing)
  const ringThin = () => ink(28, 28, (c, W, H) => zoneRing(c, 2, 2, W - 4, H - 4, 4), { ppu: 10, lit: false, state: 1 });
  U.flipRings = [6, 7].map(j => { const r = ringThin(); r.position.set(__mMX(j) - mx, 17, __mMZ(__mLIKES) - __mZD - __mBD / 2); r.visible = false; data.add(r); return r; });
  // scene 6: the flipped cell of LOAD's row, ringed red
  U.badRing = ring28(K.RED); U.badRing.position.set(__mMX(__mBADJ) - mx, 17, __mMZ(0) - mz); U.badRing.visible = false; mem.add(U.badRing);
  // the list running on: the PROGRAM block grows from row 0x04 over the free rows, then on, and its rows fill with cells
  U.xband = __mBlock(mw, 10, 1, K.BAND, K.CHS, false, false); U.xband.material = [pcbSide(1), pcbTop(240, mw, 300)]; U.xband.visible = false; g.add(U.xband);
  // and on past DATA, from row 0x10 (comment 279)
  U.xband2 = __mBlock(mw, 10, 1, K.BAND, K.CHS, false, false); U.xband2.material = [pcbSide(1), pcbTop(240, mw, 300)]; U.xband2.visible = false; g.add(U.xband2);
  // (a take that makes the bits glow, TUNE.glowBlue: the list's blue cells glow too, from their own instance colour, and
  // its off cells take the take's colour swap like the rows' cells)
  // (frosted, the creator's comments 1100–1108: every coloured cube glass lit from inside) the list's cells too: a core per cell
  // (lit pale, glowing in a strong colour) inside a frosted shell drawn from the same matrices
  let xm = new THREE.MeshStandardMaterial({ roughness: .6, metalness: 0 });
  xm.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#ifdef USE_COLOR\n { float mx = max(vColor.r, max(vColor.g, vColor.b)), mn = min(vColor.r, min(vColor.g, vColor.b)); if (mx - mn > .12) totalEmissiveRadiance += vColor.rgb * .95; }\n#endif'); };
  xm.customProgramCacheKey = () => 'xcellsCore';
  if (false) { const gk = TUNE.hotGlow ?? .45; xm = xm.clone(); xm.userData.glowBlue = gk;
    xm.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#ifdef USE_COLOR\n if (vColor.b > .1 && vColor.b > vColor.r * 2.0) totalEmissiveRadiance += vColor.rgb * ' + gk.toFixed(3) + ';\n#endif'); };
    xm.customProgramCacheKey = () => 'xcellsGlow' + gk; }
  U.xcells = new THREE.InstancedMesh(__shared('mcellCore', () => { const g0 = __mCell().clone(); g0.scale(.62, .62, .62); g0.translate(0, 5 * .19, 0); return g0; }), xm, __mNXC * 8);
  const xsm = new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#ffffff'), roughness: .26, metalness: 0, transmission: .84, thickness: 3, ior: 1.32, clearcoat: .5, clearcoatRoughness: .3, envMapIntensity: 1, specularIntensity: .6 });
  xsm.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#ifdef USE_COLOR\n { float mx = max(vColor.r, max(vColor.g, vColor.b)), mn = min(vColor.r, min(vColor.g, vColor.b)); if (mx - mn > .12) totalEmissiveRadiance += vColor.rgb * ' + (TUNE.glassGlow ?? .5).toFixed(3) + '; }\n#endif'); };
  xsm.customProgramCacheKey = () => 'xcellsShell';
  U.xshell = new THREE.InstancedMesh(__mCell(), xsm, __mNXC * 8); U.xshell.instanceMatrix = U.xcells.instanceMatrix; U.xshell.frustumCulled = false; U.xshell.castShadow = true; U.xshell.receiveShadow = true; U.xshell.count = 0; g.add(U.xshell);
  const tmp = new THREE.Object3D(), cOn = new THREE.Color(K.ON), cOff = new THREE.Color((TUNE.remap && TUNE.remap[K.OFF.toLowerCase()]) || K.OFF); U.tmp = tmp;
  for (let k = 0; k < __mNXC; k++) for (let j = 0; j < 8; j++) {
    const jb = __mBitsOf(__mRowWord(4 + k))[j] === '1';
    tmp.position.set(__mMX(j), 10, __mMZ(4 + k)); tmp.scale.setScalar(k >= 8 && k < 12 ? 0 : 1); tmp.updateMatrix(); U.xcells.setMatrixAt(k * 8 + j, tmp.matrix); U.xcells.setColorAt(k * 8 + j, jb ? cOn : cOff);
  }
  // (never culled: its bounds are reckoned from the first rows, and scene 8 looks only at the far end of the list)
  tmp.scale.setScalar(1); U.xcells.count = 0; U.xcells.frustumCulled = false; U.insK = 0; g.add(U.xcells); U.xshell.instanceColor = U.xcells.instanceColor;
  // (comment 658) the run-on rows are the program too: the same name, along their first four rows (0x10–0x13)
  U.xname = ink(40, 150, (c, W, H) => { c.save(); c.translate(W / 2, H / 2); c.rotate(-Math.PI / 2); txt(c, 'PROGRAM', 0, 1, __mNAME, { font: 'cond', weight: 800, col: K.LT, align: 'center', base: 'middle', track: .1 }); c.restore(); }, { ppu: 8, lit: false, state: 1 });
  U.xname.position.set(-620, 10.4, __mMZ(16) + 51); U.xname.visible = false; U.xname.material.transparent = true; U.xname.material.depthWrite = false; g.add(U.xname);
  U.xnums = __mSTR.map((base, i) => { const m = ink(100, __mNUM * __mRP, __mStripDraw(base), { ppu: i ? 5 : 6, lit: false, state: { n: 0 } }); m.position.set(-550, 10.2, __mMZ(base) - __mRP / 2 + __mNUM * __mRP / 2); m.visible = false; g.add(m); return m; });
  // scene 8: the list's assembly (strips of 30 rows; from row 0x80 on, the tail, which moves when two rows go in there),
  // the two rows inserted (cells and words), the rings, the arrows in the gutter and the dot that runs them
  U.xwords = __mSTR.slice(0, 4).map((base, i) => { const m = ink(150, __mNUM * __mRP, __mWordStripDraw(base), { ppu: i ? 5 : 6, lit: false, state: { n: 0 } }); m.position.set(-264 + 75, 10.25, __mMZ(base) - __mRP / 2 + __mNUM * __mRP / 2); m.visible = false; m.material.depthWrite = false; g.add(m); return m; });
  U.xtail = ink(150, 24 * __mRP, __mTailDraw, { ppu: 6, lit: false, state: { n: 0 } }); U.xtail.position.set(-264 + 75, 10.25, __mMZ(__mINS) - __mRP / 2 + 12 * __mRP); U.xtail.visible = false; U.xtail.material.depthWrite = false; g.add(U.xtail); U.xtailZ = U.xtail.position.z;
  U.newRows = __mNEWW.map((w) => { const bits = __mBitsOf(w), row = []; for (let j = 0; j < 8; j++) { const m = glassify(new THREE.Mesh(__mCell(), mat(bits[j] === '1' ? K.ON : K.OFF))); m.visible = false; g.add(m); row.push(m); } return row; });
  U.newW = __mNEWW.map((w, r) => { const m = ink(150, __mRP, (c) => asmTxt(c, w, 2, __mRP / 2 + 1, __mWS, { weight: 700, light: true, base: 'middle' }), { ppu: 8, lit: false, state: 1 }); m.position.set(-264 + 75, 10.3, __mMZ(__mINS + r)); m.visible = false; m.material.depthWrite = false; g.add(m); return m; });
  U.jpair = ink(__mRX1 - __mRX0 + 6, 70, __mRingDraw, { ppu: 8, lit: false, state: null }); U.jpair.position.set((__mRX0 + __mRX1) / 2, 10.3, __mMZ(__mINS) + __mRP / 2); U.jpair.visible = false; U.jpair.material.depthWrite = false; g.add(U.jpair);
  U.jrings = []; for (let i = 0; i < 5; i++) { const r = ink(__mRX1 - __mRX0 + 6, 36, __mRingDraw, { ppu: 8, lit: false, state: null }); r.position.set((__mRX0 + __mRX1) / 2, 10.3, 0); r.visible = false; r.material.depthWrite = false; g.add(r); U.jrings.push(r); }
  U.jarc = __mArc(g, __mJA, __mJB, __mJW);
  U.knots = __mKNOTS.map(([a, b, w]) => __mArc(g, a, b, w));
  U.jdot = new THREE.Mesh(__shared('mjdot', () => new THREE.SphereGeometry(5, 16, 10)), glow(K.LED)); U.jdot.userData.flat = true; U.jdot.visible = false; g.add(U.jdot);
  // ── the CPU: the die grown into the block diagram ──
  const cpu = new THREE.Group(); cpu.position.set((__mCPU.x0 + __mCPU.x1) / 2, 0, (__mCPU.z0 + __mCPU.z1) / 2); g.add(cpu); U.cpu = cpu;
  const cw = __mCPU.x1 - __mCPU.x0, cd = __mCPU.z1 - __mCPU.z0;
  // a board with natural edges (the look's pcbBoard): rounded corners, a plated half-moon notch in its free near edge
  const plate = pcbBoard(cw, 12, cd, { r: 12, tile: 220, notches: [[130, 1, 8]] }); cpu.add(plate);
  // the board's near edge: gold fingers (comment 220)
  const cf = pcbFingers(cw * .62, 34, 12, .7); cf.position.set(-cw * .17, 12, cd / 2 - 9); cpu.add(cf);
  U.ctop = ink(cw - 4, cd - 4, __mCPUDraw, { ppu: 6, lit: false, state: 1 }); U.ctop.position.y = 12.2; cpu.add(U.ctop);
  // (the boards' prints write no depth: clear over the board, they hid what lies on it below them, the small parts' contact
  // shadows and the pockets' tapes)
  U.ctop.material.depthWrite = false;
  // (TUNE.smd; comment 257) a cluster of small parts just below the opcode table, right of the data bus's end and clear of
  // the decoder's number wire (x 430), as the creator's close-up: two pairs of tiny resistors, three capacitors stacked,
  // two bigger black parts standing across
  if (TUNE.smd) { const U0 = TUNE.smdUnit ?? 7, pl = (k, u, x, z, rot) => { const sp = smdPart(k, u); if (rot) sp.rotation.y = Math.PI / 2; sp.position.set(x - cpu.position.x, 12, z - cpu.position.z); cpu.add(sp); };
    for (const z of [-50, -41]) pl('res', U0 * .7, 474, z, false);
    for (const z of [-50, -41]) pl('res', U0 * .8, 490, z, false);
    for (const z of [-54, -45, -36]) pl('cap', U0 * .85, 509, z, false);
    pl('ind', U0 * 1.15, 530, -45, true); pl('ind', U0 * 1.15, 547, -45, true);
    pl('cap', U0 * .7, 566, -49, true); pl('res', U0 * .7, 576, -49, true); }
  const cuG = new THREE.Group(); cuG.position.set(__mCU.x0 + __mCU.w / 2 - cpu.position.x, 12, __mCU.z0 + __mCU.d / 2 - cpu.position.z); cpu.add(cuG); U.cuG = cuG;
  // (2026-11-15) its values in pockets cut into it, the memory cells' boxes the other way round: a tape on each floor
  const cuBox = pocketBox(__mCU.w, 14, __mCU.d, '#eceef1', { r: 6, side: '#cfd4da', floor: '#dde1e6', depth: 5, inset: 2, pockets: __mCUPockets() }); /* (frosted try) */ cuG.add(cuBox);
  U.pk = {};
  for (const q of __mCUPockets()) U.pk[q.key] = q.key === 'op' ? pocketInk(cuBox, q, __mOpDraw, { gap: 0 }) : pocketInk(cuBox, q, tapeDraw, { gap: 3 });
  const irw = rbox(266, __mPH, 62, K.IRW, { r: 5, bevel: .6 }); irw.position.set(148 + 133 + 2 - __mCU.w / 2, 14, 48 + 31 + 2 - __mCU.d / 2); cuG.add(irw);
  U.cutop = ink(__mCU.w - 4, __mCU.d - 4, __mCUDraw, { ppu: 8, lit: false, state: null }); U.cutop.position.y = 14.2; cuG.add(U.cutop);
  // (the panel's print writes no depth: clear over the pockets, it hid the tapes on their floors below it)
  U.cutop.material.depthWrite = false;
  U.ir = []; for (let j = 0; j < 8; j++) { const m = glassify(new THREE.Mesh(__mCell(), mat(K.OFF))); m.position.set(__mIRX(j) - __mCU.x0 - __mCU.w / 2, 14 + __mPH, __mIRZ - __mCU.z0 - __mCU.d / 2); m.visible = false; cuG.add(m); U.ir.push(m); }
  const rgG = new THREE.Group(); rgG.position.set(__mRG.x0 + __mRG.w / 2 - cpu.position.x, 12, __mRG.z0 + __mRG.d / 2 - cpu.position.z); cpu.add(rgG); U.rgG = rgG;
  const rgBox = pocketBox(__mRG.w, 14, __mRG.d, '#eceef1', { r: 6, side: '#cfd4da', floor: '#dde1e6', depth: 5, inset: 2, pockets: __mRGPockets() }); /* (frosted try) */ rgG.add(rgBox);
  for (const q of __mRGPockets()) U.pk[q.key] = pocketInk(rgBox, q, tapeDraw, { gap: 3 });
  U.rtop = ink(__mRG.w - 4, __mRG.d - 4, __mRegDraw, { ppu: 8, lit: false, state: null }); U.rtop.position.y = 14.2; rgG.add(U.rtop); U.rtop.material.depthWrite = false;
  // the wires on the die, gold like the buses: they grow with the diagram
  const onDie = (pts) => pts.map(([x, y, z]) => [x - cpu.position.x, y, z - cpu.position.z]);
  for (const w of [__mWD, __mWD2, __mWA, __mWB, __mWR]) __mStrip(cpu, onDie(w), 3);
  // (comment 659) the opcode lines: gold on the panel, from under the register's first two cells to a stub into each table row
  { const yT = 26.5; __mStrip(cpu, onDie([[__mIRX(.5), yT, -220], [__mIRX(.5), yT, -228], [446, yT, -228], [446, yT, __mOPZ(3)]]), 2.4);
    for (let i = 0; i < 4; i++) __mStrip(cpu, onDie([[446, yT, __mOPZ(i)], [456.5, yT, __mOPZ(i)]]), 2.4); }
  // (comment 250, 2026-11-15) off the registers' edge: down the board beside them, onto their face between R0 and R1, into
  // R1 from above at its right end, clear of R1's wires to and from the ALU (they leave its right end at z 52 and 70)
  // (comments 229, 230) the decoder's register field to R1: a short flex ribbon of three traces, from under the field across
  // the gap (over the data bus) onto the registers, down their right edge and into R1; it lights when R1 is chosen
  // (comment 235) as three gold traces on the board: from under the field to the control unit's front, down its face to
  // the plate, under the data bus through two vias, up the registers' face, along their right margin and into R1
  { const sel = new THREE.Group(); cpu.add(sel); U.selT = []; U.selP = [];
    const yT = 26.4, yP = 12.4, zCU = -69.6, zRG = -40.4;
    for (const o of [-3, 0, 3]) {
      const x = 277 + o, zt = 37 + o, a = onDie([[x, yT, -78], [x, yT, zCU], [x, yP, zCU], [x, yP, -61]]), b = onDie([[x, yP, -49], [x, yP, zt], [260.6, yP, zt], [260.6, yT, zt], [237 + o, yT, zt], [237 + o, yT, 42]]);
      U.selT.push(...__mPath(sel, a, 1.5), ...__mPath(sel, b, 1.5)); U.selP.push(a, b);
      for (const z of [-61, -49]) { const v = cyl(1.9, .5, K.GOLD, 16); v.material = pinMat(); const [vx, , vz] = onDie([[x, 0, z]])[0]; v.position.set(vx, yP - .1, vz); sel.add(v); }
    } }
  // ── the buses on the paper, and the rail along the memory's edge they join ──
  U.buses = new THREE.Group(); g.add(U.buses);
  __mStrip(U.buses, [[__mRX, 1, __mBUSA - 4], [__mCU.x0, 1, __mBUSA - 4]], 3.4); __mStrip(U.buses, [[__mRX, 1, __mBUSA + 4], [__mCU.x0, 1, __mBUSA + 4]], 3.4);
  for (const o of [-8, 0, 8]) __mStrip(U.buses, [[__mRX, 1, __mBUSD + o], [__mCPU.x0 + 2, 1, __mBUSD + o]], 3.4);
  // the rail: one gold trace whose far end follows the list as it grows (its length set in update)
  U.rail = __mStrip(U.buses, [[__mRX, 1, __mZP], [__mRX, 1, __mMEM.z1 - 8]], 4)[0];
  U.busNames = ink(120, 240, __mPaperDraw, { ppu: 8, lit: false, state: 1 }); U.busNames.position.set(-60, .3, -130); U.buses.add(U.busNames);
  // the whole buses lit (the list running on), and the trails that light behind what rides
  U.lit = { a: __mLine(g, [[__mRX, 1.6, __mBUSA], [__mCU.x0, 1.6, __mBUSA]], K.LED, 2.2), d: __mLine(g, [[__mRX, 1.6, __mBUSD], [__mCPU.x0 + 2, 1.6, __mBUSD]], K.LED, 2.2) };
  U.trA = __mPool(g, 6, K.LED, 2.2); U.trD = __mPool(g, 7, K.LED, 2.2);
  U.trX = [__mPool(g, 6, K.LED, 1.9), __mPool(g, 4, K.LED, 1.9), __mPool(g, 6, K.LED, 1.9)];
  U.wR = __mRod(K.GOLD, 2); g.add(U.wR); U.wA = __mRod(P.blue, 2); g.add(U.wA);
  // ── things that travel ──
  // (comment 231) an address the control unit asks for travels as a signal: a small glowing dot, not a card
  // the lit paths light the boards for real (2026-11-14): a pool of warm lamps rides along whatever is lit
  U.lamps = []; for (let i = 0; i < 8; i++) { const l = new THREE.PointLight(K.LED, 0, 95, 2); l.castShadow = false; g.add(l); U.lamps.push(l); }
  U.sig = new THREE.Mesh(__shared('msig', () => new THREE.SphereGeometry(6, 18, 12)), glow(K.LED)); U.sig.userData.flat = true; U.sig.visible = false; g.add(U.sig);
  const tok = new THREE.Group(); g.add(tok); U.tok = tok;
  tok.add(rbox(74, 10, 46, K.CREAM, { r: 7, bevel: 1, side: K.CREAMS }));
  U.tokTop = ink(72, 44, __mTokDraw, { ppu: 10, lit: false, state: null }); U.tokTop.position.y = 10.2; tok.add(U.tokTop);
  // (creator 2026-11-25) the row's eight cells as they ride back to the instruction register
  const tokB = new THREE.Group(); g.add(tokB); U.tokB = tokB; tokB.visible = false;
  tokB.add(rbox(118, 8, 38, K.CREAM, { r: 7, bevel: 1, side: K.CREAMS }));
  U.tokBTop = ink(116, 36, __mTokDraw, { ppu: 10, lit: false, state: null }); U.tokBTop.position.y = 8.2; tokB.add(U.tokBTop);
  U.dots = __mDots(g, 8, 6.5);
  U.dA = __mDots(g, 5.2, 4.2); U.dB = __mDots(g, 5.2, 4.2); U.dR = __mDots(g, 5.2, 4.2);
  g.traverse(o => { if (o.isMesh && !o.userData.flat) { o.castShadow = true; o.receiveShadow = true; } });
  g.userData = U;
  return g;
}
