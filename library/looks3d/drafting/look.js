/* RECIPE — Drafting (3D)
   An architect's drafting sheet made solid (Fieldhouse Homes, showcases/homes/PLAN.md; targets refs/sheet-a-iso-grid and
   refs/sheet-b-one-drawing): clean cream drafting paper (#EFECE6) with a faint metre grid, models in muted matte
   materials (birch ply, sand, sage, concrete grey, charcoal ribbed cladding, glass), every edge drawn with a thin dark
   ink line (the ink pass), soft short shadows, white scale figures, trees drawn as ink outlines on paper white, contour
   lines on the ground with crisp pads cut into them. One accent, terracotta (P.terra): labels, leaders, dimension lines,
   what is active. Warm light in windows (P.lamp) is light in the world, not an accent. Seen axonometric from the front
   right (orbit yaw 45, pitch 30, ortho), turned only in quarter turns.
   Units: 1 unit = 1 cm; y is up, the paper is y = 0.
   Helpers (as porcelain-iso, plus):
     box(w, h, d, col) a sharp block standing on y 0, centred on x and z
     dotted(points [[x, y, z]…], o) dotted segments (pairs of points), o.col, o.w (px), o.dash, o.gap (cm)
     figure(o) a white scale figure 175 cm tall (o.h, o.pose 'stand' | 'walk', o.turn)
     inkTree(o) a paper-white tree in ink outline, facing the camera (o.h, o.seed, o.kind 'round' | 'pine' | 'bare')
     canopyTree(o) a matte low-poly tree (o.h, o.col, o.seed)
     contours(w, d, o) contour lines printed on the paper (o.seed, o.step, o.hills [[x, z, r, h]…], o.holes [[x, z, w, d]…])
     stipple(w, d, o) a gravel print (o.col, o.dots per m², o.seed) · mat/glassMat/glowMat as porcelain-iso */
const P = {
  // the paper and the ink (sampled from refs/sheet-a and sheet-b, 2026-11-28)
  paper: '#f4f1e8', grid: '#e6e1d6', shadow: '#6f6350', line: '#3a3530', ink: '#2f2b27', inkSoft: '#6b645a', inkFaint: '#a59e92', pencil: '#b7b0a4',
  // materials, muted and matte
  birch: '#e6d4b6', birchDeep: '#d3bd98', sand: '#ded4c1', sage: '#aeb7a0', sageDeep: '#98a38b', concrete: '#d2cfc8', concreteDeep: '#b8b4ac',
  charcoal: '#5d5a56', charcoalDeep: '#4c4946', white: '#f7f5f0', insulation: '#d8c58f', membrane: '#e9e6de', earth: '#cdbb9f', gravel: '#dcd6ca',
  glass: '#dfe6e6', foliage: '#a9b08e', foliageDeep: '#8f9878', trunk: '#8a7a66',
  // the one accent, and the light in windows
  terra: '#9b4a33', terraSoft: '#d6a08e', lamp: '#f3b562',
  // porcelain-iso's names, kept so its helpers draw in this palette
  clay: '#e8e3d8', clayDeep: '#d9d1c0', clayDark: '#b7ad9b', engrave: '#a69e8e', engraveDeep: '#8c8476',
  teal: '#8e9a80', tealDeep: '#6f7c63', tealSoft: '#c3cab6', tealGlow: '#c3cab6', coral: '#a5503a', coralDeep: '#8a3f2c', coralSoft: '#d9a796', coralGlow: '#c76a50',
  mustard: '#d8c58f', mustardDeep: '#b9a56d', note: '#e9dcae', screen: '#f6f3ea', screenDark: '#34393b', photoSky: '#c9d3d3',
};
// TUNE: as porcelain-iso's (light, shadow, ao, ink, paper), in cm
const TUNE = {
  exposure: 1.0, key: 1.7, keyColor: '#fffaf2', keyYaw: -34, keyPitch: 60, fill: .36, fillColor: '#f4f4fb', fillYaw: 95, fillPitch: 24,
  hemi: 1.0, sky: '#f8f7f3', ground: '#d6cfc0', env: .3,
  shadow: .3, shadowSoft: 12, ao: .42, aoRadius: 9,
  ink: 1, inkW: 1.05, inkN: .24, inkD: 4.5, lineW: 1.0,
  gridCell: 100, grid: 0, vignette: 0,
};
function rng(seed) { let a = seed | 0; return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function ease(k) { const e = Math.max(0, Math.min(1, k)); return 1 - Math.pow(1 - e, 3); }
function eio(k) { const e = Math.max(0, Math.min(1, k)); return e < .5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2; }
function clamp01(k) { return Math.max(0, Math.min(1, k)); }
function noInk(o) { o.userData.noInk = true; return o; }
function named(o, name) { o.name = name; return o; }
function group(...kids) { const g = new THREE.Group(); kids.forEach(k => k && g.add(k)); return g; }
function at(o, x, y, z, ry) { o.position.set(x || 0, y || 0, z || 0); if (ry !== undefined) o.rotation.y = ry; return o; }
// fading changes the material, and mat() hands one material to every mesh of a colour: a fading mesh first takes its own copy
function __ownMat(mm) { if (mm.userData.faded) return mm; const c = mm.clone(); c.userData = { ...mm.userData, faded: true }; return c; }
function fadeTo(o, a) { o.traverse(m => { if (!m.isMesh && !m.isSprite) return; if (Array.isArray(m.material)) m.material = m.material.map(__ownMat); else m.material = __ownMat(m.material); for (const mm of Array.isArray(m.material) ? m.material : [m.material]) { if (mm.userData.base === undefined) { mm.userData.base = mm.opacity; mm.userData.clear = mm.transparent; } mm.transparent = a < 1 || mm.userData.clear; mm.opacity = mm.userData.base * a; } }); o.visible = a > .001; }
const __shared = new Map();
// (VSM draws what takes shadows into its map as well: a standing print, a line or a glow would throw a shadow. These
// wear a depth material that writes nothing.)
const __noShadow = (() => { const m = new THREE.MeshDepthMaterial(); m.colorWrite = false; m.depthWrite = false; return m; })();
function noShadow(o) { o.traverse(m => { if (m.isMesh) m.customDepthMaterial = __noShadow; }); return o; }
function shared(key, make) { if (!__shared.has(key)) __shared.set(key, make()); return __shared.get(key); }

// ---- materials: matte porcelain, each made once (o.own: a material of its own, to animate) ----
const __mats = new Map();
function mat(col, o) {
  o = o || {};
  const make = () => new THREE.MeshStandardMaterial({ color: col, roughness: o.rough ?? .9, metalness: o.metal ?? 0, envMapIntensity: o.env ?? .3,
    ...(o.emissive && { emissive: o.emissive, emissiveIntensity: o.ei ?? 1 }), ...(o.transparent && { transparent: true, opacity: o.opacity ?? 1, depthWrite: o.depthWrite ?? true }), ...(o.side && { side: o.side }) });
  if (o.own) return make();
  const key = col + JSON.stringify(o);
  if (!__mats.has(key)) __mats.set(key, make());
  return __mats.get(key);
}
// frosted glass: milky, see-through, what is inside blurred (o.clear: less frost)
function glassMat(tint, o) {
  o = o || {};
  const make = () => new THREE.MeshPhysicalMaterial({ color: tint || P.glass, roughness: o.rough ?? .42, metalness: 0, transmission: o.trans ?? .9, thickness: o.thick ?? 24, ior: 1.32, envMapIntensity: .55, attenuationColor: new THREE.Color(o.att || '#e9efe9'), attenuationDistance: o.attD ?? 260, specularIntensity: .45, side: THREE.FrontSide });
  if (o.own) return make();
  const key = 'glass' + (tint || '') + JSON.stringify(o);
  if (!__mats.has(key)) __mats.set(key, make());
  return __mats.get(key);
}
// lit from inside (a shield that warns, a screen that glows)
function glowMat(col, k, o) { return mat(col, { ...(o || {}), emissive: col, ei: k ?? .8, own: true }); }
function inkMat(col) { return mat(col || P.line, { rough: 1, env: 0 }); }
const __m = (col) => (col && col.isMaterial) ? col : mat(col || P.clay);

// ---- outlines: closed paths with their corners rounded ----
// a closed outline [[x, y]…] with each corner rounded by r (n steps an arc); r may be a list, one per corner
function rounded(pts, r, n) {
  n = n ?? 8; const L = pts.length, out = []; out.corners = [];
  for (let i = 0; i < L; i++) {
    const a = pts[(i - 1 + L) % L], b = pts[i], c = pts[(i + 1) % L], rr = Array.isArray(r) ? r[i] : r;
    const ux = a[0] - b[0], uy = a[1] - b[1], vx = c[0] - b[0], vy = c[1] - b[1], la = Math.hypot(ux, uy) || 1e-9, lc = Math.hypot(vx, vy) || 1e-9;
    const u1 = [ux / la, uy / la], u2 = [vx / lc, vy / lc], cos = Math.max(-1, Math.min(1, u1[0] * u2[0] + u1[1] * u2[1])), th = Math.acos(cos);
    // a corner (an edge is drawn up it) only where the outline really turns, not along a curve's many points
    if (!(rr > 0)) { if (th < Math.PI * .8) out.corners.push(out.length); out.push([b[0], b[1]]); continue; }
    if (th < 1e-3 || th > Math.PI - 1e-3) { out.push([b[0], b[1]]); continue; }
    if (th < Math.PI * .8) out.corners.push(out.length + Math.round(n / 2));
    let t = rr / Math.tan(th / 2); const tmax = Math.min(la, lc) * .5; if (t > tmax) t = tmax;
    const r2 = t * Math.tan(th / 2), bx = u1[0] + u2[0], by = u1[1] + u2[1], bl = Math.hypot(bx, by), dc = r2 / Math.sin(th / 2);
    const cx = b[0] + bx / bl * dc, cy = b[1] + by / bl * dc, p1 = [b[0] + u1[0] * t, b[1] + u1[1] * t], p2 = [b[0] + u2[0] * t, b[1] + u2[1] * t];
    let a1 = Math.atan2(p1[1] - cy, p1[0] - cx), a2 = Math.atan2(p2[1] - cy, p2[0] - cx), da = a2 - a1;
    while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
    for (let k = 0; k <= n; k++) { const ang = a1 + da * k / n; out.push([cx + Math.cos(ang) * r2, cy + Math.sin(ang) * r2]); }
  }
  return out;
}
function rrectPts(w, d, r, n) { const x = w / 2, z = d / 2; return rounded([[-x, -z], [x, -z], [x, z], [-x, z]], Math.min(r, x, z), n ?? 10); }
function circlePts(r, n) { n = n ?? 72; return Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r]; }); }
function ngonPts(r, n, rot) { return Array.from({ length: n }, (_, i) => { const a = (rot ?? 0) + i / n * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r]; }); }

// the side of a block h tall, from its foot up: its foot rounded by bb, its top edge by b ([offset in from the outline, y, nx, ny])
function __profile(h, b, bb, n) {
  n = n ?? 6; b = Math.max(0, Math.min(b, h / 2)); bb = Math.max(0, Math.min(bb, h / 2));
  const pts = [];
  if (bb > 0) for (let k = 0; k <= n; k++) { const a = -Math.PI / 2 + Math.PI / 2 * k / n; pts.push([-bb + bb * Math.cos(a), bb + bb * Math.sin(a), Math.cos(a), Math.sin(a)]); }
  else pts.push([0, 0, 0, -1], [0, 0, 1, 0]);
  if (b > 0) for (let k = 0; k <= n; k++) { const a = Math.PI / 2 * k / n; pts.push([-b + b * Math.cos(a), h - b + b * Math.sin(a), Math.cos(a), Math.sin(a)]); }
  else pts.push([0, h, 1, 0], [0, h, 0, 1]);
  return pts;
}
// a closed outline [[x, z]…] (seen from above) swept up by a profile: smooth walls, flat top and foot. The geometry.
let g0lines = null;
function sweepGeo(path, prof, o) {
  o = o || {};
  let pts = path.map(p => [p[0], p[1]]), corners = new Set(path.corners ?? []);
  let area = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; area += a[0] * b[1] - b[0] * a[1]; }
  if (area > 0) { pts.reverse(); corners = new Set([...corners].map(i => pts.length - 1 - i)); }   // so (dz, -dx) points out
  const L = pts.length, en = [];
  for (let i = 0; i < L; i++) { const a = pts[i], b = pts[(i + 1) % L], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; en.push([-dz / l, dx / l]); }
  const nv = [], ov = [];
  for (let i = 0; i < L; i++) {
    const p = en[(i - 1 + L) % L], q = en[i]; let nx = p[0] + q[0], nz = p[1] + q[1]; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
    const m = Math.min(2.2, 1 / Math.max(.2, nx * q[0] + nz * q[1])); nv.push([nx, nz]); ov.push([nx * m, nz * m]);
  }
  const pos = [], nor = [], idx = [], J = prof.length;
  for (let i = 0; i < L; i++) for (let j = 0; j < J; j++) {
    const [off, y, px, py] = prof[j]; pos.push(pts[i][0] + ov[i][0] * off, y, pts[i][1] + ov[i][1] * off);
    const nx = nv[i][0] * px, nz = nv[i][1] * px, l = Math.hypot(nx, py, nz) || 1; nor.push(nx / l, py / l, nz / l);
  }
  // the outline runs clockwise (area ≤ 0), so (a, b, c) faces out along the profile's way: out on an outer wall going
  // up, in on an inner wall coming down (2026-11-27: a check on the first quad alone flipped every wall of the arch,
  // whose first quad sits in a fillet folded by its inset)
  for (let i = 0; i < L; i++) { const i2 = (i + 1) % L; for (let j = 0; j < J - 1; j++) { const a = i * J + j, b = i2 * J + j, c = i2 * J + j + 1, d = i * J + j + 1; idx.push(a, b, c, a, c, d); } }
  const cap = (j, up) => {
    const [off, y] = prof[j], base = pos.length / 3, ring = pts.map((p, i) => new THREE.Vector2(p[0] + ov[i][0] * off, p[1] + ov[i][1] * off));
    if (Math.abs(off) * 2 >= Math.min(...[0, 1].map(k => Math.max(...pts.map(p => p[k])) - Math.min(...pts.map(p => p[k]))))) return;
    ring.forEach(v => { pos.push(v.x, y, v.y); nor.push(0, up ? 1 : -1, 0); });
    const tris = THREE.ShapeUtils.triangulateShape(ring, []);
    // (x, z) clockwise seen from above: a triangle (a, b, c) faces up when its z-x cross is positive
    for (const [a, b, c] of tris) {
      const A = ring[a], B = ring[b], C = ring[c], cr = (B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x);
      if ((cr < 0) === up) idx.push(base + a, base + b, base + c); else idx.push(base + a, base + c, base + b);
    }
  };
  if (o.top !== false && Math.abs(prof[J - 1][3] - 1) < 1e-6) cap(J - 1, true);
  if (o.foot !== false && Math.abs(prof[0][3] + 1) < 1e-6) cap(0, false);
  // the edges an illustrator draws: round the top at the middle of its rounded edge, and up each corner of the outline
  // between the middles of its foot and top edges (o.edges false: none; 'top': the top only)
  if (o.edges !== false) {
    // the middle of the top's rounded edge (its normal half up, half out), and of the foot's (or the foot itself)
    const segs = [], hh = (prof[0][1] + prof[J - 1][1]) / 2, mid = (top) => { let best = -1, bd = 9; for (let j = 0; j < J; j++) { if ((prof[j][1] >= hh) !== top) continue; const d = Math.abs(Math.abs(prof[j][2]) - Math.abs(prof[j][3])); if (d < bd) { bd = d; best = j; } } return best < 0 ? (top ? J - 1 : 0) : best; };
    const jt = mid(true), jf = mid(false);
    const P3 = (i, j, lift) => [pts[i][0] + ov[i][0] * prof[j][0] + nv[i][0] * prof[j][2] * lift, prof[j][1] + prof[j][3] * lift, pts[i][1] + ov[i][1] * prof[j][0] + nv[i][1] * prof[j][2] * lift];
    const lift = o.lift ?? .35;
    for (const j of [jt, ...(o.rings ?? [])]) for (let i = 0; i < L; i++) { const a = P3(i, j, lift), b = P3((i + 1) % L, j, lift); segs.push(...a, ...b); }
    if (o.edges !== 'top') for (const i of corners) { const a = P3(i, jf, lift), b = P3(i, jt, lift); if (Math.abs(b[1] - a[1]) > 1) segs.push(...a, ...b); }
    g0lines = segs;
  }
  const g = new THREE.BufferGeometry(); g.userData.lines = g0lines; g0lines = null;
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2)); g.setIndex(idx);
  return g;
}
function edgeLines(arr, o) {
  const g = new LINES.LineSegmentsGeometry(); g.setPositions(arr);
  const m = new LINES.LineMaterial({ color: (o && o.col) || P.line, linewidth: (o && o.w) || TUNE.lineW, worldUnits: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 });
  m.userData.px = (o && o.w) || TUNE.lineW;
  const l = new LINES.LineSegments2(g, m); l.isLine2 = true; l.userData.noInk = true; l.castShadow = false; l.receiveShadow = false; l.name = 'edges'; l.customDepthMaterial = __noShadow; return l;
}
function __mesh(g, col) {
  const m = new THREE.Mesh(g, __m(col)); m.castShadow = true; m.receiveShadow = true;
  if (g.userData.lines && g.userData.lines.length) m.add(edgeLines(g.userData.lines));
  return m;
}
// a rounded block: o.r its corners seen from above (default 16% of its smaller side), o.b its top edge, o.bb its foot
function slab(w, h, d, col, o) {
  o = o || {}; const r = o.r ?? Math.min(w, d) * .16, b = o.b ?? Math.min(h, w, d) * .1, bb = o.bb ?? b * .6;
  const key = `slab${w}|${h}|${d}|${r}|${b}|${bb}|${o.n ?? ''}|${o.edges ?? ''}`, make = () => sweepGeo(rrectPts(w, d, r, o.n), __profile(h, b, bb, o.pn), { edges: o.edges });
  return __mesh(o.fresh ? make() : shared(key, make), col);
}
// a rounded cylinder r, h tall (o.b its top edge, o.bb its foot)
function disc(r, h, col, o) {
  o = o || {}; const b = o.b ?? Math.min(h / 2, r * .12), bb = o.bb ?? b * .6, key = `disc${r}|${h}|${b}|${bb}|${o.seg ?? ''}|${o.edges ?? ''}`;
  return __mesh(shared(key, () => sweepGeo(circlePts(r, o.seg), __profile(h, b, bb, o.pn), { edges: o.edges })), col);
}
// any outline [[x, z]…] (o.r rounds its corners) up h with rounded edges
function prism(pts, h, col, o) {
  o = o || {}; const b = o.b ?? Math.min(h / 2, 3), bb = o.bb ?? b * .6;
  return __mesh(sweepGeo(o.r ? rounded(pts, o.r, o.n ?? 8) : pts, __profile(h, b, bb, o.pn), o), col);
}
// an outline [[x, y]…] in the front plane (y up), t deep along z, standing on y = 0 at its lowest point, centred in z
function plate(pts, t, col, o) {
  o = o || {}; const b = o.b ?? Math.min(t / 2, 2.4), bb = o.bb ?? b;
  const src = o.r ? rounded(pts, o.r, o.n ?? 8) : pts, flip = src.map(([x, y]) => [x, -y]); flip.corners = src.corners;
  const g = sweepGeo(flip, __profile(t, b, bb, o.pn), o);
  const M = new THREE.Matrix4().makeTranslation(0, 0, -t / 2).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2));
  g.applyMatrix4(M);
  if (g.userData.lines) { const v = new THREE.Vector3(), a = g.userData.lines; for (let i = 0; i < a.length; i += 3) { v.set(a[i], a[i + 1], a[i + 2]).applyMatrix4(M); a[i] = v.x; a[i + 1] = v.y; a[i + 2] = v.z; } }
  return __mesh(g, col);
}
// turned: a profile [[r, y]…] from the axis out and up, round the y axis
function lathe(profile, col, o) {
  o = o || {}; const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(Math.max(0, r), y)), o.seg ?? 72);
  return __mesh(g, col);
}
// a pipe along points [[x, y, z]…], r thick (a handle, a wire, a pin)
function tube(points, r, col, o) {
  o = o || {}; const c = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)), !!o.closed, 'centripetal');
  return __mesh(new THREE.TubeGeometry(c, o.seg ?? Math.max(16, points.length * 12), r, o.rs ?? 12, !!o.closed), col);
}
function ball(r, col, o) { return __mesh(shared(`ball${r}|${(o && o.seg) || 32}`, () => new THREE.SphereGeometry(r, (o && o.seg) || 32, Math.round(((o && o.seg) || 32) * .75))), col); }
// a straight rod from a to b (a pin's stick, a post)
function rod(a, b, r, col) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), len = A.distanceTo(B);
  const m = __mesh(shared(`rod${r}|${len.toFixed(2)}`, () => new THREE.CylinderGeometry(r, r, Math.max(.01, len), 14)), col);
  m.position.copy(A).add(B).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); return m;
}

// ---- prints: canvas surfaces lying on things, in mm ----
function decal(w, d, draw, o) {
  o = o || {};
  const k = Math.min(o.ppu ?? 10, 4096 / Math.max(w, d)), cv = document.createElement('canvas');
  cv.width = Math.max(2, Math.round(w * k)); cv.height = Math.max(2, Math.round(d * k));
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2);
  const props = { map: tex, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: false };
  const m = new THREE.Mesh(g, o.lit === false ? new THREE.MeshBasicMaterial({ ...props, toneMapped: false }) : new THREE.MeshStandardMaterial({ ...props, roughness: o.rough ?? .9, metalness: 0, envMapIntensity: .3 }));
  m.position.y = (o.y ?? 0) + .03; m.userData.flat = true; m.userData.noInk = true; m.receiveShadow = true; m.castShadow = false; m.renderOrder = o.order ?? 1; m.customDepthMaterial = __noShadow;
  m.userData.print = { cv, k, w, d, draw, want: null };
  redecal(m, o.state ?? null);
  return m;
}
function decalFront(w, h, draw, o) { const m = decal(w, h, draw, o); m.geometry = m.geometry.clone(); m.geometry.rotateX(Math.PI / 2); m.position.set(0, h / 2 + (o?.y ?? 0), (o?.z ?? 0) + .03); return m; }
function redecal(m, state) {
  const p = m && m.userData.print; if (!p) return;
  const want = JSON.stringify(state ?? null); if (p.want === want) return;
  const c = p.cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, p.cv.width, p.cv.height); c.scale(p.k, p.k);
  c.lineCap = 'round'; c.lineJoin = 'round'; p.draw(c, p.w, p.d, state); p.want = want; m.material.map.needsUpdate = true;
}
// the look's type on a canvas: o.face code (JetBrains Mono, names and values) | strong (Mona Sans bold, titles) | label
function write(c, s, x, y, px, o) {
  o = o || {};
  if (typeof DS !== 'undefined' && DS.text) return DS.text(c, s, x, y, px, { font: o.font ?? 'mona', face: o.face ?? 'code', align: o.align, base: o.base ?? 'middle', col: o.col ?? P.ink, track: o.track, caps: o.caps });
  c.save(); c.fillStyle = o.col ?? P.ink; c.font = `${o.face === 'strong' ? 700 : 500} ${px * 1.4}px "JetBrains Mono", monospace`; c.textAlign = o.align ?? 'left'; c.textBaseline = 'middle'; c.fillText(o.caps ? String(s).toUpperCase() : String(s), x, y); const w = c.measureText(String(s)).width; c.restore(); return w;
}
// the same words drawn as outlines only (an engraved number on glass: the 429 shield), o.lw the line in mm
function writeOutline(c, s, x, y, px, o) {
  o = o || {}; const f = c.fill, t0 = c.getTransform(), base = Math.hypot(t0.a, t0.b), lw = o.lw ?? px * .07;
  c.save(); c.strokeStyle = o.col ?? P.ink; c.lineJoin = 'round';
  c.fill = function (path) { const t = c.getTransform(); c.lineWidth = lw * base / (Math.hypot(t.a, t.b) || 1); if (path) c.stroke(path); else c.stroke(); };
  try { return write(c, s, x, y, px, o); } finally { c.fill = f; c.restore(); }
}
function textW(s, px, o) { o = o || {}; return typeof DS !== 'undefined' && DS.textWidth ? DS.textWidth(s, px, { font: o.font ?? 'mona', face: o.face ?? 'code', caps: o.caps, track: o.track }) : String(s).length * px * .78; }
// raised words lying on y = 0, reading along +x, capitals px tall, depth high (o.align left | center | right)
function emboss(s, px, depth, col, o) {
  o = o || {};
  if (typeof DS === 'undefined' || !DS.shapes) return new THREE.Group();
  const shapes = DS.shapes(s, px, { font: o.font ?? 'mona', face: o.face ?? 'code', align: o.align ?? 'center', caps: o.caps, track: o.track });
  const bev = Math.min(depth * .4, px * .06);
  const g = new THREE.ExtrudeGeometry(shapes, { depth: Math.max(.05, depth - bev), bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev * .6, bevelSegments: 2, curveSegments: 6 });
  g.rotateX(-Math.PI / 2); g.translate(0, 0, px / 2);   // lying flat, the capitals' middle on z 0
  const m = __mesh(g, col || P.clay); m.castShadow = false; if (!o.ink) m.userData.noInk = true; return m;
}

// ---- icons: line drawings on a 24-unit grid, for prints and tiles ----
const ICONS = {};
const __ic = (name, fn) => { ICONS[name] = fn; };
__ic('gear', (c) => { const n = 8; c.beginPath(); for (let i = 0; i < n * 2; i++) { const a0 = i / (n * 2) * Math.PI * 2 - Math.PI / (n * 2), a1 = (i + 1) / (n * 2) * Math.PI * 2 - Math.PI / (n * 2), r = i % 2 ? 7.2 : 9.6; c.arc(12, 12, r, a0, a1); } c.closePath(); c.fill(); c.stroke(); c.save(); c.fillStyle = c.__hole; c.beginPath(); c.arc(12, 12, 3, 0, 7); c.fill(); c.stroke(); c.restore(); });
__ic('lock', (c) => { c.beginPath(); c.moveTo(7.5, 11); c.lineTo(7.5, 7.5); c.arc(12, 7.5, 4.5, Math.PI, 0); c.lineTo(16.5, 11); c.lineWidth *= 1.5; c.stroke(); c.lineWidth /= 1.5; c.beginPath(); c.roundRect(4.5, 10.5, 15, 11, 2.2); c.fill(); c.stroke(); c.save(); c.fillStyle = c.__hole; c.beginPath(); c.arc(12, 15, 1.7, 0, 7); c.fill(); c.fillRect(11.3, 15, 1.4, 3.6); c.restore(); });
__ic('key', (c) => { c.beginPath(); c.arc(7, 12, 4.2, 0, 7); c.stroke(); c.beginPath(); c.arc(7, 12, 1.4, 0, 7); c.stroke(); c.beginPath(); c.moveTo(11.2, 12); c.lineTo(21, 12); c.moveTo(17, 12); c.lineTo(17, 15.5); c.moveTo(20, 12); c.lineTo(20, 14.5); c.stroke(); });
__ic('chip', (c) => { c.beginPath(); c.roundRect(6, 6, 12, 12, 1.6); c.fill(); c.stroke(); c.beginPath(); c.roundRect(9, 9, 6, 6, 1); c.stroke(); c.beginPath(); for (const p of [8.5, 12, 15.5]) { c.moveTo(p, 6); c.lineTo(p, 3); c.moveTo(p, 18); c.lineTo(p, 21); c.moveTo(6, p); c.lineTo(3, p); c.moveTo(18, p); c.lineTo(21, p); } c.stroke(); });
__ic('cloud', (c) => { c.beginPath(); c.moveTo(7, 18); c.bezierCurveTo(3, 18, 2.5, 12.5, 6.5, 12); c.bezierCurveTo(6.5, 7, 13, 5.5, 15, 9.5); c.bezierCurveTo(19, 8.5, 22, 12.5, 19.5, 15.5); c.bezierCurveTo(21, 18, 18, 18.2, 17, 18); c.closePath(); c.fill(); c.stroke(); });
__ic('db', (c) => { c.beginPath(); c.ellipse(12, 6.5, 7, 2.6, 0, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.moveTo(5, 6.5); c.lineTo(5, 17.5); c.ellipse(12, 17.5, 7, 2.6, 0, Math.PI, 0, true); c.lineTo(19, 6.5); c.stroke(); c.beginPath(); c.ellipse(12, 12, 7, 2.6, 0, 0, Math.PI); c.stroke(); });
__ic('crate', (c) => { c.beginPath(); c.roundRect(3.5, 6.5, 17, 11, 1); c.fill(); c.stroke(); c.beginPath(); for (let x = 6.5; x < 19; x += 2.6) { c.moveTo(x, 8.5); c.lineTo(x, 15.5); } c.stroke(); });
__ic('shield', (c) => { c.beginPath(); c.moveTo(12, 3); c.lineTo(19.5, 6); c.lineTo(19.5, 11.5); c.bezierCurveTo(19.5, 16.5, 16, 19.5, 12, 21); c.bezierCurveTo(8, 19.5, 4.5, 16.5, 4.5, 11.5); c.lineTo(4.5, 6); c.closePath(); c.fill(); c.stroke(); });
__ic('bolt', (c) => { c.beginPath(); c.moveTo(13.5, 2.5); c.lineTo(5.5, 13.5); c.lineTo(11.5, 13.5); c.lineTo(10, 21.5); c.lineTo(18.5, 10); c.lineTo(12.5, 10); c.closePath(); c.fill(); c.stroke(); });
__ic('nodes', (c) => { const P3 = [[6, 7], [18, 6], [12, 17], [19, 17]]; c.beginPath(); c.moveTo(6, 7); c.lineTo(18, 6); c.moveTo(6, 7); c.lineTo(12, 17); c.moveTo(18, 6); c.lineTo(12, 17); c.moveTo(12, 17); c.lineTo(19, 17); c.stroke(); for (const [x, y] of P3) { c.beginPath(); c.arc(x, y, 2.3, 0, 7); c.fill(); c.stroke(); } });
__ic('branch', (c) => { c.beginPath(); c.moveTo(7, 4); c.lineTo(7, 20); c.moveTo(7, 15); c.bezierCurveTo(7, 11, 17, 12, 17, 8); c.stroke(); for (const [x, y] of [[7, 4.5], [7, 19.5], [17, 7]]) { c.beginPath(); c.arc(x, y, 2.3, 0, 7); c.fill(); c.stroke(); } });
__ic('check', (c) => { c.beginPath(); c.moveTo(5.5, 12.5); c.lineTo(10, 17); c.lineTo(18.5, 7.5); c.lineWidth *= 2.2; c.stroke(); c.lineWidth /= 2.2; });
__ic('cross', (c) => { c.beginPath(); c.moveTo(6.5, 6.5); c.lineTo(17.5, 17.5); c.moveTo(17.5, 6.5); c.lineTo(6.5, 17.5); c.lineWidth *= 2.2; c.stroke(); c.lineWidth /= 2.2; });
__ic('bang', (c) => { c.beginPath(); c.moveTo(12, 4.5); c.lineTo(12, 14); c.lineWidth *= 2.4; c.stroke(); c.lineWidth /= 2.4; c.beginPath(); c.arc(12, 19, 1.9, 0, 7); c.fill(); });
__ic('image', (c) => { c.beginPath(); c.roundRect(3.5, 5, 17, 14, 1.6); c.fill(); c.stroke(); c.beginPath(); c.moveTo(4, 17.5); c.lineTo(10, 10.5); c.lineTo(14, 14.5); c.lineTo(16.5, 12); c.lineTo(20, 16); c.stroke(); c.beginPath(); c.arc(15.5, 8.8, 1.7, 0, 7); c.stroke(); });
__ic('chart', (c) => { c.beginPath(); c.moveTo(4, 4); c.lineTo(4, 20); c.lineTo(20.5, 20); c.stroke(); c.beginPath(); c.moveTo(6, 16); c.lineTo(10, 11); c.lineTo(13.5, 14); c.lineTo(19.5, 6.5); c.stroke(); });
__ic('globe', (c) => { c.beginPath(); c.arc(12, 12, 8.5, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.ellipse(12, 12, 3.8, 8.5, 0, 0, 7); c.moveTo(3.5, 12); c.lineTo(20.5, 12); c.moveTo(5, 7.5); c.lineTo(19, 7.5); c.moveTo(5, 16.5); c.lineTo(19, 16.5); c.stroke(); });
__ic('server', (c) => { for (const y of [4, 10, 16]) { c.beginPath(); c.roundRect(4, y, 16, 5, 1.2); c.fill(); c.stroke(); c.beginPath(); c.arc(7, y + 2.5, .9, 0, 7); c.stroke(); c.beginPath(); c.moveTo(11, y + 2.5); c.lineTo(17, y + 2.5); c.stroke(); } });
__ic('cube', (c) => { c.beginPath(); c.moveTo(12, 3.5); c.lineTo(19.5, 7.5); c.lineTo(19.5, 16.5); c.lineTo(12, 20.5); c.lineTo(4.5, 16.5); c.lineTo(4.5, 7.5); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.moveTo(4.5, 7.5); c.lineTo(12, 11.5); c.lineTo(19.5, 7.5); c.moveTo(12, 11.5); c.lineTo(12, 20.5); c.stroke(); });
__ic('search', (c) => { c.beginPath(); c.arc(10.5, 10.5, 6, 0, 7); c.stroke(); c.beginPath(); c.moveTo(15, 15); c.lineTo(20, 20); c.lineWidth *= 1.8; c.stroke(); c.lineWidth /= 1.8; });
__ic('wheel', (c) => { c.beginPath(); c.arc(12, 12, 6.4, 0, 7); c.stroke(); c.beginPath(); c.arc(12, 12, 2, 0, 7); c.fill(); c.stroke(); c.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; c.moveTo(12 + Math.cos(a) * 2, 12 + Math.sin(a) * 2); c.lineTo(12 + Math.cos(a) * 10, 12 + Math.sin(a) * 10); } c.stroke(); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; c.beginPath(); c.arc(12 + Math.cos(a) * 10, 12 + Math.sin(a) * 10, 1, 0, 7); c.fill(); } });
__ic('whale', (c) => { c.beginPath(); c.moveTo(3, 12); c.bezierCurveTo(3, 18, 9, 19.5, 13, 19.5); c.bezierCurveTo(18.5, 19.5, 21, 15, 21, 12); c.lineTo(17.5, 12); c.bezierCurveTo(18.5, 10.5, 20.5, 10, 21.5, 10.5); c.bezierCurveTo(20.5, 8.5, 18, 8.8, 17, 10.2); c.lineTo(3, 12); c.closePath(); c.fill(); c.stroke(); c.beginPath(); for (const [x, y] of [[5, 9], [8, 9], [11, 9], [8, 6], [11, 6], [14, 9]]) c.rect(x, y, 2.6, 2.4); c.stroke(); });
__ic('layers', (c) => { for (const y of [14, 10, 6]) { c.beginPath(); c.moveTo(12, y - 3.5); c.lineTo(20, y); c.lineTo(12, y + 3.5); c.lineTo(4, y); c.closePath(); c.fill(); c.stroke(); } });
__ic('clock', (c) => { c.beginPath(); c.arc(12, 12, 8.5, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.moveTo(12, 7); c.lineTo(12, 12); c.lineTo(15.5, 14); c.stroke(); });
__ic('code', (c) => { c.beginPath(); c.moveTo(8.5, 7); c.lineTo(3.5, 12); c.lineTo(8.5, 17); c.moveTo(15.5, 7); c.lineTo(20.5, 12); c.lineTo(15.5, 17); c.moveTo(13.5, 5.5); c.lineTo(10.5, 18.5); c.stroke(); });
__ic('user', (c) => { c.beginPath(); c.arc(12, 8.5, 3.8, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.moveTo(4.5, 20); c.bezierCurveTo(4.5, 14.5, 19.5, 14.5, 19.5, 20); c.closePath(); c.fill(); c.stroke(); });
__ic('mail', (c) => { c.beginPath(); c.roundRect(3.5, 6, 17, 12, 1.4); c.fill(); c.stroke(); c.beginPath(); c.moveTo(4, 7); c.lineTo(12, 13); c.lineTo(20, 7); c.stroke(); });
__ic('terminal', (c) => { c.beginPath(); c.roundRect(3, 4.5, 18, 15, 1.6); c.fill(); c.stroke(); c.beginPath(); c.moveTo(6.5, 9); c.lineTo(9.5, 12); c.lineTo(6.5, 15); c.moveTo(11.5, 15.5); c.lineTo(16.5, 15.5); c.stroke(); });
__ic('upload', (c) => { c.beginPath(); c.moveTo(12, 16); c.lineTo(12, 4.5); c.moveTo(7.5, 9); c.lineTo(12, 4.5); c.lineTo(16.5, 9); c.moveTo(4.5, 15); c.lineTo(4.5, 19.5); c.lineTo(19.5, 19.5); c.lineTo(19.5, 15); c.stroke(); });
__ic('gauge', (c) => { c.beginPath(); c.arc(12, 14, 8.5, Math.PI, 0); c.stroke(); c.beginPath(); c.moveTo(12, 14); c.lineTo(17, 8.5); c.lineWidth *= 1.5; c.stroke(); c.lineWidth /= 1.5; c.beginPath(); c.arc(12, 14, 1.5, 0, 7); c.fill(); });
__ic('queue', (c) => { for (let i = 0; i < 4; i++) { c.beginPath(); c.roundRect(3.5 + i * 4.3, 6, 3.4, 12, .8); c.fill(); c.stroke(); } });
__ic('phone', (c) => { c.beginPath(); c.roundRect(7, 3, 10, 18, 2.2); c.fill(); c.stroke(); c.beginPath(); c.moveTo(10.5, 5.6); c.lineTo(13.5, 5.6); c.stroke(); });
__ic('plug', (c) => { c.beginPath(); c.moveTo(9, 3.5); c.lineTo(9, 8); c.moveTo(15, 3.5); c.lineTo(15, 8); c.stroke(); c.beginPath(); c.roundRect(6, 8, 12, 6, 2); c.fill(); c.stroke(); c.beginPath(); c.moveTo(12, 14); c.lineTo(12, 20.5); c.stroke(); });
__ic('eye', (c) => { c.beginPath(); c.moveTo(2.5, 12); c.bezierCurveTo(7, 5, 17, 5, 21.5, 12); c.bezierCurveTo(17, 19, 7, 19, 2.5, 12); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.arc(12, 12, 3, 0, 7); c.stroke(); });
__ic('bell', (c) => { c.beginPath(); c.moveTo(5, 17); c.bezierCurveTo(7, 15, 6.5, 12, 6.5, 10); c.bezierCurveTo(6.5, 3.5, 17.5, 3.5, 17.5, 10); c.bezierCurveTo(17.5, 12, 17, 15, 19, 17); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.arc(12, 19, 1.8, 0, Math.PI); c.stroke(); });
// an icon drawn at (x, y) (its top-left), size mm across: o.col (its line), o.fill (its fill, or none), o.w (line, in 24ths)
function icon(c, name, x, y, size, o) {
  o = o || {}; const f = ICONS[name]; if (!f) return;
  c.save(); c.translate(x, y); c.scale(size / 24, size / 24);
  c.strokeStyle = o.col ?? P.line; c.fillStyle = o.fill ?? 'rgba(0,0,0,0)'; c.__hole = o.hole ?? (o.fill ? '#00000000' : 'rgba(0,0,0,0)');
  c.lineWidth = o.w ?? 1.6; c.lineCap = 'round'; c.lineJoin = 'round';
  f(c); c.restore();
}

// ---- glow: a soft halo of colour (normal blending: it tints the cream, as the sheets' glows do) ----
function __halo() {
  return shared('halo', () => { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d'), g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.55)'); g.addColorStop(.7, 'rgba(255,255,255,.14)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; });
}
function glow(col, size, k) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: __halo(), color: col, transparent: true, opacity: k ?? .7, depthWrite: false, depthTest: true, toneMapped: false }));
  s.scale.set(size, size, 1); s.userData.noInk = true; s.userData.noAO = true; s.renderOrder = 5; s.material.userData.base = s.material.opacity; return s;
}
// a halo lying on the paper (a pool of light under a glowing thing)
function pool(col, size, k) {
  const m = new THREE.Mesh(shared('poolGeo', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), new THREE.MeshBasicMaterial({ map: __halo(), color: col, transparent: true, opacity: k ?? .5, depthWrite: false, toneMapped: false }));
  m.scale.set(size, 1, size); m.position.y = .08; m.userData.noInk = true; m.userData.flat = true; m.userData.noOwn = true; m.renderOrder = 2; m.customDepthMaterial = __noShadow; return m;
}

// ---- the studio ----
const __S = { key: null, fill: null, hemi: null, floor: null, catcher: null, comp: null, size: [0, 0], nrt: null, ink: null, aoPass: null };
function __room() {
  const room = new THREE.Scene(), R = 100;
  room.add(new THREE.Mesh(new THREE.BoxGeometry(R * 2, R * 2, R * 2), new THREE.MeshBasicMaterial({ color: new THREE.Color('#efe9dc').multiplyScalar(.75), side: THREE.BackSide })));
  const panel = (yaw, pitch, w, h, k) => { const y = yaw * Math.PI / 180, p = pitch * Math.PI / 180, d = R * .8; const m = new THREE.Mesh(new THREE.PlaneGeometry(w * d, h * d), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .98, .95).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(Math.sin(y) * Math.cos(p) * d, Math.sin(p) * d, Math.cos(y) * Math.cos(p) * d); m.lookAt(0, 0, 0); room.add(m); };
  panel(TUNE.keyYaw, TUNE.keyPitch, 1.2, 1.2, 2.2); panel(0, 85, 1.6, 1.6, 1.1);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(R * 2, R * 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(P.paper).multiplyScalar(.8) })); fl.rotation.x = -Math.PI / 2; fl.position.y = -R * .2; room.add(fl);
  return room;
}
// the paper: unlit cream (its colour exact), ruled with the isometric grid in world mm, lines one pixel wide at any distance
function __paper() {
  const m = new THREE.MeshBasicMaterial({ color: P.paper, toneMapped: false });
  m.onBeforeCompile = (s) => {
    s.uniforms.gridCol = { value: new THREE.Color(P.grid) }; s.uniforms.cell = { value: TUNE.gridCell }; s.uniforms.gridK = { value: TUNE.grid };
    m.userData.u = s.uniforms;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform vec3 gridCol; uniform float cell; uniform float gridK;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 gq = vW.xz / cell; vec2 fw = max(fwidth(gq), vec2(1e-5));
        vec2 gf = abs(fract(gq - 0.5) - 0.5) / fw;
        float gl = 1.0 - min(min(gf.x, gf.y), 1.0);
        float far = clamp(max(fw.x, fw.y) * 6.0 - 0.6, 0.0, 1.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, gridCol, gl * gridK * (1.0 - far));
        vec2 pg = floor(vW.xz * 0.9); float pn = fract(sin(dot(pg, vec2(12.9898, 78.233))) * 43758.5453); vec2 pg2 = floor(vW.xz * 0.11); float pn2 = fract(sin(dot(pg2, vec2(39.346, 11.135))) * 43758.5453);
        diffuseColor.rgb *= 1.0 - 0.022 * pn - 0.012 * pn2;`);
  };
  return m;
}
function setup(scene, renderer) {
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;
  // no tone mapping: the paper prints exactly P.paper, and the light is set so porcelain never clips
  renderer.toneMapping = THREE.NoToneMapping; renderer.toneMappingExposure = TUNE.exposure;
  scene.background = new THREE.Color(P.paper);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(__room(), .03).texture; scene.environmentIntensity = TUNE.env;
  scene.add(__S.hemi = new THREE.HemisphereLight(TUNE.sky, TUNE.ground, TUNE.hemi));
  const key = __S.key = new THREE.DirectionalLight(TUNE.keyColor, TUNE.key); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.radius = TUNE.shadowSoft; key.shadow.blurSamples = 20; key.shadow.bias = -.0004; key.shadow.normalBias = .4;
  scene.add(key, key.target);
  scene.add(__S.fill = new THREE.DirectionalLight(TUNE.fillColor, TUNE.fill)); scene.add(__S.fill.target);
  const fl = __S.floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), __paper());
  fl.scale.set(200000, 1, 200000); fl.position.y = -.2; fl.userData.noInk = true; fl.userData.flat = true; fl.userData.aoKeep = true; fl.name = 'paper'; fl.renderOrder = -10; scene.add(fl);
  const sc = __S.catcher = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: P.shadow, opacity: TUNE.shadow, depthWrite: false }));
  // (over the ground's prints, lawns and gravel and pads, and drawn after them: a shadow falls on those too)
  sc.scale.set(60000, 1, 60000); sc.position.y = 1.0; sc.receiveShadow = true; sc.userData.noInk = true; sc.userData.flat = true; sc.name = 'shadow-catcher'; sc.renderOrder = 2.6; scene.add(sc);
}
const __v = new THREE.Vector3(), __d = new THREE.Vector3();
function __fit(camera) {
  camera.getWorldDirection(__d);
  const t = __d.y < -.05 ? -camera.position.y / __d.y : 600, aim = __v.copy(camera.position).addScaledVector(__d, t);
  const half = camera.isOrthographicCamera ? Math.max(camera.right - camera.left, camera.top - camera.bottom) * .62 : Math.max(80, t * Math.tan(camera.fov * Math.PI / 360) * 1.9);
  const y = TUNE.keyYaw * Math.PI / 180, p = TUNE.keyPitch * Math.PI / 180, R = half * 4;
  const k = __S.key, s = k.shadow.camera;
  k.position.set(aim.x + Math.sin(y) * Math.cos(p) * R, aim.y + Math.sin(p) * R, aim.z + Math.cos(y) * Math.cos(p) * R); k.target.position.copy(aim);
  s.left = -half; s.right = half; s.top = half; s.bottom = -half; s.near = R * .1; s.far = R * 2.2; s.updateProjectionMatrix();
  k.shadow.radius = TUNE.shadowSoft * Math.max(.6, Math.min(2.2, 900 / half)); k.intensity = TUNE.key;
  const fy = TUNE.fillYaw * Math.PI / 180, fp = TUNE.fillPitch * Math.PI / 180;
  __S.fill.position.set(aim.x + Math.sin(fy) * Math.cos(fp) * R, aim.y + Math.sin(fp) * R, aim.z + Math.cos(fy) * Math.cos(fp) * R); __S.fill.target.position.copy(aim); __S.fill.intensity = TUNE.fill;
  __S.catcher.position.x = aim.x; __S.catcher.position.z = aim.z; __S.catcher.material.opacity = TUNE.shadow;
  __S.hemi.intensity = TUNE.hemi;
  const u = __S.floor.material.userData.u; if (u) { u.cell.value = TUNE.gridCell; u.gridK.value = TUNE.grid; }
  return half;
}
// the ink: lines where the depth steps back (silhouettes) and where the surface turns (creases), from a pass of
// normals and depth with prints, glows and the paper left out; drawn over the picture in P.line
const __INK = {
  uniforms: { tDiffuse: { value: null }, tNormal: { value: null }, tDepth: { value: null }, res: { value: new THREE.Vector2(1920, 1080) }, near: { value: 1 }, far: { value: 1000 },
    ortho: { value: 0 }, pxK: { value: .001 }, w: { value: 1 }, ink: { value: new THREE.Color() }, k: { value: 1 }, nT: { value: .2 }, dT: { value: 4 }, vig: { value: .05 }, bp: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform sampler2D tNormal; uniform sampler2D tDepth; uniform vec2 res; uniform float near; uniform float far;
    uniform float ortho; uniform float pxK; uniform float w; uniform vec3 ink; uniform float k; uniform float nT; uniform float dT; uniform float vig; uniform float bp;
    varying vec2 vUv;
    float lin(float d) { if (ortho > 0.5) return near + d * (far - near); return (near * far) / (far - d * (far - near)); }
    float D(vec2 uv) { return lin(texture2D(tDepth, uv).x); }
    vec3 N(vec2 uv) { return texture2D(tNormal, uv).xyz * 2.0 - 1.0; }
    float edgeAt(vec2 uv) {
      vec2 s = w / res;
      float d0 = D(uv); vec3 n0 = N(uv);
      float raw = texture2D(tDepth, uv).x;
      float px = ortho > 0.5 ? pxK : d0 * pxK;
      float thr = dT * px * w;
      float dl = D(uv - vec2(s.x, 0.0)), dr = D(uv + vec2(s.x, 0.0)), du = D(uv + vec2(0.0, s.y)), dd = D(uv - vec2(0.0, s.y));
      float dul = D(uv + vec2(-s.x, s.y)), ddr = D(uv + vec2(s.x, -s.y)), dur = D(uv + vec2(s.x, s.y)), ddl = D(uv + vec2(-s.x, -s.y));
      // the near side of a step back: this pixel is in front of where its neighbours fall away
      float lap = max(max(dl + dr - 2.0 * d0, du + dd - 2.0 * d0), max(dul + ddr - 2.0 * d0, dur + ddl - 2.0 * d0) * 0.7071);
      float de = raw > 0.99999 ? 0.0 : smoothstep(thr, thr * 1.8, lap);
      // an object against nothing (the paper is left out): its own rim
      float bg = 0.0;
      if (raw < 0.99999) { float fa = max(max(texture2D(tDepth, uv - vec2(s.x, 0.0)).x, texture2D(tDepth, uv + vec2(s.x, 0.0)).x), max(texture2D(tDepth, uv + vec2(0.0, s.y)).x, texture2D(tDepth, uv - vec2(0.0, s.y)).x)); bg = step(0.99999, fa); }
      float ne = 0.0;
      if (raw < 0.99999) {
        vec3 a = N(uv - vec2(s.x, 0.0)), b = N(uv + vec2(s.x, 0.0)), c = N(uv + vec2(0.0, s.y)), e = N(uv - vec2(0.0, s.y));
        ne = max(max(1.0 - dot(n0, a), 1.0 - dot(n0, b)), max(1.0 - dot(n0, c), 1.0 - dot(n0, e)));
        ne = smoothstep(nT, nT * 1.9, ne);
      }
      return max(max(de, bg), ne * 0.5);
    }
    void main() {
      vec4 col = texture2D(tDiffuse, vUv);
      vec2 h = 0.35 / res;
      float e = (edgeAt(vUv + vec2(-h.x, -h.y)) + edgeAt(vUv + vec2(h.x, -h.y)) + edgeAt(vUv + vec2(-h.x, h.y)) + edgeAt(vUv + vec2(h.x, h.y))) * 0.25;
      vec3 inked = mix(col.rgb, ink, clamp(e * k, 0.0, 1.0));
      // the blueprint (TUNE.bp): the paper Prussian blue, things a lighter blue by how dark they were, every line white
      if (bp > 0.001) {
        float l = dot(col.rgb, vec3(0.2126, 0.7152, 0.0722));
        vec3 base = mix(vec3(0.0137, 0.0612, 0.1845), vec3(0.075, 0.18, 0.40), clamp((0.9 - l) * 1.35, 0.0, 1.0));
        vec3 blue = mix(base, vec3(0.92, 0.95, 1.0), clamp(e * k * 1.25, 0.0, 1.0));
        inked = mix(inked, blue, bp);
      }
      col.rgb = inked;
      vec2 q = vUv - 0.5; col.rgb *= 1.0 - vig * smoothstep(0.35, 0.85, length(q * vec2(1.0, 0.75)) * 1.25);
      gl_FragColor = col;
    }`,
};
const __hidden = [];
function __inkPrepass(renderer, scene, camera, w, h) {
  if (!__S.nrt || __S.nrt.width !== w || __S.nrt.height !== h) {
    __S.nrt?.dispose?.();
    __S.nrt = new THREE.WebGLRenderTarget(w, h, { depthTexture: new THREE.DepthTexture(w, h), type: THREE.UnsignedByteType });
    __S.nmat = __S.nmat || new THREE.MeshNormalMaterial();
  }
  __hidden.length = 0;
  scene.traverseVisible(o => {
    const m = o.material, faint = m && !Array.isArray(m) && m.transparent && m.opacity < .4 && !m.transmission;
    if (o.userData.noInk || o.userData.flat || o.isSprite || o.isLine || o.isLineSegments2 || o.isLine2 || o.isPoints || faint) { o.visible = false; __hidden.push(o); }
  });
  const bg = scene.background, ov = scene.overrideMaterial, cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha();
  scene.background = null; scene.overrideMaterial = __S.nmat; renderer.setClearColor(0x8080ff, 1);
  const was = renderer.getRenderTarget(), sh = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
  renderer.setRenderTarget(__S.nrt); renderer.clear(); renderer.render(scene, camera); renderer.setRenderTarget(was);
  renderer.shadowMap.autoUpdate = sh; scene.background = bg; scene.overrideMaterial = ov; renderer.setClearColor(cc, ca);
  for (const o of __hidden) o.visible = true;
}
// what shows only at some scales (a room's furniture close up, a sheet's headings far out): o visible while the view
// is at most max (and at least min) cm tall
const __lod = [];
function lod(o, max, min) { __lod.push([o, max ?? Infinity, min ?? 0]); return o; }
// a stage's drawing (on one panel of a sheet, about x, z): shown far out, or while the view is on that panel; its
// neighbours stay out of a stage's picture (and out of its frame's cost)
const __stages = [];
function stageOf(o, x, z, near) { __stages.push([o, x, z, near ?? 4300]); return o; }
const __aimV = new THREE.Vector3(), __dirV = new THREE.Vector3();
// the evening (TUNE.dusk 0 → 1): the sun low and warm and weaker, the sky's light down, the paper a deep architectural
// slate-blue wash (2026-11-29: the creator's spec for Live's evening)
const __dusk = { key: new THREE.Color('#ffb47a'), paper: new THREE.Color('#6f7c93'), sky: new THREE.Color('#a2b1c8'), day: new THREE.Color(), skyDay: new THREE.Color() };
function render(renderer, scene, camera) {
  const oh = camera.isOrthographicCamera ? (camera.top - camera.bottom) / (camera.zoom || 1) : 0;
  for (const L of __lod) { const v = oh <= L[1] && oh >= L[2]; if (L[0].visible !== v) L[0].visible = v; }
  if (__stages.length) {
    camera.getWorldDirection(__dirV); const t = __dirV.y < -.05 ? -camera.position.y / __dirV.y : 0; __aimV.copy(camera.position).addScaledVector(__dirV, t);
    for (const [o, x, z, near] of __stages) { const dx = x - __aimV.x, dz = z - __aimV.z, sx = (dx - dz) * Math.SQRT1_2, sy = (dx + dz) * Math.SQRT1_2 * .5, v = oh > 6500 || Math.hypot(sx, sy) < near + oh * .15; if (o.visible !== v) o.visible = v; }
  }
  __fit(camera);
  const dk = Math.max(0, Math.min(1, TUNE.dusk || 0));
  __S.key.intensity = TUNE.key * (1 - .7 * dk); __S.key.color.set(TUNE.keyColor).lerp(__dusk.key, dk * .85);
  __S.hemi.intensity = TUNE.hemi * (1 - .45 * dk); __S.fill.intensity = TUNE.fill * (1 - .6 * dk); __S.hemi.color.set(TUNE.sky).lerp(__dusk.sky, dk);
  if (dk || __S.dusk) { __dusk.day.set(P.paper).lerp(__dusk.paper, dk); __S.floor.material.color.copy(__dusk.day); if (scene.background && scene.background.isColor) scene.background.copy(__dusk.day); __S.dusk = dk > 0; }
  scene.environmentIntensity = TUNE.env; renderer.toneMappingExposure = TUNE.exposure;
  const size = renderer.getDrawingBufferSize(new THREE.Vector2()), W = size.x, H = size.y;
  if (!__S.comp || __S.size[0] !== W || __S.size[1] !== H) {
    __S.comp?.dispose?.();
    const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
    const c = __S.comp = new ADD.EffectComposer(renderer, rt); c.setPixelRatio(1); c.setSize(W, H);
    c.addPass(__S.rp = new ADD.RenderPass(scene, camera));
    const ao = __S.aoPass = new ADD.GTAOPass(scene, camera, W, H); c.addPass(ao);
    // what is light, not a thing (glows, halos, panes: userData.noAO) stays out of the occlusion's surfaces
    const ov = ao._overrideVisibility.bind(ao), rv = ao._restoreVisibility.bind(ao), hid = [];
    ao._overrideVisibility = function () { ov(); scene.traverseVisible(o => { if ((o.isSprite || o.userData.noAO || o.isLineSegments2 || (o.userData.flat && !o.userData.aoKeep))) { o.visible = false; hid.push(o); } }); };
    ao._restoreVisibility = function () { rv(); for (const o of hid) o.visible = true; hid.length = 0; };
    c.addPass(__S.ink = new ADD.ShaderPass(__INK));
    c.addPass(new ADD.OutputPass());
    __S.size = [W, H];
  }
  // the normals and depth for the ink, at twice the picture's size so the lines come out smooth
  const ss = H > 1400 ? 1 : 2;
  if (TUNE.ink > 0) __inkPrepass(renderer, scene, camera, W * ss, H * ss);
  __S.rp.camera = camera; __S.aoPass.camera = camera;
  const r = Math.max(.5, Math.min(TUNE.aoRadius * 5, TUNE.aoRadius * (camera.isOrthographicCamera ? (camera.top - camera.bottom) / 600 : 1)));
  __S.aoPass.updateGtaoMaterial({ radius: r, distanceExponent: 1.5, thickness: r * 1.6, scale: 1, samples: 10 });
  __S.aoPass.blendIntensity = TUNE.ao; __S.aoPass.enabled = TUNE.ao > 0;
  scene.traverseVisible(o => { if (o.isLineSegments2 && !o.customDepthMaterial) o.customDepthMaterial = __noShadow; if (o.userData.noShadow && o.isMesh && !o.customDepthMaterial) o.customDepthMaterial = __noShadow; if (o.isLineSegments2 && o.material.resolution) { o.material.resolution.set(W, H); o.material.linewidth = (o.material.userData.px ?? TUNE.lineW) * H / 1080; } });
  const u = __S.ink.uniforms;
  u.tNormal.value = __S.nrt ? __S.nrt.texture : null; u.tDepth.value = __S.nrt ? __S.nrt.depthTexture : null;
  u.res.value.set(W * ss, H * ss); u.near.value = camera.near; u.far.value = camera.far; u.ortho.value = camera.isOrthographicCamera ? 1 : 0;
  u.pxK.value = camera.isOrthographicCamera ? (camera.top - camera.bottom) / camera.zoom / (H * ss) : 2 * Math.tan(camera.fov * Math.PI / 360) / (H * ss);
  u.w.value = TUNE.inkW * (H * ss) / 1080; u.ink.value.set(P.line); u.k.value = TUNE.ink; u.nT.value = TUNE.inkN; u.dT.value = TUNE.inkD; u.vig.value = TUNE.vignette; u.bp.value = Math.max(0, Math.min(1, TUNE.bp || 0));
  __S.ink.enabled = TUNE.ink > 0 && !!__S.nrt;
  __S.comp.render();
}


// ---- drafting's own pieces ----
function box(w, h, d, col, o) {
  const g = shared(`box${w}|${h}|${d}`, () => new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0));
  const m = new THREE.Mesh(g, __m(col)); m.castShadow = !(o && o.noCast); m.receiveShadow = true; return m;
}
function dotted(pts, o) {
  o = o || {};
  const g = new LINES.LineSegmentsGeometry(); g.setPositions(pts.flat ? pts.flat() : pts);
  const m = new LINES.LineMaterial({ color: o.col || P.line, linewidth: o.w || 1, worldUnits: false, dashed: true, dashSize: o.dash ?? 8, gapSize: o.gap ?? 9, dashScale: 1, transparent: true, opacity: o.opacity ?? .85 });
  m.userData.px = o.w || 1;
  const l = new LINES.LineSegments2(g, m); l.computeLineDistances(); l.isLine2 = true; l.userData.noInk = true; l.userData.noAO = true; l.castShadow = false; l.customDepthMaterial = __noShadow; l.name = o.name || 'dotted'; return l;
}
// a white scale figure, as the sheets draw them: slim legs, a torso narrowing to the waist, arms at the sides, a head
// on a neck; matte white, inked by the pass
function figure(o) {
  o = o || {}; const k = (o.h ?? 175) / 175, g = new THREE.Group(), white = mat('#fbfaf7', { rough: 1, emissive: '#ffffff', ei: .32 }), walk = o.pose === 'walk' ? .28 : 0;
  const part = (geo, x, y, z, rx, rz) => { const m = new THREE.Mesh(geo, white); m.position.set(x, y, z); m.rotation.x = rx || 0; m.rotation.z = rz || 0; m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
  const leg = shared('fig-leg2', () => new THREE.CapsuleGeometry(7.2, 72, 4, 12).translate(0, -42, 0)), arm = shared('fig-arm2', () => new THREE.CapsuleGeometry(4.6, 54, 4, 10).translate(0, -30, 0));
  const torso = shared('fig-torso', () => new THREE.LatheGeometry([[0, 0], [11, 0], [13, 14], [17, 44], [18, 52], [10, 58], [0, 58]].map(([r, y]) => new THREE.Vector2(r, y)), 18).scale(1, 1, .62));
  const head = shared('fig-head2', () => new THREE.SphereGeometry(10.5, 18, 14).scale(.9, 1.05, .95)), neck = shared('fig-neck', () => new THREE.CylinderGeometry(4.5, 5, 10, 10));
  part(leg, 0, 90, -7.5, walk * .6, 0); part(leg, 0, 90, 7.5, -walk * .6, 0);
  part(torso, 0, 88, 0).rotation.y = Math.PI / 2;
  part(arm, 0, 142, -19, -walk * .9, .05); part(arm, 0, 142, 19, walk * .9, -.05);
  part(neck, 0, 150, 0); part(head, 0, 165, 0);
  g.scale.setScalar(k); g.rotation.y = o.turn ?? 0; g.name = 'figure'; return g;
}
// trees drawn as ink outlines on paper white, facing the camera (sprites: never inked, never shadowed)
const __treeTex = new Map();
function __treeCanvas(kind, seed) {
  const key = kind + seed + 'v6'; if (__treeTex.has(key)) return __treeTex.get(key);
  const W = 512, Ht = 640, cv = document.createElement('canvas'); cv.width = W; cv.height = Ht;
  const c = cv.getContext('2d'), r = rng(seed * 7919 + 13); c.lineCap = 'round'; c.lineJoin = 'round';
  c.strokeStyle = P.line; c.fillStyle = '#fbfaf7';
  const trunk = (x0, y0, x1, y1, w) => { c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2 + (r() - .5) * 20, (y0 + y1) / 2, x1, y1); c.stroke(); };
  if (kind === 'pine') {
    c.lineWidth = 3.2; trunk(W / 2, Ht - 6, W / 2, 60, 4);
    const tiers = 9; for (let i = 0; i < tiers; i++) {
      const y = 70 + i * (Ht - 150) / tiers, wv = 30 + i * 22 + r() * 10;
      c.beginPath(); c.moveTo(W / 2, y - 26); c.lineTo(W / 2 - wv, y + 34); c.quadraticCurveTo(W / 2, y + 22, W / 2 + wv, y + 34); c.closePath(); c.lineWidth = 2.6; c.fill(); c.stroke();
    }
  } else {
    // a trunk that forks into branches, then a lobed canopy over it (round) or the branches alone (bare)
    const cx = W / 2, top = kind === 'bare' ? 70 : 120;
    trunk(cx, Ht - 4, cx + (r() - .5) * 16, Ht * .5, 7);
    const forks = [];
    for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i / 6 - .5) * 1.9 + (r() - .5) * .3, len = 120 + r() * 120; const x0 = cx + (r() - .5) * 10, y0 = Ht * .52 - r() * 40; forks.push([x0, y0, x0 + Math.cos(a) * len, y0 + Math.sin(a) * len]); }
    if (kind === 'bare') { for (const [a, b, x, y] of forks) { trunk(a, b, x, y, 3.4); for (let j = 0; j < 3; j++) trunk(x, y, x + (r() - .5) * 90, y - 30 - r() * 60, 1.8); } }
    else {
      // the crown, as the sheets draw it: one loose outline of uneven lobes round paper white, the trunk forking up
      // into it and its branches drawn over the white, short strokes for the lobes on the shade side
      const R = 168, cy = top + R + 4, n = 9 + Math.floor(r() * 4), amp = Array.from({ length: n }, () => .1 + r() * .14), ph = r() * 6;
      const rad = (a) => { const u = ((a + ph) / (Math.PI * 2) * n % n + n) % n, i = Math.floor(u), f = u - i; return R * (.76 + amp[i] * Math.sin(Math.PI * f) + .03 * Math.sin(a * 3 + ph)); };
      const pts = []; for (let i = 0; i <= 360; i++) { const a = i / 360 * Math.PI * 2, d = rad(a); pts.push([cx + Math.cos(a) * d * 1.06, cy + Math.sin(a) * d * .92]); }
      c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fillStyle = '#fbfaf6'; c.fill();
      c.strokeStyle = 'rgba(58,53,48,.95)'; const fy = cy + R * .38;
      trunk(cx, Ht - 4, cx + (r() - .5) * 8, fy, 5.5);
      for (const [dx, dy, w] of [[-92, -118, 3], [84, -126, 3], [-8, -176, 2.6], [-138, -44, 2], [130, -52, 2], [40, -150, 1.8]]) { const ex = cx + dx * (.82 + r() * .3), ey = fy + dy * (.82 + r() * .3); trunk(cx, fy + 8, ex, ey, w); trunk(ex, ey, ex + (r() - .5) * 60, ey - 22 - r() * 30, w * .55); }
      // the outline in two runs with a small gap, as a pen lifted once
      c.lineWidth = 2.8; c.strokeStyle = 'rgba(58,53,48,.92)'; const gap = Math.floor(r() * 300);
      for (const [a0, len] of [[gap + 8, 200], [gap + 214, 140]]) { c.beginPath(); for (let i = 0; i <= len; i++) { const [x, y] = pts[(a0 + i) % 360]; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
      c.lineWidth = 1.6; c.strokeStyle = 'rgba(58,53,48,.4)';
      for (let k = 0; k < 4; k++) { const a = .3 + k * .45 + r() * .2, d = rad(a) * (.66 + r() * .1), x = cx + Math.cos(a) * d * 1.06, y = cy + Math.sin(a) * d * .92; c.beginPath(); c.arc(x, y, 16 + r() * 12, a + 1.9, a + 3.6); c.stroke(); }
    }
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; __treeTex.set(key, t); return t;
}
function inkTree(o) {
  o = o || {}; const H = o.h ?? 900, s = new THREE.Sprite(new THREE.SpriteMaterial({ map: __treeCanvas(o.kind ?? 'round', o.seed ?? 1), transparent: true, alphaTest: .02, toneMapped: false }));
  s.center.set(.5, 0); s.scale.set(H * .8, H, 1); s.userData.noInk = true; s.userData.noAO = true; s.userData.flat = true; s.name = 'tree'; lod(s, 1e9, 1700); return s;
}
function canopyTree(o) {
  // soft round canopies in two tones (refs/1-neighbourhood, sheet-a's last panel): a slim trunk, three smooth lobes
  o = o || {}; const H = o.h ?? 700, r = rng((o.seed ?? 1) * 31 + 7), g = new THREE.Group();
  const t = new THREE.Mesh(shared('tree-trunk', () => new THREE.CylinderGeometry(5, 8, 1, 8).translate(0, .5, 0)), mat(P.trunk)); t.scale.y = H * .5; t.castShadow = true; g.add(t);
  const light = o.col ?? P.foliage, deep = o.deep ?? P.foliageDeep;
  for (let i = 0; i < 3; i++) { const R = H * (.21 - i * .028); const m = new THREE.Mesh(shared('tree-lobe', () => new THREE.IcosahedronGeometry(1, 3)), mat(i === 1 ? deep : light, { rough: 1 }));
    m.scale.set(R * (1 + r() * .18), R * (.9 + r() * .15), R * (1 + r() * .18)); m.position.set((r() - .5) * R * .9, H * (.62 + i * .1), (r() - .5) * R * .9); m.castShadow = true; m.receiveShadow = true; g.add(m); }
  g.name = 'tree'; return g;
}
// contour lines on the paper: a smooth height field (o.hills) cut into levels every o.step, every fifth heavier; o.holes
// (pads) left blank
function contours(w, d, o) {
  o = o || {}; const hills = o.hills ?? [[-w * .3, -d * .2, w * .35, 6], [w * .3, d * .25, w * .3, 4], [0, -d * .45, w * .25, 3]];
  const field = (x, z) => hills.reduce((a, [hx, hz, R, h]) => a + h * Math.exp(-((x - hx) ** 2 + (z - hz) ** 2) / (R * R)), 0) + (o.tilt ?? 0) * x / w;
  return decal(w, d, (c) => {
    const N = 220, sx = w / N, sz = d / N, step = o.step ?? .45, vals = [];
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) vals.push(field(-w / 2 + i * sx, -d / 2 + j * sz));
    const lo = Math.min(...vals), hi = Math.max(...vals);
    for (let lv = Math.ceil(lo / step) * step, n = 0; lv < hi; lv += step, n++) {
      const major = Math.round(lv / step) % 5 === 0; c.strokeStyle = major ? 'rgba(47,43,39,.42)' : 'rgba(47,43,39,.3)'; c.lineWidth = major ? 5.5 : 3.6; c.beginPath();
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const v = [vals[j * (N + 1) + i], vals[j * (N + 1) + i + 1], vals[(j + 1) * (N + 1) + i + 1], vals[(j + 1) * (N + 1) + i]];
        const pts = [], corner = [[0, 0], [1, 0], [1, 1], [0, 1]];
        for (let e = 0; e < 4; e++) { const a = v[e], b = v[(e + 1) % 4]; if ((a < lv) !== (b < lv)) { const t = (lv - a) / (b - a), p = corner[e], q = corner[(e + 1) % 4]; pts.push([(i + p[0] + (q[0] - p[0]) * t) * sx, (j + p[1] + (q[1] - p[1]) * t) * sz]); } }
        if (pts.length >= 2) { c.moveTo(pts[0][0], pts[0][1]); c.lineTo(pts[1][0], pts[1][1]); if (pts.length === 4) { c.moveTo(pts[2][0], pts[2][1]); c.lineTo(pts[3][0], pts[3][1]); } }
      }
      c.stroke();
    }
    // the pads cut out of the lines, and a soft fade at the edges into the paper
    c.globalCompositeOperation = 'destination-out';
    for (const [x, z, pw, pd] of o.holes ?? []) c.fillRect(w / 2 + x - pw / 2, d / 2 + z - pd / 2, pw, pd);
    for (const poly of o.polys ?? []) { c.beginPath(); poly.forEach(([x, z], i) => i ? c.lineTo(w / 2 + x, d / 2 + z) : c.moveTo(w / 2 + x, d / 2 + z)); c.closePath(); c.fill(); }
    const fade = Math.min(w, d) * .22;
    for (const [x0, y0, x1, y1, rx, ry, rw, rh] of [[0, 0, fade, 0, 0, 0, fade, d], [w, 0, w - fade, 0, w - fade, 0, fade, d], [0, 0, 0, fade, 0, 0, w, fade], [0, d, 0, d - fade, 0, d - fade, w, fade]]) {
      const gr = c.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(rx, ry, rw, rh);
    }
    c.globalCompositeOperation = 'source-over';
  }, { ppu: o.ppu ?? 1.2, lit: false, y: o.y ?? 0, order: 0 });
}
function stipple(w, d, o) {
  o = o || {}; const r = rng(o.seed ?? 3);
  return decal(w, d, (c) => {
    c.fillStyle = o.col ?? 'rgba(47,43,39,.38)'; const n = Math.round(w * d / 10000 * (o.dots ?? 260));
    for (let i = 0; i < n; i++) { const s = .7 + r() * 1.6; c.beginPath(); c.arc(r() * w, r() * d, s, 0, 7); c.fill(); }
  }, { ppu: o.ppu ?? 2, y: o.y ?? 0, order: 1, lit: false });
}
