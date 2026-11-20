// A hand-drawn arrow on the ground: a curve through params.pts ([[x, z], …] mm from the node, on the floor; at.rx = π/2
// puts it on a wall), an open head at its end. params.w (the stroke, mm), params.col, params.head (0: no head),
// params.y (mm above the ground), params.dash [on, off], params.dots. Channel draw: 0 → 1.
//
// (2026-11-20, the creator: "arrows still look too digital, create an algorithm like the one used in drawing apps")
// the stroke is made the way a drawing app makes one from a stylus, with the hand simulated:
//   1. the path is resampled evenly (every 2.5 mm) so everything below is per length, not per vertex;
//   2. the hand wanders: three slow sines of different lengths push the line sideways (about a third of the stroke's
//      width), none at its two ends, so a "straight" run is never straight and no two arrows wobble alike;
//   3. speed is read from the curve (a hand is fast on a straight run, slow in a tight turn) and turned into
//      pressure, smoothed over ~25 mm with a little noise: the line is thinner where it is fast, fuller where it turns
//      (a drawing app's "thinning");
//   4. the pen lands and lifts: the stroke tapers in over its first 14 mm and out over its last 10 mm;
//   5. the ribbon is built with that width at every sample, feathered at its edges, and textured along its length
//      (COL.inkBrush): streaks where the tip ran dry, the ink's density drifting, a fine grain;
//   6. the head is two more strokes of the same pen, each tapered, never quite symmetrical.
function build(p) {
  const P = (p.pts && p.pts.length > 1 ? p.pts : [[0, 0], [100, 0]]).map(q => [Number(q[0]), Number(q[1])]), sw = Number(p.w) || 2.4, hd = p.head === 0 ? 0 : Math.max(14, sw * 6), y = Math.max(.9, Number(p.y) || .9), dash = Array.isArray(p.dash) && p.dash.length === 2 ? p.dash.map(Number) : null;
  // (the creator's export: "some lines flicker") y at least .9 mm clear of the paper: at .3 mm a far line fought the desk for depth
  const r = DS.rng(DS.seed(JSON.stringify(P)) * 1000), STEP = 2.5, FE = 2.2, plain = !!dash || p.plain;
  // the curve as a fine polyline (Catmull-Rom through the points) …
  const fine = [];
  for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c2 = P[i + 1], d = P[Math.min(P.length - 1, i + 2)];
    for (let k = 0; k < 24; k++) { const t = k / 24, t2 = t * t, t3 = t2 * t; fine.push([0, 1].map(m => .5 * (2 * b[m] + (c2[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c2[m] - d[m]) * t2 + (3 * b[m] - a[m] - 3 * c2[m] + d[m]) * t3))); } }
  fine.push(P[P.length - 1]);
  // … resampled every STEP mm
  const resample = (line) => { const out = [line[0]]; let acc = 0; for (let i = 1; i < line.length; i++) { let a = line[i - 1]; const b = line[i]; let d = Math.hypot(b[0] - a[0], b[1] - a[1]); while (acc + d >= STEP) { const f = (STEP - acc) / d; a = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; out.push(a); d = Math.hypot(b[0] - a[0], b[1] - a[1]); acc = 0; } acc += d; } const e = line[line.length - 1], l = out[out.length - 1]; if (Math.hypot(e[0] - l[0], e[1] - l[1]) > STEP * .3) out.push(e); else out[out.length - 1] = e; return out; };
  // the simulated hand: wander, then width from speed (curvature) and the pen's landing and lifting
  const hand = (line, o = {}) => {
    const n = line.length, L = (n - 1) * STEP, ph = [r() * 6.283, r() * 6.283, r() * 6.283, r() * 6.283], amp = sw * (o.wander ?? .34);
    const nrm = line.map((q, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
    const pts = line.map((q, i) => { const s = i * STEP, env = Math.min(1, s / 16, (L - s) / 16), w = (Math.sin(s * 6.283 / 74 + ph[0]) * .6 + Math.sin(s * 6.283 / 33 + ph[1]) * .3 + Math.sin(s * 6.283 / 13 + ph[2]) * .12) * amp * Math.max(0, env); return [q[0] + nrm[i][0] * w, q[1] + nrm[i][1] * w]; });
    // curvature (1 / mm) → how slow the hand is here (0 fast … 1 slow), smoothed
    const slow = pts.map((q, i) => { if (i < 2 || i > n - 3) return .5; const a = pts[i - 2], b = pts[i + 2], h1 = Math.atan2(q[1] - a[1], q[0] - a[0]), h2 = Math.atan2(b[1] - q[1], b[0] - q[0]); let dA = Math.abs(h2 - h1); if (dA > Math.PI) dA = 6.283 - dA; return Math.min(1, dA / (4 * STEP) * 34); });
    const W = pts.map((q, i) => { let acc = 0, c = 0; for (let k = -5; k <= 5; k++) { const j = i + k; if (j >= 0 && j < n) { acc += slow[j]; c++; } } const s = i * STEP, press = .42 + .58 * (acc / c) + Math.sin(s * 6.283 / 47 + ph[3]) * .07;
      const land = .6 + .4 * Math.min(1, s / 14) ** .7, lift = (o.liftTo ?? .68) + (1 - (o.liftTo ?? .68)) * Math.min(1, (L - s) / 10);   // never thinner than ~60%: a hair-thin taper blinked in the export
      return sw * (.74 + .62 * press) * land * lift * (o.k ?? 1); });
    return { pts, W, L };
  };
  const base = resample(fine), hp = plain ? { pts: base, W: base.map(() => sw), L: (base.length - 1) * STEP } : hand(base);
  const col = p.col && p.col !== 'ink' ? DS.color(p.col) : new THREE.Color('#34312e');
  const mat = new THREE.MeshStandardMaterial({ color: col, roughness: .95, metalness: 0, side: THREE.DoubleSide, transparent: true, opacity: p.col && p.col !== 'ink' ? .95 : .9, depthWrite: false, map: plain ? COL.inkEdge() : COL.inkBrush(), polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
  // a ribbon along a polyline with a width at every point (feathered: built FE × as wide, the texture's alpha over the
  // stroke in its middle), its v the length along it (mm / 90) for the brush texture; a round cap at each end
  const ribbon = (line, W, v0 = 0) => {
    const v = [], uv = [], n = line.length;
    const cap = (c, hw, vv) => { for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, b = (i + 1) / 12 * 6.283; v.push(c[0], y, c[1], c[0] + Math.cos(a) * hw, y, c[1] + Math.sin(a) * hw, c[0] + Math.cos(b) * hw, y, c[1] + Math.sin(b) * hw); uv.push(.5, vv, 0, vv, 0, vv); } };
    cap(line[0], W[0] / 2 * FE, v0);
    const side = line.map((q, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, hw = W[i] / 2 * FE, nx = -(b[1] - a[1]) / l * hw, nz = (b[0] - a[0]) / l * hw; return [q[0] + nx, q[1] + nz, q[0] - nx, q[1] - nz]; });
    let s = 0;
    for (let i = 0; i < n - 1; i++) { const a = side[i], b = side[i + 1], d = Math.hypot(line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1]), va = v0 + s / 90, vb = v0 + (s + d) / 90; s += d;
      v.push(a[0], y, a[1], a[2], y, a[3], b[0], y, b[1], a[2], y, a[3], b[2], y, b[3], b[0], y, b[1]); uv.push(0, va, 1, va, 0, vb, 1, va, 1, vb, 0, vb); }
    // every triangle wound to face up: its normal is up, and a face seen from its back is lit as if it faced down
    for (let i = 0; i < v.length; i += 9) { const ux = v[i + 3] - v[i], uz = v[i + 5] - v[i + 2], wx = v[i + 6] - v[i], wz = v[i + 8] - v[i + 2]; if (uz * wx - ux * wz < 0) { for (let k = 0; k < 3; k++) { const t = v[i + 3 + k]; v[i + 3 + k] = v[i + 6 + k]; v[i + 6 + k] = t; } const j = i / 9 * 6; for (let k = 0; k < 2; k++) { const t = uv[j + 2 + k]; uv[j + 2 + k] = uv[j + 4 + k]; uv[j + 4 + k] = t; } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(v.length).map((_, i) => i % 3 === 1 ? 1 : 0), 3));
    const m = new THREE.Mesh(g, mat); m.userData.flat = true; m.receiveShadow = true; m.renderOrder = 3; return m;
  };
  const line = hp.pts, o = new THREE.Group();
  let stroke;
  if (dash) {
    // dashed: the curve cut into short dashes, all in one mesh so the draw range still reveals it in order
    const segs = []; let cur = [line[0]], acc = 0, on = true;
    for (let i = 1; i < line.length; i++) { const a = line[i - 1], b = line[i]; let d = Math.hypot(b[0] - a[0], b[1] - a[1]), t0 = 0;
      while (d - t0 > 0) { const left = (on ? dash[0] : dash[1]) - acc, step = Math.min(left, d - t0); const f = (t0 + step) / d, q = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
        if (on) cur.push(q); acc += step; t0 += step; if (acc >= (on ? dash[0] : dash[1]) - 1e-6) { if (on && cur.length > 1) segs.push(cur); on = !on; acc = 0; cur = [q]; } } }
    if (on && cur.length > 1) segs.push(cur);
    const g = new THREE.BufferGeometry(), pos = [], nor = [], uvs = [];
    for (const sg of segs) { const m = ribbon(sg, sg.map(() => sw)); const a = m.geometry.attributes.position.array, u2 = m.geometry.attributes.uv.array; for (let i = 0; i < a.length; i++) { pos.push(a[i]); nor.push(i % 3 === 1 ? 1 : 0); } for (let i = 0; i < u2.length; i++) uvs.push(u2[i]); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    stroke = new THREE.Mesh(g, mat); stroke.userData.flat = true; stroke.receiveShadow = true; stroke.renderOrder = 3;
  } else stroke = ribbon(line, hp.W, r());
  stroke = DS.named(stroke, 'ink'); o.add(stroke);
  let head = null;
  if (hd) {
    // the head: two strokes of the same pen from behind the tip to it, one a little longer and wider-angled
    const e = line[line.length - 1], b = line[Math.max(0, line.length - 7)], a = Math.atan2(e[1] - b[1], e[0] - b[0]);
    const barb = (ang, len) => { const from = [e[0] - Math.cos(a + ang) * len, e[1] - Math.sin(a + ang) * len], mid = [(from[0] + e[0]) / 2 + Math.sin(a + ang) * len * .06, (from[1] + e[1]) / 2 - Math.cos(a + ang) * len * .06]; const l = resample([from, mid, e]); if (plain) return ribbon(l, l.map(() => sw)); const h = hand(l, { wander: .08, k: .95, liftTo: .8 }); return ribbon(h.pts, h.W, r()); };
    head = new THREE.Group(); head.add(barb(-.52 - r() * .1, hd * (1 + r() * .12)), barb(.48 + r() * .1, hd * (.86 + r() * .1))); o.add(head);
  }
  // (style-rules.md, the creator's example) small filled dots at the ends of a connector (params.dots: 1), no head
  if (p.dots) { const dg = new THREE.CircleGeometry(sw * 1.6, 16).rotateX(-Math.PI / 2), dm = new THREE.MeshStandardMaterial({ color: col, roughness: .95, metalness: 0, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); for (const e of [line[0], line[line.length - 1]]) { const m = new THREE.Mesh(dg, dm); m.position.set(e[0], y + .05, e[1]); m.renderOrder = 3; o.add(m); } }
  o.userData.k = { stroke, head, total: stroke.geometry.attributes.position.count };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, d = DS.clamp01(ch.draw ?? 1);
  k.stroke.visible = d > 0; k.stroke.geometry.setDrawRange(0, Math.round(k.total * d / 3) * 3);
  if (k.head) k.head.visible = d > .92;
}
