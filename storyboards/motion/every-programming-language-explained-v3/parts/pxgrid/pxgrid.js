// The display's pixels (chapter 10, scenes 37–38): a square grid of small raised pixels on a dark pane, the like's
// thumb drawn in them (its pixels orange when set, the rest white), 3,000,000 PIXELS × 60 printed beside it. One core's
// way: a single dot paints the pixels one by one in scan order, far behind (paint). The GPU's way: every pixel set in the
// same moment (fill).
// on 0 → 1 the grid comes up; num 0 → 1 the numeral; paint 0 → 1 the dot's progress through the pixels (it covers
// only `reach` of them by 1); fill 0 → 1 every pixel set at once (a quick flash across, then set).
const __pxK = { PANE: '#2a2d32', PANES: '#1d2024', OFF: '#eef0f3', ON: '#ff6a3d', INK: '#26282c', SOFT: '#6b6f74', DOT: '#ff6a3d' };
const __pxN = 24, __pxS = 12;
function __pxC(v) { return Math.max(0, Math.min(1, v)); }
function __pxE(k) { const t = __pxC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
// the thumb (a like icon) as a pixel mask on the grid
function __pxMask(i, j) {
  const x = (i + .5) / __pxN, y = (j + .5) / __pxN;
  const cuff = x > .18 && x < .34 && y > .46 && y < .86;
  const palm = x > .38 && x < .82 && y > .44 && y < .86 && !(x > .74 && y > .44 && y < .5);
  const thumb = x > .44 && x < .62 && y > .14 && y < .46 && (x - .44) > (y - .14) * -.2 && !(x > .56 && y < .22);
  return cuff || palm || thumb;
}
function build(p) {
  const g = new THREE.Group(), U = {}, W = __pxN * __pxS;
  U.pane = rbox(W + 16, 5, W + 16, __pxK.PANE, { r: 6, side: __pxK.PANES }); g.add(U.pane);
  const geo = new THREE.BoxGeometry(__pxS - 2.4, 3, __pxS - 2.4);
  U.px = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .6 }), __pxN * __pxN); U.px.castShadow = false; U.px.receiveShadow = true; g.add(U.px);
  const M = new THREE.Matrix4(); U.mask = [];
  for (let j = 0; j < __pxN; j++) for (let i = 0; i < __pxN; i++) { const k = j * __pxN + i; M.makeTranslation(-W / 2 + (i + .5) * __pxS, 6.5, -W / 2 + (j + .5) * __pxS); U.px.setMatrixAt(k, M); U.mask.push(__pxMask(i, j)); }
  U.px.instanceMatrix.needsUpdate = true; U.col = new THREE.Color(); U.on = new THREE.Color(__pxK.ON); U.off = new THREE.Color(__pxK.OFF);
  for (let k = 0; k < U.mask.length; k++) U.px.setColorAt(k, U.off);
  U.dot = new THREE.Mesh(__shared('pxDot', () => new THREE.SphereGeometry(5, 12, 8)), glow(__pxK.DOT).clone()); U.dot.userData.flat = true; U.dot.visible = false; g.add(U.dot);
  U.num = ink(230, 80, (c, Wd, H) => { txt(c, '3,000,000 PIXELS', Wd / 2, 26, 24, { font: 'cond', weight: 800, col: __pxK.INK, align: 'center', base: 'middle', track: .04 }); txt(c, '× 60 EVERY SECOND', Wd / 2, 58, 17, { font: 'cond', weight: 800, col: __pxK.SOFT, align: 'center', base: 'middle', track: .1 }); }, { ppu: 8, state: 1 });
  U.num.position.set(0, .05, W / 2 + 56); U.num.material.depthWrite = false; U.num.material.transparent = true; g.add(U.num);
  U.pane.castShadow = true; U.pane.receiveShadow = true; U.num.castShadow = false;
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const U = g.userData, on = __pxE(ch.on ?? 1), num = __pxC(ch.num ?? 0), paint = __pxC(ch.paint ?? 0), fill = __pxC(ch.fill ?? 0), reach = Number(p.reach ?? .08);
  g.visible = on > .002; g.scale.set(1, Math.max(.001, on), 1);
  const n = U.mask.length, painted = Math.floor(paint * reach * n);
  for (let k = 0; k < n; k++) {
    const i = k % __pxN, j = Math.floor(k / __pxN), wave = __pxC((fill * 1.4 - (i + j) / (2 * __pxN) * .4) * 3);
    const set = k < painted || wave > .5;
    U.px.setColorAt(k, set && U.mask[k] ? U.on : U.off);
  }
  U.px.instanceColor.needsUpdate = true;
  U.dot.visible = paint > .001 && paint < .999 && fill < .01; if (U.dot.visible) { const W = __pxN * __pxS, k = Math.min(n - 1, painted), i = k % __pxN, j = Math.floor(k / __pxN); U.dot.position.set(-W / 2 + (i + .5) * __pxS, 14, -W / 2 + (j + .5) * __pxS); }
  U.num.material.opacity = num;
}
