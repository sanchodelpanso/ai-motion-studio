// The porcelain map (docs/sandbox/moscow-1941/art-direction-2.md): 1 unit = 1 km, x east, z south, the sea at y = 0, land 40 thick.
// The war is M41, one recorded run (viz/export.py), by channel wk = weeks since 22 June 1941: a region that falls is washed over from the side it
// was attacked from; the wash is one soft field on a 12 km grid, and the red dashed front is traced on that same field, so line and colour agree.
// The platform is larger than Moscow's own region, so the region is drawn as a ring of 238 km about it and the armies beside it make room.
// Shores, lakes, rivers: COAST (viz/coast.py). Moscow is a hexagonal platform on four posts and a screw over a well of gears (sculta/models/m41p-*).
// Channels: wk · time · since (seconds since Moscow began to lift) · back · hop · plants · rails · train (hundreds of km run) · land · pieces · zoom ·
// cutout · hub · focus · lift · dark (Moscow falls still and grey) · jam · names · berlin · race · big · sign (the size of Moscow's sign) · front (the dashed line, 1 drawn).
const C = { S: '#9a3f30', G: '#3c3d38' };
const TH = 40, SEA = 15, MOS = M41.ids.indexOf('moscow'), BER = M41.ids.indexOf('berlin'), SPREAD = 1.7, GLB = M41_GLB, HEX = 156, HEXI = 144.5, RING = 238, RISE = 205;
const XY = M41.xy.map(p => p && [p[0], -p[1]]);
const POSTS = [[-112, 34], [112, 34], [-62, -92], [62, -92]], TRACK = [.5, .5];
const inHex = (x, z, r) => Math.abs(z) <= r * .866 && Math.abs(x) * .866 + Math.abs(z) * .5 <= r * .866;
const own = (() => { const o = M41.ids.map((_, i) => [[-99, M41.owner0[i]]]); for (const [t, i, s] of M41.changes) o[i].push([t, s]); return o; })();
function ownerAt(i, wk) { const L = own[i]; let k = 0; while (k + 1 < L.length && L[k + 1][0] <= wk + .5) k++; return L[k][1]; }
function from(i, t, side) {
  let best = null, d = 1e9;
  for (let j = 0; j < XY.length; j++) if (j !== i && XY[j] && ownerAt(j, t - 1.2) === side) { const e = Math.hypot(XY[j][0] - XY[i][0], XY[j][1] - XY[i][1]); if (e < d) { d = e; best = XY[j]; } }
  return best ?? [XY[i][0] + (side === 'G' ? -400 : 400), XY[i][1]];
}
const inLoop = (l, x, y) => { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if (l[i][1] > y !== l[j][1] > y && x < (l[j][0] - l[i][0]) * (y - l[i][1]) / (l[j][1] - l[i][1]) + l[i][0]) c = !c; return c; };
const clamp = v => Math.max(0, Math.min(1, v)), sstep = (a, b, v) => smooth((v - a) / (b - a));
const shapeOf = loop => new THREE.Shape(loop.map(([x, y]) => new THREE.Vector2(x, y)));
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
const spline = P => new THREE.CatmullRomCurve3(P.map(([x, z]) => new THREE.Vector3(x, 0, z))).getPoints(P.length * 9).map(v => [v.x, v.z]);
function slot(i, k, n) {                                                 // around Moscow: an arc to its west and south; elsewhere close ranks
  if (i === MOS) { if (k > 10) return null; const a = (205 - k * 17) * Math.PI / 180; return [Math.cos(a) * 208, Math.sin(a) * 190]; }
  const per = n > 4 ? 3 : 2, a = k % per, b = Math.floor(k / per), m = Math.min(per, n - b * per); return [(a - (m - 1) / 2) * 36 + (b % 2) * 6, 16 + b * 32];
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
function place(r, wk, span = .95) {
  let x = 0, z = 0, w = 0, live = 0; const N = 9;
  for (let i = 0; i < N; i++) {
    const d = (i / (N - 1) * 2 - 1), g = 1 - d * d * .9, t = Math.max(0, Math.min(r.p.length - 1.001, wk + d * span)), a = Math.floor(t), f = t - a, A = r.p[a], B = r.p[a + 1] ?? A, P = A && B ? [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f] : f < .5 ? A : B;
    if (P) { x += P[0] * g; z += P[1] * g; w += g; live += g; } else live += 0;
  }
  const full = 3.3 * N / 9 * 2; return w ? [x / w, z / w, clamp(live / full * 1.15)] : null;
}
function tanksAt(wk) {
  const P = TANKS.map(t => place(t, wk, 1.1).slice());
  for (let n = 0; n < 8; n++) for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) { const dx = P[b][0] - P[a][0] + .01 * (b - a), dz = P[b][1] - P[a][1], d = Math.hypot(dx, dz), m = (112 - d) / 2; if (m > 0) { P[a][0] -= dx / d * m; P[a][1] -= dz / d * m; P[b][0] += dx / d * m; P[b][1] += dz / d * m; } }
  P.forEach(a => clear(a, 300)); return P;
}// ---- the field: which region each 12 km square belongs to, and where is land ----
const GX = -2950, GZ = -1500, GS = 12, GW = 400, GH = 250, SEEDS = [...XY.map((p, i) => p && [p[0], p[1], i]), ...COAST.outside.map((p, k) => [p[0], -p[1], COAST.axis[k] ? -2 : -1])].filter(Boolean);
const path2 = (g, P, s) => { g.moveTo((P[0][0] - GX) * s, (-P[0][1] - GZ) * s); for (const q of P) g.lineTo((q[0] - GX) * s, (-q[1] - GZ) * s); g.closePath(); };
const REG = (() => {
  const reg = new Int16Array(GW * GH), cv = document.createElement('canvas'); cv.width = GW; cv.height = GH; const g = cv.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; g.fillRect(0, 0, GW, GH); g.fillStyle = '#fff'; for (const P of [COAST.land, ...COAST.isles]) { g.beginPath(); path2(g, P, 1 / GS); g.fill(); } g.fillStyle = '#000'; for (const P of Object.values(COAST.lakes)) { g.beginPath(); path2(g, P, 1 / GS); g.fill(); }
  const d = g.getImageData(0, 0, GW, GH).data, land = new Uint8Array(GW * GH); for (let i = 0; i < land.length; i++) land[i] = d[i * 4] > 120 ? 1 : 0;
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const x = GX + (i + .5) * GS, z = GZ + (j + .5) * GS; let b = 1e12, k = -1; for (const s of SEEDS) { const e = (s[0] - x) ** 2 + (s[1] - z) ** 2; if (e < b) { b = e; k = s[2]; } } if (inLoop(COAST.swiss, x, -z)) k = -1; else if (Math.hypot(x - XY[MOS][0], z - XY[MOS][1]) < RING) k = MOS; reg[j * GW + i] = k; }
  return { reg, land };
})();
const landAt = (x, z) => { const i = Math.floor((x - GX) / GS), j = Math.floor((z - GZ) / GS); return i >= 0 && j >= 0 && i < GW && j < GH && REG.land[j * GW + i] > 0; };
// the engraved region lines: distance to the nearest border, km (a smooth field, so it stays sharp when enlarged)
function lineTex() {
  if (__tex.m41lines) return __tex.m41lines; const W = 1200, H = 750, s = 4, a = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = GX + (i + .5) * s, z = GZ + (j + .5) * s; let b = 1e12, c = 1e12, p = null, q = null; for (const t of SEEDS) { const e = (t[0] - x) ** 2 + (t[1] - z) ** 2; if (e < b) { c = b; q = p; b = e; p = t; } else if (e < c) { c = e; q = t; } } a[j * W + i] = p[2] < 0 && q[2] < 0 ? 255 : Math.min(255, (c - b) / (2 * Math.hypot(p[0] - q[0], p[1] - q[1])) * 12); }
  const t = new THREE.DataTexture(a, W, H, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return __tex.m41lines = t;
}
const FIELD = { G: new Float32Array(GW * GH), W: new Float32Array(GW * GH), B: new Float32Array(GW * GH), t1: new Float32Array(GW * GH), key: null, tex: null, bytes: new Uint8Array(GW * GH * 4) };
function blur(a, t) { for (let n = 0; n < 2; n++) { for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const k = j * GW + i, l = i ? k - 1 : k, r = i < GW - 1 ? k + 1 : k; t[k] = (a[l] + 2 * a[k] + a[r]) / 4; } for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const k = j * GW + i, l = j ? k - GW : k, r = j < GH - 1 ? k + GW : k; a[k] = (t[l] + 2 * t[k] + t[r]) / 4; } } }
let __RUN = null;                                                          // {a, b, f, d}: show run a → b of the Monte Carlo (roll-data.js) on date d, not the filmed war
function field(wk) {
  const key = __RUN ? `r${__RUN.a}|${__RUN.b}|${Math.round(__RUN.f * 200)}|${__RUN.d}|${__RUN.a < 0 ? Math.round(wk * 200) : ''}` : Math.round(wk * 200); if (FIELD.key === key) return false; FIELD.key = key;
  if (__RUN) { const { G, W, B, bytes } = FIELD, fa = __RUN.a < 0 ? filmed(wk, FIELD.FG ??= new Float32Array(G.length), FIELD.FW ??= new Float32Array(G.length)) : null, ra = fa ? null : ROLL.runs[__RUN.a].own[__RUN.d], rb = ROLL.runs[__RUN.b].own[__RUN.d], f = __RUN.f; for (let k = 0; k < G.length; k++) { const r = REG.reg[k]; if (r < 0) { G[k] = r < -1 ? 1 : .28; W[k] = B[k] = 0; continue; } const b = rb[r], ga = fa ? fa[0][k] : +(ra[r] === '1'), wa = fa ? fa[1][k] : +(ra[r] === '2'), ba = fa ? 0 : +(ra[r] === '3'); G[k] = ga * (1 - f) + (b === '1') * f; W[k] = wa * (1 - f) + (b === '2') * f; B[k] = ba * (1 - f) + (b === '3') * f; }
    blur(G, FIELD.t1); blur(W, FIELD.t1); blur(B, FIELD.t1); for (let k = 0; k < G.length; k++) { bytes[k * 4] = G[k] * 255; bytes[k * 4 + 1] = W[k] * 255; bytes[k * 4 + 2] = B[k] * 255; bytes[k * 4 + 3] = 255; } if (FIELD.tex) FIELD.tex.needsUpdate = true; return true; }
  const { G, W, bytes } = FIELD; filmed(wk, G, W);
  FIELD.B.fill(0); blur(G, FIELD.t1); blur(W, FIELD.t1); for (let k = 0; k < G.length; k++) { bytes[k * 4] = G[k] * 255; bytes[k * 4 + 1] = W[k] * 255; bytes[k * 4 + 2] = 0; bytes[k * 4 + 3] = 255; } if (FIELD.tex) FIELD.tex.needsUpdate = true; return true;
}
// the filmed war's sides on the grid on week wk, before the blur: German in G, the Western Allies in W
function filmed(wk, G, W) {
  const st = XY.map((p, i) => {
    if (!p) return null; const L = own[i]; let k = 0; while (k + 1 < L.length && L[k + 1][0] - SPREAD <= wk) k++; const now = L[k][1], was = k ? L[k - 1][1] : now, q = k ? clamp((wk - (L[k][0] - SPREAD)) / SPREAD) : 1; if (!k || q >= 1) return { now, was, R: 1e9, a: p }; const a = from(i, L[k][0], now), d = Math.hypot(a[0] - p[0], a[1] - p[1]); return { now, was, a, R: d - 300 + q * 600 };
  });
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const k = j * GW + i, r = REG.reg[k]; if (r < 0) { G[k] = r < -1 ? 1 : .28; W[k] = 0; continue; } const s = st[r]; let f = 1; if (s.R < 1e8) { const x = GX + (i + .5) * GS, z = GZ + (j + .5) * GS; f = clamp((s.R - Math.hypot(x - s.a[0], z - s.a[1]) + 12 * Math.sin(x * .03 + z * .02)) / 36 + .5); } G[k] = (s.now === 'G' ? f : 0) + (s.was === 'G' ? 1 - f : 0); W[k] = (s.now === 'W' ? f : 0) + (s.was === 'W' ? 1 - f : 0); }
  return [G, W];
}
// the front: the .5 line of the field, as chains of points (marching squares), smoothed; only where both sides are land the model plays
function front() {
  const G = FIELD.G, nx = new Map(), pt = (i, j, e) => { const a = j * GW + i, v = (p, q) => (.5 - G[p]) / (G[q] - G[p]); return e === 0 ? [i + v(a, a + 1), j] : e === 1 ? [i + 1, j + v(a + 1, a + 1 + GW)] : e === 2 ? [i + v(a + GW, a + GW + 1), j + 1] : [i, j + v(a, a + GW)]; }, id = (i, j, e) => e === 0 ? `h${i},${j}` : e === 2 ? `h${i},${j + 1}` : e === 3 ? `v${i},${j}` : `v${i + 1},${j}`, P = new Map();
  for (let j = 1; j < GH - 2; j++) for (let i = 1; i < GW - 2; i++) { const a = j * GW + i, c = (G[a] > .5 ? 1 : 0) | (G[a + 1] > .5 ? 2 : 0) | (G[a + GW + 1] > .5 ? 4 : 0) | (G[a + GW] > .5 ? 8 : 0); if (!c || c === 15) continue; const S = { 1: [[3, 0]], 2: [[0, 1]], 3: [[3, 1]], 4: [[1, 2]], 5: [[3, 2], [1, 0]], 6: [[0, 2]], 7: [[3, 2]], 8: [[2, 3]], 9: [[2, 0]], 10: [[0, 3], [2, 1]], 11: [[2, 1]], 12: [[1, 3]], 13: [[1, 0]], 14: [[0, 3]] }[c]; if (REG.reg[a] < 0 || REG.reg[a + 1] < 0 || REG.reg[a + GW] < 0) continue; for (const [u, v] of S) { const A = id(i, j, u), B = id(i, j, v); P.set(A, pt(i, j, u)); P.set(B, pt(i, j, v)); nx.set(A, B); } }
  const heads = new Set(nx.keys()); for (const b of nx.values()) heads.delete(b); const out = [], walk = h => { const L = [P.get(h)]; let k = h; while (nx.has(k)) { const n = nx.get(k); nx.delete(k); L.push(P.get(n)); k = n; } return L; };
  for (const h of heads) out.push(walk(h)); while (nx.size) out.push(walk(nx.keys().next().value));
  return out.filter(L => L.length > 9).map(L => { let Q = L.map(([i, j]) => [GX + (i + .5) * GS, GZ + (j + .5) * GS]); for (let n = 0; n < 7; n++) Q = Q.map((p, k) => k && k < Q.length - 1 ? [(Q[k - 1][0] + 2 * p[0] + Q[k + 1][0]) / 4, (Q[k - 1][1] + 2 * p[1] + Q[k + 1][1]) / 4] : p); return curve(Q); });
}
// ---- the porcelain itself: one colour, washed by the field, engraved by the lines, whitened by snow from the north-east ----
const LAND = { uField: { value: null }, uLines: { value: null }, uSnow: { value: 0 }, uDim: { value: 1 }, uZoom: { value: new THREE.Vector4(0, 0, 1, 0) }, uCream: { value: new THREE.Color(POR.cream) }, uGer: { value: new THREE.Color(POR.ger) }, uWest: { value: new THREE.Color(POR.west) }, uBroke: { value: new THREE.Color('#a8604e') } };
function porcelain() {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .66 }); m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, LAND); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform vec4 uZoom;').replace('#include <project_vertex>', '#include <project_vertex>\nvW = (modelMatrix * vec4(transformed, 1.0)).xyz; vW.xz = (vW.xz - uZoom.xy) / uZoom.z;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform sampler2D uField, uLines; uniform float uSnow, uDim; uniform vec3 uCream, uGer, uWest, uBroke;')
      .replace('#include <color_fragment>', `#include <color_fragment>\nvec2 fq = (vW.xz - vec2(${GX.toFixed(1)}, ${GZ.toFixed(1)})) / vec2(${(GW * GS).toFixed(1)}, ${(GH * GS).toFixed(1)}); vec3 fv = texture2D(uField, fq).rgb; float gw = smoothstep(.46, .54, fv.r); vec3 pc = mix(uCream, uGer, gw); pc = mix(pc, uWest, smoothstep(.46, .54, fv.g)); pc = mix(pc, uBroke, smoothstep(.46, .54, fv.b)); float hd = abs(fract((vW.x - vW.z) / 21.0) - .5) * 14.85; float hl = 1.0 - smoothstep(1.25, 1.25 + fwidth(vW.x) * 1.6, hd);
        float sn = uSnow * smoothstep(-900.0, 500.0, vW.x - vW.z * .7); pc = mix(pc, mix(vec3(.925, .932, .935), pc, .58), sn * .5 * (1.0 - .7 * gw)); pc *= 1.0 - .3 * hl * gw * smoothstep(-.5, 0.5, vW.y - 38.0); float ld = texture2D(uLines, fq).r * 21.25; float lw = fwidth(vW.x) * .6; float top = smoothstep(-.5, 0.5, vW.y - 38.0); pc *= 1.0 - .34 * top * (1.0 - smoothstep(.7, 1.9 + lw, ld)); pc *= 1.0 + .05 * top * smoothstep(1.8, 3.0, ld) * (1.0 - smoothstep(3.0, 5.2, ld)); diffuseColor.rgb = pc * uDim;`);
  }; m.customProgramCacheKey = () => 'm41-porcelain'; return m;
}
// ---- models: instanced from a GLB, one InstancedMesh a material, repainted by name ----
function join(gs) { if (gs.length < 2) return gs[0]; const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal']) { const n = gs.reduce((a, q) => a + q.attributes[k].count, 0), out = new Float32Array(n * 3); let at = 0; for (const q of gs) { out.set(q.attributes[k].array, at); at += q.attributes[k].count * 3; } g.setAttribute(k, new THREE.BufferAttribute(out, 3)); } return g; }
function herd(parent, path, max, o = {}) {
  const h = { list: [], n: 0 }; parent.add(named(MODELS.load(path, root => {
    root.updateWorldMatrix(true, true); const own = [], inv = root.matrixWorld.clone().multiply(root.matrix.clone().invert()).invert(); root.traverse(m => { if (m.isMesh) own.push(m); });
    const by = new Map(); for (const m of own) { const g = m.geometry.clone().applyMatrix4(m.matrixWorld).applyMatrix4(inv); for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a); const n = m.material.name.replace(/\.\d+$/, ''); (by.get(n) ?? by.set(n, { m: m.material, gs: [] }).get(n)).gs.push(ni(g)); }
    for (const [n, { m, gs }] of by) { const mat = o.paint?.[n] ?? clay('#ffffff', { color: m.color, roughness: Math.max(.6, m.roughness), metalness: m.metalness }), im = new THREE.InstancedMesh(join(gs), mat, max); if (o.flat) mat.flatShading = true; im.castShadow = o.shadow !== false; im.receiveShadow = true; im.frustumCulled = false; im.count = 0; im.name = `${o.name}-${n}`; if (o.tint?.includes(n)) im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3); h.list.push(im); }
    for (const m of own) m.removeFromParent(); h.list.forEach(x => parent.add(x)); o.then?.(h);
  }), `herd-${o.name}`));
  h.at = (mx, col) => { for (const im of h.list) { if (h.n >= max) return; im.setMatrixAt(h.n, mx); if (col && im.instanceColor) im.setColorAt(h.n, col); } h.n++; };
  h.end = () => { for (const im of h.list) { im.count = Math.min(max, h.n); im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; } h.n = 0; }; return h;
}
function model(path, paint = {}, parts = {}) {
  const g = MODELS.load(path, root => root.traverse(m => { if (!m.isMesh) return; const n = m.material.name.replace(/\.\d+$/, ''), f = paint[n]; m.material = f ?? clay('#ffffff', { color: m.material.color, roughness: m.material.roughness, metalness: m.material.metalness, envMapIntensity: m.material.metalness > .4 ? 2.2 : 1 }); m.castShadow = m.receiveShadow = true; let q = m; while (q) { if (q.name) parts[q.name.replace(/[._].*/, m2 => /^_[a-e]$/.test(m2) ? m2 : '')] ??= q; q = q.parent; } })); g.userData.parts = parts; return g;
}
const PLATES = [['warsaw', 'WARSAW'], ['minsk', 'MINSK'], ['kiev', 'KIEV'], ['leningrad', 'LENINGRAD'], ['berlin', 'BERLIN']];
// the town on the platform: [what, x, z, scale, turn]
const TOWN = { shed: [[-88, 8, 1.15], [-92, 42, 1], [96, 22, 1.1], [66, 60, .95]], house: [[-58, -2, .95], [-50, 30, .9], [-62, 62, 1], [-28, 52, .85], [34, 46, .9], [60, 14, .95], [72, -14, 1], [-82, -28, .95], [-20, 84, .8], [100, -16, .85], [38, 82, .85]], tree: [[-118, 2], [-108, 26], [-74, 86], [-34, 98], [8, 92], [-2, 112], [22, 108], [88, 78], [118, 4], [84, -40], [-70, -52], [-34, 24], [10, 62], [44, 22], [-98, -44], [104, 46], [62, 92], [-112, -18], [50, 104], [-6, 30]], stack: [[-98, 14, 46], [-80, 14, 40], [105, 28, 44]] };
function build(p) {
  const root = new THREE.Group(), o = new THREE.Group(), U = root.userData = o.userData = { rails: [], plates: [], plants: [], world: o }; root.add(o);
  const M = XY[MOS], hexPath = r => new THREE.Path(Array.from({ length: 6 }, (_, k) => new THREE.Vector2(M[0] + r * Math.cos(k * Math.PI / 3), -M[1] + r * Math.sin(k * Math.PI / 3)))), V = P => P.map(([x, y]) => new THREE.Vector2(x, y));
  const sea = U.sea = new THREE.Mesh((() => { const q = new THREE.Shape(V([[-15e3, -15e3], [15e3, -15e3], [15e3, 15e3], [-15e3, 15e3]])); q.holes.push(hexPath(HEX - 2)); return new THREE.ShapeGeometry(q); })(), clay(POR.sea, { roughness: .5 })); sea.rotation.x = -Math.PI / 2; sea.position.y = SEA; sea.receiveShadow = true; o.add(named(sea, 'sea'));
  if (p.board) { const [x0, x1, y0, y1] = WARS.box, b = U.board = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 90, y1 - y0), sea.material); b.position.set((x0 + x1) / 2, SEA - 45.5, -(y0 + y1) / 2); b.receiveShadow = true; b.visible = false; b.userData.free = true; o.add(named(b, 'board')); }
  // the land: one slab, its shores and lakes cut through it
  FIELD.tex = new THREE.DataTexture(FIELD.bytes, GW, GH, THREE.RGBAFormat); FIELD.tex.minFilter = FIELD.tex.magFilter = THREE.LinearFilter; FIELD.key = null; LAND.uField.value = FIELD.tex; LAND.uLines.value = lineTex();
  const pm = U.porcelain = porcelain(), ext = (P, holes) => { const s = new THREE.Shape(V(P)); for (const h of holes) s.holes.push(h); const g = new THREE.ExtrudeGeometry(s, { depth: TH - 1.6, bevelEnabled: true, bevelThickness: 1.6, bevelSize: 1.6, bevelOffset: -1.6, bevelSegments: 2 }); g.rotateX(-Math.PI / 2); return g; };
  [ext(COAST.land, [...Object.values(COAST.lakes).map(P => new THREE.Path(V(P))), hexPath(HEX - 2)]), ...COAST.isles.map(P => ext(P, []))].forEach((g, k) => { const m = new THREE.Mesh(g, pm); m.receiveShadow = m.castShadow = true; o.add(named(m, k ? 'isle-' + k : 'land')); });
  // rivers: water between two raised edges
  const water = U.water = clay(POR.sea, { roughness: .45 }), bank = U.bank = clay('#f3efe5');
  for (const [k, R] of Object.entries(COAST.rivers)) { const c = curve(R.map(([x, y]) => [x, -y])), big = /volga|dnieper|danube|don$|rhine|neva|oka/.test(k) ? 1 : .72, w = q => .55 + .45 * q; const cuts = []; let a0 = 0; for (let s = 0; s <= c.len; s += 4) { const [x, z] = along(c, s), wet = inHex(x - M[0], z - M[1], HEX) || false; if (wet) { if (s - a0 > 12) cuts.push([a0, s]); a0 = s + 4; } } if (c.len - a0 > 12) cuts.push([a0, c.len]);
    for (const [a, b] of cuts) for (const [W, y, mt] of [[19 * big, TH + .5, bank], [11.5 * big, TH + 1.1, water]]) { const m = new THREE.Mesh(ribbon(c, a, b, W, y, 0, w), mt); m.receiveShadow = true; o.add(named(m, 'river')); } }
  // Moscow: the well stays in the map, the platform rises out of it
  const mos = U.mos = named(new THREE.Group(), 'moscow'); mos.position.set(M[0], 0, M[1]); o.add(mos); const well = U.well = named(new THREE.Group(), 'well'); well.position.copy(mos.position); o.add(well);
  U.gear = {}; U.gearAt = M41_GEARS; U.gearMeshes = {}; well.add(MODELS.load(GLB.socket, r => { r.updateWorldMatrix(true, true); const inv = well.matrixWorld.clone().invert(); r.traverse(m => { if (!m.isMesh) return; const n = m.material.name.replace(/\.\d+$/, ''); m.material = n === 'brass' ? brassy({ metalness: .52, roughness: .32, color: '#d4b26e', emissive: '#6e5022', emissiveIntensity: .42 }) : n === 'oak' ? oakMat(POR.oak, [.012, .012]) : clay('#ffffff', { color: m.material.color, metalness: m.material.metalness * .5, roughness: m.material.roughness, envMapIntensity: 1.6 }); if (n === 'oak') m.geometry = boxUV(m.geometry); m.castShadow = m.receiveShadow = true; const G = /gear_([a-e])/.exec(`${m.name} ${m.parent?.name}`); if (G) U.gearMeshes[G[1]] = m; }); for (const [k, m] of Object.entries(U.gearMeshes)) { const [x, y] = M41_GEARS[k], g = m.geometry.clone().applyMatrix4(m.matrixWorld).applyMatrix4(inv); g.translate(-x, 0, y); const q = new THREE.Mesh(g, m.material); q.castShadow = q.receiveShadow = true; q.position.set(x, 0, -y); m.visible = false; well.add(named(q, 'gear-' + k)); U.gear[k] = q; } }));
  const slab = U.slab = MODELS.load(GLB.platform, r => r.traverse(m => { if (!m.isMesh) return; const n = m.material.name.replace(/\.\d+$/, ''); if (n === 'oak') m.geometry = boxUV(m.geometry); m.material = n === 'porcelain' ? U.topMat : n === 'brass' ? brassy() : n === 'oak' ? oakMat(POR.oak, [.012, .012]) : clay('#ffffff', { color: m.material.color, metalness: .6, roughness: .45, envMapIntensity: 2 }); m.castShadow = m.receiveShadow = true; if (/screw/.test(`${m.name} ${m.parent?.name}`)) (U.screw ??= []).push(m); })); U.topMat = clay(POR.cream, { roughness: .66 }); mos.add(slab);
  const pg = new THREE.CylinderGeometry(5.6, 5.6, 1, 24); pg.translate(0, .5, 0); const pb = brassy(); U.posts = POSTS.map(([x, z], k) => { const m = new THREE.Mesh(pg, pb); m.position.set(x, -46, z); m.castShadow = m.receiveShadow = true; well.add(named(m, 'post-' + k)); return m; });
  U.townMats = []; const tm = (c, e) => { const m = clay(c, e); m.userData.c0 = m.color.clone(); U.townMats.push(m); return m; };
  const city = U.city = model(GLB.kremlin, { kred: tm('#ad6154'), kgreen: tm('#7d9c85'), ktrim: tm('#f0ebdf'), kdark: tm('#5e473d') }); city.position.set(2, TH, -34); city.scale.setScalar(1.12); mos.add(named(city, 'kremlin'));
  const still = (path, name, L, paint, put) => herd(mos, path, L.length, { name, paint, then: h => { L.forEach(a => h.at(put(a))); h.end(); } }), put = a => __m.compose(__p.set(a[0], TH, a[1]), __q.identity(), __s.setScalar(a[2] ?? 1));
  still(GLB.shed, 'town-shed', TOWN.shed, { wall: tm('#cfc7b6'), roof: tm('#7d8688'), glass: tm('#5f6669') }, put); still(GLB.house, 'town-house', TOWN.house, { wall: tm('#ded6c6'), tile: tm('#b5776a'), glass: tm('#6b7072') }, put); still(GLB.round, 'town-tree', TOWN.tree, { leaf: tm(POR.leaf, { flatShading: true }), bark: tm('#7a6351') }, (a) => __m.compose(__p.set(a[0], TH, a[1]), __q.setFromAxisAngle(__up, a[0]), __s.setScalar(.62 + (Math.abs(a[0] * 7 + a[1] * 3) % 10) * .03)));
  { const sg = new THREE.CylinderGeometry(2.3, 3.1, 1, 16); sg.translate(0, .5, 0); const sm = tm('#b0877a'); for (const [x, z, h] of TOWN.stack) { const m = new THREE.Mesh(sg, sm); m.position.set(x, TH, z); m.scale.y = h; m.castShadow = true; mos.add(named(m, 'stack')); } }
  // the sign on its two brass posts, at the platform's front edge
  { const sg = U.sign = named(new THREE.Group(), 'name-moscow'), bd = new THREE.Mesh(new ADD.RoundedBoxGeometry(142, 32, 5, 3, 6), clay(POR.pill, { roughness: .55 })); bd.position.y = 54; bd.castShadow = true; const pl = new THREE.CylinderGeometry(1.8, 1.8, 68, 14), tx = label('MOSCOW', 15.5, { lean: 0, weight: 700, over: false, halo: false, track: .16, ink: POR.pillInk }); tx.position.set(0, 54, 3.2); sg.add(bd, tx); for (const x of [-62, 62]) { const q = new THREE.Mesh(pl, pb); q.position.set(x, 34, -1); q.castShadow = true; sg.add(q); } sg.position.set(0, TH, -112); sg.rotation.x = -.3; mos.add(sg); }
  // railways: oak sleepers and two brass rails; each line bows a little, as lines do
  const H = (a, b) => ((a * 73 + b * 151) % 17) / 8.5 - 1, sl = [], slIn = []; U.bed = clay('#d3c5aa');
  // the through-routes: a line out of a neighbour of Moscow that carries on north or south, away from it
  const NB = new Set(M41.rails.filter(([a, b]) => a === MOS || b === MOS).map(([a, b]) => a === MOS ? b : a)), thru = (a, b) => { if (a === MOS || b === MOS || NB.has(a) === NB.has(b) || !XY[a] || !XY[b]) return false; const N = NB.has(a) ? a : b, F = N === a ? b : a, v1 = [XY[N][0] - M[0], XY[N][1] - M[1]], v2 = [XY[F][0] - XY[N][0], XY[F][1] - XY[N][1]]; return (v1[0] * v2[0] + v1[1] * v2[1]) / Math.hypot(...v1) / Math.hypot(...v2) > .55 && Math.abs(v1[1]) > Math.abs(v1[0]) * .5; };
  M41.rails.forEach(([a, b, tracks]) => {
    if (!XY[a] || !XY[b]) return; if (b === MOS) [a, b] = [b, a]; const A = XY[a], B = XY[b], hub = a === MOS, via = thru(a, b), dx = B[0] - A[0], dz = B[1] - A[1], bow = H(a, b) * .13, K = [(A[0] + B[0]) / 2 - dz * bow, (A[1] + B[1]) / 2 + dx * bow];
    const c = curve(Array.from({ length: 25 }, (_, i) => { const u = i / 24, v = 1 - u; return [v * v * A[0] + 2 * u * v * K[0] + u * u * B[0], v * v * A[1] + 2 * u * v * K[1] + u * u * B[1]]; }));
    let reach = 100; if (hub) { while (reach < c.len) { const [x, z] = along(c, reach); if (!inHex(x - M[0], z - M[1], HEX)) break; reach += 1; } }
    const w = tracks > 1 ? 15 : 12, mats = [], bands = [], lay = (s0, s1, par, off) => { const st = clay('#ffffff', { metalness: .35, roughness: .5, envMapIntensity: 1.6 }), ju = st.userData.ju = { uJ: { value: -1e4 }, uT: { value: 0 }, uP: { value: 0 } }; st.userData.onMap = par === o; mats.push(st); st.onBeforeCompile = sh => { Object.assign(sh.uniforms, ju); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vS; attribute float aS;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS = aS;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vS; uniform float uJ, uT, uP;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, .7, .25) * 2.6 * uP * smoothstep(.86, .97, fract(vS * .0042 - uT * .5)) * (1.0 - smoothstep(.97, 1.0, fract(vS * .0042 - uT * .5)));').replace('#include <color_fragment>', '#include <color_fragment>\nfloat jk = smoothstep(uJ + 30.0, uJ - 30.0, vS); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .07, .045) * (1.0 + .35 * sin(vS * .03 - uT * 5.0)), jk);'); }; st.customProgramCacheKey = () => 'm41-rail-2';
      for (const q of [-1, 1]) { const g = ribbon(c, s0, s1, 2.5, TH + 3.4, q * w * .25), uv = g.attributes.uv; g.setAttribute('aS', new THREE.Float32BufferAttribute(Array.from({ length: uv.count }, (_, i) => uv.getX(i) * 12), 1)); g.translate(off[0], 0, off[1]); const m = new THREE.Mesh(g, st); m.receiveShadow = true; par.add(named(m, 'rail')); }
      if (hub || via) { const bu = { uT: { value: 0 }, uA: { value: 0 }, uJ: { value: -1e4 }, uR: { value: 0 } }, bm = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 });
        bm.userData.bu = bu; bm.userData.onMap = par === o; bm.onBeforeCompile = sh => { Object.assign(sh.uniforms, bu); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vS; varying float vV; attribute float aS;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS = aS; vV = uv.y;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vS; varying float vV; uniform float uT, uA, uJ, uR;').replace('#include <color_fragment>', '#include <color_fragment>\nfloat pu = smoothstep(.80, .95, fract(vS * .0042 - uT * .5)) * (1.0 - smoothstep(.95, 1.0, fract(vS * .0042 - uT * .5))); float jk = smoothstep(uJ + 30.0, uJ - 30.0, vS); float edge = 1.0 - pow(abs(vV * 2.0 - 1.0), 2.2); vec3 am = mix(vec3(.94, .56, .12), vec3(1.0, .86, .5), pu); vec3 cr = vec3(.72, .1, .07) * (1.0 + .25 * sin(vS * .03 - uT * 5.0)); diffuseColor.rgb = mix(am, cr, jk); diffuseColor.a = edge * mix(uA * (.62 + .38 * pu), uR * .8, jk);'); }; bm.customProgramCacheKey = () => 'm41-band-1'; bands.push(bm);
        const g = ribbon(c, s0, s1, w * 3, TH + 2.4, 0), uv = g.attributes.uv; g.setAttribute('aS', new THREE.Float32BufferAttribute(Array.from({ length: uv.count }, (_, i) => uv.getX(i) * 12), 1)); g.translate(off[0], 0, off[1]); const bmh = new THREE.Mesh(g, bm); bmh.renderOrder = 2; par.add(named(bmh, 'rail-band')); }
      for (let s = s0 + 4; s < s1 - 2; s += 9.5) { const [x, z, r] = along(c, s); if (par === o && !landAt(x, z) && hub) continue; (par === o ? sl : slIn).push([x + off[0], z + off[1], r, w]); } };
    if (hub) { const i0 = 70; lay(i0, reach - 12, mos, [-M[0], -M[1]]); lay(reach, c.len, o, [0, 0]); } else lay(0, c.len, o, [0, 0]);
    U.rails.push({ a, b, c, hub, via, reach, w, mats, bands, len: c.len, n: Math.max(1, Math.round(c.len / (tracks > 1 ? 210 : 330))), dir: hub || dx > 0 ? 1 : -1 });
  });
  for (const [L, par] of [[sl, o], [slIn, mos]]) { const im = new THREE.InstancedMesh(new THREE.BoxGeometry(3.8, 2.4, 1), U.bed, L.length); L.forEach(([x, z, r, w], k) => im.setMatrixAt(k, __m.compose(__p.set(x, TH + 1.2, z), __q.setFromAxisAngle(__up, -r), __s.set(1, 1, w)))); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; par.add(named(im, 'sleepers')); }
  // where a line is cut: a red stop block drops across it, and delicate crimson shock-rings pulse outward down each track
  { const g = new ADD.RoundedBoxGeometry(6, 13, 26, 2, 1.6); U.stopPts = []; U.stops = U.rails.filter(r => r.hub).map((r, k) => { const m = new THREE.Mesh(g, clay(POR.red, { roughness: .55, emissive: POR.red, emissiveIntensity: .22 })); m.castShadow = true; const [x, z, a] = along(r.c, r.reach + 8); m.position.set(x, TH, z); m.rotation.y = -a; m.visible = false; o.add(named(m, 'stop-' + k)); const [px, pz] = along(r.c, r.reach + 20); U.stopPts.push([px, pz]); return m; });
    const sg = new THREE.TorusGeometry(1, .024, 8, 48); sg.rotateX(Math.PI / 2); U.shock = new THREE.InstancedMesh(sg, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .6, depthWrite: false }), Math.max(1, U.stopPts.length)); U.shock.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, U.stopPts.length) * 3), 3); U.shock.frustumCulled = false; U.shock.visible = false; o.add(named(U.shock, 'rail-shock')); }
  // delicate drifting winter snowflakes over the Eastern Front
  { const SR = rng(19412), N = 420; U.snowPts = Array.from({ length: N }, () => [-1900 + SR() * 3400, SR() * 480, -1150 + SR() * 2150, 18 + SR() * 26, 1.7 + SR() * 1.9, SR() * 6.283]);
    U.snowMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, emissive: '#e6edf2', emissiveIntensity: .28, transparent: true, opacity: .78, depthWrite: false }), N); U.snowMesh.frustumCulled = false; U.snowMesh.castShadow = false; U.snowMesh.visible = false; o.add(named(U.snowMesh, 'snowfall')); }
  // who gets to Berlin: two fronts run at it, from the east and from the west, neither arrives (a question, not a result)
  U.race = [[POR.brick, [[-170, -330], [-170, 20], [-380, 360]], [1]], ['#7f9f86', [[-2420, -250], [-2480, 20], [-2420, 205]], [-1]]].flatMap(([col, from, d], side) => from.map(([x, z], k) => {
    const B = XY[BER], ex = B[0] + d[0] * (k === 1 ? 225 : 190), ez = B[1] + [-95, 10, 115][k], c = curve(spline([[x, z], [x + (ex - x) * .4, z + (ez - z) * .12], [x + (ex - x) * .8, z + (ez - z) * .75], [ex, ez]])), mat = clay(col, { side: THREE.DoubleSide }), g = named(new THREE.Group(), `front-${side}-${k}`);
    const body = new THREE.Mesh(ribbon(c, 0, c.len, 40, TH + 14, 0, q => .25 + .75 * q), mat), sh = new THREE.Shape(V([[-8, -46], [62, 0], [-8, 46], [4, 0]])), hg = new THREE.ExtrudeGeometry(sh, { depth: 10, bevelEnabled: true, bevelSize: 2, bevelThickness: 2, bevelSegments: 2 }); hg.rotateX(-Math.PI / 2); const tip = new THREE.Mesh(hg, mat); tip.position.y = TH + 8; body.castShadow = tip.castShadow = true; g.add(body, tip); g.visible = false; o.add(g); return { g, body, tip, c, k, side, n: body.geometry.index.count };
  }));
  U.raceLabels = [['WESTERN ALLIES', '#3d5944', -1960, -325], ['RED ARMY', '#7f382f', -720, -350]].map(([txt, ink, x, z], k) => { const g = label(txt, 25, { weight: 700, pill: ink, track: .08 }); g.position.set(x, TH + 24, z); g.visible = false; o.add(named(g, 'race-label-' + k)); return g; });
  U.trains = herd(o, GLB.train, 300, { name: 'train' });
  // the front: a red dashed line lying on the porcelain
  U.dash = new THREE.InstancedMesh(new ADD.RoundedBoxGeometry(1, 6, 13, 2, 2.5), clay(POR.cyan, { roughness: .5, emissive: POR.cyan, emissiveIntensity: .45 }), 700); U.dash.frustumCulled = false; U.dash.castShadow = true; U.dash.receiveShadow = true; o.add(named(U.dash, 'front-line'));
  // armies: war-game blocks with the infantry sign; tanks; workshops
  U.army = {}; for (const s of ['G', 'S']) { const g = new ADD.RoundedBoxGeometry(27, 21, 11, 3, 2.2); g.translate(0, 10.5, 0); const m = new THREE.InstancedMesh(g, clay(C[s]), 90), f = new THREE.PlaneGeometry(19, 12.5); f.translate(0, 10.8, 5.75); const e = new THREE.InstancedMesh(f, clay('#ffffff', { map: crossTex(), transparent: true, alphaTest: .4 }), 90); for (const x of [m, e]) { x.frustumCulled = false; x.count = 0; x.castShadow = x === m; x.receiveShadow = true; o.add(named(x, `army-${s}`)); } U.army[s] = [m, e]; }
  U.tanks = TANKS.map((_, k) => { const t = named(new THREE.Group(), 'panzer-' + k), parts = {}; t.rotation.order = 'YXZ'; t.add(model(GLB.tank, { clay: clay('#a59c8c') }, parts)); t.userData.parts = parts; o.add(t); return t; });
  M41.ind.forEach((v, i) => { if (v < 1.5 || !XY[i] || i === MOS || M41.ids[i] === 'tula' || M41.owner0[i] !== 'S') return; const a = [XY[i][0] - 22, XY[i][1] - 58]; clear(a, 252); U.plants.push({ i, x: a[0], z: a[1] }); });
  U.sheds = herd(o, GLB.shed, 80, { name: 'plant', paint: { wall: clay('#b98f82'), roof: clay('#7d8688'), glass: clay('#5f6669') } }); U.stacks = new THREE.InstancedMesh((() => { const g = new THREE.CylinderGeometry(2.6, 3.6, 1, 16); g.translate(0, .5, 0); return g; })(), clay('#a9786b'), 80); U.stacks.castShadow = true; U.stacks.frustumCulled = false; o.add(named(U.stacks, 'stacks'));
  U.puff = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), clay('#ffffff', { flatShading: true, roughness: 1 }), 1600); U.puff.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(4800), 3); U.puff.frustumCulled = false; U.puff.castShadow = false; o.add(named(U.puff, 'smoke'));
  // woods: thick in the north, thin on the steppe, in clumps; clear of towns, lines and rivers
  const R = rng(1941), lines = []; U.rails.forEach(r => { for (let s = 0; s < r.len; s += 16) lines.push(along(r.c, s)); }); Object.values(COAST.rivers).forEach(q => { const c = curve(q.map(([x, y]) => [x, -y])); for (let s = 0; s < c.len; s += 16) lines.push(along(c, s)); });
  const grid = new Set(lines.map(([x, z]) => `${Math.round(x / 22)}|${Math.round(z / 22)}`)), near = (x, z) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (grid.has(`${Math.round(x / 22) + a}|${Math.round(z / 22) + b}`)) return true; return false; }, spots = [[], []];
  for (let k = 0; k < 900 && spots[0].length + spots[1].length < 2300; k++) { const cx = -2300 + R() * 3700, cz = -1200 + R() * 1750, d = clamp((-cz + 480) / 950); if (R() > .25 + .75 * d || d <= 0) continue; const pine = R() < .35 + .55 * clamp((-cz + 100) / 500) ? 0 : 1, n = 4 + Math.floor(R() * 12 * (.4 + d)), rad = 22 + n * 3.4;
    for (let i = 0; i < n; i++) { const a = R() * 6.283, q = Math.sqrt(R()) * rad, x = cx + Math.cos(a) * q, z = cz + Math.sin(a) * q * .8; if (near(x, z) || ![[14, 0], [-14, 0], [0, 14], [0, -14]].every(e => landAt(x + e[0], z + e[1])) || XY.some((c, j) => c && Math.hypot(c[0] - x, c[1] - 6 - z) < (j === MOS ? 262 : M41.ind[j] >= 1.5 ? 112 : 72)) || spots[pine].some(s => Math.hypot(s[0] - x, s[1] - z) < 13)) continue; spots[pine].push([x, z, .95 + R() * .6, R() * 6.3]); } }
  const way = U.race.flatMap(q => { const P = []; for (let s = 0; s <= q.c.len; s += 24) P.push([...along(q.c, s), s / q.c.len]); const e = P[P.length - 1]; return P.map(([x, z, , u]) => [x, z, 24 + 26 * u]).concat([[e[0], e[1], 74]]); }), onArrow = (x, z) => !p?.board && way.some(([a, b, r]) => Math.hypot(a - x, b - z) < r);   // no tree stands in the way of the arrows at Berlin
  U.treeMats = [clay(POR.pine, { flatShading: true }), clay(POR.leaf, { flatShading: true })]; [GLB.pine, GLB.round].forEach((g, t) => herd(o, g, 2400, { name: t ? 'grove' : 'pines', paint: { pine: U.treeMats[0], leaf: U.treeMats[1], bark: clay('#8a7461') }, then: h => { for (const [x, z, s, a] of spots[t]) if (!onArrow(x, z)) h.at(__m.compose(__p.set(x, TH, z), __q.setFromAxisAngle(__up, a), __s.setScalar(s))); h.end(); } }));
  U.gate = MODELS.load(GLB.berlin, r => r.traverse(m => { if (!m.isMesh) return; if (m.material.name === 'lit') { m.visible = false; return; } m.material = clay('#c9bfae'); m.castShadow = m.receiveShadow = true; })); U.gate.scale.setScalar(.95); U.gate.position.set(XY[BER][0], TH, XY[BER][1] - 20); o.add(named(U.gate, 'berlin'));
  // tags on a thin stick over the map: the army, the factory, the railway (scene 1), the trains a day once Moscow is out
  const tag = (lines, cap, x, z, h, name) => { const g = named(new THREE.Group(), name), c = callout(lines, cap), mat = new THREE.MeshBasicMaterial({ color: POR.pill, transparent: true, depthWrite: false }), st = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, h, 8), mat), dot = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 2.4, 20), mat);
    st.position.y = TH + h / 2; dot.position.y = TH + 1.6; c.position.y = TH + h; g.add(st, dot, c); g.position.set(x, 0, z); g.userData.c = c; g.userData.op = e => { mat.opacity = .85 * e; c.userData.mat.opacity = e; }; g.visible = false; o.add(g); return g; };
  const nd = id => XY[M41.ids.indexOf(id)];
  U.calls = [tag(['519,000 MEN', 'GERMAN ARMY AT KALININ'], 24, nd('kalinin')[0] - 70, nd('kalinin')[1] - 40, 70, 'call-army'), tag(['7% OF SOVIET INDUSTRY', 'GORKY'], 24, nd('gorky')[0], nd('gorky')[1] + 10, 64, 'call-factory'), tag(['108 TRAINS A DAY', 'NORTH-SOUTH, THROUGH MOSCOW'], 24, (M[0] + nd('tula')[0]) / 2 + 6, M[1] + (nd('tula')[1] - M[1]) * .7, 58, 'call-railway')];   // on the line south to Tula, clear of Moscow's sign
  U.ftag = tag(['SIMULATED FRONT', 'RED: SOVIET ARMIES  ·  BLACK: GERMAN'], 28, M[0] - 790, M[1] - 175, 30, 'call-front');   // names the cyan line and the pieces in the opening
  U.gauge = callout(['108', 'NORTH-SOUTH TRAINS A DAY'], 34, { width: 1500 }); U.gauge.position.set(M[0] + 350, TH + 40, M[1] - 222); U.gauge.visible = false; o.add(named(U.gauge, 'trains-a-day'));
  for (const [id, text] of PLATES) { const i = M41.ids.indexOf(id), big = id === 'berlin', g = label(text, big ? 36 : 32, { weight: 700, pill: true, track: .08 }); g.position.set(XY[i][0] + (id === 'leningrad' ? 40 : 0), TH + 14, XY[i][1] + (big ? 88 : id === 'leningrad' ? -78 : 52)); g.userData.big = big; g.userData.east = id === 'kiev' || id === 'leningrad'; o.add(named(g, 'name-' + id)); U.plates.push(g); }
  return root;
}
function crossTex() { if (__tex.m41x) return __tex.m41x; const cv = document.createElement('canvas'); cv.width = 192; cv.height = 128; const g = cv.getContext('2d'); g.strokeStyle = '#f0ebdf'; g.lineWidth = 13; g.strokeRect(10, 10, 172, 108); g.beginPath(); g.moveTo(10, 10); g.lineTo(182, 118); g.moveTo(182, 10); g.lineTo(10, 118); g.stroke(); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return __tex.m41x = t; }
const __m = new THREE.Matrix4(), __q = new THREE.Quaternion(), __p = new THREE.Vector3(), __s = new THREE.Vector3(), __k = new THREE.Color(), __h = new THREE.Color(), __up = new THREE.Vector3(0, 1, 0), __e = new THREE.Euler();
const back = k => { const c = 1.35, e = clamp(k) - 1; return 1 + (c + 1) * e * e * e + c * e * e; };
const CUT = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]].map(n => new THREE.Plane(new THREE.Vector3(...n), 1e6));
function board(U, Z, on) {                                                 // the land past the board's edge is cut off while it shrinks
  const [x0, x1, y0, y1] = WARS.box, cx = (x0 + x1) / 2, cz = -(y0 + y1) / 2, w = (x1 - x0) / 2 * Z, d = (y1 - y0) / 2 * Z; U.world.scale.setScalar(Z); U.world.position.set(cx * (1 - Z), 0, cz * (1 - Z)); LAND.uZoom.value.set(cx * (1 - Z), cz * (1 - Z), Z, 0); U.world.visible = Z > .02;
  CUT[0].constant = on ? -(cx - w) : 1e6; CUT[1].constant = on ? cx + w : 1e6; CUT[2].constant = on ? -(cz - d) : 1e6; CUT[3].constant = on ? cz + d : 1e6; U.board.visible = on; U.sea.visible = !on;
  U.world.traverse(m => { if (m.material && !m.userData.free && m.material.clippingPlanes !== CUT) { m.material.clippingPlanes = CUT; m.material.clipShadows = true; } });
}
function clear(a, r) { const dx = a[0] - XY[MOS][0], dz = a[1] - XY[MOS][1], d = Math.hypot(dx, dz) + .01; if (d < r) { a[0] += dx / d * (r - d); a[1] += dz / d * (r - d); } }
const __snowC = new THREE.Color('#e6ebec'), __grey = new THREE.Color('#b9b6af');
function update(o, p, ch) {
  const U = o.userData, pieces = ch.pieces ?? 1, land = ch.land ?? 0, wk = ch.wk ?? 0, T = ch.time ?? 0, lift = ch.lift ?? 0, away = ch.away ?? 0, dark = ch.dark ?? 0, rails = ch.rails ?? 0, hub = ch.hub ?? 0, foc = ch.focus ?? 0, M = XY[MOS]; let cn = 0;
  STAGE.cut = p.board && (ch.cutout ?? 0) > .5 && (ch.cutout ?? 0) < 1.5 ? CUT : null;                 // the contact shade is cut with the map (look-porcelain.js)
  if (p.board) { board(U, ch.zoom ?? 1, (ch.cutout ?? 0) > .5); if ((ch.cutout ?? 0) > 1.5) U.world.visible = false; if (!U.world.visible) return; } else LAND.uZoom.value.set(0, 0, 1, 0);
  const wky = wk % 52, snow = LAND.uSnow.value = wk <= 26 ? sstep(13, 23, wk) : Math.min(sstep(13, 23, wky), 1 - sstep(35, 44, wky)); LAND.uDim.value = 1 - .42 * foc; U.treeMats[0].color.set(POR.pine).lerp(__snowC, .3 * snow); U.treeMats[1].color.set(POR.leaf).lerp(__snowC, .3 * snow);
  const crumb = (x, y, z, s, col) => { if (cn >= 1600 || s < .2) return; U.puff.setMatrixAt(cn, __m.compose(__p.set(x, y, z), __q.setFromEuler(__e.set(cn * 1.3, cn * 2.1, 0)), __s.set(s, s * .86, s))); U.puff.setColorAt(cn++, col); };
  // the wash and the red line on its edge; dashes are laid out from the point of the line nearest Moscow, so they do not crawl there
  const rn = ch.run ?? 0; __RUN = rn > .001 ? (() => { if (rn < 1) return { a: -1, b: 0, f: eio(rn), d: Math.round(ch.rday ?? 0) }; const a = Math.max(0, Math.min(ROLL.runs.length - 1, Math.floor(rn) - 1)); return { a, b: Math.min(ROLL.runs.length - 1, a + 1), f: eio(rn - Math.floor(rn)), d: Math.round(ch.rday ?? 0) }; })() : null;
  { const ft = ch.ftag ?? 0; U.ftag.visible = ft > .01; U.ftag.userData.op(ft); }
  { const cl = ch.calls ?? 0, ca = ch.callout ?? 1; U.calls.forEach((g, k) => { const e = clamp((cl - k) / .35) * (k < U.calls.length - 1 ? 1 - clamp((cl - k - 1) / .35) : 1) * ca; g.visible = e > .01; g.userData.op(e); }); const gv = ch.gauge ?? 0; U.gauge.visible = gv > .01; U.gauge.userData.mat.opacity = gv; U.gauge.userData.text([[String(Math.round(ch.ns ?? 108)), 'NORTH-SOUTH TRAINS A DAY']]); }
  const moved = field(wk), fr = ch.front ?? 1; if (moved || !U.frontC) U.frontC = front(); let dn = 0; const PER = 40, LN = 25;
  for (const c of U.frontC) { let b = 1e12, s0 = 0; c.pts.forEach(([x, z], k) => { const e = (x - M[0]) ** 2 + (z - M[1]) ** 2; if (e < b) { b = e; s0 = c.at[k]; } }); for (let s = s0 % PER; s < c.len && dn < 700; s += PER) { const [x, z, a] = along(c, s); if (!landAt(x, z) || inHex(x - M[0], z - M[1], HEX + 12)) continue; const g = clamp(fr * 1.3 - Math.abs(z + 100) / 3000) * Math.min(1, c.len / 160); if (g < .02) continue; U.dash.setMatrixAt(dn++, __m.compose(__p.set(x, TH + 2.4, z), __q.setFromAxisAngle(__up, -a), __s.set(LN * g, 1, 1))); } } U.dash.count = dn; U.dash.instanceMatrix.needsUpdate = true;
  // the lift: it strains, comes free, rises on its posts with the screw turning, and clears out of frame when `away` rises
  const strain = clamp(lift / .22), go = clamp((lift - .22) / .78), e = go > 0 ? eio(go) : 0, aw = eio(clamp(away)), Y = strain * 5 + e * RISE + aw * 460, shake = strain * (1 - clamp(go * 5)), up = lift > .001;
  U.mos.position.set(M[0] + Math.sin(T * 71) * 1.6 * shake, Y, M[1] + Math.cos(T * 83) * 1.1 * shake - aw * 220); U.mos.visible = aw < .98; U.well.visible = true;
  const postK = 1 - clamp(aw * 2.4); U.posts.forEach(m => { m.visible = up && postK > .01; m.scale.y = Math.max(1, (46 + Math.min(Y, RISE + 10)) * postK); }); U.screw?.forEach(m => { m.visible = up && postK > .01; });
  { const j = ch.jam ?? 0, jolt = Math.sin(T * 52) * .05 * sstep(0, .14, j) * (1 - sstep(.16, .52, j)); const a = (ch.gear ?? T * .28) + e * 3.8 + jolt, A = M41_GEARS, mesh = (i, j2, th) => { const ph = Math.atan2(A[j2][1] - A[i][1], A[j2][0] - A[i][0]), zi = A[i][2], zj = A[j2][2]; return ph + Math.PI - Math.PI / zj - (th - ph) * zi / zj; }, pb = mesh('a', 'b', a), pc = mesh('b', 'c', pb), pd = mesh('c', 'd', pc), pe = mesh('a', 'e', a), G = U.gear; if (G.a) { G.a.rotation.y = a; G.b.rotation.y = pb; G.c.rotation.y = pc; G.d.rotation.y = pd; G.e.rotation.y = pe; } }
  U.townMats.forEach(m => m.color.copy(m.userData.c0).lerp(__grey, .4 * dark));
  if (land > 0 && land < 1.6 || lift > .12 && (ch.since ?? 0) < 1.9) { const down = land > 0, t = down ? land : ch.since; __h.set('#ddd6c8'); for (let k = 0; k < 66; k++) { const an = k * 2.39996, ph = Math.atan2(Math.sin(an), Math.cos(an)), q = clamp((t - (k % 5) * .05) / (1 + (k % 7) * .09)); if (q <= 0 || q >= 1) continue; const r = (HEX + 6) * .95 / Math.cos(((ph + 7 * Math.PI / 3 + Math.PI / 6) % (Math.PI / 3)) - Math.PI / 6) * .9 + 46 * (1 - (1 - q) ** 3) * (.5 + (k * .23 % 1)); crumb(M[0] + Math.cos(an) * r, TH + 5 + 14 * q, M[1] + Math.sin(an) * r, (3 + k % 4 * 1.7) * Math.sin(Math.PI * Math.min(1, q * 1.1)), __h); } }
  // the armies: they roll their route; "army" sends a hop across the front
  const at_ = Math.max(0, Math.round(wk)), N = ROUTES.map(r => { const a = place(r, wk); return a && a[2] >= .03 ? { a, side: r.side } : null; }), free = N.filter(Boolean), cnt = { G: 0, S: 0 };
  for (let n = 0; n < 6; n++) { for (const { a, side } of free) clear(a, side === 'G' ? 268 : 194); for (let i = 0; i < free.length; i++) for (let j = i + 1; j < free.length; j++) { const A = free[i].a, B = free[j].a, dx = B[0] - A[0] + .01, dz = B[1] - A[1] + .013, d = Math.hypot(dx, dz), m = (37 * Math.min(A[2], B[2]) - d) / 2; if (m > 0) { A[0] -= dx / d * m; A[1] -= dz / d * m; B[0] += dx / d * m; B[1] += dz / d * m; } } }
  for (const [ri, r] of ROUTES.entries()) {
    const a = N[ri]?.a; if (!a || pieces < .02 || cnt[r.side] >= 90) continue; const wv = clamp((ch.hop ?? 0) * 2.1 - (a[0] + 900) / 2000), j = Math.sin(Math.PI * wv) * 34, q = back(a[2]) * pieces * 1.22, sq = 1 - .12 * Math.sin(Math.PI * wv * 2); __m.compose(__p.set(a[0], TH + j, a[1]), __q.identity(), __s.set(q / Math.sqrt(sq), q * sq, q)); for (const im of U.army[r.side]) im.setMatrixAt(cnt[r.side], __m); cnt[r.side]++;
  }
  for (const s of ['G', 'S']) for (const im of U.army[s]) { im.count = cnt[s]; im.instanceMatrix.needsUpdate = true; }
  const sg = 1 - 2 * smooth(ch.back ?? 0), TA = tanksAt(wk), TB = tanksAt(wk + .15), TZ = tanksAt(wk - .15);
  U.tanks.forEach((t, k) => {
    const a = TA[k], b = TB[k], z = TZ[k], vx = b[0] - z[0], vz = b[1] - z[1], v = Math.hypot(vx, vz), mx = M[0] - a[0], mz = M[1] - a[1], ml = Math.hypot(mx, mz), hd = Math.atan2(sg * vz + mz / ml * 7, sg * vx + mx / ml * 7), run = Math.min(1, v / 26), dist = (a[0] + a[1]) * .25;
    t.position.set(a[0], TH + run * Math.abs(Math.sin(dist)) * 1.1, a[1]); t.rotation.set(0, -hd, run * .03 + Math.sin(dist * 1.3) * .01 * run); t.scale.setScalar(1.28 * Math.max(.001, pieces)); t.visible = pieces > .01; const tu = t.userData.parts.turret; if (tu) tu.rotation.y = hd - Math.atan2(mz, mx) + Math.sin(T * .7 + k * 2.1) * .2 * (1 - run);
    __h.set('#cfc8ba').lerp(__snowC, snow); if (run > .05) for (let i = 1; i <= 5; i++) { const c = tanksAt(wk - i * .07 * sg)[k]; for (const s of [-1, 1]) crumb(c[0] - Math.cos(hd) * (38 + i * 6) - Math.sin(hd) * s * 15, TH + 2 + i * 1.6, c[1] - Math.sin(hd) * (38 + i * 6) + Math.cos(hd) * s * 15, pieces * run * (1 - i / 6.5) * (3 + i * 1.5), __h); }
  });
  // trains run to the front and to Moscow; a line cut at the well fills up, each train braking behind the last
  const tr = (ch.train ?? 0) * 100, jam = ch.jam ?? 0, smoke = (x, z, a, f, s) => { for (let j = 0; j < 4; j++) { const u = ((T * .55 + j / 4 + (s * .013 % 1)) % 1), hx = Math.cos(a), hz = Math.sin(a); crumb(x + hx * (34 - u * 26) * f, TH + (15 + u * 17) * f, z + hz * (34 - u * 26) * f, f * (2.1 + u * 5.4) * Math.sin(Math.PI * Math.min(1, u * 1.15)), __h); } };
  for (const r of U.rails) {
    const live = ownerAt(r.a, wk) === 'S' && ownerAt(r.b, wk) === 'S', on = live ? rails : 0, cut = r.hub && lift > .05;
    r.mats.forEach(m => {
      const onMap = m.userData.onMap !== false;
      const east = !r.hub && XY[r.a][0] > M[0] + 120 && XY[r.b][0] > M[0] + 120, det = east ? (ch.detour ?? 0) : 0;
      m.color.set('#b5a78f').lerp(__k.set('#b08d56'), on * .9 * (cut ? .4 : 1));
      if (r.hub) m.color.lerp(__k.set(POR.amber), hub * on * (cut ? 0 : 1));
      else if (r.via && lift <= .05) m.color.lerp(__k.set(POR.amber), hub * on);
      else if (hub > 0) m.color.lerp(__k.set('#8f8878'), hub * .72 * (1 - det));
      if (det > 0) m.color.lerp(__k.set(POR.amber), det);
      const lit = (r.hub && !cut) || (r.via && lift <= .05);
      m.emissive.set((lit && hub > 0) || det > 0 ? '#e8951e' : '#000000');
      m.emissiveIntensity = lit ? hub * on * 1.1 : det * .9;
      const ju = m.userData.ju; ju.uT.value = T; ju.uP.value = lit ? hub * on : det * .7;
      ju.uJ.value = onMap && r.hub && cut && jam > 0 ? r.reach - 60 + (r.len - r.reach + 130) * jam : -1e4;
    });
    for (const bm of r.bands) { const bu = bm.userData.bu, onMap = bm.userData.onMap; bu.uT.value = T; bu.uA.value = hub * on * ((r.hub ? cut : lift > .05) ? 0 : 1); bu.uJ.value = onMap && cut && jam > 0 ? r.reach - 60 + (r.len - r.reach + 130) * jam : -1e4; bu.uR.value = onMap && cut ? sstep(0, .2, jam) * (1 - (ch.race ?? 0) * .7) : 0; bm.visible = bu.uA.value > .005 || bu.uR.value > .005; }
    if (on < .02) continue; const gap = r.len / r.n, SC = .62, LEN = 92, set = (s, q) => {
      if (s < (r.hub ? r.reach + 46 : 44) || s > r.len - 44) { if (!(q > .5)) return; } const [x, z, a] = along(r.c, s), f = sstep(.3, .75, on) * clamp(Math.min(s - (r.hub && !cut ? r.reach + 40 : 40), r.len - 40 - s) / 22 + (q > 0 ? 1 : 0)), face = r.dir > 0 ? Math.PI : 0; if (f < .03) return;
      U.trains.at(__m.compose(__p.set(x, TH + 4, z), __q.setFromAxisAngle(__up, -a + face), __s.setScalar(SC * f * 1.15))); __h.set('#bdbab3'); smoke(x, z, a + face, f * .85 * (1 - .65 * q), s); };
    if (!cut) { for (let k = 0; k < r.n; k++) set(r.len - ((k * gap + tr * r.dir) % r.len + r.len) % r.len, 0); continue; }
    const t0 = (p.cut ?? 0) * 100, at = []; for (let k = 0; k < r.n; k++) at.push(r.len - ((k * gap + t0) % r.len + r.len) % r.len); at.sort((a, b) => a - b); for (let k = at.length; k < 24; k++) at.push(at[k - r.n] + r.len);
    at.filter(x => x > r.reach + 10).forEach((x, k) => { const stop = r.reach + 64 + k * LEN, s = x - (tr - t0), d = s - stop, br = 60, q = d > br ? s : stop + br * Math.exp((d - br) / br); if (q < r.len - 30) set(q, sstep(26, 4, q - stop)); });
  }
  U.trains.end(); U.stops.forEach((m, k) => { const j = clamp(jam * 3.2 - k * .16), q = j <= 0 ? 0 : back(j); m.visible = j > .01; m.position.y = TH + 6.5 + 60 * (1 - clamp(j * 1.6)) ** 2; m.scale.setScalar(Math.max(.01, Math.min(1.15, q * 1.2))); });
  // pulsing crimson shock rings radiating outward from each severed rail mouth
  if (U.shock) {
    let shn = 0; const showShock = jam > .04 && (ch.race ?? 0) < .45;
    if (showShock) {
      const fadeRace = 1 - sstep(.05, .42, ch.race ?? 0);
      U.stopPts.forEach(([sx, sz], k) => {
        const j = clamp(jam * 3.2 - k * .16); if (j < .35) return;
        const f = ((T * .78 + k * .13) % 1), rad = 8 + 30 * f, vis = Math.sin(Math.PI * f) * sstep(.35, .7, j) * fadeRace;
        if (vis < .03) return;
        U.shock.setMatrixAt(shn, __m.compose(__p.set(sx, TH + 4.8, sz), __q.identity(), __s.set(rad, rad * .55, rad)));
        U.shock.setColorAt(shn++, __k.set('#ebe6d9').lerp(__h.set('#d93829'), Math.min(1, vis * 1.35)));
      });
    }
    U.shock.count = shn; U.shock.visible = shn > 0; U.shock.instanceMatrix.needsUpdate = true; if (shn > 0) U.shock.instanceColor.needsUpdate = true;
  }
  // winter snowfall: delicate drifting flurries when snow is active
  if (U.snowMesh) {
    const sf = sstep(.2, .7, snow) * ((ch.zoom ?? 1) > .45 ? 1 : 0);
    U.snowMesh.visible = sf > .02;
    if (sf > .02) {
      U.snowPts.forEach(([x0, y0, z0, sp, sz, ph], idx) => {
        const yy = ((y0 - T * sp) % 480 + 480) % 480, xx = x0 - T * sp * .55 + Math.sin(T * 1.1 + ph) * 16, zz = z0 + T * sp * .22 + Math.cos(T * .9 + ph) * 10;
        const env = Math.min(1, yy / 55) * Math.min(1, (480 - yy) / 70), sc = sz * sf * env;
        U.snowMesh.setMatrixAt(idx, __m.compose(__p.set(xx, TH + 8 + yy, zz), __q.identity(), __s.setScalar(sc || 1e-4)));
      });
      U.snowMesh.instanceMatrix.needsUpdate = true;
    }
  }
  const rc = ch.race ?? 0; U.race.forEach(q => { const on = rc > .004; q.g.visible = on; if (!on) return; const e = clamp(rc * (1.04 + .05 * Math.sin(rc * 9 + q.k * 2.1 + q.side * 3)) - [.05, 0, .08][q.k] + .014 * Math.sin(T * 1.7 + q.k + q.side * 2) * rc), [x, z, a] = along(q.c, q.c.len * Math.max(.02, e)); q.body.geometry.setDrawRange(0, Math.floor(q.n / 6 * e) * 6); q.tip.position.x = x; q.tip.position.z = z; q.tip.rotation.y = -a; q.tip.scale.setScalar(.55 + .6 * e); });
  const rlk = sstep(.28, .65, rc); U.raceLabels.forEach(g => { g.visible = rlk > .01; g.userData.mat.opacity = rlk; });
  // workshops: they always stand; "every factory" makes them jump and smoke
  let sn = 0; for (const { i, x, z } of U.plants) { const k = clamp((ch.plants ?? 0) * 1.9 - (XY[i][0] + 1000) / 2400 * .9), alive = ownerAt(i, wk) === 'S', j = Math.sin(Math.PI * k), s = (1 + .42 * k) * (1 + .12 * j); if (!alive && k < .01) continue;
    for (const [dx, dz, q] of [[0, 0, 1.25], [30, 8, 1]]) U.sheds.at(__m.compose(__p.set(x + dx * s, TH + j * 16, z + dz * s), __q.identity(), __s.set(s * q, s * q * (1 + .1 * j), s * q))); for (const [dx, h] of [[-16, 48], [-7, 41]]) { U.stacks.setMatrixAt(sn++, __m.compose(__p.set(x + dx * s, TH + j * 16, z - 14 * s), __q.identity(), __s.set(s, h * s, s))); if (alive && k > .6) { __h.set('#bdbab3'); for (let n = 0; n < 5; n++) { const f = (T * .2 + n / 5 + i * .13 + h * .01) % 1; crumb(x + dx * s + f * f * 40, TH + h * s + 6 + f * 52, z - 14 * s - f * 6, (3 + f * 8) * Math.sin(Math.PI * Math.min(1, f * 1.1)) * clamp((k - .6) / .3), __h); } } } } U.sheds.end(); U.stacks.count = sn; U.stacks.instanceMatrix.needsUpdate = true;
  U.puff.count = cn; U.puff.instanceMatrix.needsUpdate = U.puff.instanceColor.needsUpdate = true; U.sign.scale.setScalar(ch.sign ?? 1); U.gate.scale.setScalar(.95 + .3 * (ch.berlin ?? 0));
  U.plates.forEach(g => { const k = g.userData.big ? p.board ? Math.max(ch.race ?? 0, ch.names ?? 1) : 1 : (ch.names ?? 1) * (g.userData.east ? ch.east ?? 1 : 1), B = ch.big ?? 1; g.visible = k > .01; g.scale.setScalar(B); g.userData.mat.opacity = Math.min(1, k); });
}
