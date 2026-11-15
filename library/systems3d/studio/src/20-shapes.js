// ── shapes: everything stands on y = 0, centred on x and z; every edge eased by a bevel from the form tokens ──
// A shape's look is a role, a material token, a colour, or a material (DS.mat makes the rest).
const __m = (look, o) => (look && look.isMaterial) ? look : DS.mat(look ?? 'case', o);

// a rounded rectangle in the shape plane (x, -z), centred
function __rshape(w, d, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -d / 2, k = Math.max(0, Math.min(r, w / 2, d / 2));
  s.moveTo(x + k, y); s.lineTo(x + w - k, y); s.quadraticCurveTo(x + w, y, x + w, y + k);
  s.lineTo(x + w, y + d - k); s.quadraticCurveTo(x + w, y + d, x + w - k, y + d);
  s.lineTo(x + k, y + d); s.quadraticCurveTo(x, y + d, x, y + d - k);
  s.lineTo(x, y + k); s.quadraticCurveTo(x, y, x + k, y);
  return s;
}
// a rounded rectangle path centred on (cx, cy) (a hole, a pocket)
function __rpath(Pth, cx, cy, ww, hh, r) {
  const x = cx - ww / 2, y = cy - hh / 2, k = Math.max(0, Math.min(r, ww / 2, hh / 2));
  Pth.moveTo(x + k, y); Pth.lineTo(x + ww - k, y); Pth.quadraticCurveTo(x + ww, y, x + ww, y + k); Pth.lineTo(x + ww, y + hh - k); Pth.quadraticCurveTo(x + ww, y + hh, x + ww - k, y + hh);
  Pth.lineTo(x + k, y + hh); Pth.quadraticCurveTo(x, y + hh, x, y + hh - k); Pth.lineTo(x, y + k); Pth.quadraticCurveTo(x, y, x + k, y); return Pth;
}
DS.rshape = __rshape;

// DS.rbox(w, h, d, look, o): the system's basic block: rounded corners seen from above (o.r, default T.form.cornerOf of
// its smaller side), its top and bottom edges bevelled (o.bevel: a step or mm); o.side: its walls in another look
DS.rbox = (w, h, d, look, o) => {
  const q = o || {}, b = Math.max(0, Math.min(DS.bevel(q.bevel ?? 'round'), h / 2.2, Math.min(w, d) / 4)), r = q.r ?? Math.min(w, d) * T.form.cornerOf;
  const g = new THREE.ExtrudeGeometry(__rshape(w - 2 * b, d - 2 * b, Math.max(0, r - b)), { depth: Math.max(.001, h - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 8 });
  g.rotateX(-Math.PI / 2); g.translate(0, b, 0);
  return new THREE.Mesh(g, q.side ? [__m(look, q), __m(q.side)] : __m(look, q));
};
// DS.box(w, h, d, look, o): a box with every edge eased alike (rounded all round: keys, chips, small blocks)
DS.box = (w, h, d, look, o) => {
  const q = o || {}, r = DS.bevel(q.bevel ?? 'soft', w, h, d) || .01;
  const g = DS.shared(`dsBox${w}_${h}_${d}_${r}`, () => new ADD.RoundedBoxGeometry(w, h, d, 2, r).translate(0, h / 2, 0));
  return new THREE.Mesh(g, __m(look, q));
};
// DS.slab(outline, t, top, side, holes): a flat plate of any outline [[x, z], …], t thick, its top in one look and its
// edge in another, with round holes [[x, z, r], …]
DS.slab = (outline, t, top, side, holes) => {
  const shape = new THREE.Shape(outline.map(([x, z]) => new THREE.Vector2(x, -z)));
  for (const [x, z, r] of holes || []) { const h = new THREE.Path(); h.absarc(x, -z, r, 0, Math.PI * 2, true); shape.holes.push(h); }
  const b = Math.min(T.form.bevel.round, t * .3);
  const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(.001, t - 2 * b), bevelEnabled: b > .02, bevelThickness: b, bevelSize: b * .8, bevelOffset: -b * .8, bevelSegments: 2, curveSegments: 12 });
  g.rotateX(-Math.PI / 2); g.translate(0, b, 0);
  return new THREE.Mesh(g, [__m(top), __m(side ?? 'boardEdge')]);
};
// DS.pocketBox(w, h, d, look, o): an rbox with pockets cut down into its top (2026-11-15: "just reversed to our boxes,
// intruded"): real holes o.depth deep, straight walls, rounded only at the corners, each with a floor. o.pockets
// [{x, y, w, h, r}] from the top's far-left corner, o.inset in from the edge; o.side the walls, o.floor the floors.
// userData.at(p) is a pocket's centre {x, z}; userData.floorY its floor's height
DS.pocketBox = (w, h, d, look, o) => {
  const q = o || {}, b = q.bevel ?? .5, dep = q.depth ?? 5, ins = q.inset ?? 2, r = q.r ?? Math.min(w, d) * T.form.cornerOf, grp = new THREE.Group();
  const at = (p) => ({ x: -w / 2 + ins + p.x + p.w / 2, z: -d / 2 + ins + p.y + p.h / 2 });
  const s = __rshape(w - 2 * b, d - 2 * b, Math.max(0, r - b));
  for (const p of q.pockets || []) { const c0 = at(p); s.holes.push(__rpath(new THREE.Path(), c0.x, -c0.z, p.w + 2 * b, p.h + 2 * b, (p.r ?? 4) + b)); }
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(.001, h - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 8 });
  g.rotateX(-Math.PI / 2); g.translate(0, b, 0);
  grp.add(new THREE.Mesh(g, [__m(look), __m(q.side ?? look)]));
  for (const p of q.pockets || []) {
    const c0 = at(p), fg = new THREE.ExtrudeGeometry(__rpath(new THREE.Shape(), 0, 0, p.w + .2, p.h + .2, p.r ?? 4), { depth: 1, bevelEnabled: false, curveSegments: 8 });
    fg.rotateX(-Math.PI / 2); const f = new THREE.Mesh(fg, __m(q.floor ?? 'graphite.950')); f.position.set(c0.x, h - dep - 1, c0.z); grp.add(f);
  }
  grp.userData.at = at; grp.userData.floorY = h - dep;
  return grp;
};
// DS.cyl(r, h, look, o): an upright cylinder standing on y = 0 (o.top: its top radius, o.seg sides)
DS.cyl = (r, h, look, o) => {
  const q = o || {}, g = new THREE.CylinderGeometry(q.top ?? r, r, h, q.seg ?? 40); g.translate(0, h / 2, 0);
  return new THREE.Mesh(g, __m(look, q));
};
// DS.merged(list): many small pieces as one geometry: [[geometry, matrix], …]
DS.merged = (list) => {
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
};
DS.M4 = (x, y, z, ry, sx, sy, sz) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry || 0, 0)), new THREE.Vector3(sx ?? 1, sy ?? 1, sz ?? 1));
// DS.boxes(items, look): small boxes as one mesh: [[x, y, z, w, h, d, ry?], …], each standing on its y
DS.boxes = (items, look) => {
  const g0 = new THREE.BoxGeometry(1, 1, 1); g0.translate(0, .5, 0);
  return new THREE.Mesh(DS.merged(items.map(([x, y, z, w, h, d, ry]) => [g0, DS.M4(x, y, z, ry, w, h, d)])), __m(look));
};
// DS.many(geometry, look, items): instanced copies: [[x, y, z, ry?], …]
DS.many = (geo, look, items) => {
  const im = new THREE.InstancedMesh(geo, __m(look), items.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), e = new THREE.Euler();
  items.forEach(([x, y, z, ry], i) => { q.setFromEuler(e.set(0, ry || 0, 0)); im.setMatrixAt(i, m.compose(new THREE.Vector3(x, y, z), q, s)); });
  return im;
};
// DS.line(a, b, w, look): a thin straight rod between two points (a real mesh: it renders in Blender too)
DS.line = (a, b, w, look) => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), len = A.distanceTo(B);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(w / 2, w / 2, Math.max(.001, len), 8), __m(look ?? 'ink'));
  m.position.copy(A).add(B).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  m.castShadow = false; m.userData.flat = true; return m;
};
