// An oven no one has built (the creator's chapter 1 sheet, panel 04): the board's oven as a dashed outline in 3D, its
// box, lid seam, door frame, window, control column, drawer and side vents drawn in slate-blue dashes round a faint pale
// body, and a red ? in its window. params.w (its width, mm; height .86 w, depth .8 w), params.col. Channels: draw (the
// dashes, edge after edge, 0 → 1), q (the ? in the window, 0 → 1). It casts no shadow: it isn't there.
function build(p) {
  const w = Number(p.w) || 380, h = w * .86, d = w * .8, col = DS.color(p.col || '#4c5d84'), r = Math.max(.8, w * .0034), dash = w * .03, gapL = w * .02;
  const segs = [], E = (a, b) => segs.push([a, b]);
  const x0 = -w / 2, x1 = w / 2, y1 = h, z0 = -d / 2, z1 = d / 2;
  const rect = (xa, xb, ya, yb, z) => { E([xa, ya, z], [xb, ya, z]); E([xb, ya, z], [xb, yb, z]); E([xb, yb, z], [xa, yb, z]); E([xa, yb, z], [xa, ya, z]); };
  rect(x0, x1, 0, y1, z1);                                                          // the front
  E([x0, y1, z1], [x0, y1, z0]); E([x1, y1, z1], [x1, y1, z0]); E([x0, y1, z0], [x1, y1, z0]);   // the top
  E([x1, 0, z1], [x1, 0, z0]); E([x1, 0, z0], [x1, y1, z0]); E([x0, 0, z1], [x0, 0, z0]); E([x0, 0, z0], [x0, y1, z0]); E([x0, 0, z0], [x1, 0, z0]);
  E([x0, h * .9, z1], [x1, h * .9, z1]); E([x1, h * .9, z1], [x1, h * .9, z0]); E([x0, h * .9, z1], [x0, h * .9, z0]);   // the lid's seam
  rect(x0 + w * .05, x0 + w * .69, h * .2, h * .82, z1); rect(x0 + w * .11, x0 + w * .63, h * .28, h * .74, z1);   // the door, its window
  E([x0 + w * .11, h * .42, z1 - d * .55], [x0 + w * .63, h * .42, z1 - d * .55]);     // the shelf, seen through the window
  rect(x0 + w * .75, x0 + w * .93, h * .66, h * .77, z1);                              // the display
  const cx = x0 + w * .84, cy = h * .48, rr = w * .055; for (let i = 0; i < 14; i++) { const a0 = i / 14 * 6.283, a1 = (i + 1) / 14 * 6.283; E([cx + Math.cos(a0) * rr, cy + Math.sin(a0) * rr, z1], [cx + Math.cos(a1) * rr, cy + Math.sin(a1) * rr, z1]); }
  rect(x0 + w * .05, x0 + w * .69, h * .05, h * .15, z1);                              // the drawer
  for (let i = 0; i < 4; i++) E([x0, h * (.18 + i * .055), z1 - d * .22], [x0, h * (.18 + i * .055), z1 - d * .5]);   // the vents
  // dashes: thin cylinders along every edge, in drawing order
  const M = [], up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), A = new THREE.Vector3(), Bv = new THREE.Vector3(), D = new THREE.Vector3();
  for (const [a, b] of segs) {
    A.set(...a); Bv.set(...b); const len = A.distanceTo(Bv), n = Math.max(1, Math.round(len / (dash + gapL))), step = len / n, dl = Math.min(step * .62, dash);
    D.subVectors(Bv, A).normalize(); q.setFromUnitVectors(up, D);
    for (let i = 0; i < n; i++) { const c = A.clone().addScaledVector(D, step * i + step * .5); M.push(new THREE.Matrix4().compose(c, q.clone(), new THREE.Vector3(1, dl, 1))); }
  }
  const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(r, r, 1, 6), new THREE.MeshBasicMaterial({ color: col }), M.length);
  M.forEach((m, i) => im.setMatrixAt(i, m)); im.instanceMatrix.needsUpdate = true; im.frustumCulled = false;
  const o = new THREE.Group(), root = DS.named(new THREE.Group(), 'ghost'); o.add(root); root.add(im);
  const pale = new THREE.Mesh(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), new THREE.MeshBasicMaterial({ color: '#f8f4ec', transparent: true, opacity: .55, depthWrite: false })); root.add(pale);
  // the red ? inside the window
  const qm = DS.printFront(w * .26, h * .34, (c, cw, ch) => DS.text(c, '?', cw / 2, ch / 2, ch * .78, { face: 'strong', col: '#d2382a', align: 'center', base: 'middle' }), { ppu: 8, lit: false });
  qm.position.set(x0 + w * .37, h * .31, z1 - d * .12); root.add(qm);
  o.userData.noShadow = true; o.userData.k = { im, n: M.length, pale, qm };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, dr = DS.clamp01(ch.draw ?? 1), qq = DS.clamp01(ch.q ?? 0);
  // (review) the pale body shows once most dashes are down; its opacity is left to the renderer's fade
  k.im.count = Math.round(k.n * dr); k.pale.visible = dr > .55;
  k.qm.visible = qq > .01; k.qm.scale.setScalar(.2 + .8 * DS.ease.out(qq));
}
