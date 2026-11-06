// The rest of a processor's pins wired out, as a real board fans them: from every pin a quad package has (n to a side at
// pitch, their feet reach units from its middle) that no bus takes (hot: [[side, from, to], …], as the qfp has it), a
// thin trace runs straight out, jogs 45 degrees away from the side's middle towards its corner, and runs out
// again. The inner traces turn later than the outer ones, so the jogs stay parallel at the pin pitch and nothing
// crosses; each half of a side splits into a few bundles of its own sizes, jog lengths and reach (seed), so no side
// repeats another. Every bundle ends on a part, never on nothing (the creator, 2026-11-05): a small buffer chip whose
// near pins its traces land on, or a row of series resistors, one on each trace, with a short run on to a via.
function build(p) {
  const g = new THREE.Group(), n = Math.round(Number(p.n) || 28), pitch = Number(p.pitch) || 1.6, R = Number(p.reach) || 27.4, r = rng(Number(p.seed) || 3);
  const hot = (p.hot || []).map(h => [String(h[0]), Number(h[1]), Number(h[2])]), maxEnd = Number(p.reach2) || 26;
  const segs = [], vias = [], chips = [], resistors = [], w = Number(p.width) || .5;
  for (const [side, ang] of [['s', 0], ['e', Math.PI / 2], ['n', Math.PI], ['w', -Math.PI / 2]]) {
    const c = Math.cos(ang), s = Math.sin(ang), at = (x, z) => [x * c + z * s, -x * s + z * c];
    for (const sg of [-1, 1]) {
      // this half's free pins, from the corner in (the outer first)
      const xs = [];
      for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * pitch; if (Math.sign(o) === sg && !hot.some(([sd, a, b]) => sd === side && o >= a - 1e-6 && o <= b + 1e-6)) xs.push(Math.abs(o)); }
      xs.sort((a, b) => b - a);
      const xmax = xs[0] ?? 0;
      // bundles: a few runs of neighbouring pins, each with its own jog and reach, ending together on a part
      let k = 0, jog = 2 + r() * 4;
      while (k < xs.length) {
        const size = Math.min(xs.length - k, 2 + Math.floor(r() * 6)), a0 = .8 + r() * 2.5, endBase = 3 + r() * Math.max(1, maxEnd - 3);
        const aOf = x => a0 + (xmax - x) * .414, run = xs.slice(k, k + size), vEnd = R + Math.max(...run.map(aOf)) + jog + endBase, us = [];
        for (const x of run) {
          const a = aOf(x), u = sg * (x + jog);
          const pts = [[sg * x, R], [sg * x, R + a], [u, R + a + jog], [u, vEnd]].map(([uu, vv]) => at(uu, vv));
          for (let i = 1; i < pts.length; i++) segs.push([...pts[i - 1], ...pts[i]]);
          us.push(u);
        }
        k += size;
        if (size >= 3 && r() < .5) chips.push({ us, vEnd, at, ang, far: 2 + Math.floor(r() * 3) });
        else for (const u of us) {
          resistors.push([...at(u, vEnd + .95), ang]);
          const tail = 1.2 + r() * 2.2, p0 = at(u, vEnd + 1.9), p1 = at(u, vEnd + 1.9 + tail);
          segs.push([...p0, ...p1]); vias.push(p1);
        }
        // the next bundle in may jog no further out than this one reaches, less a pitch, so they never meet
        jog = Math.max(1.4, Math.min(2 + r() * 4, jog - .2));
      }
    }
  }
  const unit = new THREE.BoxGeometry(1, 1, 1), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), sc = new THREE.Vector3();
  const copper = new THREE.InstancedMesh(unit, new THREE.MeshStandardMaterial({ color: new THREE.Color('#7f858d'), metalness: .55, roughness: .4 }), segs.length);
  segs.forEach(([x0, z0, x1, z1], i) => { const len = Math.hypot(x1 - x0, z1 - z0); q.setFromAxisAngle(up, -Math.atan2(z1 - z0, x1 - x0)); copper.setMatrixAt(i, m4.compose(v.set((x0 + x1) / 2, .2, (z0 + z1) / 2), q, sc.set(len + w, .1, w))); });
  copper.instanceMatrix.needsUpdate = true; copper.userData.flat = true; g.add(copper);
  const via = new THREE.InstancedMesh(new THREE.CylinderGeometry(.62, .62, .14, 16), new THREE.MeshStandardMaterial({ color: new THREE.Color('#a3a9b1'), metalness: .72, roughness: .32 }), Math.max(1, vias.length));
  vias.forEach(([x, z], i) => via.setMatrixAt(i, m4.compose(v.set(x, .22, z), q.identity(), sc.set(1, 1, 1))));
  via.count = vias.length; via.instanceMatrix.needsUpdate = true; via.userData.flat = true; g.add(via);
  // the parts the bundles end on: buffer chips (a black body, legs on its near and far sides) and chip resistors
  const box = (col, metal, rough) => new THREE.MeshStandardMaterial({ color: new THREE.Color(col), metalness: metal, roughness: rough });
  const bodies = [], legs = [];
  for (const c of chips) {
    const lo = Math.min(...c.us), hi = Math.max(...c.us), uc = (lo + hi) / 2, bw = hi - lo + 2.4, bd = 3.4, vc = c.vEnd + 1.1 + bd / 2;
    bodies.push([...c.at(uc, vc), bw, 1.1, bd, c.ang]);
    for (const u of c.us) legs.push([...c.at(u, c.vEnd + .55), .5, .3, 1.1, c.ang]);
    const nFar = Math.max(2, Math.round(bw / 1.27) - 1);
    for (let i = 0; i < nFar; i++) legs.push([...c.at(lo - .6 + (i + .5) * (bw - 1.2) / nFar + .6 - .6, c.vEnd + 1.1 + bd + .55), .5, .3, 1.1, c.ang]);
  }
  const placed = (list, material, y) => {
    const im = new THREE.InstancedMesh(unit, material, Math.max(1, list.length));
    list.forEach(([x, z, sx, sy, sz, a], i) => { q.setFromAxisAngle(up, a); im.setMatrixAt(i, m4.compose(v.set(x, y + sy / 2, z), q, sc.set(sx, sy, sz))); });
    im.count = list.length; im.instanceMatrix.needsUpdate = true; im.castShadow = true; g.add(im);
  };
  placed(bodies, box('#16171a', .25, .45), .25);
  placed(legs, box('#8b9098', .85, .3), .2);
  placed(resistors.map(([x, z, a]) => [x, z, .62, .38, 1.1, a]), box('#141518', .2, .5), .22);
  const caps = [];
  for (const [x, z, a] of resistors) for (const e of [-1, 1]) { const ox = Math.sin(a) * .62 * e, oz = Math.cos(a) * .62 * e; caps.push([x + ox, z + oz, .66, .4, .26, a]); }
  placed(caps, box('#b4b9c0', .85, .28), .22);
  return g;
}
function update() {}
