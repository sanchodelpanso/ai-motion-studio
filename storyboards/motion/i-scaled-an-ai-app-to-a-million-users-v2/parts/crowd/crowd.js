// A crowd (the experiment and rate-limit pictures): little ink figures standing and walking on the paper, many of them,
// in an oval (p.rx, p.rz mm) or a loose knot, each one apart; p.kind people (stick figures in dark ink) or bots (chunky
// coral clay robots, an antenna each); p.n about how many. count (0 → 1) how many show, from the middle out; walk
// (loops) they bob and sway in place (a phase: it never carries them off); scatter (0 → 1) they spread out.
function merged(parts) {
  let n = 0; for (const g of parts) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0;
  for (const g of parts) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); return out;
}
const __M = (x, y, z, rx, rz) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, 0, rz || 0)), new THREE.Vector3(1, 1, 1));
function figureGeo(pose) {
  // one person, 16 mm tall, a stick figure as the pictures draw them: a round head, a thin body, thin arms and legs
  // (pose 0 standing, 1 and 2 mid-stride)
  const parts = [], add = (g, m) => { g.applyMatrix4(m); parts.push(g.toNonIndexed()); };
  const sw = [.12, .5, -.5][pose];
  add(new THREE.SphereGeometry(2, 10, 8), __M(0, 14.3, 0));
  add(new THREE.CylinderGeometry(.72, .8, 6.4, 8), __M(0, 9.2, 0));
  for (const s of [-1, 1]) { const g = new THREE.CylinderGeometry(.46, .46, 5.8, 6); g.translate(0, -2.9, 0); add(g, __M(s * .95, 11.9, 0, s * sw, s * .45)); }
  for (const s of [-1, 1]) { const g = new THREE.CylinderGeometry(.52, .48, 6.4, 6); g.translate(0, -3.2, 0); add(g, __M(s * .55, 6.2, 0, -s * sw, s * .26)); }
  return merged(parts);
}
function botGeo(pose) {
  // one bot, 18 mm tall: a chunky little clay robot, a round head with an antenna, a boxy body, stubby arms and legs
  // (pose 0 standing, 1 an arm up, 2 mid-stride)
  const parts = [], add = (g, m) => { g.applyMatrix4(m); parts.push(g.toNonIndexed()); };
  const head = new THREE.SphereGeometry(3.1, 14, 10); head.scale(1, .9, .9); add(head, __M(0, 14.2, 0));
  add(new THREE.CylinderGeometry(.3, .3, 2.6, 5), __M(0, 17.6, 0)); add(new THREE.SphereGeometry(.75, 8, 6), __M(0, 19, 0));
  const body = new THREE.CapsuleGeometry(2.7, 2.2, 4, 10); body.scale(1, 1, .72); add(body, __M(0, 8.4, 0));
  const up = pose === 1 ? [-2.2, .4] : [.25, -.25], sw = pose === 2 ? .45 : 0;
  [-1, 1].forEach((s, i) => { const g = new THREE.CapsuleGeometry(.95, 3.4, 3, 6); g.translate(0, -2.2, 0); add(g, __M(s * 3.3, 10.4, 0, s * sw, s * (pose === 1 && i ? -up[0] : .3))); });
  [-1, 1].forEach((s) => { const g = new THREE.CapsuleGeometry(1.05, 2.6, 3, 6); g.translate(0, -2.4, 0); add(g, __M(s * 1.4, 5.2, 0, -s * sw, s * .06)); });
  return merged(parts);
}
function buildDots(p) {
  const n = Number(p.n) || 160, rx = Number(p.rx) || 120, rz = Number(p.rz) || 90, rnd = rng(Number(p.seed) || 5), r = 6.5 * (Number(p.scale) || 1);
  const base = new THREE.Color(String(p.color || P.coral)), o = new THREE.Group(), cols = [-.1, -.04, .03].map(k => base.clone().offsetHSL(0, 0, k));
  const fig = !!p.figures, groups = cols.map((c, gi) => { const im = new THREE.InstancedMesh(fig ? shared(`fig${1 + gi % 2}p2`, () => figureGeo(1 + gi % 2)) : shared(`dot${r}`, () => new THREE.SphereGeometry(r, 14, 10)), fig ? mat('#4a4b4e', { rough: .85 }) : mat(`#${c.getHexString()}`, { rough: .75, env: .25 }), n); if (fig) im.userData.noInk = true; im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; im.name = 'crowd-dots'; o.add(im); return { im, list: [] }; });
  for (let i = 0; i < n; i++) { const a = rnd() * Math.PI * 2, q = Math.sqrt(rnd()); groups[i % 3].list.push({ x: Math.cos(a) * rx * q, z: Math.sin(a) * rz * q, ph: rnd(), s: .8 + rnd() * .45, lane: rnd() - .5 }); }
  o.userData.k = { dots: groups, to: Array.isArray(p.to) ? p.to.map(Number) : null, bend: Number(p.bend) || 0, fig, fs: Number(p.scale) || 1.6, r, M: new THREE.Matrix4(), Q: new THREE.Quaternion(), V: new THREE.Vector3(), S: new THREE.Vector3(), last: '' };
  return o;
}
function updateDots(o, p, ch) {
  const k = o.userData.k, cnt = clamp01(ch.count ?? 1), st = ch.stream ?? 0, key = `${cnt.toFixed(3)}|${st.toFixed(3)}`;
  if (key === k.last) return; k.last = key;
  for (const g of k.dots) {
    let shown = 0;
    g.list.forEach((d, i) => {
      if (i >= g.list.length * cnt) return;
      let x = d.x, z = d.z, y = k.fig ? 0 : k.r * d.s, sc = k.fig ? d.s * k.fs : d.s, face = 0;
      if (k.to) {
        // from its place in the oval toward the target, each on its own phase, round and round; the funnel narrows as
        // they go (their sideways spread shrinks) and each grows smaller as it goes in
        const u = ((st * .8 + d.ph) % 1 + 1) % 1, e = u * u * (3 - 2 * u), nx = k.to[0] - d.x, nz = k.to[1] - d.z, L = Math.hypot(nx, nz) || 1;
        const side = d.lane * 26 * (1 - e) + k.bend * Math.sin(e * Math.PI); x = d.x + nx * e + (-nz / L) * side; z = d.z + nz * e + (nx / L) * side; y += k.fig ? Math.abs(Math.sin(u * Math.PI * 14)) * 1.2 : Math.sin(u * Math.PI) * 5; sc = (k.fig ? d.s * k.fs : d.s) * (1 - e * .45); face = Math.atan2(nx, nz);
      }
      if (k.fig) k.Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), face); else k.Q.identity(); k.V.set(x, y, z); k.S.setScalar(sc); g.im.setMatrixAt(shown++, k.M.compose(k.V, k.Q, k.S));
    });
    g.im.count = shown; g.im.instanceMatrix.needsUpdate = true; g.im.visible = shown > 0;
  }
}
function build(p) {
  if (p.kind === 'dots') return buildDots(p);
  const bot = p.kind === 'bots', n = Number(p.n) || (bot ? 14 : 900), rx = Number(p.rx) || (bot ? 72 : 380), rz = Number(p.rz) || (bot ? 56 : 260), rnd = rng(Number(p.seed) || 5), sc = (Number(p.scale) || 1) * (bot ? 2 : 1);
  const col = String(p.color || (bot ? P.coral : '#4a4b4e')), m = mat(col, { rough: .85 });
  const o = new THREE.Group(), meshes = [];
  const spots = [];
  // a lattice filling the oval with n spots (each a little jittered), so they stand apart, not in clumps
  const step = Math.sqrt(Math.PI * rx * rz / n / .866);
  for (let row = -Math.ceil(rz / (step * .866)); row <= Math.ceil(rz / (step * .866)); row++) for (let col2 = -Math.ceil(rx / step) - 1; col2 <= Math.ceil(rx / step) + 1; col2++) {
    const x = (col2 + (row & 1 ? .5 : 0)) * step + (rnd() - .5) * step * .5, z = row * step * .866 + (rnd() - .5) * step * .4, r = Math.hypot(x / rx, z / rz);
    if (r <= 1) spots.push({ x, z, r, ry: (rnd() - .5) * 2.4 + Math.PI / 4, s: (.88 + rnd() * .24) * sc, pose: Math.floor(rnd() * 3), ph: rnd() * Math.PI * 2 });
  }
  spots.sort((a, b) => a.r - b.r);
  spots.forEach((s, i) => { s.i = i; });
  for (let pose = 0; pose < 3; pose++) {
    const mine = spots.filter(s => s.pose === pose), im = new THREE.InstancedMesh(shared(`fig${pose}${bot ? 'b2' : 'p2'}`, () => bot ? botGeo(pose) : figureGeo(pose)), m, Math.max(1, mine.length));
    // people are ink, drawn flat; bots are clay, shaded (no ink: at crowd size its lines clog them)
    if (!bot) { im.userData.noInk = true; im.castShadow = true; } else { im.userData.noInk = true; im.castShadow = true; im.receiveShadow = true; }
    im.frustumCulled = false; im.name = `crowd-${pose}`;
    o.add(im); meshes.push({ im, mine });
  }
  o.userData.k = { meshes, n: spots.length, M: new THREE.Matrix4(), Q: new THREE.Quaternion(), V: new THREE.Vector3(), S: new THREE.Vector3(), last: '' };
  return o;
}
function update(o, p, ch) {
  if (p.kind === 'dots') return updateDots(o, p, ch);
  // p.first: that many stand in the middle before the crowd grows (the first users), arriving one after another on
  // few (0 → 1), each growing up from the paper; p.soft (in parts of the radius): the wave's edge, where each figure
  // grows in as count passes it instead of appearing whole
  const first = Math.max(0, Math.round(Number(p.first) || 0)), few = clamp01(ch.few ?? 1), soft = Math.max(0, Number(p.soft) || 0);
  const k = o.userData.k, cnt = clamp01(ch.count ?? 1), walk = ch.walk ?? 0, sc = clamp01(ch.scatter ?? 0), key = `${cnt.toFixed(3)}|${walk.toFixed(3)}|${sc.toFixed(3)}|${few.toFixed(3)}`;
  if (key === k.last) return; k.last = key;
  const back = u => { const v = u - 1; return 1 + 2.2 * v * v * v + 1.2 * v * v; };
  for (const { im, mine } of k.meshes) {
    let shown = 0;
    mine.forEach((s, i) => {
      let g;
      if (soft > 0) g = cnt >= 1 ? 1 : clamp01((cnt * (1 + soft) - s.r) / soft);
      else g = s.r > cnt * 1.0001 && cnt < 1 ? 0 : 1;
      if (s.i < first) g = Math.max(g, clamp01((few - s.i / first * .7) / .3));
      if (g <= 0) return;
      const grow = g >= 1 ? 1 : Math.max(.001, back(g));
      const bob = walk ? Math.abs(Math.sin(walk * Math.PI * 2 + s.ph)) * 1.4 : 0, spread = 1 + sc * .6;
      k.Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), s.ry); const sway = walk ? Math.sin(walk * Math.PI * 2 * .5 + s.ph) * 3 : 0; k.V.set(s.x * spread + Math.sin(s.ry) * sway, bob * grow, s.z * spread + Math.cos(s.ry) * sway); k.S.setScalar(s.s * grow);
      im.setMatrixAt(shown++, k.M.compose(k.V, k.Q, k.S));
    });
    im.count = shown; im.instanceMatrix.needsUpdate = true; im.visible = shown > 0;
  }
}
