// A crowd (the experiment and rate-limit pictures): little ink figures standing and walking on the paper, many of them,
// in an oval (p.rx, p.rz mm) or a loose knot; p.kind people (dark ink) or bots (coral, an antenna on each); p.n how
// many at most. count (0 → 1) how many show, from the middle out; walk (loops) they bob along; scatter (0 → 1) they
// spread out.
function figureGeo(pose, bot) {
  // one figure, 16 mm tall, as one geometry: head, body, arms and legs (pose 0 standing, 1 and 2 walking)
  const parts = [], add = (g, m) => { g.applyMatrix4(m); parts.push(g.toNonIndexed()); };
  const M = (x, y, z, rx, rz) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, 0, rz || 0)), new THREE.Vector3(1, 1, 1));
  const sw = [0, .45, -.45][pose];
  add(new THREE.SphereGeometry(2.3, 10, 8), M(0, 14.2, 0));
  add(new THREE.CylinderGeometry(1.25, 1.4, 6.6, 8), M(0, 9.2, 0));
  for (const s of [-1, 1]) { const g = new THREE.CylinderGeometry(.62, .62, 6.4, 6); g.translate(0, -3.2, 0); add(g, M(s * 1.6, 12, 0, s * sw, s * .22)); }
  for (const s of [-1, 1]) { const g = new THREE.CylinderGeometry(.75, .7, 6.4, 6); g.translate(0, -3.2, 0); add(g, M(s * .7, 6.2, 0, -s * sw, s * .08)); }
  if (bot) { const g = new THREE.CylinderGeometry(.35, .35, 3, 5); add(g, M(0, 17.6, 0)); add(new THREE.SphereGeometry(.9, 8, 6), M(0, 19.3, 0)); }
  let n = 0; for (const g of parts) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0;
  for (const g of parts) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); return out;
}
function build(p) {
  const bot = p.kind === 'bots', n = Number(p.n) || (bot ? 14 : 900), rx = Number(p.rx) || (bot ? 70 : 380), rz = Number(p.rz) || (bot ? 55 : 260), rnd = rng(Number(p.seed) || 5), sc = (Number(p.scale) || 1) * (bot ? 1.7 : 1);
  const col = String(p.color || (bot ? P.coral : '#3a352e')), m = mat(col, { rough: .95 });
  const o = new THREE.Group(), meshes = [];
  const spots = [];
  for (let i = 0; i < n; i++) { const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()); spots.push({ x: Math.cos(a) * r * rx, z: Math.sin(a) * r * rz, r, ry: rnd() * Math.PI * 2, s: (.85 + rnd() * .3) * sc, pose: Math.floor(rnd() * 3), ph: rnd() * Math.PI * 2 }); }
  spots.sort((a, b) => a.r - b.r);
  for (let pose = 0; pose < 3; pose++) {
    const mine = spots.filter(s => s.pose === pose), im = new THREE.InstancedMesh(shared(`fig${pose}${bot ? 'b' : ''}`, () => figureGeo(pose, bot)), m, Math.max(1, mine.length));
    im.userData.flat = true; im.userData.noInk = true; im.castShadow = false; im.frustumCulled = false; im.name = `crowd-${pose}`;
    o.add(im); meshes.push({ im, mine });
  }
  o.userData.k = { meshes, n, M: new THREE.Matrix4(), Q: new THREE.Quaternion(), V: new THREE.Vector3(), S: new THREE.Vector3(), last: '' };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, cnt = clamp01(ch.count ?? 1), walk = ch.walk ?? 0, sc = clamp01(ch.scatter ?? 0), key = `${cnt.toFixed(3)}|${walk.toFixed(3)}|${sc.toFixed(3)}`;
  if (key === k.last) return; k.last = key;
  for (const { im, mine } of k.meshes) {
    let shown = 0;
    mine.forEach((s, i) => {
      const rank = s.r; if (rank > cnt * 1.0001 && cnt < 1) { return; }
      const bob = walk ? Math.abs(Math.sin(walk * Math.PI * 2 + s.ph)) * 1.4 : 0, spread = 1 + sc * .6;
      k.Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), s.ry); k.V.set(s.x * spread + (walk ? Math.sin(s.ry) * walk * 6 : 0), bob, s.z * spread + (walk ? Math.cos(s.ry) * walk * 6 : 0)); k.S.setScalar(s.s);
      im.setMatrixAt(shown++, k.M.compose(k.V, k.Q, k.S));
    });
    im.count = shown; im.instanceMatrix.needsUpdate = true; im.visible = shown > 0;
  }
}
