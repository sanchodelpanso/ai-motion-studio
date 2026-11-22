// The GPU (2026-11-16 rebuild, chapter 10): a dark package like the closed chips, GPU engraved at its edge, its top a grid
// of tiny identical cores (dark squares) that light in a wave across (wave) or all in the same instant (all).
// params: cols, rows, w, d. channels: on 0 → 1 rises out of the paper; wave 0 → 1 a band of light crosses the cores; all
// 0 → 1 every core lit together; dim 0 → 1 the lights fade back.
const __gbK = { PKG: '#17181b', PKGS: '#0e0f11', CORE: '#2a2d32', LIT: '#ffb380', ENG: '#9aa0a8' };
function __gbC(v) { return Math.max(0, Math.min(1, v)); }
function build(p) {
  const g = new THREE.Group(), U = {}, cols = Number(p.cols) || 24, rows = Number(p.rows) || 14, w = Number(p.w) || 360, d = Number(p.d) || 250, H = 40;
  U.body = new THREE.Group(); g.add(U.body); U.cols = cols; U.rows = rows;
  U.body.add(rbox(w, H, d, __gbK.PKG, { r: 10, side: __gbK.PKGS }));
  const name = ink(w - 20, 40, (c, W, D) => txt(c, 'GPU', 6, D / 2 + 1, 28, { font: 'cond', weight: 800, col: __gbK.ENG, base: 'middle', track: .1 }), { ppu: 6, lit: true, state: 1 });
  name.position.set(0, H + .25, d / 2 - 26); name.material.depthWrite = false; U.body.add(name);
  const gw = w - 40, gd = d - 80, cw = gw / cols, cd = gd / rows, geo = new THREE.BoxGeometry(cw * .72, 2, cd * .72); geo.translate(0, 1, 0);
  U.cores = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: .5 }), cols * rows);
  const m4 = new THREE.Matrix4(); for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { m4.makeTranslation(-gw / 2 + cw * (i + .5), H, -d / 2 + 16 + cd * (j + .5)); U.cores.setMatrixAt(j * cols + i, m4); }
  U.cores.instanceMatrix.needsUpdate = true; U.c0 = new THREE.Color(__gbK.CORE); U.c1 = new THREE.Color(__gbK.LIT); U.t = new THREE.Color();
  for (let k = 0; k < cols * rows; k++) U.cores.setColorAt(k, U.c0); U.cores.instanceColor.needsUpdate = true; U.body.add(U.cores);
  // (comment 544) a working core is the dark cell lit coral from inside: a glowing coral core set into it, grown by how lit it is
  const lg = new THREE.BoxGeometry(cw * .44, .6, cd * .44); lg.translate(0, 2.2, 0);
  U.lit = new THREE.InstancedMesh(lg, glow(P.signal || '#ff6a3d'), cols * rows); U.lit.userData.flat = true; U.lit.castShadow = false; U.litM = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const q = new THREE.Matrix4().makeTranslation(-gw / 2 + cw * (i + .5), H, -d / 2 + 16 + cd * (j + .5)); U.litM.push(q); U.lit.setMatrixAt(j * cols + i, new THREE.Matrix4().makeScale(0, 0, 0)); }
  U.body.add(U.lit);
  U.body.traverse(m => { if (m.isMesh && !m.userData.flat) { m.castShadow = true; m.receiveShadow = true; } });
  g.userData = U; return g;
}
function update(g, p, ch) {
  const U = g.userData, on = __gbC(ch.on ?? 1), wave = __gbC(ch.wave ?? 0), all = __gbC(ch.all ?? 0), dim = __gbC(ch.dim ?? 0);
  const e = on < .5 ? 4 * on * on * on : 1 - Math.pow(-2 * on + 2, 3) / 2; g.visible = on > .002; U.body.position.y = -44 * (1 - e);
  for (let j = 0; j < U.rows; j++) for (let i = 0; i < U.cols; i++) { const u = i / (U.cols - 1), band = wave > 0 && wave < 1 ? Math.max(0, 1 - Math.abs(u - (wave * 1.3 - .15)) / .12) : 0, k = Math.max(band, all) * (1 - dim);
    U.cores.setColorAt(j * U.cols + i, U.c0); const sc = Math.round(k * 12) / 12, M = U.litM[j * U.cols + i].clone().multiply(new THREE.Matrix4().makeScale(sc, 1, sc)); U.lit.setMatrixAt(j * U.cols + i, sc > .01 ? M : new THREE.Matrix4().makeScale(0, 0, 0)); }
  U.cores.instanceColor.needsUpdate = true; U.lit.instanceMatrix.needsUpdate = true;
}
