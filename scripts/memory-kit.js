// ── Every Type of Computer Memory Explained: the board's own kit on top of the Cream Studio look ──
// scripts/memory-takes.mjs writes this file as the board's look patch (its code runs after the look's own, so every part
// of the board sees it): what the parts are built with, so a circuit board, a chip or a gold contact looks the same in
// every scene, and a part goes pale and back the same way everywhere (the Blender round trip reads the "pale" channel).

const PALE = new THREE.Color('#f3efe5');
// a material made a part's own → its own look before any pale (kept here, not in userData: a texture there would be
// written into every glTF the round trip exports)
const __paleOf = new WeakMap(), __ownOf = new WeakMap();
/** A part pale (an unlit model: only its form reads, k 1) or in its own colours (k 0). Its materials become its own the
 *  first time it turns (a shared material would turn every part pale); meshes that arrive later (a GLB) are caught too.
 *  A printed overlay fades out over its pale body; a texture on a solid gives way. */
function paleTo(o, k) {
  const u = o.userData;
  if (!u.__paled && !(k > 0)) return;
  let n = 0; o.traverse(m => { if (m.isMesh) n++; });
  if (u.__pale === k && u.__paleN === n) return;
  u.__paled = true; u.__pale = k; u.__paleN = n;
  const own = __ownOf.get(o) || new Map(); __ownOf.set(o, own);
  const one = (x) => {
    if (__paleOf.has(x)) return x;
    if (!own.has(x)) { const c = x.clone(); __paleOf.set(c, { c: x.color.clone(), m: x.metalness ?? 0, r: x.roughness ?? .6, e: x.emissiveIntensity ?? 1, map: x.map || null, op: x.opacity }); own.set(x, c); }
    return own.get(x);
  };
  o.traverse(m => {
    if (!m.isMesh || !m.material) return;
    m.material = Array.isArray(m.material) ? m.material.map(one) : one(m.material);
    for (const x of [].concat(m.material)) {
      const v = __paleOf.get(x); if (!v) continue;
      x.color.copy(v.c).lerp(PALE, k);
      if ('metalness' in x) x.metalness = v.m * (1 - k);
      if ('roughness' in x) x.roughness = v.r + (.82 - v.r) * k;
      if (x.emissive) x.emissiveIntensity = v.e * (1 - k);
      if (v.map && x.transparent) x.opacity = v.op * (1 - k);
      else if (v.map) { const want = k > .5 ? null : v.map; if (x.map !== want) { x.map = want; x.needsUpdate = true; } }
    }
  });
}

/** Many small pieces as one mesh (pads, pins, joints, wires): each [geometry, matrix]. */
function merged(list) {
  const pos = [], nor = [], uv = [];
  for (const [g0, m] of list) {
    const g = g0.index ? g0.toNonIndexed() : g0.clone();
    if (m) g.applyMatrix4(m);
    pos.push(g.attributes.position.array); nor.push(g.attributes.normal.array);
    uv.push(g.attributes.uv ? g.attributes.uv.array : new Float32Array(g.attributes.position.count * 2));
  }
  const cat = (a) => { const out = new Float32Array(a.reduce((s, x) => s + x.length, 0)); let i = 0; for (const x of a) { out.set(x, i); i += x.length; } return out; };
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(cat(pos), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(cat(nor), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(cat(uv), 2));
  return g;
}
const M4 = (x, y, z, ry, sx, sy, sz) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry || 0, 0)), new THREE.Vector3(sx ?? 1, sy ?? 1, sz ?? 1));
/** Small boxes as one mesh: items [[x, y, z, w, h, d, ry?]], each standing on its y. */
function boxes(items, material) {
  const g0 = new THREE.BoxGeometry(1, 1, 1); g0.translate(0, .5, 0);
  const m = new THREE.Mesh(merged(items.map(([x, y, z, w, h, d, ry]) => [g0, M4(x, y, z, ry, w, h, d)])), material);
  m.castShadow = m.receiveShadow = true; return m;
}
const GOLD = () => metal(P.gold, .22);
const SOLDER = () => metal('#c9ccd0', .3);

/** Copper traces under the solder mask: short runs with 45° jogs, some in parallel buses, a via at each end. */
function traces(x, W, D, seed, col) {
  const R = rng(seed), n = Math.round(W * D / 220);
  x.lineCap = x.lineJoin = 'round'; x.strokeStyle = col; x.fillStyle = col; x.lineWidth = .3;
  for (let i = 0; i < n; i++) {
    const bus = R() < .3 ? 2 + Math.floor(R() * 4) : 1, horiz = R() < .5, sx = R() < .5 ? -1 : 1, sz = R() < .5 ? -1 : 1;
    const x0 = R() * W, z0 = R() * D, L1 = 3 + R() * 16, J = 2 + R() * 6, L2 = 3 + R() * 14;
    for (let b = 0; b < bus; b++) {
      const off = b * .85;
      let px = x0 + (horiz ? 0 : off), pz = z0 + (horiz ? off : 0);
      x.beginPath(); x.moveTo(px, pz);
      if (horiz) px += sx * L1; else pz += sz * L1; x.lineTo(px, pz);
      px += J * sx; pz += J * sz; x.lineTo(px, pz);
      if (horiz) px += sx * L2; else pz += sz * L2; x.lineTo(px, pz); x.stroke();
      x.beginPath(); x.arc(px, pz, .42, 0, 7); x.fill();
    }
  }
}
/** A printed circuit board: solder mask over glass fibre (o.col: cobalt for memory, charcoal for logic), its traces
 *  printed on top; standing on y = 0, o.t thick. */
function pcb(w, d, o) {
  o = o || {};
  const t = o.t ?? 1.6, g = new THREE.Group();
  g.add(named(rbox(w, t, d, mat(o.col ?? P.board, { rough: .36, env: .8 }), { r: Math.min(o.r ?? .8, t * .45) }), 'pcb'));
  if (o.traces !== false) g.add(named(print(w - 1.5, d - 1.5, (x, W, D) => traces(x, W, D, o.seed ?? 1, o.ink ?? 'rgba(255,255,255,.08)'), { ppu: o.ppu ?? 6, y: t + .015, rough: .3 }), 'pcb-traces'));
  return g;
}
/** A chip: black epoxy, its edges rounded a little, a dot at pin 1 and its marking faint on top (o.mark: lines). */
function chip(w, d, h, o) {
  o = o || {};
  const g = new THREE.Group();
  g.add(named(rbox(w, h, d, mat(o.col ?? P.epoxy, { rough: .55, env: .4 }), { r: Math.min(.6, h * .35) }), o.name ?? 'chip'));
  if (o.mark !== false) g.add(print(w * .88, d * .88, (x, W, D) => {
    x.fillStyle = 'rgba(232,230,222,.3)';
    x.beginPath(); x.arc(W * .1, D * .13, Math.min(W, D) * .045, 0, 7); x.fill();
    const lines = [].concat(o.mark || []), px = Math.min(W, D) * .13;
    font(x, 600, px, 'semi-condensed', px * .05); x.textAlign = 'center'; x.textBaseline = 'middle';
    lines.forEach((s, i) => x.fillText(s, W / 2, D / 2 + (i - (lines.length - 1) / 2) * px * 1.45));
  }, { ppu: o.ppu ?? 14, y: h + .015, rough: .6 }));
  return g;
}
/** Surface-mount passives scattered over an area (x0, z0)–(x1, z1): tan bodies and silver ends, two meshes. */
function passives(n, x0, z0, x1, z1, seed, y, size) {
  const R = rng(seed), s = size ?? 1, body = [], ends = [];
  for (let i = 0; i < n; i++) {
    const x = x0 + R() * (x1 - x0), z = z0 + R() * (z1 - z0), ry = R() < .5 ? 0 : Math.PI / 2, L = (1 + R() * .8) * s, W = .55 * s, H = .45 * s;
    const c = Math.cos(ry), sn = Math.sin(ry);
    body.push([x, y, z, L * .62, H, W, ry]);
    for (const e of [-1, 1]) ends.push([x + c * e * L * .4, y, z - sn * e * L * .4, L * .2, H * 1.05, W * 1.02, ry]);
  }
  return group(boxes(body, mat(R() < .5 ? '#b39a72' : '#8a7a62', { rough: .6 })), boxes(ends, SOLDER()));
}
