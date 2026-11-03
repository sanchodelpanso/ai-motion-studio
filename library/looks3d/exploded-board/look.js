/* RECIPE — Exploded Board (3D)
   A computer's insides as a precise, matte model on near-black, seen through an isometric camera and pulled apart in
   layers. A dark slate-teal board with notched edges, its top etched in a dense pattern (darker ground planes, fine
   traces with 45° bends, vias); bright orange edge strips, pads and pins are the one accent, used sparingly; chips are
   dark packages on olive-green substrates with a gold corner mark; white and lavender capacitors; rows of tiny SMD
   parts; silver heatsink fins; memory sticks; a disk's white platter. Flat colours, crisp edges, faint soft shadows.
   Layers float above what they sit on, apart, and settle into place (or lift apart to show what is under them); parts
   rise in waves; the camera turns slowly round the board, tilts to straight overhead and dives in. Nothing bounces,
   spins fast or flashes.
   Levels, each a scene in its own units, so numbers stay between about 1 and 400: the board (1 unit = 1 mm; a board is
   about 300 × 220), the chip (1 unit = 0.1 mm; a package about 400 across, its die about 140), the cells (1 unit = 1 µm;
   a block of logic about 200 across), the transistor (1 unit = 1 nm; fins about 7 wide, gates 50 apart, a cell about
   200 across). A scene dives into the next with a zoom transition, its camera ending close on what the next one shows.
   y is up and things stand on y = 0. */
const P = {
  bg: '#0c1013', board: '#2c4146', boardSide: '#1b282b', plane: '#223438', planeDeep: '#18252a', trace: '#3b555b', via: '#4d686e',
  orange: '#f0963a', orangeDeep: '#b9671f', chip: '#24262a', chipTop: '#1c1d20', chipGrid: '#2f3236', substrate: '#5d6a31',
  substrateEdge: '#46511f', gold: '#d8c25e', cream: '#ebe8e1', grey: '#a3abb0', greyDark: '#5b6468', lavender: '#8f7fd9',
  blue: '#4d79d6', steel: '#c1c8cc', steelDark: '#3a4246', black: '#121518', silicon: '#2a3a40', siliconTop: '#34484f',
  oxide: '#4a5f66', metal: '#f0963a', metal2: '#ebe8e1', gate: '#f0963a', fin: '#c9d0d3', epi: '#8f7fd9', contact: '#ebe8e1',
};

/** Seeded noise: the same seed, the same numbers (no Math.random anywhere in the look). */
function rng(seed) {
  let a = (seed | 0) + 0x9e3779b9;
  return () => { a |= 0; a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
// mat(colour): a flat matte material of the palette, made once per colour
const __mats = {};
function mat(col) {
  return __mats[col] || (__mats[col] = new THREE.MeshLambertMaterial({ color: new THREE.Color(col), flatShading: true }));
}
const __geo = {};
/** A geometry made once and shared (never disposed with a node). */
function __shared(key, make) { if (!__geo[key]) { __geo[key] = make(); __geo[key].userData.shared = true; } return __geo[key]; }
// box(w, h, d, colour): a block standing on y = 0, centred on x and z
function box(w, h, d, col) {
  const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h / 2, 0);
  return new THREE.Mesh(g, mat(col));
}
// cyl(r, h, colour, segments): an upright cylinder standing on y = 0
function cyl(r, h, col, seg) {
  const g = new THREE.CylinderGeometry(r, r, h, seg || 24); g.translate(0, h / 2, 0);
  return new THREE.Mesh(g, mat(col));
}
// at(object, x, y, z, turn): placed and turned about y
function at(o, x, y, z, turn) { o.position.set(x, y || 0, z); if (turn) o.rotation.y = turn; return o; }

// slab(outline, thickness, top colour, side colour): a flat plate cut to an outline [[x, z], …] (notches and all),
// lying on y = 0 with its top at y = thickness; holes [[x, z, r], …] go through it
function slab(outline, t, top, side, holes) {
  const shape = new THREE.Shape(outline.map(([x, z]) => new THREE.Vector2(x, -z)));
  for (const [x, z, r] of holes || []) { const h = new THREE.Path(); h.absarc(x, -z, r, 0, Math.PI * 2, true); shape.holes.push(h); }
  const g = new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false, curveSegments: 16 });
  g.rotateX(-Math.PI / 2);
  return new THREE.Mesh(g, [mat(top), mat(side || P.boardSide)]);
}
// notched(w, d, cuts): a w × d outline with rectangular notches cut into its edges: cuts [[edge 'n'|'s'|'e'|'w', from, to, depth], …] (from/to along the edge, 0..1)
function notched(w, d, cuts) {
  const x0 = -w / 2, x1 = w / 2, z0 = -d / 2, z1 = d / 2, pts = [];
  const on = (e) => (cuts || []).filter(c => c[0] === e).sort((a, b) => a[1] - b[1]);
  pts.push([x0, z0]);
  for (const [, a, b, k] of on('n')) pts.push([x0 + a * w, z0], [x0 + a * w, z0 + k], [x0 + b * w, z0 + k], [x0 + b * w, z0]);
  pts.push([x1, z0]);
  for (const [, a, b, k] of on('e')) pts.push([x1, z0 + a * d], [x1 - k, z0 + a * d], [x1 - k, z0 + b * d], [x1, z0 + b * d]);
  pts.push([x1, z1]);
  for (const [, a, b, k] of on('s').reverse()) pts.push([x0 + b * w, z1], [x0 + b * w, z1 - k], [x0 + a * w, z1 - k], [x0 + a * w, z1]);
  pts.push([x0, z1]);
  for (const [, a, b, k] of on('w').reverse()) pts.push([x0, z0 + b * d], [x0 + k, z0 + b * d], [x0 + k, z0 + a * d], [x0, z0 + a * d]);
  return pts;
}

const __tex = {};
// surface(w, d, key, draw, pxPerUnit): a picture drawn once (draw(c, w, d) in units, (0, 0) the far left corner) lying flat on y = 0 over w × d:
// how the board's etched pattern and a die's blocks are drawn; key names the picture, so it is drawn once however often it is used
function surface(w, d, key, draw, ppu) {
  let tex = __tex[key];
  if (!tex) {
    const k = Math.min(ppu || 8, 4096 / Math.max(w, d)), cv = document.createElement('canvas');
    cv.width = Math.round(w * k); cv.height = Math.round(d * k);
    const c = cv.getContext('2d'); c.scale(k, k); draw(c, w, d);
    tex = __tex[key] = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.userData.shared = true;
  }
  const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: tex, transparent: true }));
  m.material.userData.owner = m.uuid;
  m.userData.flat = true;
  return m;
}
// circuitry(c, w, d, seed, o): a board's etched top: ground planes, fine traces with 45° bends, vias and pad rows ({planes, traces, vias, orange} counts)
function circuitry(c, w, d, seed, o) {
  const r = rng(seed || 1), opt = o || {}, u = Math.max(w, d) / 300;
  c.fillStyle = P.board; c.fillRect(0, 0, w, d);
  // ground planes: dark blocks with chamfered corners
  for (let i = 0; i < (opt.planes || 46); i++) {
    const pw = (10 + r() * 60) * u, pd = (8 + r() * 40) * u, x = r() * (w - pw), y = r() * (d - pd), k = Math.min(pw, pd) * .25;
    c.fillStyle = r() < .55 ? P.plane : P.planeDeep;
    c.beginPath(); c.moveTo(x + k, y); c.lineTo(x + pw, y); c.lineTo(x + pw, y + pd - k); c.lineTo(x + pw - k, y + pd); c.lineTo(x, y + pd); c.lineTo(x, y + k); c.closePath(); c.fill();
  }
  // traces: runs of fine lines in bundles, bending 45°
  c.lineCap = 'square'; c.lineJoin = 'miter';
  for (let i = 0; i < (opt.traces || 90); i++) {
    const n = 2 + Math.floor(r() * 6), gap = (.9 + r() * .6) * u, horiz = r() < .5;
    let x = r() * w, y = r() * d;
    const l1 = (12 + r() * 50) * u, l2 = (6 + r() * 30) * u, l3 = (10 + r() * 40) * u, s = r() < .5 ? 1 : -1;
    c.strokeStyle = r() < .8 ? P.trace : P.via; c.lineWidth = .35 * u;
    for (let k = 0; k < n; k++) {
      const ox = horiz ? 0 : k * gap, oy = horiz ? k * gap : 0;
      c.beginPath(); c.moveTo(x + ox, y + oy);
      if (horiz) { c.lineTo(x + l1, y + oy); c.lineTo(x + l1 + l2, y + oy + s * l2); c.lineTo(x + l1 + l2 + l3, y + oy + s * l2); }
      else { c.lineTo(x + ox, y + l1); c.lineTo(x + ox + s * l2, y + l1 + l2); c.lineTo(x + ox + s * l2, y + l1 + l2 + l3); }
      c.stroke();
    }
  }
  // vias: small rings
  c.fillStyle = P.via;
  for (let i = 0; i < (opt.vias || 260); i++) { c.beginPath(); c.arc(r() * w, r() * d, (.35 + r() * .5) * u, 0, Math.PI * 2); c.fill(); }
  // pad rows: short rows of light pads
  for (let i = 0; i < (opt.pads || 34); i++) {
    const x = r() * w, y = r() * d, n = 4 + Math.floor(r() * 14), vert = r() < .5;
    c.fillStyle = r() < (opt.orange || .12) ? P.orange : P.grey;
    for (let k = 0; k < n; k++) c.fillRect(x + (vert ? 0 : k * 1.4 * u), y + (vert ? k * 1.4 * u : 0), .8 * u, .8 * u);
  }
}

// edge(len, width, colour): a strip of contacts along x (a board's orange edge fingers), lying flat; returns its group
function edge(len, width, col) {
  const g = new THREE.Group(), n = Math.max(1, Math.floor(len / (width * .55)));
  const geo = __shared(`edge${width}`, () => { const b = new THREE.BoxGeometry(width * .4, .25, width); b.translate(0, .125, 0); return b; });
  const im = new THREE.InstancedMesh(geo, mat(col || P.orange), n), m = new THREE.Matrix4();
  for (let i = 0; i < n; i++) im.setMatrixAt(i, m.makeTranslation(-len / 2 + (i + .5) * len / n, 0, 0));
  g.add(im);
  return g;
}

// field(items, w, d, seed): many small parts scattered in rows over w × d, instanced by kind; items [{ size: [w, h, d], col, count, turn? }]
// (resistors, capacitors, tiny chips); returns {group, parts: [{mesh, x, z}]} with each part's place, for waves
function field(items, w, d, seed) {
  const r = rng(seed || 3), group = new THREE.Group(), parts = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  for (const it of items) {
    const [sw, sh, sd] = it.size, geo = __shared(`part${sw}x${sh}x${sd}`, () => { const b = new THREE.BoxGeometry(sw, sh, sd); b.translate(0, sh / 2, 0); return b; });
    const im = new THREE.InstancedMesh(geo, mat(it.col), it.count), places = [];
    // in short rows, as a board's parts are placed
    let i = 0;
    while (i < it.count) {
      const rowN = 3 + Math.floor(r() * 8), x0 = (r() - .5) * (w - 8), z0 = (r() - .5) * (d - 8), vert = it.turn ?? r() < .5, step = Math.max(sw, sd) * 1.7;
      for (let k = 0; k < rowN && i < it.count; k++, i++) {
        const x = Math.max(-w / 2, Math.min(w / 2, x0 + (vert ? 0 : k * step))), z = Math.max(-d / 2, Math.min(d / 2, z0 + (vert ? k * step : 0)));
        q.setFromAxisAngle(up, vert ? Math.PI / 2 : 0);
        im.setMatrixAt(places.length, m.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(1, 1, 1)));
        places.push({ x, z, q: q.clone() });
      }
    }
    group.add(im); parts.push({ mesh: im, places });
  }
  return { group, parts };
}
// wave(field parts, k, from [x, z], reach): parts appear in a wave spreading from a point as k goes 0 → 1 (each grows up)
function wave(parts, k, from, reach) {
  const m = new THREE.Matrix4(), [fx, fz] = from || [0, 0], R = reach || 200;
  for (const p of parts) {
    let shown = 0;
    p.places.forEach((pl, i) => {
      const d = Math.hypot(pl.x - fx, pl.z - fz) / R, e = Math.max(0, Math.min(1, (k * 1.3 - d * .3) / .3 * 1));
      const s = e <= 0 ? .0001 : 1 - Math.pow(1 - Math.min(1, e), 3);
      p.mesh.setMatrixAt(i, m.compose(new THREE.Vector3(pl.x, 0, pl.z), pl.q, new THREE.Vector3(1, s, 1)));
      if (e > 0) shown++;
    });
    p.mesh.instanceMatrix.needsUpdate = true;
    p.mesh.visible = shown > 0;
  }
}

// package(size, h, o): a chip: an olive substrate with a darker edge, a dark package on it with its faint grid, a gold corner mark ({lid, base, balls})
function chipPackage(size, h, o) {
  const opt = o || {}, g = new THREE.Group(), base = new THREE.Group(), lid = new THREE.Group();
  base.add(box(size, h * .18, size, P.substrateEdge));
  base.add(at(box(size * .96, h * .06, size * .96, P.substrate), 0, h * .18, 0));
  const top = size * (opt.lid || .7);
  lid.add(box(top, h * .7, top, P.chip));
  const grid = surface(top * .94, top * .94, `chipgrid${opt.grid || 18}`, (c, w, d) => {
    c.fillStyle = P.chipTop; c.fillRect(0, 0, w, d); c.strokeStyle = P.chipGrid; c.lineWidth = w / 400;
    const n = opt.grid || 18; for (let i = 1; i < n; i++) { c.beginPath(); c.moveTo(i * w / n, 0); c.lineTo(i * w / n, d); c.moveTo(0, i * d / n); c.lineTo(w, i * d / n); c.stroke(); }
  }, 1024 / (top * .94));
  grid.position.y = h * .7 + .01; lid.add(grid);
  const mark = box(size * .1, h * .03, size * .1, P.gold); at(mark, size * .42, h * .24, -size * .42); base.add(mark);
  lid.position.y = h * .24; base.add(lid);
  // the balls under it, seen when it lifts off the board
  const n = opt.balls || 14, ball = __shared(`ball${size}`, () => new THREE.SphereGeometry(size / n * .28, 8, 6));
  const balls = new THREE.InstancedMesh(ball, mat(P.grey), n * n), m = new THREE.Matrix4();
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) balls.setMatrixAt(i * n + j, m.makeTranslation(-size / 2 + (i + .5) * size / n, -size / n * .2, -size / 2 + (j + .5) * size / n));
  g.add(balls); g.add(base);
  return { group: g, lid, base, balls };
}
// cap(r, h, top colour): an electrolytic capacitor: a cream can with a coloured top and a cross pressed in it
function cap(r, h, top) {
  const g = new THREE.Group();
  g.add(cyl(r, h, P.cream, 20));
  g.add(at(cyl(r * .98, h * .04, top || P.lavender, 20), 0, h, 0));
  g.add(at(box(r * 1.6, h * .045, r * .14, P.greyDark), 0, h, 0));
  g.add(at(box(r * .14, h * .045, r * 1.6, P.greyDark), 0, h, 0));
  return g;
}
// heatsink(w, d, h, fins): a silver base with thin fins along x; returns {group, fins}
function heatsink(w, d, h, n) {
  const g = new THREE.Group(), fins = [];
  g.add(box(w, h * .15, d, P.steelDark));
  const k = n || 12;
  for (let i = 0; i < k; i++) { const f = at(box(w * .6 / k, h * .85, d * .96, P.steel), -w / 2 + (i + .5) * w / k, h * .15, 0); g.add(f); fins.push(f); }
  return { group: g, fins };
}
// stick(len, h): a memory stick standing on its edge along x: a thin dark board, black chips on its face, orange contacts along its foot
function stick(len, h) {
  const g = new THREE.Group(), t = h * .03;
  g.add(at(box(len, h, t, P.board), 0, h * .08, 0));
  for (let i = 0; i < 8; i++) g.add(at(box(len / 10, h * .45, t * 1.6, P.chip), -len / 2 + (i + 1) * len / 9, h * .3, t * .6));
  const e = edge(len * .95, h * .12, P.orange); e.rotation.x = Math.PI / 2; e.position.set(0, h * .08, t * .6); g.add(e);
  return g;
}
// platter(r): a disk's white platter with its spindle
function platter(r) {
  const g = new THREE.Group();
  g.add(cyl(r, r * .03, P.cream, 64));
  g.add(at(cyl(r * .16, r * .05, P.grey, 24), 0, r * .03, 0));
  return g;
}

// silicon(w, d, h): a slab of silicon, its top a shade lighter (a die, a cell's substrate)
function silicon(w, d, h) {
  const g = new THREE.Group();
  g.add(box(w, h, d, P.silicon));
  g.add(at(box(w * .999, h * .02, d * .999, P.siliconTop), 0, h, 0));
  return g;
}
// lines(n, len, width, h, pitch, colour, across): n parallel metal lines along x (along z when across), spaced pitch apart, as one instanced mesh
function lines(n, len, width, h, pitch, col, across) {
  const geo = new THREE.BoxGeometry(across ? width : len, h, across ? len : width); geo.translate(0, h / 2, 0);
  const im = new THREE.InstancedMesh(geo, mat(col), n), m = new THREE.Matrix4();
  for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * pitch; im.setMatrixAt(i, m.makeTranslation(across ? o : 0, 0, across ? 0 : o)); }
  return im;
}
// posts(points, r, h, colour): upright pillars (vias, contacts) at [[x, z], …], as one instanced mesh
function posts(points, r, h, col) {
  const geo = new THREE.CylinderGeometry(r, r, h, 10); geo.translate(0, h / 2, 0);
  const im = new THREE.InstancedMesh(geo, mat(col), Math.max(1, points.length)), m = new THREE.Matrix4();
  points.forEach(([x, z], i) => im.setMatrixAt(i, m.makeTranslation(x, 0, z)));
  im.count = points.length;
  return im;
}

/** k eased out and kept to 0..1. */
function ease(k) { const e = Math.max(0, Math.min(1, k)); return 1 - Math.pow(1 - e, 3); }
// rise(object, k): stands it up out of what it is on as k goes 0 → 1 (eased), hidden at 0
function rise(o, k) { const e = ease(k); o.visible = e > .001; o.scale.y = Math.max(.001, e); }
// settle(object, k, height, base): drops it into place from height above as k goes 0 → 1, faded in on the way (hidden at 0)
function settle(o, k, h, base) { const e = ease(k); o.visible = e > .001; o.position.y = (base || 0) + (1 - e) * h; }
// lift(object, k, height, base): raises it apart from what it sits on as k goes 0 → 1 (an exploded view), eased both ways
function lift(o, k, h, base) { const e = Math.max(0, Math.min(1, k)), s = e < .5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2; o.position.y = (base || 0) + s * h; }

// setup: near-black, matte light from the sky with a key light high on the left, faint soft shadows, colours as they are (no tone)
function setup(scene, renderer) {
  scene.background = new THREE.Color(P.bg);
  renderer.toneMapping = THREE.NoToneMapping;
  scene.add(new THREE.HemisphereLight('#dfe8ea', '#3a4448', .95));
  const key = new THREE.DirectionalLight('#ffffff', .7);
  key.position.set(-240, 420, 160);
  key.castShadow = true;
  key.shadow.mapSize.set(4096, 4096);
  const s = key.shadow.camera; s.left = -420; s.right = 420; s.top = 420; s.bottom = -420; s.near = 10; s.far = 1400;
  key.shadow.bias = -.0004; key.shadow.normalBias = .4; key.shadow.radius = 6;
  scene.add(key); scene.add(key.target);
}
