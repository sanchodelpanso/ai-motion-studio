// The war table's map (docs/sandbox/moscow-1941/plan.md): 1 unit = 1 km, x east, z south, the table at y = 0, land 40 thick.
// The war comes from M41, one recorded run (viz/export.py), by channel wk = weeks since 22 June 1941: regions change colour
// as a line sweeping over them from the side they were attacked; every army is one helmet that travels its own route; the four
// panzer groups are tanks. Models: blender/models/m41-*, paths in M41_GLB (takes.mjs). Snow settles from October.
// At most 14 of Moscow's armies are drawn (the run keeps up to 44 there): six on its own ground, eight in a belt to the south.
// Channels: wk · time (seconds, for what never stands still: trains' smoke, turrets, snowfall) · hop · plants · rails · train
// (hundreds of km run) · land (seconds since Moscow dropped back) · pieces (armies and tanks, 0 gone) · zoom (the whole map, cut to a
// board, shrinks about its middle) · hub · focus · lift · dark · names · berlin.
const C = { S: '#6b4139', G: '#566b80', N: '#7d7263', W: '#566b80', hole: '#0c0e11', soil: '#4a382b', river: '#3d7391', ice: '#a9c4d2', amber: '#ffac4d', red: '#e0351f' };
const TH = 40, MOS = M41.ids.indexOf('moscow'), BER = M41.ids.indexOf('berlin'), SPREAD = 1.7, GLB = M41_GLB;
const XY = M41.xy.map(p => p && [p[0], -p[1]]);
const own = (() => { const o = M41.ids.map((_, i) => [[-99, M41.owner0[i]]]); for (const [t, i, s] of M41.changes) o[i].push([t, s]); return o; })();
function ownerAt(i, wk) { const L = own[i]; let k = 0; while (k + 1 < L.length && L[k + 1][0] <= wk + .5) k++; return L[k][1]; }
function from(i, t, side) {
  let best = null, d = 1e9;
  for (let j = 0; j < XY.length; j++) if (j !== i && XY[j] && ownerAt(j, t - 1.2) === side) { const e = Math.hypot(XY[j][0] - XY[i][0], XY[j][1] - XY[i][1]); if (e < d) { d = e; best = XY[j]; } }
  return best ?? [XY[i][0] + (side === 'G' ? -400 : 400), XY[i][1]];
}
const inLoop = (l, x, y) => { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if (l[i][1] > y !== l[j][1] > y && x < (l[j][0] - l[i][0]) * (y - l[i][1]) / (l[j][1] - l[i][1]) + l[i][0]) c = !c; return c; };
const inTile = (i, x, z) => M41.tiles[i].some(l => inLoop(l, x, -z));
const clamp = v => Math.max(0, Math.min(1, v)), sstep = (a, b, v) => smooth((v - a) / (b - a));
// ---- snow: every top face whitens with one shared amount, patchy, more in the north and east ----
const ZOOM = { value: new THREE.Vector4(0, 0, 1, 0) }, SNOW = { value: 0 }, CITY = { value: 1 }, ONE = { value: 1 };
function snowy(m, most = .6, extra) {
  const was = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    was?.call(m, sh, r); sh.uniforms.uSnow = SNOW; sh.uniforms.uZoom = ZOOM; sh.uniforms.uDim = extra === 'city' ? CITY : ONE;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSw; varying vec3 vSn; uniform vec4 uZoom;').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 sw = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nsw = instanceMatrix * sw;\n#endif\nvSw = (modelMatrix * sw).xyz; vSw.xz = (vSw.xz - uZoom.xy) / uZoom.z; vSn = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vSw; varying vec3 vSn; uniform float uSnow, uDim;
      float sh2(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float sn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(sh2(i), sh2(i+vec2(1,0)), f.x), mix(sh2(i+vec2(0,1)), sh2(i+vec2(1,1)), f.x), f.y); }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nfloat sg = clamp((vSw.x - vSw.z * .6 + 1100.0) / 1000.0, 0.0, 1.0); float sq = sn(vSw.xz / 70.0) * .6 + sn(vSw.xz / 21.0) * .28 + sn(vSw.xz / 6.0) * .12;
      float sk = ${extra === 'tile' ? 'uSnow * sg * (.5 + .75 * smoothstep(.3, .75, sq)) * smoothstep(.35, .8, vSn.y) * ' + most.toFixed(2) : `smoothstep(1.06 - uSnow * sg * .52, 1.2 - uSnow * sg * .52, sq + .25) * smoothstep(.35, .8, vSn.y) * ${most.toFixed(2)}`}; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.58, .64, .73), sk); diffuseColor.rgb *= uDim;`);
  };
  const key = `snow${most}${extra ?? ''}`; m.customProgramCacheKey = () => key; return m;
}
function tileMat() {
  const m = new THREE.MeshStandardMaterial().copy(card('#ffffff', .35)); m.userData = { cardboard: true }; m.roughness = .85;
  const u = { uA: { value: new THREE.Vector2() }, uR: { value: -1e5 }, uOld: { value: new THREE.Color() }, uNew: { value: new THREE.Color() }, uGlow: { value: 0 } };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vMap;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMap = position.xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vMap; uniform vec2 uA; uniform float uR, uGlow; uniform vec3 uOld, uNew;')
      .replace('#include <color_fragment>', `#include <color_fragment>\nfloat dA = distance(vMap, uA) + 13.0 * sin(vMap.x * .05 + vMap.y * .031) + 7.0 * sin(vMap.y * .11 - vMap.x * .07); float kA = smoothstep(uR + 6.0, uR - 6.0, dA); diffuseColor.rgb *= mix(uOld, uNew, kA); float gr = sn(vMap * vec2(.42, .05)) * .45 + sn(vMap * vec2(.9, .8)) * .35 + sn(vMap * .16) * .2; diffuseColor.rgb *= .84 + .32 * gr; vec2 gq = abs(fract(vMap / vec2(163.6, 276.4) + .5) - .5) * vec2(163.6, 276.4); diffuseColor.rgb *= 1.0 - .2 * smoothstep(2.2, .7, min(gq.x, gq.y));
        float bA = (dA - uR + 26.0) / 26.0; diffuseColor.rgb *= 1.0 - .5 * uGlow * exp(-bA * bA);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat eA = (dA - uR) / 9.0; totalEmissiveRadiance += vec3(1.0, .36, .07) * 1.5 * uGlow * exp(-eA * eA);');
  };
  m.userData.u = u; return snowy(m, .17, 'tile');
}
const shapeOf = loop => new THREE.Shape(loop.map(([x, y]) => new THREE.Vector2(x, y)));
function slab(loops, h, inset, bev = 3.5) {
  const gs = loops.filter(l => l.length > 2).map(l => { const g = new THREE.ExtrudeGeometry(shapeOf(l), { depth: h - bev, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelOffset: -bev - inset, bevelSegments: 3 }); g.rotateX(-Math.PI / 2); return g; });
  return gs.length ? merge(gs) : null;
}
// ---- curved lines: railways and rivers as ribbons on the land ----
function curve(pts) { const at = [0]; for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return { pts, at, len: at[at.length - 1] }; }
function along(c, s) {
  s = Math.max(0, Math.min(c.len, s)); let i = 1; while (i < c.at.length - 1 && c.at[i] < s) i++;
  const f = (s - c.at[i - 1]) / (c.at[i] - c.at[i - 1] || 1), [ax, az] = c.pts[i - 1], [bx, bz] = c.pts[i]; return [ax + (bx - ax) * f, az + (bz - az) * f, Math.atan2(bz - az, bx - ax)];
}
function ribbon(c, s0, s1, w, y, off = 0, wide) {
  const n = Math.max(2, Math.ceil((s1 - s0) / 14)), pos = [], uv = [], ix = [];
  for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n, [x, z, a] = along(c, s), nx = -Math.sin(a), nz = Math.cos(a), h = (wide ? wide(s / c.len) : 1) * w / 2; pos.push(x + nx * (off - h), y, z + nz * (off - h), x + nx * (off + h), y, z + nz * (off + h)); uv.push(s / 12, 0, s / 12, 1); if (i < n) ix.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
function bedTex() {
  if (__tex.bed) return __tex.bed; const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'); g.fillStyle = '#6e6356'; g.fillRect(0, 0, 64, 64); const R = rng(4); for (let i = 0; i < 260; i++) { g.fillStyle = R() < .5 ? '#82776a' : '#574d42'; g.fillRect(R() * 64, R() * 64, 3, 3); }
  g.fillStyle = '#33251c'; for (const x of [4, 36]) g.fillRect(x, 7, 15, 50); const t = new THREE.CanvasTexture(cv); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return __tex.bed = t;
}
const ll = (lat, lon) => [(lon - 36) * 111.32 * Math.cos(54 * Math.PI / 180), -(lat - 54) * 110.57];
const spline = P => new THREE.CatmullRomCurve3(P.map(([x, z]) => new THREE.Vector3(x, 0, z))).getPoints(P.length * 9).map(v => [v.x, v.z]);
// rivers by hand from their towns, good to about a third of a degree (like the borders)
const RIVERS = [[[55.5, 33.2], [54.8, 32.1], [54.5, 30.4], [53.0, 30.3], [51.5, 30.7], [50.4, 30.6], [49.4, 32.2], [48.6, 35.0], [47.8, 35.1], [47.0, 33.4], [46.6, 32.5]], [[57.1, 32.6], [56.3, 34.3], [56.9, 35.9], [57.9, 38.5], [57.6, 40.0], [56.4, 43.8], [56.1, 47.2], [55.6, 49.2], [53.3, 50.0], [51.6, 46.1], [49.9, 45.5], [48.7, 44.7], [46.5, 48]],
  [[54.0, 38.4], [52.6, 39.0], [51.6, 39.2], [49.9, 40.9], [49.2, 43.2], [48.3, 42.8], [47.5, 41.0], [47.2, 39.6]], [[55.6, 31.2], [55.2, 30.2], [55.5, 28.6], [56.2, 26.6], [56.9, 24.3]], [[49.9, 19.6], [50.6, 21.8], [52.2, 21.1], [52.6, 19.6], [53.6, 18.8], [54.2, 18.9]], [[50.0, 18.2], [51.1, 17.0], [52.0, 15.6], [52.7, 14.5], [53.4, 14.6]], [[53.2, 36.3], [54.5, 36.2], [54.9, 38.2], [54.7, 39.8], [55.6, 42.0], [56.3, 43.9]], [[49.6, 24.2], [48.6, 26.8], [47.4, 29.1], [46.6, 30.0]], [[58.6, 31.3], [59.9, 32.2], [59.9, 30.6]]];
// ---- models: instanced from a GLB, one InstancedMesh a material; or a copy with its lights taken out ----
function herd(parent, path, max, o = {}) {
  const h = { list: [], n: 0 }; parent.add(named(MODELS.load(path, root => {
    root.updateMatrixWorld(true); const own = []; root.traverse(m => { if (m.isMesh) own.push(m); });
    for (const m of own) {
      const lit = m.material.name === 'lit', mat = lit ? new THREE.MeshBasicMaterial({ color: '#ffffff' }) : new THREE.MeshStandardMaterial().copy(m.material); if (!lit && o.snow) snowy(mat, o.snow); if (o.paint) o.paint(mat, lit);
      const g = m.geometry.clone().applyMatrix4(m.matrixWorld), im = new THREE.InstancedMesh(g, mat, max); im.castShadow = !lit && o.shadow !== false; im.receiveShadow = !lit; im.frustumCulled = false; im.count = 0; im.name = `${o.name}-${mat.name || 'lit'}`;
      if (lit) im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3); h.list.push(im); m.visible = false;
    }
    for (const m of own) m.removeFromParent(); h.list.forEach(x => parent.add(x)); o.then?.(h);
  }), `herd-${o.name}`));
  h.at = (mx, col) => { for (const im of h.list) { im.setMatrixAt(h.n, mx); if (col && im.instanceColor) im.setColorAt(h.n, col); } h.n++; };
  h.end = () => { for (const im of h.list) { im.count = Math.min(max, h.n); im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; } h.n = 0; }; return h;
}
function model(path, o = {}) {
  const U = { lit: [], star: [], parts: {} }, g = MODELS.load(path, root => root.traverse(m => {
    if (!m.isMesh) return; const n = m.material.name; let p = m; while (p && !/^(turret|lights|star|lamps|body)/.test(p.name)) p = p.parent; if (p) U.parts[p.name.replace(/[._].*/, '')] = p;
    if (n === 'lit') { m.material = new THREE.MeshBasicMaterial({ color: '#000000' }); if (o.lit) o.lit(m.material); U.lit.push(m); } else if (n === 'star') { m.material = new THREE.MeshBasicMaterial(); U.star.push(m); }
    else { m.material = new THREE.MeshStandardMaterial().copy(m.material); m.castShadow = m.receiveShadow = true; if (o.snow) snowy(m.material, o.snow, o.extra); if (o.tone) m.material.color.multiplyScalar(o.tone); }
  })); g.userData.U = U; return g;
}
function pool(w, d, color) { const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: __poolTex(), color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); m.renderOrder = 4; return m; }
// ---- every army's route: a place for each week; standing together they close up in rows ----
function slot(i, k, n) {
  if (i === MOS) { if (k < 6) return [[34, 64], [57, 64], [80, 56], [38, 86], [60, 84], [-62, 60]][k]; if (k > 13) return null; const a = (112 - (k - 6) * 15) * Math.PI / 180; return [Math.cos(a) * 172, Math.sin(a) * 158]; }
  const per = n > 4 ? 3 : 2, a = k % per, b = Math.floor(k / per), m = Math.min(per, n - b * per); return [(a - (m - 1) / 2) * 34 + (b % 2) * 6, 14 + b * 29];
}
const ROUTES = (() => {
  const W = M41.dates.length, R = M41.armies.map(([side, at]) => ({ side, p: [], at }));
  for (let t = 0; t < W; t++) {
    const here = {}; R.forEach((r, k) => { const x = r.at[t]; if (typeof x === 'number' && x >= 0) (here[r.side + x] ??= []).push(k); });
    R.forEach((r, k) => { const x = r.at[t]; if (x === -1) { r.p.push(null); return; } if (typeof x === 'number') { const L = here[r.side + x], d = slot(x, L.indexOf(k), L.length); r.p.push(XY[x] && d ? [XY[x][0] + d[0], XY[x][1] + d[1], x === MOS && L.indexOf(k) > 5 ? -1 : x] : null); } else { const [a, b, f] = x; r.p.push(XY[a] && XY[b] ? [XY[a][0] + (XY[b][0] - XY[a][0]) * f, XY[a][1] + (XY[b][1] - XY[a][1]) * f, -1] : null); } });
  }
  return R;
})();
const TOFF = [[-40, -74], [-84, 62], [-96, 30], [-96, -34]];
const TANKS = M41.panzers.map((P, k) => ({ p: P.map(n => [XY[n][0] + TOFF[k][0], XY[n][1] + TOFF[k][1], n]) }));
// where a piece is: its weekly places run through a moving average, so it accelerates and arrives instead of ticking week by week
function place(r, wk, span = .95) {
  let x = 0, z = 0, w = 0, live = 0; const N = 9;
  for (let i = 0; i < N; i++) {
    const d = (i / (N - 1) * 2 - 1), g = 1 - d * d * .9, t = Math.max(0, Math.min(r.p.length - 1.001, wk + d * span)), a = Math.floor(t), f = t - a, A = r.p[a], B = r.p[a + 1] ?? A, P = A && B ? [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f] : f < .5 ? A : B;
    if (P) { x += P[0] * g; z += P[1] * g; w += g; live += g; } else live += 0;
  }
  const full = 3.3 * N / 9 * 2; return w ? [x / w, z / w, clamp(live / full * 1.15)] : null;
}
// the four tanks at one moment, pushed apart where their groups share a town
function tanksAt(wk) {
  const P = TANKS.map(t => place(t, wk, 1.1).slice());
  for (let n = 0; n < 8; n++) for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) { const dx = P[b][0] - P[a][0] + .01 * (b - a), dz = P[b][1] - P[a][1], d = Math.hypot(dx, dz), m = (112 - d) / 2; if (m > 0) { P[a][0] -= dx / d * m; P[a][1] -= dz / d * m; P[b][0] += dx / d * m; P[b][1] += dz / d * m; } }
  return P;
}
const FL = 3000, __wq = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -.86), __wr = new THREE.Quaternion(), __wz = new THREE.Vector3(0, 0, 1);
function smokeTex() {
  if (__tex.smoke) return __tex.smoke; const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d'), r = rng(9);
  for (let i = 0; i < 90; i++) { const a = r() * 6.283, d = Math.pow(r(), .7) * 78, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d * .8, s = 14 + r() * 34, k = g.createRadialGradient(x, y, 0, x, y, s); k.addColorStop(0, `rgba(255,255,255,${.05 + .1 * r()})`); k.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = k; g.fillRect(0, 0, 256, 256); }
  return __tex.smoke = new THREE.CanvasTexture(cv);
}
const PLATES = [['warsaw', 'WARSAW'], ['kiev', 'KIEV'], ['leningrad', 'LENINGRAD'], ['berlin', 'BERLIN'], ['moscow', 'MOSCOW']];
function build(p) {
  const root = new THREE.Group(), o = new THREE.Group(), U = root.userData = o.userData = { tiles: [], rails: [], plates: [], plants: [], world: o }; root.add(o);
  const sea = new THREE.Mesh((() => { const q = new THREE.Shape([[-15e3, -15e3], [15e3, -15e3], [15e3, 15e3], [-15e3, 15e3]].map(a => new THREE.Vector2(...a))); q.holes.push(new THREE.Path(M41.tiles[MOS][0].map(([x, y]) => new THREE.Vector2(x, y)))); return new THREE.ShapeGeometry(q); })(), new THREE.MeshStandardMaterial().copy(card('#22313d', .3))); sea.material.roughness = .55; sea.rotation.x = -Math.PI / 2; sea.receiveShadow = true; U.sea = sea; o.add(named(sea, 'sea'));
  if (p.board) { const [x0, x1, y0, y1] = WARS.box, b = U.board = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 150, y1 - y0), sea.material); b.position.set((x0 + x1) / 2, -75.5, -(y0 + y1) / 2); b.receiveShadow = true; b.visible = false; b.userData.free = true; o.add(named(b, 'board')); }
  const L = (() => { const sh = shapeOf(M41.land); for (const l of M41.tiles[MOS]) sh.holes.push(new THREE.Path(l.map(([x, y]) => new THREE.Vector2(x, y)))); const g = new THREE.ExtrudeGeometry(sh, { depth: 30, bevelEnabled: false }); g.rotateX(-Math.PI / 2); return g; })(); if (L) { const m = new THREE.Mesh(L, snowy(new THREE.MeshStandardMaterial().copy(card('#5d574c', .35)), .5, 'tile')); m.receiveShadow = m.castShadow = true; o.add(named(m, 'land')); }
  const mos = U.mos = named(new THREE.Group(), 'moscow'); mos.position.set(XY[MOS][0], 0, XY[MOS][1]); o.add(mos);
  const inner = U.inner = new THREE.Group(); inner.position.set(-XY[MOS][0], 0, -XY[MOS][1]); mos.add(inner);
  M41.tiles.forEach((loops, i) => {
    if (!loops.length) return; const g = slab(loops, TH, .8); if (!g) return; const mat = tileMat(), m = named(new THREE.Mesh(g, mat), 'region-' + M41.ids[i]); m.castShadow = m.receiveShadow = true; (i === MOS ? inner : o).add(m); U.tiles.push({ i, mat, m });
    if (i === MOS) {
      // the socket under the city: a steel well with contact pins, lamps and a gear train (sculta/models/m41-socket)
      U.hole = new THREE.Group(); U.hole.position.set(XY[MOS][0], 0, XY[MOS][1]); U.gear = {}; U.holeLit = [];
      U.hole.add(MODELS.load(GLB.socket, r => r.traverse(m => { if (!m.isMesh) return; const nm = m.name || m.parent.name, lit = m.material.name === 'lit'; m.material = lit ? new THREE.MeshBasicMaterial({ color: '#ffb35c' }) : new THREE.MeshStandardMaterial().copy(m.material); if (lit) U.holeLit.push(m.material); else { m.material.envMapIntensity = 2.2; m.castShadow = m.receiveShadow = true; } const G = /gear_[a-d]/.exec(nm) ?? /gear_[a-d]/.exec(m.parent.name); if (G) U.gear[G[0]] = m; })));
      U.tungsten = new THREE.PointLight('#ff9a45', 0, 380, 1); U.tungsten.position.set(10, 14, 0); U.hole.add(U.tungsten); U.holeGlow = pool(360, 300, '#000000'); U.holeGlow.position.set(8, 44, 0); U.hole.add(U.holeGlow);
      o.add(named(U.hole, 'hole'));
      const s = new THREE.Mesh(slab(loops, 30, 3, 8), card(C.soil, .6)); s.rotation.x = Math.PI; s.scale.z = -1; s.position.y = 0; s.castShadow = true; U.soil = s; inner.add(named(s, 'soil'));
    }
  });
  // rivers
  U.river = new THREE.MeshStandardMaterial({ color: C.river, roughness: .28, envMapIntensity: 1.6 });
  for (const R of RIVERS) { const c = curve(spline(R.map(([a, b]) => ll(a, b)))), seg = []; let s0 = null; for (let s = 0; s <= c.len; s += 10) { const [x, z] = along(c, s), on = M41.tiles.some((l, i) => l.length && i !== MOS && inTile(i, x, z)); if (on && s0 === null) s0 = s; if (!on && s0 !== null || on && s + 10 > c.len) { if (s - s0 > 20) seg.push([s0, s]); s0 = null; } } for (const [a, b] of seg) { const m = new THREE.Mesh(ribbon(c, a, b, 13, TH + .5, 0, q => .4 + .6 * q), U.river); m.receiveShadow = true; o.add(named(m, 'river')); } }
  // railways: a bed with sleepers, two steel lines that light up; each bows a little, as lines do
  const bed = U.bed = new THREE.MeshStandardMaterial({ map: bedTex(), roughness: .95 }), H = (a, b) => ((a * 73 + b * 151) % 17) / 8.5 - 1;
  M41.rails.forEach(([a, b, tracks]) => {
    if (!XY[a] || !XY[b]) return; if (b === MOS) [a, b] = [b, a]; const A = XY[a], B = XY[b], hub = a === MOS, dx = B[0] - A[0], dz = B[1] - A[1], bow = H(a, b) * .13, K = [(A[0] + B[0]) / 2 - dz * bow, (A[1] + B[1]) / 2 + dx * bow];
    const c = curve(Array.from({ length: 25 }, (_, i) => { const u = i / 24, v = 1 - u; return [v * v * A[0] + 2 * u * v * K[0] + u * u * B[0], v * v * A[1] + 2 * u * v * K[1] + u * u * B[1]]; }));
    let reach = 20; if (hub) { while (reach < c.len && inTile(MOS, ...along(c, reach).slice(0, 2))) reach += 2; reach += 2; }
    const w = tracks > 1 ? 14 : 10, mats = [], lay = (s0, s1, par) => { const m = new THREE.Mesh(ribbon(c, s0, s1, w, TH + 1), bed); m.receiveShadow = true; par.add(named(m, 'bed')); const st = new THREE.MeshBasicMaterial({ color: '#3a3330' }), ju = st.userData.ju = { uJ: { value: -1e4 }, uT: { value: 0 } }; mats.push(st); st.onBeforeCompile = sh => { Object.assign(sh.uniforms, ju); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vS;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS = uv.x * 12.0;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vS; uniform float uJ, uT;').replace('#include <color_fragment>', '#include <color_fragment>\nfloat jk = smoothstep(uJ + 40.0, uJ - 40.0, vS), jp = .5 + .5 * sin(vS * .03 - uT * 5.0); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, .06, .025) * (.28 + 1.25 * jp * jp), jk);'); }; st.customProgramCacheKey = () => 'm41-steel'; for (const q of [-1, 1]) par.add(named(new THREE.Mesh(ribbon(c, s0, s1, 2.1, TH + 2.4, q * w * .22), st), 'steel')); };
    if (hub) { lay(60, reach, inner); lay(reach, c.len, o); } else lay(0, c.len, o);
    U.rails.push({ a, b, c, hub, reach, mats, len: c.len, n: Math.max(1, Math.round(c.len / (tracks > 1 ? 170 : 300))), dir: hub || dx > 0 ? 1 : -1 });
  });
  // a semaphore at the mouth of every line into Moscow: arm up = clear, level and red = stop (sculta/models/m41-signal)
  U.signals = U.rails.filter(r => r.hub).map((r, k) => { const [x, z, a] = along(r.c, r.reach + 12), g = named(new THREE.Group(), 'signal-' + k), q = Math.cos(a) >= 0 ? 1 : -1, S = { g, k, arms: [], lamp: null, r }; g.position.set(x + Math.sin(a) * 24 * q, TH, z - Math.cos(a) * 24 * q); g.scale.setScalar(.82);
    g.add(MODELS.load(GLB.signal, t => t.traverse(m => { if (!m.isMesh) return; const nm = `${m.name} ${m.parent.name}`; if (m.material.name === 'lit') { m.material = new THREE.MeshBasicMaterial(); S.lamp = m.material; } else { m.material = new THREE.MeshStandardMaterial().copy(m.material); m.castShadow = true; } if (/\b(arm|band)/.test(nm)) S.arms.push(m); }))); S.glow = pool(170, 120, '#000000'); S.glow.position.set(10, 1, 14); g.add(S.glow); o.add(g); return S; });
  // who gets to Berlin: two fronts run at it, from the east and from the west, neither arrives (a question, not a result)
  U.race = [['#8a1f15', [[-330, -330], [-420, 20], [-380, 380]], [1, -.45, 0, .5]], ['#3c6351', [[-2420, -260], [-2480, 30], [-2400, 330]], [-1, -.45, 0, .5]]].flatMap(([col, from, d], side) => from.map(([x, z], k) => {
    const B = XY[BER], ex = B[0] + d[0] * (k === 1 ? 225 : 190), ez = B[1] + [-95, 10, 120][k], c = curve(spline([[x, z], [x + (ex - x) * .4, z + (ez - z) * .12], [x + (ex - x) * .8, z + (ez - z) * .75], [ex, ez]])), mat = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: .2, roughness: .42, side: THREE.DoubleSide }), g = named(new THREE.Group(), `front-${side}-${k}`);
    const body = new THREE.Mesh(ribbon(c, 0, c.len, 40, TH + 14, 0, q => .25 + .75 * q), mat), sh = new THREE.Shape([[-8, -46], [62, 0], [-8, 46], [4, 0]].map(a => new THREE.Vector2(...a))), hg = new THREE.ExtrudeGeometry(sh, { depth: 10, bevelEnabled: true, bevelSize: 2, bevelThickness: 2, bevelSegments: 2 }); hg.rotateX(-Math.PI / 2); const tip = new THREE.Mesh(hg, mat); tip.position.y = TH + 8; body.castShadow = tip.castShadow = true; g.add(body, tip); g.visible = false; o.add(g); return { g, body, tip, c, mat, k, side, n: body.geometry.index.count };
  }));
  U.trains = herd(o, GLB.train, 420, { name: 'train' });
  const hg = new THREE.PlaneGeometry(120, 62); hg.rotateX(-Math.PI / 2); U.halo = new THREE.InstancedMesh(hg, new THREE.MeshBasicMaterial({ map: __poolTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), 420); U.halo.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(1260), 3); U.halo.frustumCulled = false; U.halo.renderOrder = 4; o.add(named(U.halo, 'train-light'));
  U.G = herd(o, GLB.helmetG, 90, { name: 'army-g', paint: m => m.color.multiplyScalar(.62) }); U.S = herd(o, GLB.helmetS, 90, { name: 'army-s' });
  U.tanks = TANKS.map((_, k) => { const t = named(new THREE.Group(), 'panzer-' + k); t.rotation.order = 'YXZ'; t.add(model(GLB.tank, { tone: .5 })); o.add(t); return t; });
  M41.ind.forEach((v, i) => {
    if (v < 1.5 || !XY[i] || i === MOS || M41.ids[i] === 'tula') return; const g = named(new THREE.Group(), 'plant-' + M41.ids[i]), m = model(GLB.factory, { snow: .7 }), gl = pool(150, 90, '#000000'); gl.position.set(8, .6, 44); g.add(m, gl);
    g.position.set(XY[i][0] - 16, TH, XY[i][1] - 66); o.add(g); U.plants.push({ g, m, gl, i });
  });
  // smoke, dust, crumbs: one soft ball, many copies
  const ball = new THREE.IcosahedronGeometry(1, 3); U.puff = new THREE.InstancedMesh(ball, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1 }), 900); U.puff.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(2700), 3); U.puff.frustumCulled = false; U.puff.castShadow = true; o.add(named(U.puff, 'puffs'));
  // smoke and dust: soft wisps that face the camera, each with its own opacity
  const wg = new THREE.PlaneGeometry(2, 2), wm = new THREE.MeshBasicMaterial({ map: smokeTex(), transparent: true, depthWrite: false }); U.wa = new THREE.InstancedBufferAttribute(new Float32Array(1100), 1); wg.setAttribute('aA', U.wa); wm.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aA; varying float vA;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvA = aA;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vA;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a *= vA;'); }; wm.customProgramCacheKey = () => 'm41-wisp';
  U.wisp = new THREE.InstancedMesh(wg, wm, 1100); U.wisp.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3300), 3); U.wisp.frustumCulled = false; U.wisp.renderOrder = 6; U.wisp.isLine = true; // (GTAO leaves lines out: soft sprites must not shade as squares)
  o.add(named(U.wisp, 'wisps'));
  // snow in real depth: flakes fill the air up to the lens; the ones near it are large, soft and faint
  const fg = new THREE.PlaneGeometry(2, 2), fr = rng(77), fp = new Float32Array(FL * 4); for (let i = 0; i < FL; i++) { fp[i * 4] = -2300 + fr() * 4400; fp[i * 4 + 1] = fr(); fp[i * 4 + 2] = -1300 + fr() * 3300; fp[i * 4 + 3] = fr(); } const ig = new THREE.InstancedBufferGeometry(); ig.index = fg.index; ig.setAttribute('position', fg.attributes.position); ig.setAttribute('uv', fg.attributes.uv); ig.setAttribute('aF', new THREE.InstancedBufferAttribute(fp, 4)); ig.instanceCount = FL;
  U.flakes = new THREE.Mesh(ig, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uFall: { value: 0 }, uK: { value: 1 } },
    vertexShader: `attribute vec4 aF; uniform float uT, uFall, uK; varying vec2 vU; varying float vA;
      void main(){ vU = position.xy; float H = 2700.0, sp = 70.0 + 60.0 * aF.w, y = mod(aF.y * H - uT * sp, H); vec3 w = vec3(aF.x + sin(uT * .5 + aF.w * 40.0) * 22.0 + (H - y) * .05, y + 42.0, aF.z + cos(uT * .4 + aF.w * 63.0) * 16.0); vec4 mv = modelViewMatrix * vec4(w, 1.0);
        float d = -mv.z, f = cameraPosition.y / .78, coc = clamp(abs(f - d) / f, 0.0, 1.0), soft = smoothstep(.12, .85, coc), r = (2.1 + 2.6 * aF.w) * (f / 2600.0 * .55 + .45) * (1.0 + 2.2 * soft); mv.xy += position.xy * r;
        vA = step(aF.w * .999, uFall) * mix(.85, .07, pow(soft, .6)) * smoothstep(40.0, 160.0, d) * smoothstep(0.0, 60.0, y) * uK; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: 'varying vec2 vU; varying float vA; void main(){ float q = length(vU); float a = vA * smoothstep(1.0, .15, q); if (a < .004) discard; gl_FragColor = vec4(vec3(.82, .88, .96), a); }' })); U.flakes.frustumCulled = false; U.flakes.renderOrder = 8; U.flakes.isLine = true; U.flakes.userData.free = true; o.add(named(U.flakes, 'snowfall'));
  // forests: thick in the north, thin on the steppe, clear of towns, lines and rivers
  const R = rng(1941), spots = [], mosT = [], lines = []; U.rails.forEach(r => { for (let s = 0; s < r.len; s += 16) lines.push(along(r.c, s)); }); RIVERS.forEach(q => spline(q.map(([a, b]) => ll(a, b))).forEach(v => lines.push(v)));
  const grid = new Set(lines.map(([x, z]) => `${Math.round(x / 22)}|${Math.round(z / 22)}`)), near = (x, z) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (grid.has(`${Math.round(x / 22) + a}|${Math.round(z / 22) + b}`)) return true; return false; };
  const wood = (x, z) => .5 + .5 * Math.sin(x * .011 + 1.3 * Math.sin(z * .007)) * Math.cos(z * .013 + 1.1 * Math.sin(x * .006));
  for (let k = 0; k < 60000 && spots.length < 3400; k++) {
    const x = -1700 + R() * 3300, z = -1150 + R() * 1750, d = clamp((-z + 420) / 900); if (R() > d * sstep(.52, .8, wood(x, z)) || near(x, z) || XY.some((q, i) => q && Math.hypot(q[0] - x, q[1] - 6 - z) < (i === MOS ? 215 : M41.ind[i] >= 1.5 ? 115 : 78) )) continue;
    const t = M41.tiles.findIndex((l, i) => l.length && inTile(i, x, z)); if (t < 0 || t === MOS) continue; spots.push([x, z, .75 + R() * .75, R() * 6.3]);
  }
  herd(o, GLB.tree, 3400, { name: 'forest', snow: .9, then: h => { for (const [x, z, s, a] of spots) h.at(__m.compose(__p.set(x, TH - .5, z), __q.setFromAxisAngle(__up, a), __s.set(s, s * 1.05, s))); h.end(); } });
  // Moscow and Berlin
  U.wave = { value: -1e4 }; const dimmer = m => { m.onBeforeCompile = sh => { sh.uniforms.uW = U.wave; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = position;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL; uniform float uW;').replace('#include <color_fragment>', '#include <color_fragment>\nfloat fl = fract(sin(floor(vL.x / 5.0) * 12.9 + floor(vL.y / 6.0) * 78.2) * 437.5) * 60.0; diffuseColor.rgb *= step(uW, vL.x + fl) * .985 + .015;'); }; m.customProgramCacheKey = () => 'm41-dimmer'; };
  U.city = model(GLB.moscow, { snow: .7, extra: 'city', lit: dimmer }); U.city.scale.setScalar(p.city ?? .74); U.city.position.set(XY[MOS][0] + 12, TH, XY[MOS][1] + 8); inner.add(U.city); U.cityGlow = pool(420, 300, '#000000'); U.cityGlow.position.set(XY[MOS][0], TH + .6, XY[MOS][1] - 4); inner.add(U.cityGlow);
  U.gate = model(GLB.berlin); U.gate.scale.setScalar(.95); U.gate.position.set(XY[BER][0], TH, XY[BER][1] - 20); o.add(U.gate); U.gateGlow = pool(420, 260, '#000000'); U.gateGlow.position.set(XY[BER][0], TH + .6, XY[BER][1] + 10); o.add(U.gateGlow);
  for (const [id, text] of PLATES) {
    const i = M41.ids.indexOf(id), big = id === 'moscow' || id === 'berlin', g = label(text, big ? 42 : 37, { weight: big ? 700 : 600 });
    g.position.set(XY[i][0] + (id === 'moscow' ? 6 : 0), TH + 20, XY[i][1] + (id === 'moscow' ? 132 : big ? 94 : 62)); g.userData.z = g.position.z; g.userData.y0 = XY[i][1]; g.userData.big = big; (id === 'moscow' ? inner : o).add(named(g, 'name-' + id)); U.plates.push(g);
  }
  return root;
}
const __m = new THREE.Matrix4(), __q = new THREE.Quaternion(), __p = new THREE.Vector3(), __s = new THREE.Vector3(), __k = new THREE.Color(), __h = new THREE.Color(), __up = new THREE.Vector3(0, 1, 0), __e = new THREE.Euler();
const since_ = ch => ch.since ?? 0;
const back = k => { const c = 1.35, e = clamp(k) - 1; return 1 + (c + 1) * e * e * e + c * e * e; };
const CUT = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]].map(n => new THREE.Plane(new THREE.Vector3(...n), 1e6));
function board(U, Z, on) {                                                 // the land past the board's edge is cut off while it shrinks
  const [x0, x1, y0, y1] = WARS.box, cx = (x0 + x1) / 2, cz = -(y0 + y1) / 2, w = (x1 - x0) / 2 * Z, d = (y1 - y0) / 2 * Z; U.world.scale.setScalar(Z); U.world.position.set(cx * (1 - Z), 0, cz * (1 - Z)); ZOOM.value.set(cx * (1 - Z), cz * (1 - Z), Z, 0); U.world.visible = Z > .02;
  CUT[0].constant = on ? -(cx - w) : 1e6; CUT[1].constant = on ? cx + w : 1e6; CUT[2].constant = on ? -(cz - d) : 1e6; CUT[3].constant = on ? cz + d : 1e6; U.board.visible = on; U.sea.visible = !on;
  U.world.traverse(m => { if (m.material && !m.userData.free && m.material.clippingPlanes !== CUT) { m.material.clippingPlanes = CUT; m.material.clipShadows = true; } });
}
function update(o, p, ch) {
  const U = o.userData, pieces = ch.pieces ?? 1, land = ch.land ?? 0, wk = ch.wk ?? 0, T = ch.time ?? 0, lift = ch.lift ?? 0, dark = ch.dark ?? 0, rails = ch.rails ?? 0, hub = ch.hub ?? 0, dim = 1 - .62 * (ch.focus ?? 0); let pn = 0, cn = 0; if (p.board) { board(U, ch.zoom ?? 1, (ch.cutout ?? 0) > .5); if ((ch.cutout ?? 0) > 1.5) U.world.visible = false; if (!U.world.visible) return; }
  SNOW.value = sstep(13, 23, wk); U.river.color.set(C.river).lerp(__k.set(C.ice), SNOW.value * .8).multiplyScalar(dim);
  const puff = (x, y, z, s, col, a = .5) => { if (s < .15 || a < .01 || pn >= 1100) return; const r = s * 2.1; U.wisp.setMatrixAt(pn, __m.compose(__p.set(x, y + r * .25, z), __q.copy(__wq).multiply(__wr.setFromAxisAngle(__wz, pn * 2.4 + s * .02)), __s.set(r, r * .86, r))); U.wa.array[pn] = a; U.wisp.setColorAt(pn++, col); };
  const crumb = (x, y, z, s, col) => { if (cn >= 200) return; U.puff.setMatrixAt(cn, __m.compose(__p.set(x, y, z), __q.identity(), __s.set(s, s * .8, s))); U.puff.setColorAt(cn++, col); };
  for (const { i, mat } of U.tiles) {
    const u = mat.userData.u, L = own[i]; let k = 0; while (k + 1 < L.length && L[k + 1][0] - SPREAD <= wk) k++;
    const now = L[k][1], was = k ? L[k - 1][1] : now, q = k ? clamp((wk - (L[k][0] - SPREAD)) / SPREAD) : 1; u.uOld.value.set(C[was]).multiplyScalar(dim); u.uNew.value.set(C[now]).multiplyScalar(dim);
    if (k && q < 1) { if (u.key !== k) { u.key = k; u.src = from(i, L[k][0], now); u.d = Math.hypot(u.src[0] - XY[i][0], u.src[1] - XY[i][1]); } u.uA.value.set(u.src[0], u.src[1]); u.uR.value = u.d - 330 + q * 660; u.uGlow.value = Math.sin(Math.PI * q); } else { u.uA.value.set(0, 0); u.uR.value = 1e6; u.uGlow.value = 0; }
  }
  // the lift: it strains, breaks loose with dust and crumbs, overshoots, and hangs, swaying a little
  const strain = clamp(lift / .22), go = clamp((lift - .22) / .78), e = go > 0 ? back(1 - Math.pow(1 - go, 2.2)) : 0, hang = sstep(.8, 1, lift), Y = strain * 7 + e * 285 + hang * Math.sin(T * 1.5) * 4, shake = strain * (1 - clamp(go * 5));
  U.mos.position.set(XY[MOS][0] + Math.sin(T * 71) * 2.4 * shake, Y, XY[MOS][1] + Math.cos(T * 83) * 1.6 * shake); U.mos.rotation.set(e * .07 + hang * Math.sin(T * 1.1) * .012, 0, Math.sin(T * 64) * .006 * shake + Math.sin(go * Math.PI) * .05 + hang * Math.sin(T * .9 + 1) * .012); U.hole.visible = U.soil.visible = lift > .001;
  if (lift > .12 && since_(ch) < 5 || land > 0 && land < 3.4) {
    // dust: thrown mostly to one side, in lobes, at its own speed; it thins as it spreads
    const L0 = M41.tiles[MOS][0], ringC = U.ring ??= curve([...L0, L0[0]]), ringAt = k => along(ringC, (k * .618034 % 1) * ringC.len), down = land > 0, since = down ? land : ch.since ?? 0; __h.set(down ? '#b9c3cf' : '#86715c').multiplyScalar(.8);
    for (let k = 0; k < 170; k++) { const v = ringAt(k), cx = v[0] - XY[MOS][0], cz = -v[1] - XY[MOS][1], an = Math.atan2(cz, cx), lobe = .22 + .9 * Math.pow(Math.max(0, Math.cos(an - .9)), 2) + .5 * Math.pow(Math.max(0, Math.cos(an * 2 + 1.1 + Math.sin(an * 3))), 4), life = (down ? 1.5 : 1.1) + (k % 7) * .22, q = clamp((since - ((k * .377) % 1) * .22) / life); if (q <= 0 || q >= 1) continue; const e = 1 - Math.pow(1 - q, 3), out = 1 + (.08 + .8 * lobe * (.5 + (k * .23 % 1))) * e;
      puff(XY[MOS][0] + cx * out + 30 * q * q, TH + 4 + (6 + 34 * lobe * (k * .71 % 1)) * e, XY[MOS][1] + cz * out - 12 * q * q, (7 + (k % 5) * 3.4) * (.5 + 1.9 * e) * (.6 + .6 * lobe), __h, .85 * lobe * Math.min(1, q * 9) * Math.pow(1 - q, 1.6)); }
    __h.set('#5b4534'); if (!down) for (let k = 0; k < 60; k++) { const v = ringAt(k + .37), f = ((k * .61) % 1) * 1.3, q = since - .25 - f; if (q < 0) continue; const in_ = .5 + .42 * ((k * .23) % 1), y = Y - 30 - 260 * q * q; if (y < -60) continue; crumb(XY[MOS][0] + (v[0] - XY[MOS][0]) * in_, y, XY[MOS][1] + (-v[1] - XY[MOS][1]) * in_, 1.4 + (k % 4) * .9, __h); }
  }
  // the socket: its lamps warm up as the city clears them, the gears go on turning
  const warm = sstep(.2, .55, lift); U.tungsten.intensity = 42 * warm * (.97 + .03 * Math.sin(T * 13)); U.holeLit.forEach(m => m.color.set('#ffb35c').multiplyScalar(.3 + 3.2 * warm)); U.holeGlow.material.color.set('#ff8a36').multiplyScalar(.07 * warm);
  { const a = T * .55, mesh = (pi, zi, zj, th) => th + Math.PI - (.5 - (th - pi) * zi / 6.28318) * 6.28318 / zj, pb = mesh(a, 32, 14, 2.7925), pc = mesh(a, 32, 20, 3.6652), pd = mesh(pc, 20, 12, 2.618), G = U.gear; if (G.gear_a) { G.gear_a.rotation.y = a; G.gear_b.rotation.y = pb; G.gear_c.rotation.y = pc; G.gear_d.rotation.y = pd; } }
  const C_ = U.city.userData.U; U.wave.value = dark > 0 ? -190 + dark * 400 : -1e4; C_.lit.forEach(m => m.material.color.set('#ffb35c').multiplyScalar(2.6)); C_.star.forEach(m => m.material.color.set('#ff3b26').multiplyScalar(.12 + 2.6 * (1 - dark))); U.cityGlow.material.color.set('#ff9a3d').multiplyScalar(.24 * (1 - dark)); U.cityGlow.scale.setScalar(1 - .48 * clamp(lift * 4));
  const bl = ch.berlin ?? 0, G_ = U.gate.userData.U; G_.lit.forEach(m => { m.visible = bl > .01; m.material.color.set('#ffb35c').multiplyScalar(2.6 * bl); }); U.gateGlow.material.color.set('#ffa548').multiplyScalar(.36 * bl);
  CITY.value = 1 - .62 * dark;
  // the armies: they roll their route; "army" sends a hop across the front
  const at_ = Math.max(0, Math.round(wk)), N = ROUTES.map(r => { const a = place(r, wk); return a && a[2] >= .03 ? { a, home: r.p[Math.min(r.p.length - 1, at_)]?.[2] === MOS } : null; }), free = N.filter(q => q && !q.home);
  for (let n = 0; n < 5; n++) for (let i = 0; i < free.length; i++) for (let j = i + 1; j < free.length; j++) { const A = free[i].a, B = free[j].a, dx = B[0] - A[0] + .01, dz = B[1] - A[1] + .013, d = Math.hypot(dx, dz), m = (35 * Math.min(A[2], B[2]) - d) / 2; if (m > 0) { A[0] -= dx / d * m; A[1] -= dz / d * m; B[0] += dx / d * m; B[1] += dz / d * m; } }
  for (const [ri, r] of ROUTES.entries()) {
    const h = r.side === 'G' ? U.G : U.S, a = N[ri]?.a; if (!a || pieces < .02) continue; const a0 = place(r, wk) ?? a, b0 = place(r, wk + .12) ?? a0, b = [a[0] + b0[0] - a0[0], a[1] + b0[1] - a0[1]], v = Math.min(1, Math.hypot(b[0] - a[0], b[1] - a[1]) / 14), at = Math.max(0, Math.min(r.p.length - 1, Math.round(wk))), home = N[ri].home, wv = clamp((ch.hop ?? 0) * 2.1 - (a[0] + 900) / 2000), j = Math.sin(Math.PI * wv) * 30, q = back(a[2]) * pieces, sq = 1 - .12 * Math.sin(Math.PI * wv * 2);
    h.at(__m.compose(__p.set(a[0], TH + j + (home ? Y : 0), a[1]), __q.setFromEuler(__e.set(v * .1, (a[0] % 7) * .02, -v * .08 * Math.sign(b[0] - a[0]))), __s.set(q / Math.sqrt(sq), q * sq, q / Math.sqrt(sq)).multiplyScalar(home ? .74 : 1.12)));
  }
  U.G.end(); U.S.end();
  const sgn = (ch.back ?? 0) > .5 ? -1 : 1, TA = tanksAt(wk), TB = tanksAt(wk + .15), TZ = tanksAt(wk - .15), TR = Array.from({ length: 9 }, (_, i) => i ? tanksAt(wk - i * .07 * sgn) : TA);
  U.tanks.forEach((t, k) => {
    const a = TA[k], b = TB[k], z = TZ[k], vx = b[0] - z[0], vz = b[1] - z[1], v = Math.hypot(vx, vz), mx = XY[MOS][0] - a[0], mz = XY[MOS][1] - a[1], ml = Math.hypot(mx, mz), sg = (ch.back ?? 0) > .5 ? -1 : 1, hd = Math.atan2(sg * vz + mz / ml * 7, sg * vx + mx / ml * 7), run = Math.min(1, v / 26), dist = (a[0] + a[1]) * .25;
    t.position.set(a[0], TH + run * Math.abs(Math.sin(dist)) * 1.2, a[1]); t.rotation.set(0, -hd, run * .035 + Math.sin(dist * 1.3) * .012 * run); t.scale.setScalar(1.3 * Math.max(.001, pieces)); t.visible = pieces > .01; const tu = t.children[0].userData.U.parts.turret; if (tu) tu.rotation.y = hd - Math.atan2(mz, mx) + Math.sin(T * .7 + k * 2.1) * .22 * (1 - run);
    __h.set('#9b8b76').lerp(__k.set('#dfe6ee'), SNOW.value); for (let i = 1; i <= 8; i++) { const c = TR[i][k], sp = pieces * run * (1 - i / 9) * (5 + i * 1.3); for (const s of [-1, 1]) puff(c[0] - Math.cos(hd) * (34 + i * 3) - Math.sin(hd) * s * 15, TH + 3 + i * 1.7, c[1] - Math.sin(hd) * (34 + i * 3) + Math.cos(hd) * s * 15, sp * .95, __h, .4 * run * (1 - i / 9)); }
  });
  // trains run to the front and to Moscow; a line cut at the hole fills up, each train braking behind the last
  const tr = (ch.train ?? 0) * 100; let hn = 0; U.bed.color.setScalar((.5 + .5 * rails) * dim);
  for (const r of U.rails) {
    const live = ownerAt(r.a, wk) === 'S' && ownerAt(r.b, wk) === 'S', on = live ? rails : 0, cut = r.hub && lift > .05;
    r.mats.forEach((m, mi) => { m.color.set('#4a403a').multiplyScalar(dim).lerp(__k.set('#d98a35'), on * .9 * (1 - .55 * clamp((ch.jam ?? 0) * 1.6)) * (cut ? .3 : 1)); const ju = m.userData.ju; ju.uT.value = T; ju.uJ.value = r.hub && cut && (ch.jam ?? 0) > 0 ? r.reach - 60 + (r.len - r.reach + 130) * ch.jam : -1e4; if (r.hub) m.color.lerp(__k.set('#ffc061').multiplyScalar(1.35), hub * on * (cut ? 0 : 1)); });
    if (on < .02) continue; const gap = r.len / r.n, SC = .85, LEN = 84, set = (s, red) => {
      if (s < (r.hub ? 70 : 4) || s > r.len - 4) return; const [x, z, a] = along(r.c, s), f = sstep(.3, .75, on) * clamp(Math.min(s - (r.hub ? 60 : 0), r.len - s) / 26), face = r.dir > 0 ? Math.PI : 0; if (f < .03) return;
      __k.set(C.amber).multiplyScalar(2.8).lerp(__h.set(C.red).multiplyScalar(3), red); U.trains.at(__m.compose(__p.set(x, TH + 2.2, z), __q.setFromAxisAngle(__up, -a + face), __s.setScalar(SC * f)), __k);
      if (hn < 420) { U.halo.setMatrixAt(hn, __m.compose(__p.set(x, TH + .6, z), __q, __s.setScalar(f * (.8 + .2 * red)))); U.halo.setColorAt(hn++, __k.multiplyScalar(.13 + .3 * red * (.6 + .4 * Math.sin(T * 5 + s * .03)))); }
    };
    if (!cut) { for (let k = 0; k < r.n; k++) set(r.len - ((k * gap + tr * r.dir) % r.len + r.len) % r.len, 0); continue; }
    const t0 = (p.cut ?? 0) * 100, at = []; for (let k = 0; k < r.n; k++) at.push(r.len - ((k * gap + t0) % r.len + r.len) % r.len); at.sort((a, b) => a - b); for (let k = at.length; k < 30; k++) at.push(at[k - r.n] + r.len);
    at.filter(x => x > r.reach + 10).forEach((x, k) => { const stop = r.reach + 40 + k * LEN, s = x - (tr - t0), d = s - stop, br = 60, q = d > br ? s : stop + br * Math.exp((d - br) / br); set(q, sstep(26, 4, q - stop)); });
  }
  for (const { g, k, arms, lamp, glow } of U.signals) { const j = clamp((ch.jam ?? 0) * 3.2 - k * .16), stop = j >= 1 ? 1 : 1 - Math.abs(Math.cos(j * Math.PI * 1.5)) * (1 - j), blink = stop > .5 ? .35 + .65 * Math.pow(.5 + .5 * Math.sin(T * 6.3 + k * .7), 2) : 1; arms.forEach(m => m.rotation.z = -.82 * (1 - stop)); if (lamp) lamp.color.set(stop > .5 ? '#ff2a16' : '#ffb35c').multiplyScalar((stop > .5 ? 3.4 : 1.5) * blink); glow.material.color.set('#ff2a16').multiplyScalar(stop > .5 ? .55 * blink : 0); g.visible = (ch.hub ?? 0) > .01; g.scale.setScalar(.82 * back(ch.hub ?? 0)); }
  const rc = ch.race ?? 0; U.race.forEach(q => { const on = rc > .004; q.g.visible = on; if (!on) return; const e = clamp(rc * (1.04 + .05 * Math.sin(rc * 9 + q.k * 2.1 + q.side * 3)) - [.05, 0, .08][q.k]), [x, z, a] = along(q.c, q.c.len * Math.max(.02, e)); q.body.geometry.setDrawRange(0, Math.floor(q.n / 6 * e) * 6); q.tip.position.x = x; q.tip.position.z = z; q.tip.rotation.y = -a; q.tip.scale.setScalar(.55 + .6 * e); q.mat.emissiveIntensity = .22 + .16 * Math.sin(T * 6 + q.side * 3.1); });
  U.trains.end(); U.halo.count = hn; U.halo.instanceMatrix.needsUpdate = U.halo.instanceColor.needsUpdate = true;
  for (const { g, m, gl, i } of U.plants) {
    const k = clamp((ch.plants ?? 0) * 1.9 - (XY[i][0] + 1000) / 2400 * .9), s = k <= 0 ? 0 : back(k), alive = ownerAt(i, wk) === 'S'; g.visible = k > .01; g.scale.set(s * (1 + .12 * Math.sin(Math.PI * k)), s * (1 - .1 * Math.sin(Math.PI * k * 2)), s); m.userData.U.lit.forEach(x => x.material.color.set(C.amber).multiplyScalar(alive ? 2.6 * dim : .05)); gl.material.color.set('#ff9a3d').multiplyScalar(alive ? .3 * k * dim : 0);
    if (!alive || k < .7) continue; __h.set('#8d8a88').lerp(__k.set('#c9ccd2'), .5).multiplyScalar(dim); for (const [cx, cz, cy, ph] of [[-22, -16, 75, 0], [-8, -16, 67, .37]]) for (let j = 0; j < 8; j++) { const f = ((T * .16 + ph + j / 8 + i * .13) % 1), w = sstep(0, .12, f) * sstep(1, .6, f) * clamp((k - .7) / .3); puff(g.position.x + cx + f * f * 46, TH + cy + f * 62, g.position.z + cz - f * 10 + Math.sin(f * 9 + j) * 2.5, (4 + f * 11) * Math.max(.3, w), __h, .5 * w); }
  }
  // snowfall
  const FU = U.flakes.material.uniforms; FU.uT.value = T; FU.uFall.value = sstep(16, 23, wk) * .9; FU.uK.value = 1 - clamp((1 - (ch.zoom ?? 1)) * 6); U.flakes.visible = FU.uFall.value > .01 && FU.uK.value > .01;
  U.puff.count = cn; U.puff.instanceMatrix.needsUpdate = U.puff.instanceColor.needsUpdate = true; U.wisp.count = pn; U.wisp.instanceMatrix.needsUpdate = U.wisp.instanceColor.needsUpdate = U.wa.needsUpdate = true;
  U.plates.forEach(g => { const s = ch.since ?? 0, k = p.board && g.name === 'name-berlin' ? ch.race ?? 0 : p.board ? ch.names ?? 1 : g.name === 'name-moscow' && s > 0 ? Math.max(1 - clamp(s / .4), s > 3 ? ch.names ?? 1 : 0) : g.userData.big ? 1 : ch.names ?? 1; const B = ch.big ?? 1; g.visible = k > .01; g.scale.set(B, B, B); if (g.name === 'name-moscow') g.position.z = g.userData.z + (B - 1) * 40; g.userData.mat.opacity = Math.min(1, k) * (g.userData.big ? 1 : dim * .5 + .5); });
}
