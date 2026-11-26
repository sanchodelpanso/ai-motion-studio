// The hand-written pages one like takes (creator's storyboards, 2026-11-15: "your one like takes a few thousand rows"):
// coding sheets like the one being written, landing one on another into a tall untidy pile. n 0 → 1: from nothing to
// 140 sheets (about 4,000 rows at 30 a page), the newest still dropping into place; the top sheet shows its rows filled.
const __pN = 140, __pT = .95, __pW = 250, __pD = 360;
// (comment 270) how high a sheet starts its fall: above the frame's top edge where the pile stands (by-hand 5–8 s), so
// each sheet falls in from outside it, never appearing in mid-air
const __pH = 220;
// only the first sheets fall where they can be seen falling: later they come faster than a frame (n eases in, about 100 a
// second at the end), and a sheet caught at a new height every frame strobes; those land in place, the pile rising
const __pFALL = 4;
function __pTop(c, W, D) {
  // (comment 466) the top sheet's own cream ground, so the sheets under its print never show through it
  c.fillStyle = P.paperHi; c.fillRect(0, 0, W, D);
  // (gate, by-hand 6.4 s) no printed title on the pile's top page: at this distance it was 8 px high, unreadable, and lay over the memory's box
  c.strokeStyle = P.paperEdge; c.lineWidth = .9; c.beginPath(); c.moveTo(10, 33); c.lineTo(W - 10, 33); c.stroke();
  const r = rng(77);
  for (let i = 0; i < 9; i++) {
    const y = 52 + i * 34;
    c.strokeStyle = P.paper; c.lineWidth = .8; c.beginPath(); c.moveTo(10, y + 17); c.lineTo(W - 10, y + 17); c.stroke();
    for (let j = 0; j < 8; j++) {
      const x = 66 + 22 * j; c.strokeStyle = '#9b9384'; c.lineWidth = 1.1; c.beginPath(); c.roundRect(x - 8.5, y - 8.5, 17, 17, 1.5); c.stroke();
      if (r() < .45) { c.fillStyle = 'rgba(44,84,198,.92)'; c.fillRect(x - 7.4, y - 7.4, 14.8, 14.8); }   // (comment 294) blue pencil, as the sheet
    }
  }
}
function build(p) {
  const g = new THREE.Group(), U = {};
  const geo = __shared('pileSheet', () => new THREE.BoxGeometry(__pW, __pT, __pD).translate(0, __pT / 2, 0));
  U.inst = new THREE.InstancedMesh(geo, mat(P.crease).clone(), __pN); U.inst.castShadow = true; U.inst.receiveShadow = false;   // (comment 466) thin stacked sheets shadowing themselves dithered the pile's top brown
  const r = rng(4021), o = new THREE.Object3D(), cols = [P.paperHi, P.paper, P.paper, '#dde0e5'];
  U.pose = [];
  // untidy, but drifting from sheet to sheet rather than at random: the top sheet changes many times a second as the pile
  // grows, and a random offset each time would make its print jitter
  for (let i = 0; i < __pN; i++) { U.pose.push([4 * Math.sin(i * .045 + .4) + (r() - .5) * 1.6, 4 * Math.sin(i * .031 + 2.1) + (r() - .5) * 1.6, .03 * Math.sin(i * .05 + 1) + (r() - .5) * .01]); U.inst.setColorAt(i, new THREE.Color(cols[Math.floor(r() * 4)])); }
  U.o = o; U.inst.count = 0; U.inst.frustumCulled = false; g.add(U.inst);
  U.top = ink(__pW - 2, __pD - 2, __pTop, { ppu: 5, lit: true, state: 1 }); U.top.visible = false; g.add(U.top);
  // (comment 270) the sheet still dropping carries the same written rows, so every sheet lands written and the top is never blank
  U.drop = ink(__pW - 2, __pD - 2, __pTop, { ppu: 5, lit: true, state: 1 }); U.drop.visible = false; g.add(U.drop);
  // (comment 466) the sheet in the air is its own sheet casting no shadow: a sheet's shadow over the pile's top read as a
  // brown block with the top sheet's cells floating in it; it lands on the pile and joins it
  U.dropBox = new THREE.Mesh(geo, mat(P.paperHi)); U.dropBox.castShadow = false; U.dropBox.receiveShadow = false; U.dropBox.visible = false; g.add(U.dropBox); U.drop.traverse(o => { o.castShadow = false; o.receiveShadow = false; }); U.top.traverse(o => { o.castShadow = false; o.receiveShadow = false; });
  U.last = -1;
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const U = g.userData, n = Math.max(0, Math.min(1, ch.n ?? 0)) * __pN, full = Math.floor(n), f = n - full;
  const cnt = Math.min(__pN, full + (f > .001 ? 1 : 0)), key = Math.round(n * 50);
  if (key !== U.last) {
    U.last = key;
    for (let i = 0; i < full; i++) {
      const [dx, dz, a] = U.pose[i];
      U.o.position.set(dx, i * __pT, dz); U.o.rotation.set(0, a, 0); U.o.updateMatrix(); U.inst.setMatrixAt(i, U.o.matrix);
    }
    U.inst.count = full; U.inst.instanceMatrix.needsUpdate = true; if (U.inst.instanceColor) U.inst.instanceColor.needsUpdate = true;
  }
  U.inst.visible = full > 0;
  // the print on whichever sheet lies on top, settled
  const topI = Math.max(0, full - 1);
  U.top.visible = full >= 1;
  if (U.top.visible) { const [dx, dz, a] = U.pose[topI]; U.top.position.set(dx, (topI + 1) * __pT + .3, dz); U.top.rotation.y = a; }
  U.drop.visible = f > .001 && full < __pN;
  const fall = full < __pFALL ? (1 - f * f) * __pH : 0;
  if (U.drop.visible) { const [dx, dz, a] = U.pose[full]; U.drop.position.set(dx, (full + 1) * __pT + .3 + fall, dz); U.drop.rotation.y = a; }
  U.dropBox.visible = U.drop.visible;
  if (U.dropBox.visible) { const [dx, dz, a] = U.pose[full]; U.dropBox.position.set(dx, full * __pT + fall, dz); U.dropBox.rotation.y = a; }
}
