/* RECIPE — Ceramic Drafting (3D)
   A studio product render on a drafting sheet (the creator's "Under the Hood" reference sheets, 2026-12-03,
   docs/under-the-hood/ep1/refs): matte anodized ceramic hardware in warm off-white on an endless warm paper floor ruled
   with a square grid (major and minor), lit by one large soft key from the upper left and a cool fill, soft grounded
   shadows, no drawn outlines. Two weights tell what lasts from what passes: what is permanent is opaque and heavy
   (ceramic, stone-steel), what is fast or passing is frosted glass. Colour is a meaning and nothing else: teal a valid,
   healthy, active thing (and rider 4821), crimson a fault, a block, contention (and bots), ink for type and rider 7103.
   Type lives in the world, never over it: printed on hardware faces, on cards, or flush on the floor (JetBrains Mono,
   face 'code'; Mona Sans bold, face 'strong', for short hardware names). Camera: perspective, four rigs (hero 3/4
   50 mm, macro 85 mm with a shallow depth of field, flat top-down, low-angle 35 mm). A power cut is a state of the
   studio (LIVE.dark): the lights fall to 5% and only what glows is left.
   Units: 1 unit = 1 mm; y is up, the floor is y = 0; everything stands on it, centred on x and z.
   Helpers:
     mat(col, o) matte ceramic (shared; o.own: a fresh one to animate) · stoneMat() heavy stone-steel · steelMat()
     machined steel · glassMat(tint, o) frosted glass · crimsonGlass(o) barrier glass lit from inside ·
     glowMat(col, k) lit from inside · inkMat(col) flat ink
     slab(w, h, d, col, o) block with softly bevelled edges: o.r its corners seen from above, o.b its top edge, o.bb its foot
     disc(r, h, col, o) cylinder (o.b, o.bb) · prism(pts [[x, z]…], h, col, o) any outline
     plate(pts [[x, y]…], t, col, o) an outline in the front plane, t deep along z, standing on y 0
     lathe(profile [[r, y]…], col, o) · tube(points, r, col, o) · ball(r, col, o) · rod(a, b, r, col)
     decal(w, d, draw, o) a canvas print lying on y = o.y (draw(c, w, d, state) in mm, (0, 0) its far-left corner);
     o.lit false: unlit ink (floor ink, a screen); o.glow k: lit from inside (bloom above 1)
     decalFront(w, h, draw, o) standing, facing +z; redecal(m, state) paints it again when state changed
     floorInk(w, d, draw, o) flush 2D ink on the floor: unlit, no shadow, 1 mm up
     write(c, s, x, y, px, o) the look's type on a canvas (o.face code | strong | label, o.col, o.align, o.base)
     emboss(s, px, depth, col, o) raised words lying on y = 0 reading along x
     icon(c, name, x, y, size, o) a line icon on a canvas (ICONS: its names) · glow(col, size, k) a soft halo ·
     pool(col, size, k) a halo lying on the floor
     fadeTo(o, a) · ease(k), eio(k), snap(k) (fast in, crisp settle), rng(seed)
   LIVE (set every frame by the take's `studio` part): dark 0 → 1 the power cut; blur 0 → 1 the depth of field
   (focus: mm to what is sharp, 0 = what the camera looks at); rain 0 → 1.
   Blender: name the parts that move (o.name) so the round trip keeps them. */
const P = {
  // the sheet (the creator's tokens, 2026-12-03)
  paper: '#F4F2EC', gridMajor: '#D6D2C8', gridMinor: '#E7E4DC', shadow: '#6f6a5e', blackout: '#14171C', blackoutGrid: '#20252C',
  // hardware
  clay: '#ECEAE3', clayDeep: '#DEDBD2', stone: '#D1CDC3', stoneDeep: '#BDB8AC', steel: '#4A4E57', steelDeep: '#383B43',
  // ink
  ink: '#1B1E23', inkSoft: '#6C727D', inkFaint: '#A5A9B0', line: '#1B1E23',
  // meaning
  teal: '#1E9B8A', tealDeep: '#177A6D', tealSoft: '#A9DAD2', tealGlow: '#4FD1C5',
  crimson: '#D94848', crimsonDeep: '#B43838', crimsonSoft: '#F1B9B4', crimsonGlow: '#FF5A52', crimsonGlass: '#E04F4F',
  glass: '#EDF4F2', glassEdge: '#D8F3EE', screen: '#F6F4EE', screenDark: '#22262C', slate: '#1C222B',
};
// TUNE: the look's settings (a look patch turns them). Light: key (strength), keyColor, keyYaw / keyPitch (where it
// comes from, degrees: yaw 0 from +z, -90 from -x), fill (the cool lift from the other side), hemi, env. Shadow: shadow
// (how dark), shadowSoft (blur). ao, aoRadius (mm): contact shading. Paper: gridCell (mm, the major rule), gridSub
// (minor rules a cell), grid (rule strength). Lens: coc the largest circle of confusion as a share of the picture's
// width, band the share of the focus distance that stays sharp; bloom, bloomRadius, bloomAt (what glows blooms above it).
const TUNE = {
  exposure: 1.0, key: 2.3, keyColor: '#ffffff', keyYaw: -52, keyPitch: 50, fill: .5, fillColor: '#e9f0ff', fillYaw: 62, fillPitch: 34,
  hemi: .95, sky: '#fbfaf6', ground: '#dfdcd5', env: .3,
  shadow: .2, shadowSoft: 14, ao: .62, aoRadius: 16,
  gridCell: 100, gridSub: 4, grid: 1, vignette: .06,
  coc: .012, band: .05, bloom: .5, bloomRadius: .55, bloomAt: 1.02,
  darkLight: .05,
};
const LIVE = { dark: 0, blur: 0, focus: 0, rain: 0 };
function rng(seed) { let a = seed | 0; return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function ease(k) { const e = Math.max(0, Math.min(1, k)); return 1 - Math.pow(1 - e, 3); }
function snap(k) { const e = Math.max(0, Math.min(1, k)); return 1 - Math.pow(1 - e, 5); }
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
const __halfShadow = (() => { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'void main() {\n  if (mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y) * 2.0, 3.0) > 0.5) discard;'); }; return m; })();
function softShadow(o) { o.traverse(m => { if (m.isMesh) m.customDepthMaterial = __halfShadow; }); return o; }
function shared(key, make) { if (!__shared.has(key)) __shared.set(key, make()); return __shared.get(key); }

// ---- materials: matte anodized ceramic, each made once (o.own: a material of its own, to animate) ----
const __mats = new Map();
function mat(col, o) {
  o = o || {};
  const make = () => new THREE.MeshStandardMaterial({ color: col, roughness: o.rough ?? .58, metalness: o.metal ?? .05, envMapIntensity: o.env ?? .5,
    ...(o.emissive && { emissive: o.emissive, emissiveIntensity: o.ei ?? 1 }), ...(o.transparent && { transparent: true, opacity: o.opacity ?? 1, depthWrite: o.depthWrite ?? true }), ...(o.side && { side: o.side }) });
  if (o.own) return make();
  const key = col + JSON.stringify(o);
  if (!__mats.has(key)) __mats.set(key, make());
  return __mats.get(key);
}
// frosted ephemeral glass: milky, see-through, what is behind it blurred, a thin pale-teal absorption at its edges
function glassMat(tint, o) {
  o = o || {};
  const make = () => new THREE.MeshPhysicalMaterial({ color: tint || P.glass, roughness: o.rough ?? .22, metalness: 0, transmission: o.trans ?? .88, thickness: o.thick ?? 26, ior: o.ior ?? 1.45, envMapIntensity: o.env ?? .9,
    attenuationColor: new THREE.Color(o.att || P.glassEdge), attenuationDistance: o.attD ?? 90, specularIntensity: .9, clearcoat: o.coat ?? .35, clearcoatRoughness: .18, side: THREE.FrontSide,
    ...(o.emissive && { emissive: o.emissive, emissiveIntensity: o.ei ?? .5 }) });
  if (o.own) { const m = make(); m.userData.own = true; return m; }
  const key = 'glass' + (tint || '') + JSON.stringify(o);
  if (!__mats.has(key)) __mats.set(key, make());
  return __mats.get(key);
}
// crimson barrier glass: a red volume lit from inside, so a fault reads at once
function crimsonGlass(o) { o = o || {}; return glassMat(o.tint ?? '#ffc9c2', { rough: o.rough ?? .16, trans: o.trans ?? .82, ior: 1.48, att: '#E23A3A', attD: o.attD ?? 22, thick: o.thick ?? 30, emissive: '#E03C3C', ei: o.ei ?? .3, coat: .5, ...(o.own && { own: true }) }); }
// clear glass: a thin pane what lies behind shows through (floor ink and dashed paths too, which frosted glass hides)
function clearGlass() { if (!__mats.has('clearGlass')) { const m = new THREE.MeshPhysicalMaterial({ color: '#C9E4DD', roughness: .1, metalness: 0, transparent: true, opacity: .48, envMapIntensity: 1.15, clearcoat: .6, clearcoatRoughness: .12, depthWrite: false }); m.userData.pane = true; __mats.set('clearGlass', m); } return __mats.get('clearGlass'); }
// teal glass: an active, valid thing held in glass (a live slot, a verified seal)
function tealGlass(o) { o = o || {}; return glassMat('#cdeee8', { rough: .2, trans: .86, att: P.tealGlow, attD: o.attD ?? 40, thick: o.thick ?? 26, emissive: P.tealGlow, ei: o.ei ?? .35, ...(o.own && { own: true }) }); }
// heavy stone-steel (what is permanent) and machined steel (bars, bolts)
function stoneMat(o) { return mat((o && o.col) || P.stone, { rough: .45, metal: .15, env: .55, ...(o || {}) }); }
function steelMat(o) { return mat((o && o.col) || P.steel, { rough: .34, metal: .72, env: .9, ...(o || {}) }); }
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
  if (o.edges === true) {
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
  o = o || {}; const r = o.r ?? Math.min(12, Math.min(w, d) * .08), b = o.b ?? Math.min(5, Math.min(h, w, d) * .12), bb = o.bb ?? Math.min(b, 1.2);
  const key = `slab${w}|${h}|${d}|${r}|${b}|${bb}|${o.n ?? ''}|${o.edges ?? ''}`, make = () => sweepGeo(rrectPts(w, d, r, o.n), __profile(h, b, bb, o.pn), { edges: o.edges });
  return __mesh(o.fresh ? make() : shared(key, make), col);
}
// a rounded cylinder r, h tall (o.b its top edge, o.bb its foot)
function disc(r, h, col, o) {
  o = o || {}; const b = o.b ?? Math.min(h / 2, 4, r * .12), bb = o.bb ?? Math.min(b, 1.2), key = `disc${r}|${h}|${b}|${bb}|${o.seg ?? ''}|${o.edges ?? ''}`;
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
  if (o.glow && m.material.isMeshBasicMaterial) m.material.color.setScalar(o.glow);
  if (o.lit === false && !o.glow) m.userData.dim = 1;
  if (o.solid) { m.material.transparent = false; m.material.alphaTest = .08; m.material.alphaToCoverage = true; m.material.depthWrite = false; }
  m.userData.print = { cv, k, w, d, draw, want: null };
  redecal(m, o.state ?? null);
  return m;
}
// flush 2D ink on the floor (dashed paths, sparklines, floor words): unlit, 1 mm up, no shadow
function floorInk(w, d, draw, o) { o = o || {}; const m = decal(w, d, draw, { ...o, lit: false, y: (o.y ?? 0) + 1 }); m.receiveShadow = false; m.userData.noAO = true; return m; }
function decalFront(w, h, draw, o) { const m = decal(w, h, draw, o); m.geometry = m.geometry.clone(); m.geometry.rotateX(Math.PI / 2); m.position.set(0, h / 2 + (o?.y ?? 0), (o?.z ?? 0) + .03); return m; }
// ink standing in the air (a label that faces the viewer, or a print on a thing's face): unlit, no shadow
function standInk(w, h, draw, o) { o = o || {}; const m = decalFront(w, h, draw, { ...o, lit: false }); m.receiveShadow = false; m.userData.noAO = true; m.position.y = o.y ?? 0; return m; }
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
__ic('card', (c) => { c.beginPath(); c.roundRect(2.5, 5.5, 19, 13, 2); c.fill(); c.stroke(); c.beginPath(); c.moveTo(2.5, 10); c.lineTo(21.5, 10); c.lineWidth *= 1.7; c.stroke(); c.lineWidth /= 1.7; c.beginPath(); c.moveTo(5.5, 14.5); c.lineTo(10.5, 14.5); c.stroke(); });
__ic('steer', (c) => { c.beginPath(); c.arc(12, 12, 8.6, 0, 7); c.stroke(); c.beginPath(); c.arc(12, 12, 2.4, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.moveTo(3.6, 11); c.lineTo(9.7, 11.6); c.moveTo(20.4, 11); c.lineTo(14.3, 11.6); c.moveTo(12, 14.4); c.lineTo(12, 20.4); c.stroke(); });
__ic('tag', (c) => { c.beginPath(); c.moveTo(3.5, 12); c.lineTo(11, 4.5); c.lineTo(20, 4.5); c.lineTo(20, 13.5); c.lineTo(12.5, 21); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.arc(16.3, 8.2, 1.5, 0, 7); c.stroke(); });
__ic('car', (c) => { c.beginPath(); c.moveTo(2.5, 16); c.lineTo(2.5, 12.5); c.bezierCurveTo(2.5, 11.4, 5.5, 11.2, 6.5, 11); c.lineTo(8.6, 7.6); c.lineTo(15.6, 7.6); c.lineTo(18, 11); c.bezierCurveTo(20.5, 11.3, 21.5, 12, 21.5, 13.2); c.lineTo(21.5, 16); c.closePath(); c.fill(); c.stroke(); for (const x of [7, 17]) { c.beginPath(); c.arc(x, 16.2, 2.1, 0, 7); c.save(); c.fillStyle = c.strokeStyle; c.fill(); c.restore(); } });
__ic('book', (c) => { c.beginPath(); c.roundRect(4.5, 3.5, 15, 17, 1.6); c.fill(); c.stroke(); c.beginPath(); c.moveTo(8, 3.5); c.lineTo(8, 20.5); c.moveTo(10.8, 8.5); c.lineTo(16.5, 8.5); c.moveTo(10.8, 12); c.lineTo(16.5, 12); c.moveTo(10.8, 15.5); c.lineTo(14.5, 15.5); c.stroke(); });
__ic('out', (c) => { c.beginPath(); c.moveTo(4, 12); c.lineTo(19, 12); c.moveTo(13.5, 6.5); c.lineTo(19.5, 12); c.lineTo(13.5, 17.5); c.lineWidth *= 1.5; c.stroke(); c.lineWidth /= 1.5; });
__ic('back', (c) => { c.beginPath(); c.moveTo(20, 12); c.lineTo(5, 12); c.moveTo(10.5, 6.5); c.lineTo(4.5, 12); c.lineTo(10.5, 17.5); c.lineWidth *= 1.5; c.stroke(); c.lineWidth /= 1.5; });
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

// ---- models: built in Blender (blender/models/uth/kit.py, through the Blender MCP server) or generated and cleaned
// there, kept as GLB files in the mesh library (scenes/models). A model is built in metres and wears the look's
// materials by the name of each of its Blender materials (SKIN), so the look stays in one place ----
const SKIN = {
  ceramic: () => mat(P.clay), ceramic_deep: () => mat(P.clayDeep), stone: () => stoneMat(), stone_deep: () => stoneMat({ col: P.stoneDeep }), steel: () => steelMat(),
  ink: () => mat(P.ink, { rough: .62, env: .35 }), slate: () => mat(P.inkSoft, { rough: .6 }), teal: () => mat(P.teal, { rough: .5 }), crimson_solid: () => mat(P.crimson, { rough: .5 }),
  window: () => mat('#8A9098', { rough: .42, env: .3 }),
  glass: () => glassMat(), clear_glass: () => clearGlass(), crimson: () => crimsonGlass({ tint: '#E2504C', trans: .5, attD: 12, thick: 50, rough: .12, ei: .08 }), crimson_core: () => glowMat(P.crimsonGlow, 1.1), teal_glass: () => tealGlass(), steel_light: () => mat('#DCDDDD', { rough: .4, metal: .3, env: .8 }),
  paper: () => mat('#EDEBE4', { rough: .92, env: .15 }),
  screen: () => mat(P.screen, { rough: .32, env: .7 }), screen_dark: () => mat(P.screenDark, { rough: .3, env: .8 }),
  glow_teal: () => glowMat(P.tealGlow, 1.6), glow_crimson: () => glowMat(P.crimsonGlow, 1.6), glow_white: () => glowMat('#fff6e2', 1.5),
};
// src: the file as the mesh library names it ("models/<name>.glb"); o.skin {material name: material or () => material}
// over SKIN; o.scale (1000: metres → mm); o.ready(group, model) once it has loaded. Its named objects are then in
// group.userData.parts, and group.userData.ready is true.
const __modelGlass = new Map();
function model(src, o) {
  o = o || {};
  const g = new THREE.Group(); g.userData.ready = false; g.userData.parts = {};
  g.add(MODELS.load('/scenes/' + src, (m) => {
    m.scale.setScalar(o.scale ?? 1000);
    m.traverse(q => {
      if (q.name) g.userData.parts[q.name] = q;
      if (!q.isMesh) return;
      const name = String((q.material && q.material.name) || '').replace(/\.\d+$/, ''), mk = (o.skin && o.skin[name]) || SKIN[name];
      if (mk) q.material = typeof mk === 'function' ? mk(q) : mk;
      // a model is built in metres and drawn 1000 times larger: three.js scales a glass's thickness by its object's
      // scale, so the thickness is taken back down (a shared glass gets one copy for models)
      const pm = q.material; if (pm && pm.isMeshPhysicalMaterial && pm.transmission > 0 && !pm.userData.forModel) {
        const sc = o.scale ?? 1000;
        if (pm.userData.own) { pm.thickness /= sc; pm.userData.forModel = true; }
        else { if (!__modelGlass.has(pm)) { const c = pm.clone(); c.thickness = pm.thickness / sc; c.userData = { ...pm.userData, forModel: true }; __modelGlass.set(pm, c); } q.material = __modelGlass.get(pm); }
      }
      q.castShadow = true; q.receiveShadow = true; if (q.material.isMeshPhysicalMaterial && q.material.transmission > 0) q.customDepthMaterial = __halfShadow;
    });
    g.userData.ready = true; if (o.ready) o.ready(g, m);
  }));
  return g;
}

// a model drawn many times: its first mesh as an InstancedMesh of n (its geometry in mm, the model's own material),
// added to the returned group once it has loaded; then(im) is called with it
function instanced(src, n, then, o) {
  const g = new THREE.Group(); g.userData.ready = false;
  model(src, { ...(o || {}), ready: (grp, m) => {
    let mesh = null; m.traverse(q => { if (q.isMesh && !mesh) mesh = q; }); if (!mesh) return;
    const M = new THREE.Matrix4(); for (let q = mesh; q; q = q === m ? null : q.parent) { q.updateMatrix(); M.premultiply(q.matrix); }
    const im = new THREE.InstancedMesh(mesh.geometry.clone().applyMatrix4(M), mesh.material, n);
    im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; g.add(im); g.userData.im = im; g.userData.ready = true; if (then) then(im);
  } });
  return g;
}

// ---- the studio: one large soft key from the upper left, a cool fill, the paper's bounce ----
const __S = { key: null, fill: null, hemi: null, floor: null, catcher: null, ao: null, bloom: null };
function __room() {
  const room = new THREE.Scene(), R = 100;
  room.add(new THREE.Mesh(new THREE.BoxGeometry(R * 2, R * 2, R * 2), new THREE.MeshBasicMaterial({ color: new THREE.Color('#f1ede4').multiplyScalar(.72), side: THREE.BackSide })));
  const panel = (yaw, pitch, w, h, col, k) => { const y = yaw * Math.PI / 180, p = pitch * Math.PI / 180, d = R * .8; const m = new THREE.Mesh(new THREE.PlaneGeometry(w * d, h * d), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(Math.sin(y) * Math.cos(p) * d, Math.sin(p) * d, Math.cos(y) * Math.cos(p) * d); m.lookAt(0, 0, 0); room.add(m); };
  panel(TUNE.keyYaw, TUNE.keyPitch, 1.5, 1.2, '#fff6ea', 2.3);      // the key: a large soft box, upper left
  panel(TUNE.fillYaw, TUNE.fillPitch, 1.0, .8, '#e6eeff', .9);       // the cool fill, upper right
  panel(0, 88, 1.8, 1.8, '#ffffff', 1.0);                             // the ceiling
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(R * 2, R * 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(P.paper).multiplyScalar(.82) })); fl.rotation.x = -Math.PI / 2; fl.position.y = -R * .2; room.add(fl);
  return room;
}
// the floor: unlit paper (its colour exact), ruled in world mm with a major rule one pixel wide and minor rules half
// as strong, both fading where they would crowd; the power cut turns it to the blackout floor
function __paper() {
  const m = new THREE.MeshBasicMaterial({ color: P.paper, toneMapped: false });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { gMajor: { value: new THREE.Color(P.gridMajor) }, gMinor: { value: new THREE.Color(P.gridMinor) }, cell: { value: TUNE.gridCell }, sub: { value: TUNE.gridSub }, gridK: { value: TUNE.grid },
      dark: { value: 0 }, dFloor: { value: new THREE.Color(P.blackout) }, dGrid: { value: new THREE.Color(P.blackoutGrid) } });
    m.userData.u = s.uniforms;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform vec3 gMajor; uniform vec3 gMinor; uniform float cell; uniform float sub; uniform float gridK; uniform float dark; uniform vec3 dFloor; uniform vec3 dGrid;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 gq = vW.xz / cell; vec2 fw = max(fwidth(gq), vec2(1e-5));
        vec2 gf = abs(fract(gq - 0.5) - 0.5) / fw;
        float major = 1.0 - min(min(gf.x, gf.y), 1.0);
        vec2 fw2 = fw * sub; vec2 g2 = abs(fract(gq * sub - 0.5) - 0.5) / fw2;
        float minor = (1.0 - min(min(g2.x, g2.y), 1.0)) * 0.6;
        float far = clamp(max(fw.x, fw.y) * 5.0 - 0.5, 0.0, 1.0), far2 = clamp(max(fw2.x, fw2.y) * 5.0 - 0.5, 0.0, 1.0);
        float kMin = minor * gridK * (1.0 - far2), kMaj = major * gridK * (1.0 - far);
        vec3 lightC = mix(mix(diffuseColor.rgb, gMinor, kMin), gMajor, kMaj);
        vec3 darkC = mix(mix(dFloor, dGrid, kMin * 0.6), dGrid, kMaj);
        diffuseColor.rgb = mix(lightC, darkC, dark);`);
  };
  return m;
}
function setup(scene, renderer) {
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;
  // no tone mapping: the paper prints exactly P.paper, and the light is set so ceramic never clips
  renderer.toneMapping = THREE.NoToneMapping; renderer.toneMappingExposure = TUNE.exposure;
  scene.background = new THREE.Color(P.paper);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(__room(), .03).texture; scene.environmentIntensity = TUNE.env;
  scene.add(__S.hemi = new THREE.HemisphereLight(TUNE.sky, TUNE.ground, TUNE.hemi));
  const key = __S.key = new THREE.DirectionalLight(TUNE.keyColor, TUNE.key); key.castShadow = true;
  key.shadow.mapSize.set(4096, 4096); key.shadow.radius = TUNE.shadowSoft; key.shadow.blurSamples = 20; key.shadow.bias = -.0004; key.shadow.normalBias = .4;
  scene.add(key, key.target);
  scene.add(__S.fill = new THREE.DirectionalLight(TUNE.fillColor, TUNE.fill)); scene.add(__S.fill.target);
  const fl = __S.floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), __paper());
  fl.scale.set(400000, 1, 400000); fl.position.y = -.2; fl.userData.flat = true; fl.userData.aoKeep = true; fl.name = 'paper'; fl.renderOrder = -10; scene.add(fl);
  const sc = __S.catcher = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: P.shadow, opacity: TUNE.shadow, depthWrite: false }));
  sc.scale.set(120000, 1, 120000); sc.position.y = -.05; sc.receiveShadow = true; sc.userData.flat = true; sc.name = 'shadow-catcher'; sc.renderOrder = -9; scene.add(sc);
}
const __v = new THREE.Vector3(), __d = new THREE.Vector3(), __c1 = new THREE.Color(), __c2 = new THREE.Color();
function __fit(camera) {
  camera.getWorldDirection(__d);
  const tg = camera.userData.target, reach = tg ? camera.position.distanceTo(__v.set(tg[0], tg[1], tg[2])) : (__d.y < -.05 ? -camera.position.y / __d.y : 600);
  const aim = __v.copy(camera.position).addScaledVector(__d, reach); aim.y = Math.max(0, aim.y * .5);
  // the shadow's box holds what the picture shows of the floor round its subject (a low camera sees far: it stays near)
  const half = camera.isOrthographicCamera ? Math.max(camera.right - camera.left, camera.top - camera.bottom) * .62 : Math.max(120, reach * Math.tan(camera.fov * Math.PI / 360) * (camera.aspect || 1.78) * 1.55);
  const dk = clamp01(LIVE.dark), lit = 1 - dk * (1 - TUNE.darkLight);
  const y = TUNE.keyYaw * Math.PI / 180, p = TUNE.keyPitch * Math.PI / 180, R = half * 4;
  const k = __S.key, s = k.shadow.camera;
  k.position.set(aim.x + Math.sin(y) * Math.cos(p) * R, aim.y + Math.sin(p) * R, aim.z + Math.cos(y) * Math.cos(p) * R); k.target.position.copy(aim);
  s.left = -half; s.right = half; s.top = half; s.bottom = -half; s.near = R * .1; s.far = R * 2.2; s.updateProjectionMatrix();
  k.shadow.radius = TUNE.shadowSoft * Math.max(.5, Math.min(2.4, 700 / half)); k.intensity = TUNE.key * lit;
  k.color.copy(__c1.set(TUNE.keyColor)).lerp(__c2.set(P.slate).multiplyScalar(6), dk);
  const fy = TUNE.fillYaw * Math.PI / 180, fp = TUNE.fillPitch * Math.PI / 180;
  __S.fill.position.set(aim.x + Math.sin(fy) * Math.cos(fp) * R, aim.y + Math.sin(fp) * R, aim.z + Math.cos(fy) * Math.cos(fp) * R); __S.fill.target.position.copy(aim); __S.fill.intensity = TUNE.fill * lit;
  __S.catcher.position.x = aim.x; __S.catcher.position.z = aim.z; __S.catcher.material.opacity = TUNE.shadow * (1 - dk * .6);
  __S.hemi.intensity = TUNE.hemi * lit; __S.hemi.color.copy(__c1.set(TUNE.sky)).lerp(__c2.set('#9fb0c8'), dk);
  __S.lit = lit;
  const u = __S.floor.material.userData.u; if (u) { u.cell.value = TUNE.gridCell; u.sub.value = TUNE.gridSub; u.gridK.value = TUNE.grid; u.dark.value = dk; }
  return lit;
}

// ---- the picture: the world in linear light, its contact shading, the lens's depth of field, what glows blooming ----
const __D = { a: null, b: null, c: null, size: new THREE.Vector2(), at: [0, 0], gather: null, finish: null, quad: null, qs: null, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1) };
const __QUAD_VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
// the depth of field: a circle of confusion grows with the opening (blur) and with how far a pixel is from the focus;
// a sample behind a pixel spreads over it no more than the pixel's own blur, so a sharp subject keeps its edge
function __gather() {
  return new THREE.ShaderMaterial({
    uniforms: { tColor: { value: null }, tDepth: { value: null }, near: { value: 1 }, far: { value: 1000 }, focus: { value: 300 }, band: { value: .05 }, cocMax: { value: 20 }, blur: { value: 0 }, texel: { value: new THREE.Vector2() } },
    vertexShader: __QUAD_VS,
    fragmentShader: `#include <packing>
      uniform sampler2D tColor; uniform sampler2D tDepth;
      uniform float near; uniform float far; uniform float focus; uniform float band; uniform float cocMax; uniform float blur; uniform vec2 texel;
      varying vec2 vUv;
      float dist(vec2 uv) { return -perspectiveDepthToViewZ(texture2D(tDepth, uv).x, near, far); }
      float coc(float z) { float c = cocMax * blur * max(abs(1.0 - focus / max(z, 1.0)) - band, 0.0) * 4.0; return c < 1.2 ? 0.0 : min(cocMax, c); }
      void main() {
        float zc = dist(vUv);
        for (int dy = -1; dy <= 1; dy++) for (int dx = -1; dx <= 1; dx++) zc = min(zc, dist(vUv + vec2(float(dx), float(dy)) * texel));
        float cc = coc(zc);
        vec3 c0 = texture2D(tColor, vUv).rgb;
        float w0 = 1.0 / max(cc * cc, 1.0);
        vec3 acc = c0 * w0; float wsum = w0;
        float R = cocMax, r0 = min(4.0, R);
        float spin = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853;
        for (int i = 0; i < 80; i++) {
          float fi = float(i);
          bool inner = i < 16;
          float r = inner ? sqrt((fi + 0.5) / 16.0) * r0 : sqrt(r0 * r0 + (R * R - r0 * r0) * (fi - 15.5) / 64.0);
          float area = inner ? r0 * r0 / 16.0 : (R * R - r0 * r0) / 64.0, a = fi * 2.39996323 + spin;
          vec2 uv = vUv + vec2(cos(a), sin(a)) * r * texel;
          float zs = dist(uv), cs = coc(zs);
          float ce = zs > zc ? min(cs, cc) : cs;
          float w = area * smoothstep(r - 1.0, r + 0.5, ce) / max(ce * ce, 1.0);
          acc += min(texture2D(tColor, uv).rgb, vec3(6.0)) * w; wsum += w;
        }
        gl_FragColor = vec4(acc / wsum, 1.0);
      }`,
    depthTest: false, depthWrite: false, toneMapped: false,
  });
}
function __finish() {
  return new THREE.ShaderMaterial({
    uniforms: { tColor: { value: null }, vignette: { value: 0 }, aspect: { value: 1.78 }, expo: { value: 1 } },
    vertexShader: __QUAD_VS,
    fragmentShader: `uniform sampler2D tColor; uniform float vignette; uniform float aspect; uniform float expo; varying vec2 vUv;
      void main() {
        vec3 c = texture2D(tColor, vUv).rgb * expo;
        // what glows past white rolls off softly instead of clipping to a flat patch
        vec3 over = max(c - 1.0, 0.0); c = min(c, 1.0) - 0.0 * over;
        vec2 q = (vUv - .5) * vec2(aspect, 1.0);
        c *= 1.0 - vignette * smoothstep(.45, 1.1, length(q));
        gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
        #include <colorspace_fragment>
      }`,
    depthTest: false, depthWrite: false, toneMapped: false,
  });
}
function __targets(renderer, scene, camera) {
  const size = renderer.getDrawingBufferSize(__D.size);
  if (!__D.a || __D.at[0] !== size.x || __D.at[1] !== size.y) {
    __D.a?.dispose(); __D.b?.dispose(); __D.c?.dispose();
    __D.a = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 4 });
    __D.b = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType });
    __D.c = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType });
    __D.at = [size.x, size.y];
    __S.ao?.dispose?.(); __S.bloom?.dispose?.();
    const ao = __S.ao = new ADD.GTAOPass(scene, camera, size.x, size.y);
    // what is light, not a thing (glows, halos, prints) stays out of the occlusion's surfaces
    const ov = ao._overrideVisibility.bind(ao), rv = ao._restoreVisibility.bind(ao), hid = [];
    ao._overrideVisibility = function () { ov(); ao.scene.traverse(o => { if (o.visible && (o.isSprite || o.userData.noAO || o.isLineSegments2 || (o.userData.flat && !o.userData.aoKeep))) { o.visible = false; hid.push(o); } }); };
    ao._restoreVisibility = function () { rv(); for (const o of hid) o.visible = true; hid.length = 0; };
    __S.bloom = new ADD.UnrealBloomPass(new THREE.Vector2(size.x, size.y), TUNE.bloom, TUNE.bloomRadius, TUNE.bloomAt);
  }
  if (!__D.quad) { __D.gather = __gather(); __D.finish = __finish(); __D.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), __D.gather); __D.quad.frustumCulled = false; __D.qs = new THREE.Scene(); __D.qs.add(__D.quad); }
  return size;
}
function __pass(renderer, material, target) { __D.quad.material = material; renderer.setRenderTarget(target); renderer.render(__D.qs, __D.cam); }
const __live = [];   // hooks parts hang on a frame (the rain, a swarm): called with the camera before it is drawn
function render(renderer, scene, camera) {
  const size = __targets(renderer, scene, camera);
  const lit = __fit(camera);
  scene.environmentIntensity = TUNE.env * lit; renderer.toneMappingExposure = TUNE.exposure;
  scene.traverse(o => { if (o.userData.noShadow && o.isMesh && !o.customDepthMaterial) o.customDepthMaterial = __noShadow; if (o.userData.dim && o.material && o.material.color) o.material.color.setScalar(o.userData.dim * lit); });
  renderer.setRenderTarget(__D.a); renderer.clear(); renderer.render(scene, camera);
  // contact shading
  const ao = __S.ao; ao.scene = scene; ao.camera = camera;
  ao.updateGtaoMaterial({ radius: TUNE.aoRadius, distanceExponent: 1.4, thickness: TUNE.aoRadius * 1.5, scale: 1.1, samples: 16 });
  ao.blendIntensity = TUNE.ao;
  ao.render(renderer, __D.b, __D.a);
  let src = __D.b;
  if (LIVE.blur > .002 && camera.isPerspectiveCamera) {
    const u = __D.gather.uniforms, tg = camera.userData.target || [0, 0, 0];
    u.tColor.value = src.texture; u.tDepth.value = ao.depthTexture; u.near.value = camera.near; u.far.value = camera.far;
    u.focus.value = LIVE.focus > 0 ? LIVE.focus : camera.position.distanceTo(__v.set(tg[0], tg[1], tg[2]));
    u.blur.value = LIVE.blur; u.cocMax.value = Math.max(2, TUNE.coc * size.x); u.texel.value.set(1 / size.x, 1 / size.y); u.band.value = TUNE.band;
    __pass(renderer, __D.gather, __D.c); src = __D.c;
  }
  if (TUNE.bloom > 0) { const b = __S.bloom; b.strength = TUNE.bloom * (1 + LIVE.dark * .6); b.radius = TUNE.bloomRadius; b.threshold = TUNE.bloomAt; b.render(renderer, null, src); }
  const f = __D.finish.uniforms; f.tColor.value = src.texture; f.vignette.value = TUNE.vignette + LIVE.dark * .18; f.aspect.value = size.x / size.y; f.expo.value = TUNE.exposure;
  __pass(renderer, __D.finish, null);
}
