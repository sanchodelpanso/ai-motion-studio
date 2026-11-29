// API Server (sheet 01; the creator's reference, comments 18, 44, 66, 68): a soft porcelain pillow block, wider than deep,
// rounded in plan with sharp top and bottom edges (no vertical corner line), three extruded meshing cogs on its top.
// p.w, p.h, p.d its size; p.text words printed along its front face (+z). busy turns the cogs, glow warms it, hot coral.
function cogPts(n, m) {
  const rp = n * m * .5, r0 = rp - m * .52, r1 = rp + m * .44, hp = Math.PI / n, pts = [];
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2;
    for (const [r, q] of [[r0, a - hp * .46], [r1, a - hp * .27], [r1, a], [r1, a + hp * .27], [r0, a + hp * .46], [r0, a + hp * .78], [r0, a + hp * 1.22]]) {
      pts.push([Math.cos(q) * r, Math.sin(q) * r]);
    }
  }
  return pts;
}
function build(p) {
  const w = Number(p.w) || 240, h = Number(p.h) || 80, d = Number(p.d) || 150;
  const o = new THREE.Group(), body = named(slab(w, h, d, mat(P.clay, { own: true }), { r: Math.min(w, d) * .14, b: .8, bb: .4, edges: 'top' }), 'server-body');
  o.add(body);
  const gearCol = new THREE.Color(P.clayDeep), gm = mat(P.clayDeep, { own: true }), hm = mat(P.clayDark), cogs = [];
  const m = Math.min(w, d) * .036, n0 = 12, rp0 = n0 * m * .5, x0 = -m * 5, z0 = -m * .4;
  const specs = [
    { n: n0, x: x0, z: z0, sp: 1, ph: 0 },
    ...[ [9, -.45], [8, .58] ].map(([nb, ang]) => {
      const dist = (n0 + nb) * m * .5;
      return { n: nb, x: x0 + Math.cos(ang) * dist, z: z0 + Math.sin(ang) * dist, sp: -n0 / nb, ph: (Math.PI - n0 * ang) / nb - ang - Math.PI };
    })
  ];
  specs.forEach((s, i) => {
    const g = __mesh(sweepGeo(cogPts(s.n, m), __profile(6, .7, .35), { edges: 'top' }), gm);
    const hub = disc(s.n * m * .17, 1.6, hm, { b: .3, bb: .3, seg: 32, edges: 'top' }); hub.position.y = 5.2;
    const holder = new THREE.Group(); holder.position.set(s.x, h, s.z); holder.add(g, hub); holder.name = `server-cog-${i + 1}`;
    o.add(holder); cogs.push({ holder, sp: s.sp, ph: s.ph });
  });
  const gear = cogs[0].holder;
  if (p.text) { const s = String(p.text), lab = decalFront(w * .8, h * .5, (c, W, H) => write(c, s, W / 2, H / 2, Math.min(H * .5, W * .9 / Math.max(1, s.length) / .62), { align: 'center', col: P.ink, face: 'label' }), { y: h * .2, z: d / 2 + .05, lit: false }); lab.name = 'server-text'; o.add(lab); }
  o.userData.k = { body: body.material, gear, cogs, gm, base: new THREE.Color(P.clay), gbase: gearCol };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, busy = ch.busy ?? 0, hot = clamp01(ch.hot ?? 0), dim = clamp01(ch.dim ?? 0), gl = clamp01(ch.glow ?? 0);
  k.cogs.forEach(c => { c.holder.rotation.y = c.ph + busy * Math.PI * 2 * c.sp; });
  k.body.color.copy(k.base).lerp(new THREE.Color(P.coralSoft), hot * .8).lerp(new THREE.Color(P.clayDark), dim * .6);
  k.gm.color.copy(k.gbase).lerp(new THREE.Color(P.coralDeep), hot);
  k.body.emissive.set(hot > gl ? P.coral : '#fff1d6'); k.body.emissiveIntensity = Math.max(gl * .22, hot * .18);
}
