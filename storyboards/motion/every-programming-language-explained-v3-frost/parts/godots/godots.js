// Go at the data centre (chapter 5, scene 23 "a built-in scheduler designed at Google to juggle millions of likes at
// once"): beside the rack, on the paper, Go's scheduler, a small graphite block with Go's logo on its top, and a column of
// four cores (dark squares in gold rims, as the video's chips have them), gold traces from the scheduler to each. Likes
// pour out of the rack's open drawer into the scheduler as tiny orange dots and it hands them out across the four cores,
// more and more at once.
// on 0 → 1 the scheduler, the cores and the traces come up (rising from the paper, the traces drawing out); go 0 → 1 the
// dots: a trickle at first, then a crowd (how many are in flight at once grows with go).
// Node: the scheduler's middle; src: [x, z] where the likes leave the rack, from the node.
const __gdK = { BODY: '#2b2d31', BODYS: '#1b1c1f', CORE: '#1d1f23', RIM: '#c9a24e', LED: '#ff6a3d', INK: '#26282c', SOFT: '#6b6f74' };
const __gdN = 360, __gdCX = 150, __gdCZ = [-66, -22, 22, 66];
function __gdC(v) { return Math.max(0, Math.min(1, v)); }
function __gdE(k) { const t = __gdC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function __gdH(i) { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
function build(p) {
  const g = new THREE.Group(), U = {};
  const src = (Array.isArray(p.src) && p.src.length === 2 ? p.src : [-46, -30]).map(Number);
  // the scheduler
  const sch = new THREE.Group(); g.add(sch); U.sch = sch;
  sch.add(rbox(46, 14, 40, __gdK.BODY, { r: 5, side: __gdK.BODYS }));
  const top = ink(40, 34, (c, W, H) => logo(c, 'go-logo', 3, 6, W - 6, H - 12), { ppu: 10, lit: false, state: 1 }); top.position.y = 14.25; top.material.depthWrite = false; sch.add(top);
  // the cores, and CORES on the paper beyond them
  U.cores = __gdCZ.map(z => { const o = new THREE.Group(); o.position.set(__gdCX, 0, z); o.add(rbox(30, 6, 30, __gdK.RIM, { r: 3, side: '#a2803a' })); const d = rbox(22, 2, 22, __gdK.CORE, { r: 2, side: '#141518' }); d.position.y = 6; o.add(d); g.add(o); return o; });
  U.label = ink(90, 22, (c, W, H) => txt(c, '4 CORES', W / 2, H / 2 + 1, 13, { font: 'cond', weight: 800, col: __gdK.SOFT, align: 'center', base: 'middle', track: .2 }), { ppu: 8, state: 1 });
  U.label.position.set(__gdCX, .05, __gdCZ[3] + 34); U.label.material.depthWrite = false; U.label.material.transparent = true; g.add(U.label);
  // the traces: out of the scheduler's right side, along, then up or down to each core
  U.paths = __gdCZ.map(z => [[23, 1, 0], [__gdCX - 60, 1, 0], [__gdCX - 40, 1, z], [__gdCX - 15, 1, z]]);
  U.inPath = [[src[0], 1, src[1]], [src[0] + 8, 1, 0], [-23, 1, 0]];
  const tm = pinMat();
  U.traces = U.paths.map(P => P.slice(1).map((b, i) => { const a = P[i], L = Math.hypot(b[0] - a[0], b[2] - a[2]); const m = new THREE.Mesh(__shared('gdtr', () => new ADD.RoundedBoxGeometry(1, .6, 2.6, 2, .4)), tm); m.position.set((a[0] + b[0]) / 2, .5, (a[2] + b[2]) / 2); m.rotation.y = -Math.atan2(b[2] - a[2], b[0] - a[0]); m.scale.x = L + 2.6; m.userData.L = L; g.add(m); return m; }));
  // the dots: tiny orange lights, instanced
  const dm = glow(__gdK.LED).clone(); dm.transparent = true; dm.depthWrite = false;
  U.dots = new THREE.InstancedMesh(__shared('gddot', () => new THREE.SphereGeometry(1.7, 8, 6)), dm, __gdN); U.dots.count = 0; U.dots.userData.flat = true; U.dots.castShadow = false; U.dots.frustumCulled = false; g.add(U.dots);
  U.lamp = new THREE.PointLight(__gdK.LED, 0, 120, 2); U.lamp.position.set(60, 18, 0); U.lamp.castShadow = false; g.add(U.lamp);
  g.traverse(o => { if (o.isMesh && !o.userData.flat) { o.castShadow = true; o.receiveShadow = true; } });
  top.castShadow = false; U.label.castShadow = false; U.traces.flat().forEach(m => { m.castShadow = false; });
  g.userData = U;
  return g;
}
function __gdAt(P, u) {
  let L = 0; const seg = []; for (let i = 1; i < P.length; i++) { const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][2] - P[i - 1][2]); seg.push(l); L += l; }
  let d = u * L; for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const f = seg[i] ? Math.min(1, d / seg[i]) : 0, a = P[i], b = P[i + 1]; return [a[0] + (b[0] - a[0]) * f, 3.2, a[2] + (b[2] - a[2]) * f]; } d -= seg[i]; }
  return P[P.length - 1];
}
function update(g, p, ch, x) {
  const U = g.userData, on = __gdE(ch.on ?? 1), go = __gdC(ch.go ?? 0), t = Number(x?.t ?? 0);
  g.visible = on > .002;
  U.sch.position.y = -14 * (1 - on); U.sch.scale.setScalar(Math.max(.001, .4 + .6 * on));
  U.cores.forEach((o, i) => { const k = __gdE((on - .15 * i) / .55); o.position.y = -6 * (1 - k); o.scale.setScalar(Math.max(.001, .4 + .6 * k)); o.visible = k > .002; });
  U.label.material.opacity = __gdC((on - .6) / .4);
  U.traces.forEach(row => row.forEach(m => { m.visible = on > .5; }));
  // the dots in flight: each its own lane and rhythm; how many grows with go (a trickle, then a crowd)
  const n = Math.round(__gdN * Math.pow(go, 1.6)), M = new THREE.Matrix4(), S = new THREE.Vector3(), Q = new THREE.Quaternion();
  let k = 0;
  for (let i = 0; i < n; i++) {
    const sp = .55 + __gdH(i) * .5, ph = __gdH(i + 999), u = (t * sp + ph) % 1, lane = i % 4;
    // the first third of its trip it rides in from the rack; the rest out along its core's trace
    const pos = u < .3 ? __gdAt(U.inPath, u / .3) : __gdAt(U.paths[lane], (u - .3) / .7);
    const s = Math.min(1, u * 12, (1 - u) * 12);
    M.compose(S.set(pos[0], pos[1], pos[2]), Q, new THREE.Vector3(s, s, s)); U.dots.setMatrixAt(k++, M);
  }
  U.dots.count = k; U.dots.instanceMatrix.needsUpdate = true;
  U.dots.material.opacity = Math.min(1, go * 4);
  U.lamp.intensity = (TUNE.lampIm ?? 1300) * .3 * Math.min(1, go * 3);
}
