/* RECIPE — Circuit Fields (3D)
   Farmland seen from the air as a circuit board, small and toylike under a soft warm sun: khaki plots ploughed in
   fine parallel furrows run in blocks of different directions like a board's traces; dark green strips (hedges, lanes)
   are its traces, ending on round cream pads (its vias); a dark chip sits in the middle as the farmstead, ringed by pale
   silos (its capacitors); corridors of dark green tree blocks (its resistors), lavender water towers, barns with slate
   roofs and orange hay bales are its parts. Low contrast, a warm haze into the distance, long soft shadows.
   One thing changes at a time: furrows plough on along their rows, a trace draws on from its pad, trees and buildings
   rise out of the ground, the camera drifts slowly. Nothing spins, bounces or flashes.
   World units: about a metre; y is up; the farm spreads on x and z round the origin. */
const P = {
  sky: '#e9e3d4', haze: '#e4dccb', soil: '#c8b386', soilLight: '#d4c196', furrow: '#b29c6f', trace: '#5f7d52', traceDark: '#476340',
  pad: '#dccb9c', padHole: '#6e6044', tree: '#3e6a3b', treeDark: '#2e5530', treeLight: '#55854a', silo: '#cfd2d6', siloCap: '#e3e5e8',
  chip: '#3a3e44', chipTop: '#4b5057', pin: '#9aa0a7', yard: '#d8c49a', wall: '#a1846a', roof: '#4c5157', water: '#b7a3d8', hay: '#d8894a',
};

/** Seeded noise: the same seed, the same numbers (no Math.random anywhere in the look). */
function rng(seed) {
  let a = (seed | 0) + 0x9e3779b9;
  return () => { a |= 0; a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
// mat(colour, roughness): a flat-shaded matte material of the palette, made once per colour
const __mats = {};
function mat(col, rough) {
  const k = col + (rough || .92);
  return __mats[k] || (__mats[k] = new THREE.MeshStandardMaterial({ color: new THREE.Color(col), roughness: rough || .92, metalness: 0, flatShading: true }));
}
// box(w, h, d, colour): a block standing on y = 0, centred on x and z
function box(w, h, d, col) {
  const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h / 2, 0);
  return new THREE.Mesh(g, mat(col));
}
// cyl(r, h, colour, segments): an upright cylinder standing on y = 0
function cyl(r, h, col, seg) {
  const g = new THREE.CylinderGeometry(r, r, h, seg || 20); g.translate(0, h / 2, 0);
  return new THREE.Mesh(g, mat(col));
}
// at(object, x, y, z, turn): placed and turned about y
function at(o, x, y, z, turn) { o.position.set(x, y || 0, z); if (turn) o.rotation.y = turn; return o; }

// furrows(w, d, turn, pitch, colour): a plot's ploughed rows across a w × d plot, running at turn (radians), each row
// cut to the plot's edges; one instanced ridge a row. Returns {group, ridges (its count: the rows drawn), rows}
function furrows(w, d, turn, pitch, col) {
  const group = new THREE.Group(), p = pitch || 2.4, ux = Math.cos(turn), uz = -Math.sin(turn), nx = -uz, nz = ux;
  const span = Math.abs(w * nx) + Math.abs(d * nz), n = Math.max(1, Math.floor(span / p)), lines = [];
  for (let i = 0; i < n; i++) {
    const off = (i + .5) * p - span / 2, cx = nx * off, cz = nz * off;
    // the row's line c + u·s, cut to |x| ≤ w/2 and |z| ≤ d/2
    let lo = -1e9, hi = 1e9;
    for (const [c, u, h] of [[cx, ux, w / 2], [cz, uz, d / 2]]) {
      if (Math.abs(u) < 1e-9) { if (Math.abs(c) > h) { lo = 1; hi = 0; } continue; }
      const a = (-h - c) / u, b = (h - c) / u; lo = Math.max(lo, Math.min(a, b)); hi = Math.min(hi, Math.max(a, b));
    }
    if (hi - lo > p * .6) lines.push([cx + ux * (lo + hi) / 2, cz + uz * (lo + hi) / 2, hi - lo - p * .3]);
  }
  const g = new THREE.BoxGeometry(1, .5, p * .42); g.translate(0, .25, 0);
  const ridges = new THREE.InstancedMesh(g, mat(col || P.furrow), Math.max(1, lines.length)), m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn);
  lines.forEach(([x, z, len], i) => ridges.setMatrixAt(i, m.compose(new THREE.Vector3(x, .3, z), q, new THREE.Vector3(len, 1, 1))));
  ridges.count = lines.length;
  group.add(ridges);
  return { group, ridges, rows: lines.length };
}

// strip(points, width, colour, height): a flat raised path along [[x, z], …] (a trace, a lane), one block a segment,
// rounded at each joint; returns {group, segments}
function strip(points, width, col, height) {
  const group = new THREE.Group(), h = height || .7, segments = [];
  for (let i = 1; i < points.length; i++) {
    const [x0, z0] = points[i - 1], [x1, z1] = points[i], len = Math.hypot(x1 - x0, z1 - z0);
    const seg = at(box(len, h, width, col), (x0 + x1) / 2, 0, (z0 + z1) / 2, -Math.atan2(z1 - z0, x1 - x0));
    group.add(seg); segments.push(seg);
    if (i < points.length - 1) group.add(at(cyl(width / 2, h, col, 12), x1, 0, z1));
  }
  return { group, segments };
}
// pad(r): a via: a round cream pad with a dark hole, flat on the ground
function pad(r) {
  const g = new THREE.Group();
  g.add(cyl(r, .9, P.pad, 24));
  const hole = cyl(r * .38, .95, P.padHole, 16); g.add(hole);
  return g;
}
// treeBlock(w, h, d, colour): one tree of a corridor: a block rounded off at the top
function treeBlock(w, h, d, col) {
  const g = new THREE.Group();
  g.add(box(w, h * .8, d, col));
  const top = new THREE.Mesh(new THREE.SphereGeometry(Math.min(w, d) * .6, 7, 5), mat(col)); top.scale.set(w / Math.min(w, d), .6, d / Math.min(w, d)); top.position.y = h * .8;
  g.add(top);
  return g;
}
// silo(r, h): a pale silo with a domed cap
function silo(r, h) {
  const g = new THREE.Group();
  g.add(cyl(r, h, P.silo, 24));
  const cap = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(P.siloCap)); cap.position.y = h;
  g.add(cap);
  return g;
}
// waterTower(h): a lavender tank on four thin legs
function waterTower(h) {
  const g = new THREE.Group(), r = 3.2;
  for (const [x, z] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) g.add(at(box(.35, h, .35, P.pin), x, 0, z));
  g.add(at(cyl(r, 5, P.water, 20), 0, h, 0));
  const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 1.02, 1.6, 20), mat(P.water)); cap.position.y = h + 5.8;
  g.add(cap);
  return g;
}
// barn(w, d, h): walls and a slate gable roof along x
function barn(w, d, h) {
  const g = new THREE.Group();
  g.add(box(w, h, d, P.wall));
  const shape = new THREE.Shape([new THREE.Vector2(-d / 2 - .4, 0), new THREE.Vector2(d / 2 + .4, 0), new THREE.Vector2(0, d * .45)]);
  const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: w + .8, bevelEnabled: false }), mat(P.roof));
  roof.rotation.y = Math.PI / 2; roof.position.set(-w / 2 - .4, h, 0);
  g.add(roof);
  return g;
}
// hay(): one round bale lying on its side
function hay() {
  const b = cyl(1.3, 1.6, P.hay, 14); b.rotation.z = Math.PI / 2; b.position.y = 1.3;
  const g = new THREE.Group(); g.add(b); return g;
}
// chip(w, h, pins): the farmstead's processor: a dark package, a lighter top, pins along every edge
function chip(w, h, pins) {
  const g = new THREE.Group();
  g.add(box(w, h, w, P.chip));
  g.add(at(box(w * .82, .5, w * .82, P.chipTop), 0, h, 0));
  const n = pins || 12;
  for (let i = 0; i < n; i++) {
    const o = (i + .5) / n * w - w / 2;
    for (const [x, z, sx, sz] of [[o, w / 2 + .9, .7, 1.8], [o, -w / 2 - .9, .7, 1.8], [w / 2 + .9, o, 1.8, .7], [-w / 2 - .9, o, 1.8, .7]]) g.add(at(box(sx, .5, sz, P.pin), x, 0, z));
  }
  return g;
}
// rise(object, k): stands it up out of the ground as k goes 0 → 1 (eased), hidden at 0
function rise(o, k) {
  const e = k <= 0 ? 0 : k >= 1 ? 1 : 1 - Math.pow(1 - k, 3);
  o.visible = e > .001; o.scale.y = Math.max(.001, e);
}

// setup: the sky and haze, the warm sun with long soft shadows, the light from the sky, the land under the farm
function setup(scene, renderer) {
  scene.background = new THREE.Color(P.sky);
  scene.fog = new THREE.Fog(P.haze, 420, 1300);
  renderer.localClippingEnabled = true;
  renderer.toneMappingExposure = 1.05;
  scene.add(new THREE.HemisphereLight('#fff6e6', '#8a7a5a', 1.6));
  const sun = new THREE.DirectionalLight('#fff1dc', 2.4);
  sun.position.set(-260, 320, 180);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  const s = sun.shadow.camera; s.left = -420; s.right = 420; s.top = 420; s.bottom = -420; s.near = 50; s.far = 1200;
  sun.shadow.bias = -.0004; sun.shadow.normalBias = .6; sun.shadow.radius = 4;
  scene.add(sun);
  const land = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), mat(P.soil));
  land.rotation.x = -Math.PI / 2; land.receiveShadow = true;
  scene.add(land);
}
