// The phone's touch layer as a detail view (chapter 3, scene 11 "the part … that physically sensed your thumb on the glass"):
// drawn out of the phone's display along thin projection lines and laid on the paper enlarged: a dark plate with the
// sensor's grid of fine rows and columns. The tap: rings spread from the touch point, the one row and the one column under
// it light (the like's coral), and the chip's reading appears at their ends: the column's number at its top, the row's at
// its left.
// params: from (the four corners of the phone's screen, [[x, y, z], …] from the node, for the projection lines), col,
// row (where the thumb lands, 0 → 1 across and down), cx, cy (the numbers read, "212", "640").
// on 0 → 1 the projection lines draw and the plate comes up; tap 0 → 1 the rings spread, the row and column light; nums
// 0 → 1 the numbers appear.
const __tgK = { PLATE: '#1d2229', PLATES: '#12161b', LINE: '#5f7182', LIT: '#ff6a3d', INK: '#26282c', NUM: '#ff6a3d' };
const __tgW = 200, __tgD = 320, __tgN = [12, 20];
function __tgC(v) { return Math.max(0, Math.min(1, v)); }
function __tgE(k) { const t = __tgC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function __tgDraw(p) {
  const fc = Number(p.col ?? .2), fr = Number(p.row ?? .62);
  return (c, W, H, s) => { s = s || {};
    const nx = __tgN[0], nz = __tgN[1], m = 12, gx = (i) => m + (W - 2 * m) * i / (nx - 1), gz = (j) => m + (H - 2 * m) * j / (nz - 1);
    const ci = Math.round(fc * (nx - 1)), rj = Math.round(fr * (nz - 1)), k = s.tap || 0;
    c.lineWidth = 1.3;
    for (let i = 0; i < nx; i++) { c.strokeStyle = i === ci && k > .3 ? __tgK.LIT : __tgK.LINE; c.globalAlpha = i === ci && k > .3 ? Math.min(1, (k - .3) * 3) : .9; c.beginPath(); c.moveTo(gx(i), m - 4); c.lineTo(gx(i), H - m + 4); c.stroke(); }
    for (let j = 0; j < nz; j++) { c.strokeStyle = j === rj && k > .3 ? __tgK.LIT : __tgK.LINE; c.globalAlpha = j === rj && k > .3 ? Math.min(1, (k - .3) * 3) : .9; c.beginPath(); c.moveTo(m - 4, gz(j)); c.lineTo(W - m + 4, gz(j)); c.stroke(); }
    c.globalAlpha = 1;
    if (k > .01) { const x = gx(ci), y = gz(rj); for (let r = 0; r < 2; r++) { const q = __tgC(k * 1.4 - r * .25); if (q <= 0 || q >= 1) continue; c.strokeStyle = __tgK.LIT; c.globalAlpha = 1 - q; c.lineWidth = 2.4; c.beginPath(); c.arc(x, y, 6 + q * 46, 0, 7); c.stroke(); } c.globalAlpha = 1;
      if (k > .3) { c.fillStyle = __tgK.LIT; c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); } }
  };
}
function __tgSeg(m, a, b) { const L = a.distanceTo(b); m.position.copy(a); m.scale.set(1, Math.max(1e-4, L), 1); if (L > 1e-6) m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); }
function build(p) {
  const g = new THREE.Group(), U = {};
  U.plate = new THREE.Group(); g.add(U.plate);
  U.plate.add(rbox(__tgW + 16, 4, __tgD + 16, __tgK.PLATE, { r: 8, side: __tgK.PLATES }));
  U.print = ink(__tgW, __tgD, __tgDraw(p), { ppu: 6, lit: false, state: {} }); U.print.position.y = 4.2; U.print.material.depthWrite = false; U.plate.add(U.print);
  // the chip's reading: the column's number above its top end, the row's left of its left end (on the paper)
  const fc = Number(p.col ?? .2), fr = Number(p.row ?? .62), m = 12;
  const lab = (t) => { const o = ink(90, 30, (c, W, H) => txt(c, String(t), W / 2, H / 2 + 1, 22, { font: 'mono', weight: 700, col: __tgK.NUM, align: 'center', base: 'middle' }), { ppu: 8, state: 1 }); o.material.depthWrite = false; o.material.transparent = true; g.add(o); return o; };
  U.nx = lab(p.cx ?? '212'); U.nx.position.set(-__tgW / 2 + m + (__tgW - 2 * m) * Math.round(fc * (__tgN[0] - 1)) / (__tgN[0] - 1), .05, -__tgD / 2 - 30);
  U.nz = lab(p.cy ?? '640'); U.nz.position.set(-__tgW / 2 - 56, .05, -__tgD / 2 + m + (__tgD - 2 * m) * Math.round(fr * (__tgN[1] - 1)) / (__tgN[1] - 1));
  // projection lines from the phone's screen corners to the plate's corners
  const from = (Array.isArray(p.from) ? p.from : []).map(q => new THREE.Vector3(...q.map(Number)));
  const to = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => new THREE.Vector3(sx * (__tgW / 2 + 8), 4, sz * (__tgD / 2 + 8)));
  U.proj = from.slice(0, 4).map((f, i) => { const m2 = new THREE.Mesh(__shared('tgProj', () => new THREE.CylinderGeometry(.55, .55, 1, 6).translate(0, .5, 0)), mat('#8a8578')); m2.userData.a = f; m2.userData.b = to[i]; m2.castShadow = false; g.add(m2); return m2; });
  U.plate.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); U.print.castShadow = false;
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const U = g.userData, on = __tgC(ch.on ?? 1), tap = __tgC(ch.tap ?? 0), nums = __tgC(ch.nums ?? 0);
  g.visible = on > .002;
  const lk = __tgE(on / .6), pk = __tgE((on - .4) / .6);
  U.proj.forEach(m => { const a = m.userData.a, b = a.clone().lerp(m.userData.b, lk); __tgSeg(m, a, b); m.visible = lk > .01; });
  U.plate.visible = pk > .002; U.plate.scale.setScalar(Math.max(.001, .3 + .7 * pk));
  reink(U.print, { tap: Math.round(tap * 30) / 30 });
  U.nx.material.opacity = nums; U.nz.material.opacity = nums;
}
