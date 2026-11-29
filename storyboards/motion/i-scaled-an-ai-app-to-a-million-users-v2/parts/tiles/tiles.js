// The roadmap's tiles (the roadmap picture; the creator's comments 2, 3 and 17, 2026-11-27): hundreds of porcelain keycaps
// in rings round an empty middle, a line icon on each, or with p.logos the board's tool logos printed one a cap in one
// soft ink (repeats spread as far apart as they go: never in the last six caps of a ring or the three nearest caps of
// the ring inside); p.exclude logos kept off ordinary caps (the named tools have caps of their own); p.holes
// [[ring, index]…] caps left out (where a named tool's cap stands instead). p.rings, p.inner (the empty middle's radius,
// mm), p.cap (a cap's side, 44), p.seed, p.turn (0 → 1: how far each cap turns to follow its ring), p.card [w, d] the
// card in the middle the arrows end on; p.slide how far out a cap starts. in (0 → 1) each cap slides in on its own
// (comment 72) from far outside the frame along the paper, clockwise round from twelve o'clock, the inner rings a little
// first, turned a little and settling; wave (0 → 1) a stadium wave once round clockwise (comment 73); prints (0 → 1) the logos print over the
// icons in the same ripple ("fifty logos"); split (0 → 1) the field parts into its sectors ("twenty categories"); pull
// (0 → 1) thin arrows run in from the inner caps to the card's edges, ink and coral by turns; fade (0 → 1) the tiles
// sink away from the middle out.
const TILE_ICONS = ['cloud', 'gear', 'db', 'crate', 'shield', 'lock', 'bolt', 'key', 'nodes', 'server', 'chart', 'branch', 'cube', 'globe', 'layers', 'clock', 'code', 'terminal', 'mail', 'eye', 'bell', 'plug', 'upload', 'queue', 'search', 'gauge'];
const SECTORS = 10;
// where the slide-in and the wave start round the ring: twelve o'clock on the picture (the far side, -z); they go clockwise
const TILE_A0 = -Math.PI / 2, TILE_SPREAD = .62, TILE_SETTLE = 7, TILE_WAVE_W = .2, TILE_WAVE_H = 64;
// how far a cap still has to go along its slide (mm, outwards from its place) at u (0 → 1): in fast from far outside,
// slowing, a few mm past its place at 0.8 and back onto it (the logo caps' keys do the same: eout, then eio)
function tileSlide(u, D) {
  if (u <= .8) { const e = 1 - Math.pow(1 - u / .8, 3); return D * (1 - e) - TILE_SETTLE * e; }
  const v = (u - .8) / .2, e = v < .5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2; return -TILE_SETTLE * (1 - e);
}
let __tTmp = null;
// points laid at rest (rest, xyz, each with its cap) moved with their caps' T: turned about the cap's middle, scaled, shifted
function tileMove(arr, rest, cap, caps, T, minS) {
  for (let i = 0, n = rest.length / 3; i < n; i++) {
    const c = caps[cap[i]], t = T[cap[i]], s = Math.max(t.s, minS), dx = rest[i * 3] - c.lx, dz = rest[i * 3 + 2] - c.lz;
    arr[i * 3] = c.lx + t.x + (dx * t.cs + dz * t.sn) * s; arr[i * 3 + 1] = rest[i * 3 + 1] * s + t.y; arr[i * 3 + 2] = c.lz + t.z + (-dx * t.sn + dz * t.cs) * s;
  }
}
function tilePlace(g) {
  const { caps, T } = g, { __tM, __tQ, __tV, __tS, __tY } = __tTmp || (__tTmp = { __tM: new THREE.Matrix4(), __tQ: new THREE.Quaternion(), __tV: new THREE.Vector3(), __tS: new THREE.Vector3(), __tY: new THREE.Vector3(0, 1, 0) });
  caps.forEach((c, j) => { const t = T[j]; __tQ.setFromAxisAngle(__tY, c.ry + t.r); __tV.set(c.lx + t.x, t.y, c.lz + t.z); __tS.setScalar(Math.max(t.s, 1e-4)); __tM.compose(__tV, __tQ, __tS); g.im.setMatrixAt(j, __tM); });
  g.im.instanceMatrix.needsUpdate = true;
  for (const m of [g.icons, g.iconsUnder, g.logosOn]) if (m) { const at = m.geometry.attributes.position; tileMove(at.array, m.userData.rest, m.userData.cap, caps, T, 0); at.needsUpdate = true; }
  // (a cap not yet in keeps its outline as a speck where it waits, far outside the frame: a line of no length draws nothing sure)
  const ib = g.edges.geometry.attributes.instanceStart.data; tileMove(ib.array, g.edges.userData.rest, g.edges.userData.cap, caps, T, .001); ib.needsUpdate = true;
}
function atlas() {
  return shared('tileAtlas', () => {
    const cols = TILE_ICONS.length, cv = document.createElement('canvas'), S = 96; cv.width = cols * S; cv.height = 3 * S; const c = cv.getContext('2d');
    [P.line, P.coral, P.teal].forEach((ink, r) => TILE_ICONS.forEach((n, i) => { c.save(); c.translate(i * S, r * S); c.scale(S / 24, S / 24); c.translate(2.5, 2.5); c.scale(19 / 24, 19 / 24); icon(c, n, 0, 0, 24, { col: r === 0 ? '#4d4842' : ink, w: 2 }); c.restore(); }));
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { t, cols };
  });
}
// the logos as one picture, 8 to a row, each printed in one soft ink; drawn again as their files arrive
function logoAtlas(ids) {
  return shared(`tileLogos|${ids.join(',')}`, () => {
    const C = 8, R = Math.max(1, Math.ceil(ids.length / C)), S = 96, cv = document.createElement('canvas'); cv.width = C * S; cv.height = R * S;
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const a = { t, C, R, S, cv, ready: null };
    a.draw = () => {
      const ready = DS.ready(ids), key = JSON.stringify(ready); if (a.ready === key) return; a.ready = key;
      const c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height);
      ids.forEach((id, i) => {
        const img = DS.asset(id); if (!img) return;
        const x = (i % C) * S, y = Math.floor(i / C) * S, pad = S * .17, k = Math.min((S - 2 * pad) / img.w, (S - 2 * pad) / img.h);
        const cell = document.createElement('canvas'); cell.width = cell.height = S; const cc = cell.getContext('2d');
        cc.drawImage(img.img, (S - img.w * k) / 2, (S - img.h * k) / 2, img.w * k, img.h * k); cc.globalCompositeOperation = 'source-in'; cc.fillStyle = '#5a544b'; cc.fillRect(0, 0, S, S);
        c.drawImage(cell, x, y);
      });
      t.needsUpdate = true;
    };
    return a;
  });
}
function build(p) {
  const rings = Number(p.rings) || 7, inner = Number(p.inner) || 150, ts = Number(p.cap) || 44, gap = Number(p.gap) || 10, turn = p.turn ?? .45, rnd = rng(Number(p.seed) || 11), o = new THREE.Group();
  const A = atlas(), geo = shared(`tileGeo3|${ts}`, () => sweepGeo(rrectPts(ts, ts, ts * .16, 6), __profile(ts * .2, ts * .07, ts * .036, 4), { edges: false }));
  const holes = new Set((Array.isArray(p.holes) ? p.holes : []).map(h => `${h[0]}|${h[1]}`));
  const exclude = new Set(Array.isArray(p.exclude) ? p.exclude.map(String) : []), logos = (Array.isArray(p.logos) ? p.logos.map(String) : []).filter(id => !exclude.has(id));
  const LA = logos.length ? logoAtlas(logos) : null;
  const groups = [], lines = [], picked = [];
  // which logo on which cap: a shuffled deck dealt round each ring, a logo refused near its last showing
  let deck = [];
  const deal = (near) => {
    for (let tries = 0; tries < logos.length * 2; tries++) {
      if (!deck.length) { deck = logos.map((_, i) => i); for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; } }
      const k = deck.shift(); if (!near.has(k)) return k; deck.push(k);
    }
    return deck.shift() ?? 0;
  };
  for (let r = 0; r < rings; r++) {
    const rad = inner + ts * .7 + r * (ts + gap), n = Math.floor(2 * Math.PI * rad / (ts + gap)), ringPick = [];
    const sect = Array.from({ length: SECTORS }, () => ({ caps: [] }));
    for (let i = 0; i < n; i++) {
      if (holes.has(`${r}|${i}`)) { ringPick.push(-1); continue; }
      const a = (i + (r % 2) * .5) / n * Math.PI * 2, x = Math.cos(a) * rad, z = Math.sin(a) * rad, tang = ((-a + Math.PI / 2) % (Math.PI / 2) + Math.PI / 2) % (Math.PI / 2), ry = (tang > Math.PI / 4 ? tang - Math.PI / 2 : tang) * Number(turn);
      let lg = -1;
      if (LA) {
        // (not near its last showing round this ring, nor, as the ring closes, its first caps; nor the nearest caps of
        // the two rings inside: repeats stay at least three caps apart every way, comment 2 and the art review)
        const near = new Set(ringPick.slice(-6).filter(v => v >= 0));
        if (i >= n - 6) for (const v of ringPick.slice(0, 6 - (n - 1 - i))) if (v >= 0) near.add(v);
        for (const back of [1, 2]) { const prev = picked[r - back]; if (!prev) continue; const m = prev.length, j = Math.round(((a / (Math.PI * 2)) * m)) % m; for (const d of [-2, -1, 0, 1, 2]) { const v = prev[(j + d + m) % m]; if (v >= 0) near.add(v); } }
        lg = deal(near);
      }
      ringPick.push(lg);
      const ic = Math.floor(rnd() * A.cols), tint = rnd() < .14 ? 1 : rnd() < .1 ? 2 : 0;
      sect[Math.min(SECTORS - 1, Math.floor(a / (Math.PI * 2) * SECTORS))].caps.push({ x, z, ry, ic, tint, lg, a, r });
      if ((r === 0 || (r === 1 && i % 2 === 0)) && rnd() < .9) lines.push({ x, z, a, coral: rnd() < .3 });
    }
    picked.push(ringPick);
    sect.forEach((sc, si) => {
      if (!sc.caps.length) return;
      const grp = new THREE.Group(); grp.name = `tiles-ring-${r + 1}-${si + 1}`;
      // the caps lie round the sector's middle, so the group can drop and turn about it
      const mx = sc.caps.reduce((s, c) => s + c.x, 0) / sc.caps.length, mz = sc.caps.reduce((s, c) => s + c.z, 0) / sc.caps.length;
      const im = new THREE.InstancedMesh(geo, mat(P.clay), sc.caps.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S1 = new THREE.Vector3(1, 1, 1);
      // (each print's and edge's points remember their cap, so every cap can move on its own: comment 72)
      const ip = [], iu = [], ii = [], ipc = [], lp = [], lu = [], li = [], lpc = [], segs = [], segc = [], hs = ts * .38;
      sc.caps.forEach((c, j) => {
        Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), c.ry); M.compose(new THREE.Vector3(c.x - mx, 0, c.z - mz), Q, S1); im.setMatrixAt(j, M);
        const cs = Math.cos(c.ry), sn = Math.sin(c.ry), top = ts * .2 + .2;
        const quad = (pos, uv, idx, cap, u0, v0, du, dv) => { const base = pos.length / 3; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const lx = u * hs, lz = v * hs; pos.push(c.x - mx + lx * cs + lz * sn, top, c.z - mz - lx * sn + lz * cs); uv.push(u0 + (u + 1) / 2 * du, 1 - (v0 + (v + 1) / 2 * dv)); cap.push(j); } idx.push(base, base + 2, base + 1, base, base + 3, base + 2); };
        if (c.lg >= 0) quad(lp, lu, li, lpc, (c.lg % LA.C) / LA.C, Math.floor(c.lg / LA.C) / LA.R, 1 / LA.C, 1 / LA.R);
        else quad(ip, iu, ii, ipc, c.ic / A.cols, c.tint / 3, 1 / A.cols, 1 / 3);
        const ring2 = rrectPts(ts - ts * .1, ts - ts * .1, ts * .11, 3); for (let q = 0; q < ring2.length; q++) { const [ax, az] = ring2[q], [bx, bz] = ring2[(q + 1) % ring2.length]; segs.push(c.x - mx + ax * cs + az * sn, top - .6, c.z - mz - ax * sn + az * cs, c.x - mx + bx * cs + bz * sn, top - .6, c.z - mz - bx * sn + bz * cs); segc.push(j, j); }
      });
      im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; grp.add(im);
      // the icons, and (with logos) the logos printed on the same caps: each group's own material, to fade one into the other
      const prints = (pos, uv, idx, tex, cap) => { if (!idx.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: .9, metalness: 0, envMapIntensity: .3, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false })); m.userData.flat = true; m.userData.noInk = true; m.renderOrder = 1; m.frustumCulled = false; m.userData.rest = Float32Array.from(pos); m.userData.cap = cap; grp.add(m); return m; };
      // (a cap with a logo shows its icon until the logos print)
      const lgIcons = [], lgIu = [], lgIi = [], lgc = [];
      if (LA) sc.caps.forEach((c, j) => { if (c.lg < 0) return; const cs = Math.cos(c.ry), sn = Math.sin(c.ry), top = ts * .2 + .2, base = lgIcons.length / 3; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const lx = u * hs, lz = v * hs; lgIcons.push(c.x - mx + lx * cs + lz * sn, top, c.z - mz - lx * sn + lz * cs); lgIu.push((c.ic + (u + 1) / 2) / A.cols, 1 - (c.tint + (v + 1) / 2) / 3); lgc.push(j); } lgIi.push(base, base + 2, base + 1, base, base + 3, base + 2); });
      const icons = prints(ip, iu, ii, A.t, ipc), iconsUnder = prints(lgIcons, lgIu, lgIi, A.t, lgc), logosOn = LA ? prints(lp, lu, li, LA.t, lpc) : null;
      const edges = edgeLines(segs, { w: 1.1 }); edges.frustumCulled = false; edges.userData.rest = Float32Array.from(segs); edges.userData.cap = segc; grp.add(edges);
      grp.position.set(mx, 0, mz); o.add(grp);
      const mid = (si + .5) / SECTORS * Math.PI * 2;
      // each cap's own: where it rests in the group, its angle round the middle, and the turn it slides in with (by turns)
      const caps = sc.caps.map((c, j) => ({ lx: c.x - mx, lz: c.z - mz, ry: c.ry, a: c.a, r: c.r, turn: ((r * 7 + j) % 2 ? 1 : -1) * (.28 + .22 * ((j * 37 + r * 11) % 5) / 4) }));
      groups.push({ grp, r, si, mx, mz, dir: [Math.cos(mid), Math.sin(mid)], icons, iconsUnder, logosOn, im, edges, caps, T: caps.map(() => ({ x: 0, y: 0, z: 0, r: 0, s: 1 })), wasRest: true });
    });
  }
  // the order the logos print in (the outer rings first, round each ring from its first sector) and the tiles sink in
  groups.forEach(g => { g.delay = ((rings - 1 - g.r) / Math.max(1, rings - 1)) * .55 + (g.si / SECTORS) * .45; g.out = (g.r / Math.max(1, rings - 1)) * .6 + (g.si / SECTORS) * .4; });
  // the order the caps slide in, and the stadium wave: clockwise on the picture from twelve o'clock (the far side, -z),
  // af 0 → 1 once round; the inner rings a little ahead of the outer, so no cap slides in through one already down
  groups.forEach(g => g.caps.forEach(c => { c.af = (((c.a - TILE_A0) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) / (Math.PI * 2); c.dl = c.af * .72 + (c.r / Math.max(1, rings - 1)) * .28; }));
  // the arrows in to the card (the creator's reference): dozens of thin lines, ink and coral by turns, each starting out
  // between the caps, curving in and straightening into a parallel bundle square to one side of the card, an open head
  // a little off its edge; p.arrows how many
  const card = Array.isArray(p.card) ? p.card.map(Number) : [104, 76], NA = Number(p.arrows) || 56, cw = card[0] / 2, cd = card[1] / 2, R0 = inner + ts * .7 + ts * 1.2;
  const pulls = [], sideOf = (dx, dz) => Math.abs(dx) * cd > Math.abs(dz) * cw ? (dx > 0 ? 'r' : 'l') : (dz > 0 ? 'b' : 't');
  // each side's arrows spread evenly along it, in the order they come round
  const lanes = {}; for (let i = 0; i < NA; i++) { const a = (i + .5) / NA * Math.PI * 2; (lanes[sideOf(Math.cos(a), Math.sin(a))] ??= []).push(i); }
  const laneAt = (side, i, dx, dz) => { const list = lanes[side].slice().sort((p, q) => { const ap = (p + .5) / NA * Math.PI * 2, aq = (q + .5) / NA * Math.PI * 2; const key = (x) => side === 'r' || side === 'l' ? Math.sin(x) : Math.cos(x); return key(ap) - key(aq); }), k = list.indexOf(i), m = list.length, half = side === 'r' || side === 'l' ? cd : cw; return m < 2 ? 0 : (-.86 + 1.72 * k / (m - 1)) * half; };
  for (let i = 0; i < NA; i++) {
    const a = (i + .5) / NA * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a);
    // the side it comes in on, and its lane along that side (spread evenly, the ends kept clear of the corners)
    const side = sideOf(dx, dz);
    const n = side === 'r' || side === 'l' ? [Math.sign(dx), 0] : [0, Math.sign(dz)];
    const along = laneAt(side, i, dx, dz);
    const end = side === 'r' || side === 'l' ? [n[0] * (cw + 22), along] : [along, n[1] * (cd + 22)];
    const start = [dx * (R0 + (i % 3) * ts * .5), dz * (R0 + (i % 3) * ts * .5)];
    const straight = 70 + (i % 4) * 18, bend = [end[0] + n[0] * straight, end[1] + n[1] * straight];
    const c1 = [start[0] - dx * (R0 - inner) * .6, start[1] - dz * (R0 - inner) * .6];
    const pts = []; for (let q = 0; q <= 24; q++) { const u = q / 24, v = 1 - u; pts.push([v * v * v * start[0] + 3 * v * v * u * c1[0] + 3 * v * u * u * (bend[0] + n[0] * straight * .8) + u * u * u * bend[0], v * v * v * start[1] + 3 * v * v * u * c1[1] + 3 * v * u * u * (bend[1] + n[1] * straight * .8) + u * u * u * bend[1]]); }
    pts.push(end);
    const coral = i % 3 === 1;
    const g = new LINES.LineSegmentsGeometry(); g.setPositions([0, 0, 0, 1, 1, 1]);
    const m = new LINES.LineMaterial({ color: coral ? '#d39a88' : '#77716a', linewidth: 1.9, worldUnits: false }); m.userData.px = 1.9;
    const l = new LINES.LineSegments2(g, m); l.isLine2 = true; l.userData.noInk = true; l.userData.noAO = true; o.add(l);
    const L = []; let tot = 0; for (let q = 1; q < pts.length; q++) { tot += Math.hypot(pts[q][0] - pts[q - 1][0], pts[q][1] - pts[q - 1][1]); L.push(tot); }
    pulls.push({ l, pts, L, tot, dir: [-n[0], -n[1]], delay: (i % 7) / 7 * .35 });
  }
  if (LA) LA.draw();
  o.userData.k = { groups, pulls, LA, slide: Number(p.slide) || 1100 }; return o;
}
function update(o, p, ch) {
  const k = o.userData.k, inn = clamp01(ch.in ?? 1), pull = clamp01(ch.pull ?? 1), fd = clamp01(ch.fade ?? 0), pr = clamp01(ch.prints ?? 1), sp = clamp01(ch.split ?? 0), wv = clamp01(ch.wave ?? 0);
  if (k.LA) k.LA.draw();
  for (const g of k.groups) {
    // each cap on its own (comment 72): it slides in along the paper from far outside the frame, straight in towards
    // the middle, over 0.38 of the whole entrance from its own moment (round the ring clockwise from twelve o'clock, the
    // inner rings a little first), turned a little and straightening, a few mm past its place and back. The wave
    // (comment 73): a crest running once round clockwise, each cap rising and dropping as it passes, like a stadium.
    let any = false, rest = true;
    g.caps.forEach((c, j) => {
      const t = g.T[j], u = clamp01((inn - c.dl * TILE_SPREAD) / (1 - TILE_SPREAD));
      const x = (wv * (1 + TILE_WAVE_W) - c.af) / TILE_WAVE_W, b = x > 0 && x < 1 ? Math.pow(Math.sin(Math.PI * x), 2) : 0;
      const off = u <= 0 ? k.slide : tileSlide(u, k.slide);
      t.x = Math.cos(c.a) * off; t.z = Math.sin(c.a) * off; t.y = TILE_WAVE_H * b; t.r = c.turn * Math.pow(1 - u, 3); t.s = u <= 0 ? 0 : 1 + .1 * b;
      t.cs = Math.cos(t.r); t.sn = Math.sin(t.r);
      if (u > 0) any = true;
      if (u < 1 || b > 0) rest = false;
    });
    // it sinks away (fade) in a wave from the middle out; split pushes its sector out along its middle
    const f = clamp01((fd - g.out * .7) / .3), fe = f * f * (3 - 2 * f), push = sp * 22;
    g.grp.visible = any && f < .99; g.grp.position.set(g.mx + g.dir[0] * push, -fe * 26, g.mz + g.dir[1] * push); g.grp.rotation.y = 0;
    const s = 1 - fe * .35; g.grp.scale.set(s, 1, s);
    if (g.grp.visible && !(rest && g.wasRest)) tilePlace(g);
    g.wasRest = rest && g.grp.visible ? true : rest && g.wasRest;
    // the logos printing over the icons, in the same ripple
    const q = clamp01((pr - g.delay * .7) / .3);
    if (g.logosOn) { g.logosOn.material.opacity = q; g.logosOn.visible = q > .01; }
    if (g.iconsUnder) { g.iconsUnder.material.opacity = 1 - q; g.iconsUnder.visible = q < .99; }
  }
  k.pulls.forEach(({ l, pts, L, tot, dir, delay }) => {
    const u = clamp01((pull - delay) / .65);
    l.visible = u > .01 && fd < .5;
    if (!l.visible) return;
    const upto = tot * u, arr = []; let last = pts[0];
    for (let q = 1; q < pts.length; q++) { const a = pts[q - 1], b = pts[q], la = L[q - 2] ?? 0, lb = L[q - 1]; if (la >= upto) break; const t = Math.min(1, (upto - la) / (lb - la || 1)), e = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; arr.push(a[0], 6, a[1], e[0], 6, e[1]); last = e; }
    if (u > .97) { const hl = 9, nx = -dir[1], nz = dir[0], [x, z] = last; arr.push(x - dir[0] * hl + nx * hl * .5, 6, z - dir[1] * hl + nz * hl * .5, x, 6, z, x - dir[0] * hl - nx * hl * .5, 6, z - dir[1] * hl - nz * hl * .5, x, 6, z); }
    l.geometry.setPositions(arr.length ? arr : [0, 0, 0, 0, 0, 0]);
  });
}
