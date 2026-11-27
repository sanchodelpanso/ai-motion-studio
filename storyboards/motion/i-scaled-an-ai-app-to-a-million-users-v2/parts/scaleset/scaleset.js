// Horizontal Scale (sheet 02): rounded porcelain cubes in a row that runs level across an isometric picture (along
// x and back along z alike), each with a gear on its front face (+z) and its number on its right face (+x) (1 … p.n). count (0 → n) brings them in one by one (each pops up out of the paper); busy (0 → 1) turns their gears'
// light teal (all of them at work).
function build(p) {
  const n = Number(p.n) || 4, s = Number(p.size) || 62, gap = 3, o = new THREE.Group(), units = [];
  for (let i = 0; i < n; i++) {
    const u = new THREE.Group(); u.name = `scale-${i + 1}`;
    const m = mat(P.clay, { own: true }); u.add(slab(s, s, s, m, { r: s * .15, b: s * .14, bb: s * .08 }));
    // a gear on its front face (+z), its number on its right face (+x)
    const gear = decalFront(s * .62, s * .62, (c, W, H) => icon(c, 'gear', W * .06, H * .06, W * .88, { col: '#5d574d', fill: '#d3cbbb', w: 1.3 }), { y: s * .19, z: s / 2 + .05 }); u.add(gear);
    const num = decalFront(s * .62, s * .62, (c, W, H) => { writeOutline(c, String(i + 1), W / 2, H / 2, H * .62, { align: 'center', col: '#4a443b', lw: 2.2, face: 'strong' }); write(c, String(i + 1), W / 2, H / 2, H * .62, { align: 'center', col: '#a39b8b', face: 'strong' }); }, { y: s * .19, z: 0 }); num.rotation.y = Math.PI / 2; num.position.x = s / 2 + .05; u.add(num);
    const along = (i - (n - 1) / 2) * (s * Math.SQRT2 + gap) / Math.SQRT2; u.position.set(along, 0, -along); o.add(u); units.push({ u, m });
  }
  o.userData.k = { units, n }; return o;
}
function update(o, p, ch) {
  const k = o.userData.k, cnt = ch.count ?? k.n, busy = clamp01(ch.busy ?? 0);
  k.units.forEach((q, i) => {
    const t = clamp01(cnt - i);
    const s = t <= 0 ? .001 : Math.min(1.08, (1 - Math.pow(1 - t, 3)) * (1 + Math.sin(t * Math.PI) * .12));
    q.u.scale.set(s, s, s); q.u.visible = t > .01;
    q.m.emissive.set(P.tealGlow); q.m.emissiveIntensity = busy * .12;
  });
}
