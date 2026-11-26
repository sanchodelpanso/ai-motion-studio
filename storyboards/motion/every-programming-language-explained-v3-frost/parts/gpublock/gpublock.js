// The GPU (2026-11-16 rebuild, chapter 10; creator 2026-11-19 "make gpu component more recognizable like people used to
// see it"): a graphics card as people know it, seen from above. A charcoal board with gold contact fingers along its near
// edge, a steel bracket at its left end, a dark cooler shroud with two round fans; between the fans a window on the chip,
// its top a grid of tiny identical cores (dark squares) that light in a wave across (wave) or all in the same instant
// (all), the fans spinning while they work. GPU printed on the shroud.
// params: cols, rows (the cores), w, d (the card). channels: on 0 → 1 rises out of the paper; wave 0 → 1 a band of light
// crosses the cores; all 0 → 1 every core lit together; dim 0 → 1 the lights fade back.
const __gbK = { PCB: '#e9ecef', PCBS: '#cfd4da', SHR: '#dfe2e6', CORE: '#e2e5e9', LIT: '#ffc9a3', /* (frosted) pale cells that light warm */ ENG: '#6b727b', FAN: '#8a9098', WELL: 'rgba(226,229,233,.22)', HUB: '#dfe3e8', /* (frosted) open fan wells: the glass and what is under it show round the blades */ GOLD: P.pad, STEEL: P.alu || '#c3c7cc' };
function __gbC(v) { return Math.max(0, Math.min(1, v)); }
function build(p) {
  const g = new THREE.Group(), U = {}, cols = Number(p.cols) || 18, rows = Number(p.rows) || 14, w = Number(p.w) || 540, d = Number(p.d) || 210;
  U.body = new THREE.Group(); g.add(U.body); U.cols = cols; U.rows = rows;
  // the board, a little longer and deeper than the shroud, its gold fingers along the near edge
  const pcb = rbox(w, 5, d + 18, __gbK.PCB, { r: 4, side: __gbK.PCBS }); pcb.position.z = 6; U.body.add(pcb);
  const fingers = ink(w * .46, 12, (c, W, H) => { const n = 26, pw = W / n; c.fillStyle = __gbK.GOLD; for (let i = 0; i < n; i++) { if (i === 8) continue; c.fillRect(i * pw + pw * .18, 1, pw * .64, H - 2); } }, { ppu: 8, lit: true, state: 1 });
  fingers.position.set(w * .12, 5.2, d / 2 + 8); fingers.material.depthWrite = false; U.body.add(fingers);
  // the steel bracket at the left end, standing up, its vent slots
  const br = rbox(8, 46, d + 22, __gbK.STEEL, { r: 2, side: P.aluDark || '#9aa0a6' }); br.position.set(-w / 2 - 2, 0, 4); U.body.add(br);
  const slots = ink(d - 10, 30, (c, W, H) => { c.fillStyle = 'rgba(38,40,44,.55)'; for (let i = 0; i < 7; i++) rr(c, 8 + i * (W - 16) / 7, 6, (W - 16) / 7 - 8, H - 12, 3), c.fill(); }, { ppu: 6, lit: true, state: 1 });
  slots.rotation.order = 'ZYX'; slots.rotation.set(0, Math.PI / 2, Math.PI / 2); slots.position.set(-w / 2 - 6.4, 24, 4); slots.material.depthWrite = false; U.body.add(slots);
  // the cooler shroud
  // (frosted, the creator's comments 1105, 1106: "gpu cover glass like ... add internal components to mimic this visuals of muted
  // like glass", "make it closer to such grid with lights") the shroud is frosted glass over the card's insides (memory chips round
  // the chip, power blocks, orange traces with warm lights), open over the chip; the chip a grid of pale cells that light warm
  const H = 34, ww = Math.min(200, w * .36), wd = d - 46, sw = w - 10;
  const sh = pocketBox(sw, H - 5, d, '#ffffff', { r: 14, bevel: 1, depth: H + 4, inset: 0, pockets: [{ x: (sw - ww) / 2, y: (d - wd) / 2, w: ww, h: wd, r: 6 }] });
  { const gm = frostGlass({ trans: .9, rough: .44, thick: 6 }); sh.children[0].material = [gm, gm]; sh.children.slice(1).forEach(f => { f.visible = false; }); }
  sh.position.set(2, 5, 0); U.body.add(sh);
  { const inn = innards(sw - 26, d - 22, { seed: 19, die: [ww - 6, wd - 6], dieH: 2, blocks: 16, traces: 20, unit: Math.min(sw, d) * .1, h: 2 }); inn.position.set(2, 5.2, 0); U.body.add(inn); }
  const top = 5 + H - 5 + .2;
  // the window on the chip, between the fans: a light frame the cells stand in
  const win = rbox(ww, 2, wd, '#d9dde2', { r: 6, side: '#c9ced5' }); win.position.set(2, top - 1.6, 0); U.body.add(win);
  const gw = ww - 22, gd = wd - 22, cw = gw / cols, cd = gd / rows, geo = new THREE.BoxGeometry(cw * .72, 2, cd * .72); geo.translate(0, 1, 0);
  U.cores = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: .5 }), cols * rows);
  const m4 = new THREE.Matrix4(), at = (i, j) => [2 - gw / 2 + cw * (i + .5), top, -gd / 2 + cd * (j + .5)];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const q = at(i, j); m4.makeTranslation(q[0], q[1], q[2]); U.cores.setMatrixAt(j * cols + i, m4); }
  U.cores.instanceMatrix.needsUpdate = true; U.c0 = new THREE.Color(__gbK.CORE);
  for (let k = 0; k < cols * rows; k++) U.cores.setColorAt(k, U.c0); U.cores.instanceColor.needsUpdate = true; U.body.add(U.cores);
  // (comment 544) a working core is the dark cell lit coral from inside: a glowing coral core set into it, grown by how lit it is
  const lg = new THREE.BoxGeometry(cw * .5, .6, cd * .5); lg.translate(0, 2.2, 0);
  U.lit = new THREE.InstancedMesh(lg, new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff9f62'), fog: false }), cols * rows); U.cLit = new THREE.Color(__gbK.LIT), U.cTmp = new THREE.Color(); U.lit.userData.flat = true; U.lit.castShadow = false; U.litM = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const q = at(i, j); U.litM.push(new THREE.Matrix4().makeTranslation(q[0], q[1], q[2])); U.lit.setMatrixAt(j * cols + i, new THREE.Matrix4().makeScale(0, 0, 0)); }
  U.body.add(U.lit);
  // two fans: a dark round well with a thin ring, the blades a flat print that spins
  const R = Math.min(wd / 2 + 8, (w - ww) / 4 - 10), fx = ww / 2 + 14 + R;
  U.fans = [];
  [-fx, fx].forEach(x => {
    const well = ink(R * 2 + 6, R * 2 + 6, (c, W, D) => { const cx = W / 2, cy = D / 2; c.fillStyle = __gbK.WELL; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.fill(); c.strokeStyle = __gbK.FAN; c.lineWidth = 1.6; c.beginPath(); c.arc(cx, cy, R - 1, 0, 7); c.stroke(); }, { ppu: 6, lit: true, state: 1 });
    well.position.set(2 + x, top, 0); well.material.depthWrite = false; U.body.add(well);
    const blades = ink(R * 2, R * 2, (c, W, D) => { const cx = W / 2, cy = D / 2; c.fillStyle = __gbK.FAN;
      for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; c.save(); c.translate(cx, cy); c.rotate(a); c.beginPath(); c.moveTo(R * .24, -3); c.quadraticCurveTo(R * .62, -R * .30, R * .9, -R * .12); c.lineTo(R * .9, R * .06); c.quadraticCurveTo(R * .6, -R * .08, R * .24, 5); c.closePath(); c.fill(); c.restore(); }
      c.fillStyle = __gbK.HUB; c.beginPath(); c.arc(cx, cy, R * .22, 0, 7); c.fill(); c.strokeStyle = __gbK.FAN; c.lineWidth = 1.2; c.beginPath(); c.arc(cx, cy, R * .22, 0, 7); c.stroke(); }, { ppu: 6, lit: true, state: 1 });
    blades.position.set(2 + x, top + .3, 0); blades.material.depthWrite = false; U.body.add(blades); U.fans.push(blades);
  });
  // GPU printed on the shroud, at its near edge by the bracket
  const name = ink(120, 30, (c, W, D) => txt(c, 'GPU', 4, D / 2 + 1, 24, { font: 'cond', weight: 800, col: __gbK.ENG, base: 'middle', track: .12 }), { ppu: 6, lit: true, state: 1 });
  name.position.set(-w / 2 + 70, top, d / 2 - 16); name.material.depthWrite = false; U.body.add(name);
  U.body.traverse(m => { if (m.isMesh && !m.userData.flat) { m.castShadow = true; m.receiveShadow = true; } });
  [fingers, slots, name, ...U.fans].forEach(m => { m.castShadow = false; });
  U.spin = 0; U.lastT = null;
  g.userData = U; return g;
}
function update(g, p, ch, x) {
  const U = g.userData, on = __gbC(ch.on ?? 1), wave = __gbC(ch.wave ?? 0), all = __gbC(ch.all ?? 0), dim = __gbC(ch.dim ?? 0), t = Number(x?.t ?? 0);
  const e = on < .5 ? 4 * on * on * on : 1 - Math.pow(-2 * on + 2, 3) / 2; g.visible = on > .002; U.body.position.y = -44 * (1 - e);
  for (let j = 0; j < U.rows; j++) for (let i = 0; i < U.cols; i++) { const u = i / (U.cols - 1), band = wave > 0 && wave < 1 ? Math.max(0, 1 - Math.abs(u - (wave * 1.3 - .15)) / .12) : 0, k = Math.max(band, all) * (1 - dim);
    const sc = Math.round(k * 12) / 12, M = U.litM[j * U.cols + i].clone().multiply(new THREE.Matrix4().makeScale(sc, 1, sc)); U.lit.setMatrixAt(j * U.cols + i, sc > .01 ? M : new THREE.Matrix4().makeScale(0, 0, 0));
    U.cores.setColorAt(j * U.cols + i, U.cTmp.copy(U.c0).lerp(U.cLit, sc)); }
  U.lit.instanceMatrix.needsUpdate = true; U.cores.instanceColor.needsUpdate = true;
  // the fans turn slowly while the card is idle and fast while its cores work (a pure function of time: no stored state)
  const work = Math.max(wave > 0 && wave < 1 ? 1 : 0, all) * (1 - dim), a = t * (1.2 + 9 * work);
  U.fans.forEach((f, i) => { f.rotation.y = (i ? -a : a); });
}
