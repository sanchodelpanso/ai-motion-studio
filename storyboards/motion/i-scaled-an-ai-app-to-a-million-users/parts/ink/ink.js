// A marker arrow drawn by hand on the ground (the Vox references' arrows from a document to its label): a curve through
// params.pts ([[x, z], …] mm from the node, on the floor; at.rx = π/2 puts it on a wall), a little unsteady, an open
// head at its end. params.w (the stroke, mm), params.col, params.head (0: no head), params.y (mm above the ground: over
// a clipping, its lift and thickness). Channel draw: 0 → 1. The stroke is its own flat mesh (a print's clear quad
// stood off the wall and the contact shading drew its outline).
function build(p) {
  const P = (p.pts && p.pts.length > 1 ? p.pts : [[0, 0], [100, 0]]).map(q => [Number(q[0]), Number(q[1])]), sw = Number(p.w) || 2.4, hd = p.head === 0 ? 0 : Math.max(14, sw * 6), y = Number(p.y) || .3, dash = Array.isArray(p.dash) && p.dash.length === 2 ? p.dash.map(Number) : null;
  // the curve as a fine polyline (Catmull-Rom through the points), with a hand's small wander
  const pts = [], r = DS.rng(DS.seed(JSON.stringify(P)) * 1000);
  for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c2 = P[i + 1], d = P[Math.min(P.length - 1, i + 2)];
    for (let k = 0; k < 24; k++) { const t = k / 24, t2 = t * t, t3 = t2 * t; pts.push([.5 * (2 * b[0] + (c2[0] - a[0]) * t + (2 * a[0] - 5 * b[0] + 4 * c2[0] - d[0]) * t2 + (3 * b[0] - a[0] - 3 * c2[0] + d[0]) * t3), .5 * (2 * b[1] + (c2[1] - a[1]) * t + (2 * a[1] - 5 * b[1] + 4 * c2[1] - d[1]) * t2 + (3 * b[1] - a[1] - 3 * c2[1] + d[1]) * t3)]); } }
  pts.push(P[P.length - 1]);
  const ph = r() * 6, wob = pts.map((q, i) => { const e = Math.sin(Math.PI * i / (pts.length - 1)); return [q[0] + Math.sin(i * .21 + ph) * sw * .22 * e, q[1] + Math.cos(i * .17 + ph) * sw * .22 * e]; });
  // (2026-11-20, the creator: "arrows less black, so it looks less digital, and remove the stairs-like effect") a soft
  // graphite, a little see-through, and the ribbon feathered: it is built FE times its stroke's width with an alpha
  // that is full over the stroke and fades to nothing at its edges (a 1-D texture across it), so the texture's
  // filtering smooths its edge where a bare triangle edge stepped
  const FE = 2.2, col = p.col && p.col !== 'ink' ? DS.color(p.col) : new THREE.Color('#3b3733');
  const mat = new THREE.MeshStandardMaterial({ color: col, roughness: .95, metalness: 0, side: THREE.DoubleSide, transparent: true, opacity: p.col && p.col !== 'ink' ? .95 : .86, depthWrite: false, alphaMap: COL.inkEdge(), polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  // a ribbon along a polyline, a round dot at each of its ends
  const ribbon = (line) => {
    const v = [], uv = [], n = line.length, hw = sw / 2 * FE;
    const dot = (c) => { for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, b = (i + 1) / 12 * 6.283; v.push(c[0], y, c[1], c[0] + Math.cos(a) * hw, y, c[1] + Math.sin(a) * hw, c[0] + Math.cos(b) * hw, y, c[1] + Math.sin(b) * hw); uv.push(.5, .5, 0, .5, 0, .5); } };
    dot(line[0]);
    const side = line.map((q, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * hw, nz = (b[0] - a[0]) / l * hw; return [q[0] + nx, q[1] + nz, q[0] - nx, q[1] - nz]; });
    for (let i = 0; i < n - 1; i++) { const a = side[i], b = side[i + 1]; v.push(a[0], y, a[1], a[2], y, a[3], b[0], y, b[1], a[2], y, a[3], b[2], y, b[3], b[0], y, b[1]); uv.push(0, .5, 1, .5, 0, .5, 1, .5, 1, .5, 0, .5); }
    // every triangle wound to face up: its normal is up, and a face seen from its back is lit as if it faced down
    for (let i = 0; i < v.length; i += 9) { const ux = v[i + 3] - v[i], uz = v[i + 5] - v[i + 2], wx = v[i + 6] - v[i], wz = v[i + 8] - v[i + 2]; if (uz * wx - ux * wz < 0) { for (let k = 0; k < 3; k++) { const t = v[i + 3 + k]; v[i + 3 + k] = v[i + 6 + k]; v[i + 6 + k] = t; } const j = i / 9 * 6; for (let k = 0; k < 2; k++) { const t = uv[j + 2 + k]; uv[j + 2 + k] = uv[j + 4 + k]; uv[j + 4 + k] = t; } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(v.length).map((_, i) => i % 3 === 1 ? 1 : 0), 3));
    const m = new THREE.Mesh(g, mat); m.userData.flat = true; m.receiveShadow = true; m.renderOrder = 3; return m;
  };
  // (style-rules.md) dashed: the curve cut into short dashes, all in one mesh so the draw range still reveals it in order
  let line = wob;
  const o = new THREE.Group();
  let stroke;
  if (dash) {
    const segs = []; let cur = [line[0]], acc = 0, on = true;
    for (let i = 1; i < line.length; i++) { const a = line[i - 1], b = line[i]; let d = Math.hypot(b[0] - a[0], b[1] - a[1]), t0 = 0;
      while (d - t0 > 0) { const left = (on ? dash[0] : dash[1]) - acc, step = Math.min(left, d - t0); const f = (t0 + step) / d, q = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
        if (on) cur.push(q); acc += step; t0 += step; if (acc >= (on ? dash[0] : dash[1]) - 1e-6) { if (on && cur.length > 1) segs.push(cur); on = !on; acc = 0; cur = [q]; } } }
    if (on && cur.length > 1) segs.push(cur);
    const g = new THREE.BufferGeometry(), pos = [], nor = [], uvs = [];
    for (const sg of segs) { const m = ribbon(sg); const a = m.geometry.attributes.position.array, u2 = m.geometry.attributes.uv.array; for (let i = 0; i < a.length; i++) { pos.push(a[i]); nor.push(i % 3 === 1 ? 1 : 0); } for (let i = 0; i < u2.length; i++) uvs.push(u2[i]); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    stroke = new THREE.Mesh(g, mat); stroke.userData.flat = true; stroke.receiveShadow = true; stroke.renderOrder = 3;
  } else stroke = ribbon(wob);
  stroke = DS.named(stroke, 'ink'); o.add(stroke);
  let head = null;
  if (hd) {
    const e = wob[wob.length - 1], b = wob[wob.length - 8] || wob[0], a = Math.atan2(e[1] - b[1], e[0] - b[0]);
    head = new THREE.Group(); head.add(ribbon([[e[0] - Math.cos(a - .55) * hd, e[1] - Math.sin(a - .55) * hd], e]), ribbon([[e[0] - Math.cos(a + .5) * hd * .92, e[1] - Math.sin(a + .5) * hd * .92], e])); o.add(head);
  }
  // (style-rules.md, the creator's example) small filled dots at the ends of a connector (params.dots: 1), no head
  if (p.dots) { const dg = new THREE.CircleGeometry(sw * 1.6, 16).rotateX(-Math.PI / 2); for (const e of [wob[0], wob[wob.length - 1]]) { const m = new THREE.Mesh(dg, mat); m.position.set(e[0], y + .05, e[1]); m.renderOrder = 3; o.add(m); } }
  o.userData.k = { stroke, head, n: wob.length - 1, total: stroke.geometry.attributes.position.count };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, d = DS.clamp01(ch.draw ?? 1);
  k.stroke.visible = d > 0; k.stroke.geometry.setDrawRange(0, Math.round(k.total * d));
  if (k.head) k.head.visible = d > .92;
}
