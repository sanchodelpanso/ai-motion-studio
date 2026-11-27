// Vector Cluster (sheet 02): meanings as pins standing on the paper, a ball on a thin stick each, teal ones gathered
// together and a few coral ones apart; a query, a small teal crystal floating, comes among them and lines run to its nearest
// (p.near of them). query (0 → 1) the crystal comes and lights; links (0 → 1) the lines to its nearest draw out;
// pick (0 → 1) its nearest glow.
function build(p) {
  const o = new THREE.Group(), rnd = rng(Number(p.seed) || 7), pins = [];
  const groups = Array.isArray(p.groups) && p.groups.length ? p.groups : [{ col: P.teal, n: 10, at: [-30, 20], spread: 100, h: [55, 150] }, { col: P.coral, n: 2, at: [95, -75], spread: 16, h: [125, 150] }];
  for (const g of groups) for (let i = 0; i < g.n; i++) {
    const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()) * g.spread, x = g.at[0] + Math.cos(a) * rr, z = g.at[1] + Math.sin(a) * rr * .8, hr = g.h || [55, 150], hgt = hr[0] + rnd() * (hr[1] - hr[0]), br = 15 + rnd() * 6;
    const m = mat(g.col, { own: true }), pin = new THREE.Group(); pin.name = 'cluster-pin';
    pin.add(rod([0, 0, 0], [0, hgt, 0], .8, mat(P.inkSoft)));
    const b = ball(br, m); b.position.y = hgt; pin.add(b);
    pin.position.set(x, 0, z); o.add(pin); pins.push({ pin, m, x, z, y: hgt, base: new THREE.Color(g.col) });
  }
  // the query: a teal crystal on its own stick, near the teal group
  const q = new THREE.Group(); q.name = 'cluster-query'; const qp = Array.isArray(p.query) && p.query.length === 2 ? p.query : [40, -10], qy = 135;
  const qm = mat(P.tealGlow, { own: true }); qm.emissive = new THREE.Color(P.tealGlow); qm.emissiveIntensity = .6;
  const cry = new THREE.Mesh(new THREE.OctahedronGeometry(13, 0), qm); cry.scale.set(.8, 1.4, .8); cry.position.y = qy; q.add(cry);
  const halo = glow(P.tealGlow, 120, .6); halo.position.y = qy; q.add(halo);
  q.position.set(qp[0], 0, qp[1]); o.add(q);
  const near = [...pins].filter(t => t.base.getHexString() === new THREE.Color(P.teal).getHexString()).sort((a, b) => Math.hypot(a.x - qp[0], a.z - qp[1], a.y - qy) - Math.hypot(b.x - qp[0], b.z - qp[1], b.y - qy)).slice(0, Number(p.near) || 4);
  const links = near.map(t => { const g = new LINES.LineSegmentsGeometry(); g.setPositions([0, 0, 0, 1, 1, 1]); const m = new LINES.LineMaterial({ color: P.tealGlow, linewidth: 2, worldUnits: false, transparent: true }); m.userData.px = 2; const l = new LINES.LineSegments2(g, m); l.isLine2 = true; l.userData.noInk = true; l.userData.noAO = true; o.add(l); return { l, t }; });
  o.userData.k = { pins, q, qm, halo, links, near, qp, qy }; return o;
}
function update(o, p, ch) {
  const k = o.userData.k, qv = clamp01(ch.query ?? 1), lk = clamp01(ch.links ?? 1), pk = clamp01(ch.pick ?? 0), e = qv <= 0 ? 0 : 1 - Math.pow(1 - qv, 3);
  k.q.visible = e > .01; k.q.scale.setScalar(Math.max(.001, e)); k.halo.material.opacity = .6 * e;
  k.links.forEach(({ l, t }, i) => {
    const u = clamp01(lk * k.links.length - i), a = [k.qp[0], k.qy, k.qp[1]], b = [t.x, t.y, t.z];
    l.visible = u > .01 && e > .5; l.geometry.setPositions([...a, a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]);
  });
  k.pins.forEach(t => { const on = k.near.includes(t) ? pk : 0; t.m.emissive.set(P.tealGlow); t.m.emissiveIntensity = on * .5; });
}
